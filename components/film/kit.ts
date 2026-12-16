import * as THREE from "three";

/** Small seeded generator so planting and texture noise are identical every load. */
export function rng(seed: number) {
  return () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
}

export function canvasTexture(
  w: number,
  h: number,
  draw: (c: CanvasRenderingContext2D) => void,
  srgb = true,
) {
  const el = document.createElement("canvas");
  el.width = w;
  el.height = h;
  draw(el.getContext("2d")!);
  const t = new THREE.CanvasTexture(el);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** Texture boxes in world metres so instanced scaling never stretches them. */
export function worldUV(m: THREE.MeshStandardMaterial, metres: number) {
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace(
      "#include <uv_vertex>",
      `#include <uv_vertex>
      {
        vec4 wq = vec4(position, 1.0);
        vec3 wn = normal;
        #ifdef USE_INSTANCING
          wq = instanceMatrix * wq;
        #endif
        wq = modelMatrix * wq;
        vec2 wuv = abs(wn.y) > .5 ? wq.xz : (abs(wn.x) > .5 ? wq.zy : wq.xy);
        wuv /= ${metres.toFixed(2)};
        #ifdef USE_MAP
          vMapUv = wuv;
        #endif
        #ifdef USE_NORMALMAP
          vNormalMapUv = wuv;
        #endif
      }`,
    );
  };
  m.customProgramCacheKey = () => `world-${metres}`;
  return m;
}

const SITE_H = 5.2; // height the panorama is projected from
const U0 = 0.2; // panorama longitude that sits straight ahead (-Z)

/** Panorama projected onto flat ground + dome, with drawing and blue-hour grades. */
export function siteMaterial(map: THREE.Texture, earth: THREE.Texture) {
  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: {
      map: { value: map },
      uEarth: { value: earth },
      uC: { value: new THREE.Vector3(0, SITE_H, 34) },
      uBlue: { value: 0 },
      uDusk: { value: 0 },
      uGrid: { value: 0 },
    },
    vertexShader: `varying vec3 vW;
      void main(){ vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `
      uniform sampler2D map, uEarth; uniform vec3 uC; uniform float uBlue, uDusk, uGrid; varying vec3 vW;
      float line(vec2 p, float s, float w){
        vec2 g = abs(fract(p/s-.5)-.5)*s; vec2 d = fwidth(p);
        vec2 a = 1.-smoothstep(vec2(0.), d*w, g); return max(a.x,a.y);
      }
      void main(){
        vec3 d = normalize(vW-uC);
        float u = ${U0} + atan(d.x,-d.z)/6.2831853;
        u = (u+.05)*2.;                       // the stored texture is half a panorama
        float v = asin(clamp(d.y,-1.,1.))/3.1415927+.5;
        vec2 st = vec2(clamp(u,.001,.999), v);
        vec3 c = texture2D(map, st).rgb;
        // Straight below the panorama's tripod the photo smears into rings:
        // keep its colour there and take the grain from a real earth texture
        float foot = vW.y<.05 ? smoothstep(31.,13.,length(vW.xz-uC.xz)) : 0.;
        if(foot>0.){
          vec3 e = texture2D(uEarth, vW.xz*.22).rgb / max(textureLod(uEarth, vW.xz*.22, 9.).rgb, vec3(.02));
          c = mix(c, textureLod(map, st, 6.).rgb*mix(vec3(1.), e, .8), foot);
        }
        float l = dot(c, vec3(.25,.6,.15));

        // Drawing mode: the photograph becomes a cyanotype
        vec3 deep = vec3(.0027,.025,.08), royal = vec3(.0086,.141,.402), ice = vec3(.45,.72,.95);
        vec3 b = mix(deep, royal, smoothstep(.0,.42,l));
        b = mix(b, ice, smoothstep(.45,1.15,l)*.42);
        c = mix(c, b, uBlue);

        // Blue hour
        vec3 k = l*vec3(.055,.13,.34)*1.25 + c*vec3(.035,.05,.085);
        float el = max(d.y,0.);
        k += vec3(.62,.27,.12)*exp(-el*13.)*.34*step(.0,d.y)*smoothstep(.05,.4,l);
        c = mix(c, k, uDusk);

        if(vW.y<.05 && uGrid>.001){
          float f = smoothstep(62.,14.,length(vW.xz-vec2(0.,6.)));
          c = mix(c, vec3(.75,.9,1.), (line(vW.xz,5.,1.4)*.55+line(vW.xz,1.,1.)*.18)*f*uGrid);
        }
        gl_FragColor = vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}

/** A crown of leaf cards shaded with outward normals, so it reads as one soft volume. */
export function treeGeometry(seed: number, leaves: number) {
  const r = rng(seed);
  const pos: number[] = [];
  const nor: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  const blobs = Array.from({ length: 22 }, (_, i) => {
    const h = i / 21;
    const a = i * 2.4 + r();
    const q = Math.sin((0.18 + h * 0.8) * Math.PI) * (1.1 + r() * 1.1);
    return {
      c: new THREE.Vector3(Math.cos(a) * q, 2.9 + h * 4.6 + r() * 0.4, Math.sin(a) * q),
      s: 0.42 + r() * 0.52,
    };
  });
  const centre = new THREE.Vector3(0, 4.6, 0);
  const n = new THREE.Vector3();
  const v = new THREE.Vector3();
  const e = new THREE.Euler();
  const q = new THREE.Quaternion();
  for (let i = 0; i < leaves; i++) {
    const b = blobs[i % blobs.length];
    n.set(r() * 2 - 1, r() * 2 - 1, r() * 2 - 1).normalize();
    const at = b.c.clone().addScaledVector(n, b.s * (0.3 + r() * 0.85));
    const nn = at.clone().sub(centre).normalize().add(n.multiplyScalar(0.5)).normalize();
    q.setFromEuler(e.set(r() * 6.28, r() * 6.28, r() * 6.28));
    const s = 0.15 + r() * 0.17;
    const k = pos.length / 3;
    for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      v.set(x * s, y * s, 0).applyQuaternion(q).add(at);
      pos.push(v.x, v.y, v.z);
      nor.push(nn.x, nn.y, nn.z);
      uv.push((x + 1) / 2, (y + 1) / 2);
    }
    idx.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

/** Lattice members for the tower crane, as unit-box transforms. */
export function craneParts(H: number) {
  const mast: THREE.Matrix4[] = [];
  const jib: THREE.Matrix4[] = [];
  const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  const bar = (list: THREE.Matrix4[], a: THREE.Vector3, b: THREE.Vector3, w: number) => {
    const d = b.clone().sub(a);
    list.push(
      new THREE.Matrix4().compose(
        a.clone().add(b).multiplyScalar(0.5),
        new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.clone().normalize()),
        V(w, d.length(), w),
      ),
    );
  };
  const r = 0.75;
  for (const [x, z] of [[-r, -r], [r, -r], [r, r], [-r, r]]) bar(mast, V(x, 0, z), V(x, H, z), 0.16);
  for (let y = 0; y < H; y += 1.5) {
    const f = (y / 1.5) % 2 ? 1 : -1;
    for (const z of [-r, r]) bar(mast, V(-r * f, y, z), V(r * f, y + 1.5, z), 0.08);
    for (const x of [-r, r]) bar(mast, V(x, y, -r * f), V(x, y + 1.5, r * f), 0.08);
  }
  const JL = 27;
  for (const z of [-0.6, 0.6]) bar(jib, V(-9, 0.4, z), V(JL, 0.4, z), 0.14);
  bar(jib, V(0, 1.7, 0), V(JL, 1.5, 0), 0.14);
  for (let x = 0; x < JL; x += 1.5)
    for (const z of [-0.6, 0.6]) {
      bar(jib, V(x, 0.4, z), V(x + 0.75, 1.6, 0), 0.06);
      bar(jib, V(x + 0.75, 1.6, 0), V(x + 1.5, 0.4, z), 0.06);
    }
  bar(jib, V(0, 0, 0), V(0, 5.2, 0), 0.5);
  bar(jib, V(0, 5.2, 0), V(17, 1.6, 0), 0.05);
  bar(jib, V(0, 5.2, 0), V(-8, 0.6, 0), 0.05);
  return { mast, jib };
}
