// Old flat ("Alte Wohnung"), rebuilt from the hand-drawn sketch (all measures in cm on the sketch).
// Sketch coords: ox → right, oy → down; origin = inner corner of the entrance wall ("120") and the
// hallway's west wall ("225"). It is attached west of the stairwell on the same floor, the entrance
// opening onto the landing: world x = X0 − oy, world z = Z0 + ox (a pure rotation, no mirroring).
// Self-contained on purpose (plan.ts imports this file).
export type P2 = [number, number];
type AABB = [number, number, number, number];

export const X0 = -2.85, Z0 = 3.0;
export const toW = ([ox, oy]: P2): P2 => [X0 - oy, Z0 + ox];
export const dirW = ([dx, dy]: P2): P2 => [-dy, dx];
const add = (a: P2, b: P2, k = 1): P2 => [a[0] + b[0] * k, a[1] + b[1] * k];

// The long window wall is one straight line (405 + 590). Its direction was solved from the closed
// loop 120/301/80/114/232/653/275/590/258/225 and cross-checked with 460/50/405/250/220 (≈ ±10 cm).
const T: P2 = [0.613, 0.79]; // along the slanted wall, downwards
const N: P2 = [0.79, -0.613]; // its inward normal (also the direction of the 250/258 walls)
const neg = (v: P2): P2 => [-v[0], -v[1]];

const E: P2 = [1.57, 8.4]; // slant ↔ 275 wall
const S = add(E, T, -5.9); // slant ↔ 258 wall
const Q: P2 = [0, 2.157]; // 258 ↔ 225 wall
const BE: P2 = [-0.15, 2.084]; // bedroom: east wall ↔ 250 wall
const B = add(BE, N, -2.5); // 250 ↔ slant
const C = add(B, T, -4.05); // slant ↔ 50 cm chamfer
const D: P2 = [-4.75, 0]; // chamfer ↔ 460 wall

export const BED_POLY: P2[] = [[-0.15, 0], BE, B, C, D];
export const MAIN_POLY: P2[] = [[0, 0], [1.2, 0], [1.2, 3.01], [2, 3.01], [2, 1.87], [4.32, 1.87], [4.32, 8.4], E, S, Q];
// outer outline of the whole flat (interior side), used for slab, roof and "is the player in here"
export const OUTLINE: P2[] = [[1.2, 0], [1.2, 3.01], [2, 3.01], [2, 1.87], [4.32, 1.87], [4.32, 8.4], E, C, D];

/** Wall faces along polygon edges. kind: ext = facade (brick outside), int = half of a partition,
 *  mass = lining against the neighbouring building, none = an existing wall/mass is already there. */
export type Opening = { a: number; b: number; y1: number; y2: number; door?: boolean };
export type Edge = { p: P2; q: P2; kind: 'ext' | 'int' | 'mass' | 'none'; open?: Opening[]; purple?: boolean };
const edges = (poly: P2[], spec: Omit<Edge, 'p' | 'q'>[]): Edge[] => poly.map((p, i) => ({ p, q: poly[(i + 1) % poly.length], ...spec[i] }));
const DOOR_H = 2.05;
export const EDGES: Edge[] = [
  ...edges(BED_POLY, [
    { kind: 'int', open: [{ a: 0.9, b: 1.75, y1: 0, y2: DOOR_H, door: true }] },
    { kind: 'int' },
    { kind: 'ext', open: [{ a: 0.9, b: 2.15, y1: 1.1, y2: 2.25 }] }, // sill above the headboard
    { kind: 'ext' },
    { kind: 'mass' },
  ]),
  ...edges(MAIN_POLY, [
    { kind: 'none' }, { kind: 'none' }, { kind: 'none' }, { kind: 'none' }, { kind: 'none' },
    { kind: 'ext', open: [{ a: 4.34, b: 5.66, y1: 0.9, y2: 2.25 }] },
    { kind: 'ext', purple: true },
    { kind: 'ext', open: [{ a: 2.9, b: 4.78, y1: 0.9, y2: 2.25 }] },
    { kind: 'int' },
    { kind: 'int', open: [{ a: 0.407, b: 1.257, y1: 0, y2: DOOR_H, door: true }] },
  ]),
];
export const THICK = { ext: 0.25, int: 0.075, mass: 0.25, none: 0 };

const area = (poly: P2[]) => Math.abs(poly.reduce((s, [x1, y1], i) => { const [x2, y2] = poly[(i + 1) % poly.length]; return s + x1 * y2 - x2 * y1; }, 0) / 2);
const HALL: P2[] = [[0, 0], [1.2, 0], [1.2, 3.01], [0, 3.01]];
export const AREAS = { bed: area(BED_POLY), main: area(MAIN_POLY) - area([[0, 0], [1.2, 0], [1.2, 2.157], [0, 2.157]]), hall: area([[0, 0], [1.2, 0], [1.2, 2.157], [0, 2.157]]) };
export const fmt = (a: number) => `${a.toFixed(2).replace('.', ',')} m²`;

/** Outward normal (world) for an edge of a polygon given in sketch coords. */
const signed = (poly: P2[]) => poly.reduce((s, [x1, y1], i) => { const [x2, y2] = poly[(i + 1) % poly.length]; return s + x1 * y2 - x2 * y1; }, 0);
export function edgeFrame(e: Edge) {
  const [px, pz] = toW(e.p), [qx, qz] = toW(e.q), L = Math.hypot(qx - px, qz - pz);
  const d: P2 = [(qx - px) / L, (qz - pz) / L];
  const poly = BED_POLY.includes(e.p) && BED_POLY.includes(e.q) ? BED_POLY : MAIN_POLY;
  const wpoly = poly.map(toW);
  const out: P2 = signed(wpoly) > 0 ? [d[1], -d[0]] : [-d[1], d[0]];
  return { p: [px, pz] as P2, d, out, L };
}

export function offsetPoly(poly: P2[], t: number): P2[] {
  const wp = poly.map(toW), n = wp.length, sgn = signed(wp) > 0 ? 1 : -1;
  const lines = wp.map((p, i) => {
    const q = wp[(i + 1) % n], L = Math.hypot(q[0] - p[0], q[1] - p[1]), d: P2 = [(q[0] - p[0]) / L, (q[1] - p[1]) / L];
    const o: P2 = sgn > 0 ? [d[1], -d[0]] : [-d[1], d[0]];
    return { p: add(p, o, t), d };
  });
  return lines.map((l, i) => {
    const k = lines[(i + n - 1) % n], den = k.d[0] * l.d[1] - k.d[1] * l.d[0];
    if (Math.abs(den) < 1e-6) return l.p;
    const s = ((l.p[0] - k.p[0]) * l.d[1] - (l.p[1] - k.p[1]) * l.d[0]) / den;
    return add(k.p, k.d, s);
  });
}

export function inPoly(poly: P2[], x: number, z: number) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, zi] = poly[i], [xj, zj] = poly[j];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}
export const OUTER_W = offsetPoly(OUTLINE, 0.25);
export const inOld = (x: number, z: number) => inPoly(OUTER_W, x, z);

// ---- furniture placement ----------------------------------------------------------------
// Each piece is the same component as in the new flat; `foot` is its footprint there, `back` the
// direction its back faces there. `at` / `backTo` say where it goes here (sketch coords), from the photos.
export type Piece = { id: string; foot: AABB; back: P2; at: P2; backTo: P2 };
export const PIECES: Piece[] = [
  // bedroom: bed head against the window wall, long side along the 250 wall (photos 8/9)
  { id: 'bed', foot: [5.99, 7.46, 4.49, 6.73], back: [0, 1], at: add(add(B, T, -0.755), N, 1.13), backTo: neg(N) },
  { id: 'nightstand', foot: [5.9, 6.3, 6.31, 6.72], back: [0, 1], at: add(add(B, T, -1.72), N, 0.21), backTo: neg(N) },
  { id: 'racks', foot: [6.37, 8.3, 3.7, 4.1], back: [0, -1], at: add(add(B, T, -3.06), N, 0.2), backTo: neg(N) },
  // black wardrobe + dresser along the 460 wall, door to the right (photo 3)
  { id: 'wardrobe', foot: [6.3, 8.1, 6.3, 6.74], back: [0, 1], at: [-1.07, 0.22], backTo: [0, -1] },
  { id: 'dresser', foot: [4.42, 4.91, 3.705, 4.48], back: [-1, 0], at: [-2.39, 0.245], backTo: [0, -1] },
  { id: 'mirror', foot: [7.95, 8.3, 5.53, 6.03], back: [1, 0], at: [-3.1, 0.175], backTo: [0, -1] },
  // living: spot lamp, sideboard under the long window, desk next to it (photos 1/7)
  { id: 'spot', foot: [-0.15, 0.15, -0.15, 0.15], back: [0, 1], at: add(add(S, T, 0.75), N, 0.22), backTo: neg(N) },
  { id: 'sideboard', foot: [3.2, 5.02, 3.18, 3.58], back: [0, 1], at: add(add(S, T, 2.06), N, 0.21), backTo: neg(N) },
  { id: 'desk', foot: [4.5, 6.1, 0.03, 0.83], back: [0, -1], at: add(add(S, T, 3.9), N, 0.43), backTo: neg(N) },
  { id: 'gamingChair', foot: [-0.33, 0.33, -0.33, 0.33], back: [0, -1], at: add(add(S, T, 3.9), N, 1.15), backTo: N },
  // dining table + chandelier in front of the purple wall with the wall board, window on the left (photos 2/10)
  { id: 'dining', foot: [1.64, 3.44, 0.02, 1.62], back: [0, -1], at: [2.55, 7.6], backTo: [0, 1] },
  { id: 'wallboard', foot: [3.15, 5.0, 3.4, 3.6], back: [0, 1], at: [2.55, 8.3], backTo: [0, 1] },
  { id: 'armchair', foot: [-0.42, 0.42, -0.43, 0.43], back: [0, -1], at: [3.89, 6.9], backTo: [1, 0] },
  // kitchen run on the east wall, IVAR + uplighter right after it (photo 6)
  { id: 'kitchen', foot: [0, 0.63, 0, 2.72], back: [-1, 0], at: [4.005, 3.23], backTo: [1, 0] },
  { id: 'ivar', foot: [0.66, 1.55, 0.02, 0.32], back: [0, -1], at: [4.15, 5.2], backTo: [1, 0] },
  { id: 'uplighter', foot: [-0.15, 0.15, -0.15, 0.15], back: [0, 1], at: [4.1, 5.85], backTo: [1, 0] },
  // tree bookshelf against the purple wall stub, kitchen behind it (photo 5)
  { id: 'tree', foot: [-0.2, 0.2, -0.11, 0.11], back: [0, -1], at: [1.6, 3.13], backTo: [0, -1] },
  // étagère with the clock in the kitchen nook corner by the light switches (photo 4)
  { id: 'etagere', foot: [6.06, 6.6, 3.2, 3.58], back: [0, 1], at: [2.33, 2.06], backTo: [0, -1] },
];

const ang = (v: P2) => Math.atan2(-v[1], v[0]);
export function placeOf(p: Piece) {
  const from: P2 = [(p.foot[0] + p.foot[1]) / 2, (p.foot[2] + p.foot[3]) / 2];
  return { at: toW(p.at), rot: ang(dirW(p.backTo)) - ang(p.back), from };
}

/** AABBs covering a rotated footprint (split into ≤ 0.3 m cells so slanted pieces don't over-block). */
function footColliders(p: Piece): AABB[] {
  const { at, rot, from } = placeOf(p), c = Math.cos(rot), s = Math.sin(rot);
  const tf = (x: number, z: number): P2 => { const dx = x - from[0], dz = z - from[1]; return [at[0] + dx * c + dz * s, at[1] - dx * s + dz * c]; };
  const [x1, x2, z1, z2] = p.foot, nx = Math.max(1, Math.ceil((x2 - x1) / 0.3)), nz = Math.max(1, Math.ceil((z2 - z1) / 0.3));
  const axis = Math.abs(Math.sin(2 * rot)) < 1e-3;
  const out: AABB[] = [];
  for (let i = 0; i < (axis ? 1 : nx); i++) for (let j = 0; j < (axis ? 1 : nz); j++) {
    const a = axis ? x1 : x1 + (x2 - x1) * i / nx, b = axis ? x2 : x1 + (x2 - x1) * (i + 1) / nx;
    const e = axis ? z1 : z1 + (z2 - z1) * j / nz, f = axis ? z2 : z1 + (z2 - z1) * (j + 1) / nz;
    const ps = [tf(a, e), tf(b, e), tf(a, f), tf(b, f)];
    const sh = axis ? 0 : 0.04; // shrink the cell AABBs a little: they overlap the true shape at the corners
    out.push([Math.min(...ps.map((q) => q[0])) + sh, Math.max(...ps.map((q) => q[0])) - sh, Math.min(...ps.map((q) => q[1])) + sh, Math.max(...ps.map((q) => q[1])) - sh]);
  }
  return out;
}

function wallColliders(e: Edge): AABB[] {
  const t = THICK[e.kind];
  if (!t) return [];
  const { p, d, out, L } = edgeFrame(e), ext = e.kind === 'ext' ? t : 0;
  const solid: [number, number][] = [];
  let s = -ext;
  for (const o of [...(e.open ?? [])].filter((o) => o.door).sort((a, b) => a.a - b.a)) { solid.push([s, o.a]); s = o.b; }
  solid.push([s, L + ext]);
  const res: AABB[] = [];
  for (const [a, b] of solid) for (let u = a; u < b - 1e-6; u += 0.25) {
    const v = Math.min(b, u + 0.25);
    const ps = [add(p, d, u), add(p, d, v)].flatMap((q) => [q, add(q, out, t)]);
    res.push([Math.min(...ps.map((q) => q[0])), Math.max(...ps.map((q) => q[0])), Math.min(...ps.map((q) => q[1])), Math.max(...ps.map((q) => q[1]))]);
  }
  return res;
}

export const OLD_COLLIDERS: AABB[] = [...EDGES.flatMap(wallColliders), ...PIECES.flatMap(footColliders)];

export const OLD_ROOMS = [
  { name: 'Alte Wohnung · Schlafzimmer', area: fmt(AREAS.bed), poly: BED_POLY.map(toW) },
  { name: 'Alte Wohnung · Flur', area: fmt(AREAS.hall), poly: [[0, 0], [1.2, 0], [1.2, 2.157], [0, 2.157]].map((p) => toW(p as P2)) },
  { name: 'Alte Wohnung · Wohnen / Küche', area: fmt(AREAS.main), poly: MAIN_POLY.map(toW) },
];

// doors (world): entrance in the stairwell wall, bedroom door in the 225 wall
export const OLD_ENTRANCE = { z1: Z0 + 0.15, z2: Z0 + 1.05, h: 2.1 };
export const OLD_BED_DOOR = { x1: X0 - 1.75, x2: X0 - 0.9, z1: Z0 - 0.15, z2: Z0, h: DOOR_H };
export const OLD_LAMPS: P2[] = ([[-2.3, 1.2], [0.6, 1.1], [0.9, 5.4], [3.1, 3.4]] as P2[]).map(toW);
export const OLD_PURPLE_STUB = { x: X0 - 3.01, z1: Z0 + 1.2, z2: Z0 + 2.0 }; // "80" face of the wall stub
export const OLD_HALL = HALL;
