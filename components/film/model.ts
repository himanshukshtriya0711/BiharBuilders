import * as THREE from "three";

/** Clamp-remap t from [a,b] to [0,1]. */
export const seg = (t: number, a: number, b: number) =>
  Math.min(1, Math.max(0, (t - a) / (b - a)));
export const smooth = (k: number) => k * k * (3 - 2 * k);
export const out3 = (k: number) => 1 - Math.pow(1 - k, 3);
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

/**
 * One building element. Every element knows when on the film timeline it is
 * installed (a → b) and, for temporary works, when it is removed (c → d).
 */
export type Part = {
  p: [number, number, number]; // centre x, base y, centre z
  s: [number, number, number];
  a: number;
  b: number;
  c?: number;
  d?: number;
  grow?: "y" | "x" | "all" | "none";
  from?: [number, number, number]; // offset it travels in from
};

const box = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
const M = new THREE.Matrix4();
const Q = new THREE.Quaternion();
const P = new THREE.Vector3();
const S = new THREE.Vector3();

/** Instanced boxes driven directly by film progress, so scrubbing back un-builds them. */
export class Batch {
  mesh: THREE.InstancedMesh;
  private last = -1;
  private lo: number;
  private hi: number;

  constructor(
    private parts: Part[],
    material: THREE.Material,
    opts: { cast?: boolean; receive?: boolean; order?: number } = {},
  ) {
    this.mesh = new THREE.InstancedMesh(box, material, parts.length);
    this.mesh.castShadow = opts.cast ?? true;
    this.mesh.receiveShadow = opts.receive ?? true;
    this.mesh.frustumCulled = false;
    if (opts.order) this.mesh.renderOrder = opts.order;
    this.lo = Math.min(...parts.map((x) => x.a));
    this.hi = Math.max(...parts.map((x) => x.d ?? x.b));
  }

  update(t: number) {
    const c = Math.min(this.hi, Math.max(this.lo, t));
    if (c === this.last) return;
    this.last = c;
    this.mesh.visible = t > this.lo;
    this.parts.forEach((e, i) => {
      let k = out3(seg(t, e.a, e.b));
      if (e.c !== undefined) k *= 1 - smooth(seg(t, e.c, e.d!));
      P.set(...e.p);
      S.set(...e.s);
      if (k <= 0.0001) S.setScalar(0);
      else {
        const g = e.grow ?? "y";
        if (g === "y") S.y *= k;
        else if (g === "all") S.multiplyScalar(k);
        else if (g === "x") {
          P.x += (-e.s[0] / 2) * (1 - k);
          S.x *= k;
        }
        if (e.from) {
          P.x += e.from[0] * (1 - k);
          P.y += e.from[1] * (1 - k);
          P.z += e.from[2] * (1 - k);
        }
      }
      M.compose(P, Q, S);
      this.mesh.setMatrixAt(i, M);
    });
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}

/* ------------------------------------------------------------------ */
/* The building. Metres. Front elevation faces +Z.                     */
/* ------------------------------------------------------------------ */

export const LEVEL = [0.5, 5.1, 8.8, 12.5, 16.0];
const TH = 0.42;
type Plate = [number, number, number, number]; // x0 x1 z0 z1
export const PLATES: Plate[] = [
  [-15, 15, -9, 9.4],
  [-15.6, 15.6, -9, 10.2],
  [-15, 15, -9, 9],
  [-15, 8.6, -9, 8.4],
  [-11, 8.6, -9, 7.6],
];
const CORE = { x0: 9.3, x1: 13.6, z0: -6, z1: 3, top: 18 };
export const DOOR = { half: 2.8, y0: 0.5, y1: 4.1, z: 5.8 };

const colX = [-13.4, -8.6, -3.7, 3.7, 8.2, 13.4];
const colZ = [-7.8, -0.4, 7];

const T = {
  footing: 0.225,
  raft: 0.26,
  floor: (i: number) => 0.3 + i * 0.05,
};

const plateBox = (pl: Plate, top: number, th: number) => ({
  p: [(pl[0] + pl[1]) / 2, top - th, (pl[2] + pl[3]) / 2] as [number, number, number],
  s: [pl[1] - pl[0], th, pl[3] - pl[2]] as [number, number, number],
});

const under = (x: number, z: number, pl: Plate) =>
  x > pl[0] && x < pl[1] && z > pl[2] && z < pl[3];

export function buildParts() {
  const concrete: Part[] = [];
  const slabs: Part[] = [];
  const steel: Part[] = [];
  const props: Part[] = [];
  const scaffold: Part[] = [];
  const planks: Part[] = [];
  const solid: Part[] = [];
  const glass: Part[] = [];
  const frames: Part[] = [];
  const fins: Part[] = [];
  const oak: Part[] = [];
  const glow: Part[] = [];
  const strips: Part[] = [];
  const paving: Part[] = [];
  const lawn: Part[] = [];
  const kerb: Part[] = [];
  const hedge: Part[] = [];

  // Foundation: pads, ground beams, raft
  colX.forEach((x, i) =>
    colZ.forEach((z, j) => {
      const a = T.footing + (i * 3 + j) * 0.0012;
      concrete.push({ p: [x, 0, z], s: [2.1, 0.3, 2.1], a, b: a + 0.018 });
    }),
  );
  colZ.forEach((z, j) =>
    concrete.push({ p: [0, 0, z], s: [27.5, 0.34, 0.7], a: 0.245 + j * 0.004, b: 0.262 + j * 0.004, grow: "x" }),
  );
  slabs.push({ ...plateBox(PLATES[0], LEVEL[0], 0.5), a: T.raft, b: 0.298, grow: "x" });

  // Columns, rebar, slabs and formwork props, floor by floor
  for (let f = 0; f < 4; f++) {
    const t = T.floor(f);
    const y0 = LEVEL[f];
    const y1 = LEVEL[f + 1] - TH;
    const pl = PLATES[f + 1];
    colX.forEach((x, i) =>
      colZ.forEach((z, j) => {
        if (!under(x, z, pl)) return;
        const a = t + (i + j) * 0.0016;
        concrete.push({ p: [x, y0, z], s: [0.5, y1 - y0, 0.5], a, b: a + 0.022 });
        for (const dx of [-0.16, 0.16])
          for (const dz of [-0.16, 0.16])
            steel.push({
              p: [x + dx, y0, z + dz], s: [0.05, y1 - y0 + 1.5, 0.05],
              a: a - 0.012, b: a + 0.006, c: t + 0.05, d: t + 0.068,
            });
      }),
    );
    slabs.push({ ...plateBox(pl, LEVEL[f + 1], TH), a: t + 0.024, b: t + 0.05, grow: "x" });
    for (let x = pl[0] + 1.4; x < pl[1] - 1; x += 2.4)
      for (const z of [pl[3] - 1.1, pl[3] - 3.6])
        props.push({
          p: [x, y0, z], s: [0.09, y1 - y0, 0.09],
          a: t + 0.018, b: t + 0.03, c: t + 0.075, d: t + 0.1,
        });
  }

  // Lift and stair core
  concrete.push({
    p: [(CORE.x0 + CORE.x1) / 2, 0.5, (CORE.z0 + CORE.z1) / 2],
    s: [CORE.x1 - CORE.x0, CORE.top - 0.5, CORE.z1 - CORE.z0],
    a: 0.285, b: 0.49,
  });

  // Scaffold on the left half of the front and the left return
  const sc = (x: number, z: number, f: number) => {
    const t = T.floor(f) + 0.012;
    scaffold.push({ p: [x, LEVEL[f] - (f ? 0 : 0.5), z], s: [0.08, 3.9, 0.08], a: t, b: t + 0.02, c: 0.575 - f * 0.008, d: 0.6 - f * 0.008 });
  };
  for (let f = 0; f < 3; f++) {
    for (let x = -16.6; x <= -3.8; x += 2.13) { sc(x, 11.4, f); sc(x, 12.6, f); }
    for (let z = -8; z <= 9.4; z += 2.4) { sc(-16.6, z, f); sc(-17.7, z, f); }
    const t = T.floor(f) + 0.03;
    const out = { c: 0.565 - f * 0.008, d: 0.588 - f * 0.008 };
    for (const dy of [1.8, 3.7]) {
      const y = LEVEL[f] + dy - 0.5;
      scaffold.push({ p: [-10.2, y, 11.4], s: [12.9, 0.06, 0.06], a: t, b: t + 0.02, grow: "x", ...out });
      scaffold.push({ p: [-10.2, y + 0.9, 12.6], s: [12.9, 0.06, 0.06], a: t, b: t + 0.02, grow: "x", ...out });
      scaffold.push({ p: [-17.15, y, 1.6], s: [0.06, 0.06, 21], a: t, b: t + 0.02, grow: "all", ...out });
    }
    planks.push({ p: [-10.2, LEVEL[f] + 3.1, 12], s: [12.9, 0.07, 1.1], a: t, b: t + 0.02, grow: "x", ...out });
    planks.push({ p: [-17.15, LEVEL[f] + 3.1, 1.6], s: [1, 0.07, 20], a: t, b: t + 0.02, grow: "all", ...out });
  }

  // Solid walls: right return, back, parapets
  const wall = (p: Part["p"], s: Part["s"], a: number) => solid.push({ p, s, a, b: a + 0.03 });
  wall([14.6, 0.5, -1.5], [0.35, 4.2, 15], 0.5);
  wall([14.6, 5.1, -1.2], [0.35, 3.3, 15.6], 0.51);
  wall([0, 0.5, -8.6], [29, 4.2, 0.35], 0.5);
  wall([0, 5.1, -8.6], [29, 3.3, 0.35], 0.505);
  wall([-3, 8.8, -8.6], [23, 3.3, 0.35], 0.515);
  wall([-1, 12.5, -8.6], [19, 3.1, 0.35], 0.52);
  wall([8.2, 8.8, -1], [0.35, 3.3, 15], 0.52);
  wall([8.2, 12.5, -1], [0.35, 3.1, 14.6], 0.525);
  wall([-1.2, 16, 7.3], [19.6, 0.45, 0.25], 0.53);
  wall([-10.9, 16, -0.7], [0.25, 0.45, 16.4], 0.53);
  // Entrance frame
  wall([-3.35, 0.5, 6.5], [0.9, 4.2, 2.6], 0.545);
  wall([3.35, 0.5, 6.5], [0.9, 4.2, 2.6], 0.545);
  wall([0, 4.1, 6.5], [6, 0.6, 2.6], 0.555);

  // Curtain walling, module by module from left to right
  const rowX = (f: number, x0: number, x1: number, z: number, a: number, skip?: [number, number]) => {
    const n = Math.round((x1 - x0) / 1.85);
    const w = (x1 - x0) / n;
    const y = LEVEL[f];
    const h = LEVEL[f + 1] - TH - y;
    for (let i = 0; i < n; i++) {
      const x = x0 + (i + 0.5) * w;
      if (skip && x > skip[0] && x < skip[1]) continue;
      const t = a + (i / n) * 0.05;
      glass.push({ p: [x, y, z], s: [w - 0.05, h, 0.05], a: t, b: t + 0.022, grow: "none", from: [0, 0, 5] });
      frames.push({ p: [x - w / 2, y, z], s: [0.07, h, 0.16], a: t - 0.008, b: t + 0.008 });
    }
    frames.push({ p: [x1, y, z], s: [0.07, h, 0.16], a: a + 0.05, b: a + 0.062 });
    if (!skip) {
      frames.push({ p: [(x0 + x1) / 2, y, z], s: [x1 - x0, 0.09, 0.18], a, b: a + 0.04, grow: "x" });
      frames.push({ p: [(x0 + x1) / 2, y + h - 0.09, z], s: [x1 - x0, 0.09, 0.18], a, b: a + 0.04, grow: "x" });
    }
  };
  const rowZ = (f: number, z0: number, z1: number, x: number, a: number) => {
    const n = Math.round((z1 - z0) / 1.85);
    const w = (z1 - z0) / n;
    const y = LEVEL[f];
    const h = LEVEL[f + 1] - TH - y;
    for (let i = 0; i < n; i++) {
      const z = z0 + (i + 0.5) * w;
      const t = a + (i / n) * 0.04;
      glass.push({ p: [x, y, z], s: [0.05, h, w - 0.05], a: t, b: t + 0.022, grow: "none", from: [-5, 0, 0] });
      frames.push({ p: [x, y, z - w / 2], s: [0.16, h, 0.07], a: t - 0.008, b: t + 0.008 });
    }
  };
  rowX(0, -14.2, 14.2, 5.8, 0.53, [-3.8, 3.8]);
  rowZ(0, -8.4, 5.8, -14.2, 0.53);
  rowX(1, -14.4, 14.4, 7.9, 0.545);
  rowZ(1, -8.4, 7.9, -14.4, 0.545);
  rowX(2, -13.6, 8, 6.2, 0.56);
  rowZ(2, -8.4, 6.2, -13.6, 0.56);
  rowX(3, -9.8, 8, 5.6, 0.575);
  rowZ(3, -8.4, 5.6, -9.8, 0.575);

  // Vertical fins across level one: the building's signature
  for (let i = 0; i <= 50; i++) {
    const x = -14.75 + i * 0.59;
    const t = 0.585 + (i / 50) * 0.06;
    fins.push({ p: [x, 5.1, 8.65], s: [0.07, 3.28, 0.55], a: t, b: t + 0.02, from: [0, 3, 1.5] });
  }
  for (let i = 0; i <= 26; i++) {
    const z = -8.3 + i * 0.63;
    const t = 0.575 + (i / 26) * 0.03;
    fins.push({ p: [-14.85, 5.1, z], s: [0.55, 3.28, 0.07], a: t, b: t + 0.02, from: [-1.5, 3, 0] });
  }
  // Balustrades
  const rail = (p: Part["p"], s: Part["s"], a: number) => glass.push({ p, s, a, b: a + 0.025 });
  rail([-3, 8.8, 8.75], [23.6, 1.05, 0.04], 0.62);
  rail([11.8, 8.8, 8.75], [6, 1.05, 0.04], 0.625);
  rail([14.8, 8.8, 0], [0.04, 1.05, 17.4], 0.625);
  rail([-3.2, 12.5, 8.15], [23.4, 1.05, 0.04], 0.63);
  rail([-14.8, 12.5, 0], [0.04, 1.05, 16.4], 0.63);

  // Interior fit-out seen through the glass
  const back = [1.4, 2.6, 1.6, 1.2];
  const span: [number, number][] = [[-14, 14], [-14.2, 14.2], [-13.4, 7.9], [-9.6, 7.9]];
  for (let f = 0; f < 4; f++) {
    const y = LEVEL[f];
    const h = LEVEL[f + 1] - TH - y;
    const [x0, x1] = span[f];
    const bays = Math.round((x1 - x0) / 4.7);
    for (let i = 0; i < bays; i++) {
      const w = (x1 - x0) / bays;
      const x = x0 + (i + 0.5) * w;
      if (f === 0 && Math.abs(x) < 3.4) continue;
      const tgt = (i * 7 + f * 3) % 5 === 1 ? oak : glow;
      tgt.push({ p: [x, y, back[f]], s: [w, h, 0.1], a: 0.505, b: 0.53 });
      if (i) oak.push({ p: [x - w / 2, y, back[f] + 1.4], s: [0.14, h, 2.8], a: 0.505, b: 0.53 });
      strips.push({ p: [x, y + h - 0.07, back[f] + 2], s: [w * 0.72, 0.05, 0.12], a: 0.52, b: 0.54 });
      // furniture blocks
      if ((i + f) % 2 === 0)
        oak.push({ p: [x, y, back[f] + 1.8], s: [w * 0.42, 0.78, 0.8], a: 0.53, b: 0.55 });
    }
  }
  // Warm line of light under the canopy and the roof
  strips.push({ p: [0, 4.6, 9.7], s: [29, 0.05, 0.08], a: 0.6, b: 0.62 });
  strips.push({ p: [-3.2, 12.0, 7.9], s: [22.6, 0.05, 0.07], a: 0.6, b: 0.62 });
  strips.push({ p: [-1.2, 15.5, 7.2], s: [19, 0.05, 0.07], a: 0.6, b: 0.62 });

  // Site works
  paving.push({ p: [0, 0, 22], s: [9, 0.07, 25], a: 0.625, b: 0.665, grow: "all" });
  paving.push({ p: [0, 0, 12], s: [37, 0.06, 5.2], a: 0.62, b: 0.655, grow: "x" });
  for (let i = 0; i < 3; i++)
    slabs.push({ p: [0, 0, 9.9 + (2 - i) * 0.42], s: [9, 0.17 * (i + 1), 0.95], a: 0.6 + i * 0.006, b: 0.62 + i * 0.006 });
  for (const s of [-1, 1]) {
    lawn.push({ p: [s * 12.2, 0, 24.4], s: [14.6, 0.16, 19], a: 0.63, b: 0.67, grow: "all" });
    kerb.push({ p: [s * 4.75, 0, 24.4], s: [0.5, 0.5, 19], a: 0.625, b: 0.66 });
    hedge.push({ p: [s * 5.5, 0, 24.4], s: [0.9, 0.72, 18.4], a: 0.645, b: 0.68 });
    for (let i = 0; i < 6; i++)
      strips.push({ p: [s * 4.48, 0.34, 16.4 + i * 3.2], s: [0.04, 0.05, 1.6], a: 0.66, b: 0.67 });
  }
  return { concrete, slabs, steel, props, scaffold, planks, solid, glass, frames, fins, oak, glow, strips, paving, lawn, kerb, hedge };
}

/* ------------------------------------------------------------------ */
/* Drawing: the same building as line work                             */
/* ------------------------------------------------------------------ */

const pushBox = (o: number[], x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) => {
  const c = [
    [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1],
    [x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1],
  ];
  for (const [a, b] of [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]])
    o.push(...c[a], ...c[b]);
};

export function drawingLines() {
  const massing: number[] = [];
  const detail: number[] = [];
  const dims: number[] = [];
  PLATES.forEach((p, i) => pushBox(massing, p[0], p[1], LEVEL[i] - (i ? TH : 0.5), LEVEL[i], p[2], p[3]));
  pushBox(massing, CORE.x0, CORE.x1, 0.5, CORE.top, CORE.z0, CORE.z1);
  const bodies: [number, number, number, number][] = [[-14.2, 14.2, -8.4, 5.8], [-14.4, 14.4, -8.4, 7.9], [-13.6, 8, -8.4, 6.2], [-9.8, 8, -8.4, 5.6]];
  bodies.forEach(([x0, x1, z0, z1], f) => {
    const y0 = LEVEL[f];
    const y1 = LEVEL[f + 1] - TH;
    pushBox(massing, x0, x1, y0, y1, z0, z1);
    const n = Math.round((x1 - x0) / 1.85);
    for (let i = 1; i < n; i++) {
      const x = x0 + (i * (x1 - x0)) / n;
      detail.push(x, y0, z1, x, y1, z1);
    }
    const m = Math.round((z1 - z0) / 1.85);
    for (let i = 1; i < m; i++) {
      const z = z0 + (i * (z1 - z0)) / m;
      detail.push(x0, y0, z, x0, y1, z);
    }
  });
  colX.forEach((x) => {
    detail.push(x, 0.5, 7, x, LEVEL[1] - TH, 7);
    detail.push(x, 0.04, -12, x, 0.04, 13.5); // setting-out grid
  });
  colZ.forEach((z) => detail.push(-18.5, 0.04, z, 18.5, 0.04, z));
  pushBox(detail, -2.8, 2.8, 0.5, 4.1, 5.8, 7.8);
  // Dimension strings: overall width, overall height
  const z = 15;
  dims.push(-15, 0.05, z, 15, 0.05, z);
  for (const x of [-15, 15]) dims.push(x, 0.05, 10.5, x, 0.05, z + 0.8, x - 0.4, 0.05, z - 0.4, x + 0.4, 0.05, z + 0.4);
  const X = -17.4;
  dims.push(X, 0, 7, X, 16, 7);
  for (const y of [0, 5.1, 8.8, 12.5, 16]) dims.push(X - 0.5, y, 7, X + 0.5, y, 7);
  return { massing, detail, dims };
}
