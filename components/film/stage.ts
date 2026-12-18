import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { SMAAPass } from "three/examples/jsm/postprocessing/SMAAPass.js";
import { LineSegments2 } from "three/examples/jsm/lines/LineSegments2.js";
import { LineSegmentsGeometry } from "three/examples/jsm/lines/LineSegmentsGeometry.js";
import { LineMaterial } from "three/examples/jsm/lines/LineMaterial.js";
// @ts-ignore n8ao ships without types
import { N8AOPass } from "n8ao";
import { Batch, DOOR, buildParts, drawingLines, lerp, out3, seg, smooth } from "./model";
import { canvasTexture, craneParts, rng, siteMaterial, treeGeometry, worldUV } from "./kit";

/* ---------------------------- Camera track --------------------------- */

type Key = { t: number; p: number[]; l: number[]; f: number };
const TRACK: Key[] = [
  { t: 0.0, p: [-5, 3.4, 47], l: [0, 8.4, 0], f: 40 },
  { t: 0.08, p: [3, 5.2, 45], l: [0, 7.4, 0], f: 40 },
  { t: 0.2, p: [19, 12.5, 39], l: [-1, 5.6, 0], f: 40 },
  { t: 0.29, p: [23, 14.5, 32], l: [-1, 3.2, 0], f: 40 },
  { t: 0.4, p: [10, 12, 39], l: [-2, 6, 0], f: 40 },
  { t: 0.51, p: [-13, 11, 38], l: [-2, 7.2, 0], f: 40 },
  { t: 0.62, p: [-25, 7.5, 32], l: [-2.5, 6.8, 0], f: 40 },
  { t: 0.72, p: [-17, 4.6, 43], l: [-0.5, 7.2, 0], f: 40 },
  { t: 0.79, p: [-4, 2.9, 37], l: [0, 6, 0], f: 42 },
  { t: 0.85, p: [0, 2.3, 19], l: [0, 3.0, 0], f: 46 },
  { t: 0.905, p: [0, 2.2, 6.15], l: [0, 2.25, -6], f: 50 },
  { t: 1.0, p: [0, 2.2, 6.1], l: [0, 2.25, -6], f: 50 },
];

/** Non-uniform cubic Hermite through the keys: one unbroken move, no stops. */
function sample(t: number, get: (k: Key) => number) {
  let i = 0;
  while (i < TRACK.length - 2 && t > TRACK[i + 1].t) i++;
  const at = (n: number) => TRACK[Math.max(0, Math.min(TRACK.length - 1, n))];
  const a = at(i);
  const b = at(i + 1);
  const h = b.t - a.t;
  const u = Math.min(1, Math.max(0, (t - a.t) / h));
  const slope = (n: number) => {
    if (n <= 0 || n >= TRACK.length - 2) return 0;
    const l = at(n - 1);
    const r = at(n + 1);
    return (get(r) - get(l)) / (r.t - l.t);
  };
  const m0 = slope(i) * h;
  const m1 = slope(i + 1) * h;
  const u2 = u * u;
  const u3 = u2 * u;
  return (
    (2 * u3 - 3 * u2 + 1) * get(a) +
    (u3 - 2 * u2 + u) * m0 +
    (-2 * u3 + 3 * u2) * get(b) +
    (u3 - u2) * m1
  );
}

/* -------------------------------- Stage ------------------------------ */

export type Stage = {
  set(t: number): void;
  intro(k: number): void;
  pointer(x: number, y: number): void;
  active(on: boolean): void;
  resize(): void;
  dispose(): void;
  ready: Promise<void>;
  /** Free camera, used to shoot the still renders on the page. */
  still(o: { t: number; p: number[]; l: number[]; f: number; clay?: boolean }): void;
};

export function createStage(canvas: HTMLCanvasElement, opts: {
    lite: boolean;
    progress?: (v: number) => void;
    /** Where the lobby photograph lands on screen, in CSS pixels, so the page can lay a sharp copy over it. */
    photo?: (r: { x: number; y: number; w: number; h: number }) => void;
  }): Stage {
  let lite = opts.lite;
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: "high-performance",
  });
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.localClippingEnabled = true;
  renderer.debug.checkShaderErrors = process.env.NODE_ENV !== "production";

  // Integrated and software GPUs take the direct path, without post-processing
  const gl = renderer.getContext();
  const info = gl.getExtension("WEBGL_debug_renderer_info");
  const gpu = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : "";
  if (/SwiftShader|llvmpipe|UHD|HD Graphics|Basic Render/i.test(gpu)) lite = true;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 1, 0.5, 700);

  let dirty = true;
  const manager = new THREE.LoadingManager();
  const loaded = new Promise<void>((res) => {
    manager.onLoad = () => res();
    manager.onProgress = (_, done, total) => opts.progress?.((done / total) * 0.7);
  });
  // Pictures are decoded off the main thread, so the preloader keeps moving
  const pictures: THREE.Texture[] = [];
  const picture = (url: string, done: (x: THREE.Texture) => void) => {
    const x = new THREE.Texture();
    x.flipY = false;
    pictures.push(x);
    manager.itemStart(url);
    fetch(url)
      .then((r) => (r.ok ? r.blob() : Promise.reject(new Error(url))))
      .then((b) => createImageBitmap(b, { imageOrientation: "flipY", premultiplyAlpha: "none", colorSpaceConversion: "none" }))
      .then((image) => {
        x.image = image;
        x.needsUpdate = true;
        done(x);
      })
      .catch(() => manager.itemError(url))
      .finally(() => manager.itemEnd(url));
    return x;
  };
  const tex = (url: string, srgb = true, wrap = true) => {
    const x = picture(url, () => {
      dirty = true;
    });
    if (srgb) x.colorSpace = THREE.SRGBColorSpace;
    if (wrap) x.wrapS = x.wrapT = THREE.RepeatWrapping;
    x.anisotropy = lite ? 2 : 8;
    return x;
  };

  /* Light ------------------------------------------------------------ */
  const env = picture("/scene/env.jpg", (x) => {
    x.mapping = THREE.EquirectangularReflectionMapping;
    x.colorSpace = THREE.SRGBColorSpace;
    scene.environment = x;
    dirty = true;
  });
  scene.environmentRotation.y = THREE.MathUtils.degToRad(-18);
  const sun = new THREE.DirectionalLight(0xfff1dc, 3.4);
  sun.position.set(0.5, 0.56, 0.68).multiplyScalar(70);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(lite ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -34, right: 34, top: 34, bottom: -30, near: 10, far: 140 });
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.05;
  sun.shadow.radius = 2.5;
  const sky = new THREE.HemisphereLight(0x8fb8e6, 0x7a7467, 0.5);
  scene.add(sun, sky);
  const warm = [-9, 0, 9].map((x) => {
    const l = new THREE.PointLight(0xffc88c, 0, 26, 1.7);
    l.position.set(x, 3.9, 8.8);
    scene.add(l);
    return l;
  });

  /* Site: a real panorama projected on ground and dome ---------------- */
  const SITE_R = 210;
  const small = lite || window.innerWidth < 900;
  const site = siteMaterial(tex(small ? "/scene/site-sm.webp" : "/scene/site.webp", true, false), tex("/scene/earth.webp"));
  const ground = new THREE.Mesh(new THREE.CircleGeometry(SITE_R, 96).rotateX(-Math.PI / 2), site);
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(SITE_R, 64, 32, 0, Math.PI * 2, 0, Math.PI / 2),
    site,
  );
  ground.frustumCulled = dome.frustumCulled = false;
  scene.add(ground, dome);

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(150, 130).rotateX(-Math.PI / 2),
    new THREE.ShadowMaterial({ color: 0x0a1626, opacity: 0.5 }),
  );
  shadow.position.y = 0.012;
  shadow.receiveShadow = true;
  scene.add(shadow);

  const plotMat = new THREE.MeshStandardMaterial({
    map: tex("/scene/earth.webp"),
    normalMap: tex("/scene/earth-n.webp", false),
    roughness: 1,
    transparent: true,
    depthWrite: false,
    alphaMap: canvasTexture(
      512,
      512,
      (c) => {
        c.fillStyle = "#000";
        c.fillRect(0, 0, 512, 512);
        c.filter = "blur(16px)";
        c.fillStyle = "#fff";
        c.fillRect(52, 52, 408, 408);
        c.filter = "blur(7px)";
        const r = rng(7);
        for (let i = 0; i < 90; i++) {
          c.fillStyle = r() > 0.45 ? "rgba(255,255,255,.6)" : "rgba(0,0,0,.5)";
          const side = Math.floor(r() * 4);
          const p = 40 + r() * 432;
          const [x, y] = side === 0 ? [p, 48] : side === 1 ? [p, 464] : side === 2 ? [48, p] : [464, p];
          c.beginPath();
          c.ellipse(x, y, 8 + r() * 30, 6 + r() * 16, r() * 3, 0, 7);
          c.fill();
        }
      },
      false,
    ),
  });
  plotMat.map!.repeat.set(9, 8);
  plotMat.normalMap!.repeat.set(9, 8);
  const plot = new THREE.Mesh(new THREE.PlaneGeometry(58, 52).rotateX(-Math.PI / 2), plotMat);
  plot.position.set(0, 0.006, 5);
  plot.receiveShadow = true;
  plot.renderOrder = -1;
  scene.add(plot);

  /* Building ---------------------------------------------------------- */
  const parts = buildParts();
  const cMap = tex("/scene/concrete.webp");
  const cNor = tex("/scene/concrete-n.webp", false);
  const std = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(o);
  const rawMat = worldUV(std({ map: cMap, normalMap: cNor, roughness: 0.92 }), 3.2);
  const slabMat = worldUV(std({ map: cMap, normalMap: cNor, roughness: 0.85 }), 3.2);
  const whiteMat = worldUV(
    std({ map: cMap, normalMap: cNor, normalScale: new THREE.Vector2(0.25, 0.25), roughness: 0.7 }),
    4,
  );
  whiteMat.color.setScalar(1.35);
  rawMat.color.setRGB(0.92, 0.94, 0.97);
  const oakMat = worldUV(
    std({ map: tex("/scene/oak.webp"), roughness: 0.6, color: 0xe6cfb2, emissive: 0xff9a45, emissiveIntensity: 0 }),
    2.4,
  );
  const finMat = std({ color: 0xe9eef3, roughness: 0.5, metalness: 0.1 });
  const frameMat = std({ color: 0x1a2735, roughness: 0.4, metalness: 0.6 });
  const steelMat = std({ color: 0x6b3a22, roughness: 0.8, metalness: 0.4 });
  const propMat = std({ color: 0x1769aa, roughness: 0.55, metalness: 0.2 });
  const scafMat = std({ color: 0xa8b2bb, roughness: 0.35, metalness: 0.85 });
  const plankMat = std({ color: 0xb58a58, roughness: 0.9 });
  const glassMat = std({
    color: 0x27445c,
    roughness: 0.04,
    metalness: 0.35,
    transparent: true,
    opacity: 0.46,
    envMapIntensity: 2.2,
    depthWrite: false,
  });
  const glowMat = std({
    color: 0xd9cdbb,
    roughness: 0.9,
    emissive: 0xffffff,
    emissiveIntensity: 0,
    emissiveMap: canvasTexture(64, 256, (c) => {
      const g = c.createLinearGradient(0, 0, 0, 256);
      g.addColorStop(0, "#ffe2b4");
      g.addColorStop(0.25, "#f7b870");
      g.addColorStop(0.7, "#b46f34");
      g.addColorStop(1, "#5c3417");
      c.fillStyle = g;
      c.fillRect(0, 0, 64, 256);
    }),
  });
  const stripMat = std({ color: 0xfff3df, emissive: 0xffd9a0, emissiveIntensity: 0 });
  const pavMat = worldUV(
    std({ map: tex("/scene/paving.webp"), normalMap: tex("/scene/paving-n.webp", false), roughness: 0.75 }),
    2.4,
  );
  const lawnMat = worldUV(std({ map: tex("/scene/grass.webp"), roughness: 1, color: 0xb9bf9c }), 3.4);
  const hedgeMat = std({ color: 0x4d5f3d, roughness: 1 });

  const batches = [
    new Batch(parts.concrete, rawMat),
    new Batch(parts.slabs, slabMat),
    new Batch(parts.steel, steelMat),
    new Batch(parts.props, propMat),
    new Batch(parts.scaffold, scafMat),
    new Batch(parts.planks, plankMat),
    new Batch(parts.solid, whiteMat),
    new Batch(parts.frames, frameMat),
    new Batch(parts.fins, finMat),
    new Batch(parts.oak, oakMat),
    new Batch(parts.glow, glowMat),
    new Batch(parts.strips, stripMat, { cast: false }),
    new Batch(parts.paving, pavMat, { cast: false }),
    new Batch(parts.lawn, lawnMat, { cast: false }),
    new Batch(parts.kerb, whiteMat),
    new Batch(parts.hedge, hedgeMat),
    new Batch(parts.glass, glassMat, { cast: false, receive: false, order: 5 }),
  ];
  batches.forEach((b) => scene.add(b.mesh));

  /* Planting ----------------------------------------------------------- */
  const leafMat = new THREE.MeshStandardMaterial({
    map: canvasTexture(128, 128, (c) => {
      const r = rng(21);
      for (let i = 0; i < 26; i++) {
        c.save();
        c.translate(64 + (r() - 0.5) * 78, 64 + (r() - 0.5) * 78);
        c.rotate(r() * 6.28);
        c.fillStyle = `hsl(${72 + r() * 24} ${20 + r() * 16}% ${32 + r() * 24}%)`;
        c.beginPath();
        c.ellipse(0, 0, 15, 6, 0, 0, 7);
        c.fill();
        c.restore();
      }
    }),
    alphaTest: 0.4,
    side: THREE.DoubleSide,
    roughness: 0.85,
  });
  const barkMat = std({ color: 0x5a4a3b, roughness: 1 });
  const trees = new THREE.Group();
  const crowns = [treeGeometry(11, lite ? 1100 : 3400), treeGeometry(97, lite ? 1100 : 3400)];
  const trunk = new THREE.CylinderGeometry(0.07, 0.15, 3.9, 7).translate(0, 1.95, 0);
  const spots: [number, number, number, number][] = [
    [-20.5, 2, 1.15, 1],
    [-23, -7, 1.4, 0],
    [16.5, 18.5, 0.95, 0],
    [20.5, 10, 1.2, 1],
    [24, 1, 1.35, 0],
    [12.5, 29, 0.85, 1],
  ];
  spots.forEach(([x, z, s, g], i) => {
    const tree = new THREE.Group();
    const crown = new THREE.Mesh(crowns[g], leafMat);
    const stem = new THREE.Mesh(trunk, barkMat);
    crown.castShadow = stem.castShadow = crown.receiveShadow = true;
    for (let b = 0; b < 4; b++) {
      const br = new THREE.Mesh(trunk, barkMat);
      br.scale.setScalar(0.5);
      br.position.y = 2.6;
      br.rotation.set(0.6 * Math.cos(b * 1.57), 0, 0.6 * Math.sin(b * 1.57));
      tree.add(br);
    }
    tree.add(crown, stem);
    tree.position.set(x, 0.1, z);
    tree.rotation.y = i * 1.9;
    tree.userData = { s, a: 0.635 + i * 0.006 };
    trees.add(tree);
  });
  scene.add(trees);

  /* Tower crane --------------------------------------------------------- */
  const CRANE_H = 27;
  const unit = new THREE.BoxGeometry(1, 1, 1);
  const craneMat = std({ color: 0xf1f4f7, roughness: 0.5, metalness: 0.25 });
  const lattice = craneParts(CRANE_H);
  const inst = (m: THREE.Matrix4[]) => {
    const o = new THREE.InstancedMesh(unit, craneMat, m.length);
    m.forEach((x, i) => o.setMatrixAt(i, x));
    o.castShadow = true;
    o.frustumCulled = false;
    return o;
  };
  const mast = inst(lattice.mast);
  const jib = new THREE.Group();
  const weight = new THREE.Mesh(unit, rawMat);
  weight.scale.set(2.2, 1.9, 1.5);
  weight.position.set(-7.6, -0.5, 0);
  const cable = new THREE.Mesh(unit, frameMat);
  const load = new THREE.Mesh(unit, whiteMat);
  load.castShadow = true;
  jib.add(inst(lattice.jib), weight, cable, load);
  const crane = new THREE.Group();
  crane.add(mast, jib);
  crane.position.set(-6, 0, -13.5);
  scene.add(crane);

  /* Drawing -------------------------------------------------------------- */
  const L = drawingLines();
  const reveal = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0);
  const reveal2 = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0);
  const mkLine = (d: number[], w: number, plane: THREE.Plane) => {
    const g = new LineSegmentsGeometry();
    g.setPositions(d);
    const m = new LineMaterial({ color: 0xffffff, linewidth: w, transparent: true, opacity: 0, depthWrite: false });
    m.clipping = true;
    m.clippingPlanes = [plane];
    const o = new LineSegments2(g, m);
    o.frustumCulled = false;
    o.renderOrder = 8;
    scene.add(o);
    return { o, m };
  };
  const massing = mkLine(L.massing, 1.7, reveal);
  const detail = mkLine(L.detail, 0.9, reveal2);
  const dims = mkLine(L.dims, 1.2, reveal2);
  const labels = (
    [
      ["30.0 m", 9.5, 0.9, 16.4],
      ["16.0 m", -19.9, 10.6, 7],
    ] as const
  ).map(([s, x, y, z]) => {
    const sp = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: canvasTexture(256, 80, (c) => {
          c.fillStyle = "#fff";
          c.font = "600 50px Arial, sans-serif";
          c.textAlign = "center";
          c.textBaseline = "middle";
          c.fillText(s, 128, 42);
        }),
        transparent: true,
        opacity: 0,
        depthWrite: false,
      }),
    );
    sp.position.set(x, y, z);
    sp.scale.set(4.4, 1.375, 1);
    sp.renderOrder = 9;
    scene.add(sp);
    return sp;
  });

  /* Entrance: sliding leaves and a portal onto the photographed lobby ----- */
  const leaves = [-2.1, -0.7, 0.7, 2.1].map((x) => {
    const g = new THREE.Group();
    const pane = new THREE.Mesh(unit, glassMat);
    pane.scale.set(1.34, 3.5, 0.04);
    pane.renderOrder = 6;
    for (const [bx, by, w, h] of [
      [-0.68, 0, 0.07, 3.6],
      [0.68, 0, 0.07, 3.6],
      [0, 1.77, 1.4, 0.08],
      [0, -1.74, 1.4, 0.12],
    ]) {
      const f = new THREE.Mesh(unit, frameMat);
      f.scale.set(w, h, 0.09);
      f.position.set(bx, by, 0);
      g.add(f);
    }
    g.add(pane);
    g.position.set(x, 2.3, DOOR.z + (Math.abs(x) > 1 ? 0.06 : 0.18));
    g.userData.x = x;
    scene.add(g);
    return g;
  });
  const portalMat = new THREE.ShaderMaterial({
    uniforms: {
      map: { value: tex(lite || window.innerWidth < 900 ? "/scene/lobby-sm.webp" : "/scene/lobby.webp", true, false) },
      uPlane: { value: new THREE.Vector4(0, 2.4, -3, 10) },
      uLit: { value: 0 },
      uPan: { value: 0 },
    },
    vertexShader: `varying vec3 vW;
      void main(){ vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `uniform sampler2D map; uniform vec4 uPlane; uniform float uLit, uPan; varying vec3 vW;
      void main(){
        vec3 d = vW-cameraPosition; float k = (uPlane.z-cameraPosition.z)/d.z; vec3 h = cameraPosition+d*k;
        vec2 uv = vec2((h.x-uPlane.x)/(uPlane.w*1.5)+.5+uPan, (h.y-uPlane.y)/uPlane.w+.5);
        uv = 1.-abs(1.-mod(uv,2.));
        gl_FragColor = vec4(texture2D(map,uv).rgb*uLit,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const portal = new THREE.Mesh(new THREE.PlaneGeometry(5.7, 3.7), portalMat);
  portal.position.set(0, 2.3, DOOR.z - 0.06);
  scene.add(portal);

  /* Post-processing -------------------------------------------------------- */
  let composer: EffectComposer | null = null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let ao: any = null;
  let plain: RenderPass | null = null;
  if (!lite) {
    composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType }));
    ao = new N8AOPass(scene, camera, 4, 4);
    ao.configuration.aoRadius = 2.6;
    ao.configuration.distanceFalloff = 1;
    ao.configuration.intensity = 2.6;
    ao.configuration.color = new THREE.Color(0x07121f);
    ao.configuration.gammaCorrection = false;
    ao.configuration.halfRes = true;
    ao.setQualityMode("Medium");
    composer.addPass(ao);
    // Same linear target as the AO pass, so swapping to it compiles nothing new
    plain = new RenderPass(scene, camera);
    plain.enabled = false;
    composer.addPass(plain);
    composer.addPass(new OutputPass());
    composer.addPass(new SMAAPass());
  }

  /* State -------------------------------------------------------------------- */
  let t = 0;
  let introK = 0;
  let on = true;
  let dead = false;
  let aspect = 1;
  let ratio = 1;
  let ratioCap = lite ? 1.5 : 1.6;
  const ptr = { x: 0, y: 0, tx: 0, ty: 0 };
  let free: { p: number[]; l: number[]; f: number } | null = null;
  const raw = new THREE.Color(0.92, 0.94, 0.97);
  const white = new THREE.Color(0xffffff);
  const tmp = new THREE.Color();
  const sunDay = new THREE.Color(0xfff1dc);
  const sunLow = new THREE.Color(0xffa66a);

  function apply() {
    batches.forEach((b) => b.update(t));

    // Raw concrete is finished white as the shell closes
    const fin = smooth(seg(t, 0.53, 0.62));
    slabMat.color.lerpColors(raw, white, fin).multiplyScalar(lerp(1, 1.35, fin));

    // Drawing mode, daylight, blue hour
    const blue = smooth(seg(t, 0.055, 0.12)) * (1 - smooth(seg(t, 0.215, 0.275)));
    const dusk = smooth(seg(t, 0.675, 0.78));
    site.uniforms.uBlue.value = blue;
    site.uniforms.uDusk.value = dusk;
    site.uniforms.uGrid.value = Math.max(blue, introK * 0.22 * (1 - seg(t, 0.2, 0.26)));

    const gone = 1 - smooth(seg(t, 0.25, 0.42));
    reveal.constant = lerp(0.02, 19, out3(introK));
    reveal2.constant = lerp(-0.5, 19, smooth(seg(t, 0.085, 0.185)));
    massing.m.opacity = lerp(0.62, 1, blue) * introK * gone;
    detail.m.opacity = 0.75 * seg(t, 0.08, 0.1) * gone;
    dims.m.opacity = 0.95 * seg(t, 0.13, 0.16) * (1 - seg(t, 0.215, 0.25));
    for (const l of [massing, detail, dims]) l.o.visible = l.m.opacity > 0.01;
    labels.forEach((l) => {
      l.material.opacity = seg(t, 0.155, 0.175) * (1 - seg(t, 0.215, 0.24));
      l.visible = l.material.opacity > 0;
    });
    plotMat.opacity = (1 - blue) * smooth(seg(t, 0.2, 0.25));
    plot.visible = plotMat.opacity > 0.01;

    sun.intensity = 4.3 * (1 - dusk) * (1 - blue * 0.6);
    sun.color.lerpColors(sunDay, sunLow, seg(t, 0.66, 0.73));
    shadow.material.opacity = 0.5 * (1 - dusk) * (1 - blue * 0.5);
    sky.intensity = lerp(0.6, 1.15, dusk);
    sky.color.setHex(0x8fb8e6).lerp(tmp.setHex(0x2d5fa8), dusk);
    sky.groundColor.setHex(0x7a7467).lerp(tmp.setHex(0x10213c), dusk);
    scene.environmentIntensity = lerp(0.85, 0.2, dusk);
    const lit = smooth(seg(t, 0.7, 0.79));
    glowMat.emissiveIntensity = lit * 1.05;
    oakMat.emissiveIntensity = lit * 0.13;
    stripMat.emissiveIntensity = lit * 4.2;
    warm.forEach((w) => (w.intensity = lit * 26));
    glassMat.opacity = lerp(0.46, 0.2, lit);
    glassMat.envMapIntensity = lerp(2.2, 3, dusk);

    trees.children.forEach((g) => {
      const k = out3(seg(t, g.userData.a, g.userData.a + 0.045));
      g.visible = k > 0.001;
      g.scale.setScalar(Math.max(0.001, k * g.userData.s));
    });

    // Crane: up with the frame, gone before the facade is finished
    const ck = out3(seg(t, 0.265, 0.315)) * (1 - smooth(seg(t, 0.565, 0.615)));
    crane.visible = ck > 0.002;
    mast.scale.y = Math.max(0.001, ck);
    jib.position.y = CRANE_H * ck;
    jib.scale.setScalar(0.4 + 0.6 * Math.min(1, ck * 1.6));
    jib.rotation.y = lerp(0.5, -1.9, smooth(seg(t, 0.29, 0.56)));
    const drop = 6 + 12 * (0.5 + 0.5 * Math.cos(seg(t, 0.3, 0.52) * Math.PI * 8));
    cable.scale.set(0.05, drop, 0.05);
    cable.position.set(17, 0.4 - drop / 2, 0);
    load.scale.set(3.4, 0.3, 1.6);
    load.position.set(17, 0.4 - drop, 0);
    load.visible = cable.visible = ck > 0.7;

    const open = smooth(seg(t, 0.805, 0.87));
    leaves.forEach((g) => {
      g.visible = t > 0.55 && t < 0.9;
      const x = g.userData.x as number;
      g.position.x = x + Math.sign(x) * open * (Math.abs(x) > 1 ? 1.45 : 2.85);
      g.position.y = 2.3 + 4 * (1 - out3(seg(t, 0.55, 0.58)));
    });
    portal.visible = t > 0.53;
    portalMat.uniforms.uLit.value = lerp(0.3, 1, lit);
  }

  function aim() {
    const g = (f: (k: Key) => number) => sample(t, f);
    const pos = free ? [...free.p] : [0, 1, 2].map((i) => g((k) => k.p[i]));
    const look = free ? free.l : [0, 1, 2].map((i) => g((k) => k.l[i]));
    let fov = free ? free.f : g((k) => k.f);
    const inside = smooth(seg(t, 0.84, 0.905));
    if (!free && aspect < 1.5) {
      // Portrait: step back and widen the lens instead of cropping the building
      const need = 1.5 / aspect;
      const back = lerp(Math.min(1.55, 1 + (need - 1) * 0.3), 1, inside);
      for (const i of [0, 2]) pos[i] = look[i] + (pos[i] - look[i]) * back;
      const half = Math.tan(THREE.MathUtils.degToRad(fov / 2)) * Math.min(1.75, need / back);
      fov = lerp(THREE.MathUtils.radToDeg(2 * Math.atan(half)), 52, inside);
    }
    // Occlusion belongs to the model, not to the lobby photograph
    if (ao) ao.configuration.intensity = lerp(2.6, 0, smooth(seg(t, 0.855, 0.885)));
    const sway = free ? 0 : 1 - inside;
    camera.position.set(pos[0] + ptr.x * 0.9 * sway, pos[1] - ptr.y * 0.45 * sway, pos[2]);
    camera.fov = fov;
    camera.near = t > 0.83 && !free ? 0.04 : 0.6;
    camera.lookAt(look[0], look[1], look[2]);
    // While a headline holds the lower left, the building sits up and to the right
    const shift = free ? 0 : smooth(seg(t, 0.06, 0.12)) * (1 - smooth(seg(t, 0.76, 0.84)));
    if (shift > 0) {
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      const wide = aspect > 1;
      camera.setViewOffset(w, h, wide ? -0.035 * w * shift : 0, (wide ? 0.03 : 0.13) * h * shift, w, h);
    } else camera.clearViewOffset();
    camera.updateProjectionMatrix();

    // The lobby photograph sits behind the doors and fills the frame once inside
    const push = smooth(seg(t, 0.885, 1));
    const depth = lerp(9.5, 7.6, push);
    const vh = 2 * 9.85 * Math.tan(THREE.MathUtils.degToRad((aspect < 1.5 ? 52 : 50) / 2));
    const h = Math.max(vh, (vh * aspect) / 1.5) * 1.06;
    portalMat.uniforms.uPlane.value.set(0, 2.25 + h * 0.02, DOOR.z + 0.3 - depth, h);
    portalMat.uniforms.uPan.value = lerp(-0.012, 0.02, push) + ptr.x * 0.006 * inside;

    if (opts.photo && t > 0.88) {
      const pl = portalMat.uniforms.uPlane.value;
      const pan = portalMat.uniforms.uPan.value;
      camera.updateMatrixWorld();
      const a = corner.set(pl.x - (0.5 + pan) * 1.5 * pl.w, pl.y + pl.w / 2, pl.z).project(camera);
      const ax = a.x;
      const ay = a.y;
      const b = corner.set(pl.x + (0.5 - pan) * 1.5 * pl.w, pl.y - pl.w / 2, pl.z).project(camera);
      const w = canvas.clientWidth;
      const hh = canvas.clientHeight;
      opts.photo({ x: ((ax + 1) / 2) * w, y: ((1 - ay) / 2) * hh, w: ((b.x - ax) / 2) * w, h: ((ay - b.y) / 2) * hh });
    }
  }
  const corner = new THREE.Vector3();

  function resize() {
    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;
    aspect = w / h;
    ratio = Math.min(window.devicePixelRatio || 1, ratioCap);
    renderer.setPixelRatio(ratio);
    renderer.setSize(w, h, false);
    if (composer) {
      composer.setPixelRatio(ratio);
      composer.setSize(w, h);
    }
    camera.aspect = aspect;
    labels[1].scale.setScalar(aspect > 0.6 ? 1 : 0.001); // no room beside the building on a phone
    if (aspect > 0.6) labels[1].scale.set(4.4, 1.375, 1);
    for (const l of [massing, detail, dims]) l.m.resolution.set(w, h);
    dirty = true;
  }

  let live = false; // nothing is drawn until every shader is ready
  let prev = 0;
  let slow = 0;
  function frame(now: number) {
    if (dead) return;
    requestAnimationFrame(frame);
    if (!on || !live) {
      prev = 0;
      return;
    }
    const ex = ptr.tx - ptr.x;
    const ey = ptr.ty - ptr.y;
    if (Math.abs(ex) + Math.abs(ey) > 0.002) {
      ptr.x += ex * 0.05;
      ptr.y += ey * 0.05;
      dirty = true;
    }
    if (!dirty) {
      prev = 0;
      return;
    }
    dirty = false;
    aim();
    if (composer) composer.render();
    else renderer.render(scene, camera);

    // Sustained slow frames: drop ambient occlusion first, then pixel density.
    // The composer itself stays: removing it would recompile every shader.
    if (prev) {
      slow = now - prev > 48 ? slow + 1 : Math.max(0, slow - 0.5);
      if (slow > 14) {
        slow = 0;
        if (plain && !plain.enabled) {
          ao.enabled = false;
          plain.enabled = true;
        } else if (ratio > 0.7) {
          ratioCap = Math.max(0.66, ratio * 0.75);
          resize();
        }
      }
    }
    prev = now;
  }

  resize();
  apply();
  requestAnimationFrame(frame);

  // Draw every chapter once behind the poster, so no shader compiles and no
  // texture uploads while the visitor is scrolling
  const breath = () => new Promise((r) => requestAnimationFrame(r));
  setTimeout(() => (live = true), 16000);
  const ready = loaded.then(async () => {
    for (const x of pictures) {
      if (dead) return;
      if (x.image) renderer.initTexture(x);
      await breath();
    }
    // Let the driver compile in parallel first, against the target we draw to
    if (composer) renderer.setRenderTarget(composer.readBuffer);
    const compiling = renderer.compileAsync(scene, camera);
    renderer.setRenderTarget(null);
    await Promise.race([compiling, new Promise((r) => setTimeout(r, 12000))]);
    opts.progress?.(0.78);
    const tour = [0.16, 0.34, 0.46, 0.58, 0.7, 0.82, 0.95];
    for (const at of tour) {
      if (dead) return;
      const now = t;
      t = at;
      apply();
      aim();
      if (composer) composer.render();
      else renderer.render(scene, camera);
      t = now;
      apply();
      dirty = true;
      opts.progress?.(0.78 + 0.2 * ((tour.indexOf(at) + 1) / tour.length));
      await breath();
    }
    live = true;
  });

  return {
    ready,
    set(v) {
      if (v === t) return;
      t = v;
      apply();
      dirty = true;
    },
    intro(k) {
      introK = k;
      apply();
      dirty = true;
    },
    pointer(x, y) {
      ptr.tx = x;
      ptr.ty = y;
    },
    active(v) {
      on = v;
      if (v) dirty = true;
    },
    resize,
    still(o) {
      free = o;
      t = o.t;
      apply();
      if (o.clay) {
        scene.overrideMaterial = std({ color: 0xf2f5f8, roughness: 0.9 });
        dome.visible = ground.visible = false;
        scene.background = new THREE.Color(0xe8f3fc);
      }
      dirty = true;
    },
    dispose() {
      dead = true;
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        m.geometry?.dispose?.();
        const mm = m.material as THREE.Material | THREE.Material[] | undefined;
        (Array.isArray(mm) ? mm : mm ? [mm] : []).forEach((x) => x.dispose());
      });
      env.dispose();
      composer?.dispose();
      renderer.dispose();
    },
  };
}
