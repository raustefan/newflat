import { OLD_COLLIDERS, OLD_ROOMS, OLD_ENTRANCE, inPoly } from './oldflat';
// TOP B-04-05, 4.OG — geometry in metres, measured from the 1:100 plan (≈87 px/m).
// Origin = inner north-west corner. +x = east, +z = south (plan "down"), +y = up.

export const H = 2.6; // clear ceiling height
export const FLOOR = 3.1; // storey height
export const W = 8.3; // interior east edge (facade inner face)
export const D = 6.74; // interior south edge

export type MatKey =
  | 'plaster' | 'ceiling' | 'ext' | 'brick' | 'tileWhite' | 'concrete' | 'stair';
export type Faces = MatKey | [MatKey, MatKey, MatKey, MatKey, MatKey, MatKey]; // +x −x +y −y +z −z
export type BoxDef = { p: [number, number, number, number, number, number]; m: Faces; cast?: boolean };
export type AABB = [number, number, number, number]; // x1 x2 z1 z2
type Opening = { a: number; b: number; y1: number; y2: number };

/** Straight wall (axis-aligned) with rectangular openings along its long axis. */
function wall(x1: number, x2: number, z1: number, z2: number, m: Faces, openings: Opening[] = [], y1 = -0.02, y2 = H): BoxDef[] {
  const alongX = x2 - x1 > z2 - z1;
  const [s, e] = alongX ? [x1, x2] : [z1, z2];
  const seg = (a: number, b: number, ya: number, yb: number): BoxDef =>
    alongX ? { p: [a, b, ya, yb, z1, z2], m } : { p: [x1, x2, ya, yb, a, b], m };
  const out: BoxDef[] = [];
  let c = s;
  for (const o of [...openings].sort((p, q) => p.a - q.a)) {
    if (o.a > c) out.push(seg(c, o.a, y1, y2));
    if (o.y1 > Math.max(y1, 0)) out.push(seg(o.a, o.b, y1, o.y1));
    if (o.y2 < y2) out.push(seg(o.a, o.b, o.y2, y2));
    c = o.b;
  }
  if (c < e) out.push(seg(c, e, y1, y2));
  return out;
}

export type Col = { a: number; b: number; sill: number; h: number };
/** Facade perpendicular to x, perforated by a grid of window columns × storeys. */
function facade(x1: number, x2: number, z1: number, z2: number, y1: number, y2: number, cols: Col[], floors: number[], m: Faces): BoxDef[] {
  const out: BoxDef[] = [];
  let c = z1;
  for (const col of cols) {
    if (col.a > c) out.push({ p: [x1, x2, y1, y2, c, col.a], m });
    let y = y1;
    for (const f of floors) {
      out.push({ p: [x1, x2, y, f + col.sill, col.a, col.b], m });
      y = f + col.sill + col.h;
    }
    if (y < y2) out.push({ p: [x1, x2, y, y2, col.a, col.b], m });
    c = col.b;
  }
  if (c < z2) out.push({ p: [x1, x2, y1, y2, c, z2], m });
  return out.filter((b) => b.p[1] > b.p[0] && b.p[3] > b.p[2] && b.p[5] > b.p[4]);
}

// ---- Openings -------------------------------------------------------------
export const ENTRANCE = { z1: 3.52, z2: 4.46, h: 2.1 };
export const BAD_DOOR = { x1: 1.83, x2: 2.68, z: 4.65, h: 2.05 };
export const ABST_DOOR = { z1: 3.78, z2: 4.55, x: 3.04, h: 2.05 };
export const ZIMMER_DOOR = { x1: 5.1, x2: 5.95, z: 3.65, h: 2.05 };
export const LOGGIA_OPEN = { z1: 0.45, z2: 3.25, h: 2.4 };
export const ZI_WINDOW = { z1: 4.32, z2: 5.44, h: 2.3, sill: 0.45 }; // h = head height
export const GLASS_X = 6.75; // living ↔ loggia glazing line
export const GLASS_POSTS = [0, 1.03, 1.87, 2.68, 3.6];
export const ZI_LOGGIA_WIN = { x1: 6.85, x2: 8.2, posts: [6.85, 7.525, 8.2] }; // fixed glazing bedroom → loggia
export const LOGGIA_DOOR = { z1: 1.87, z2: 2.68 };

export const FLOORS = [-4, -3, -2, -1, 0].map((f) => f * FLOOR); // 4. OG = top floor
export const GROUND_Y = -4 * FLOOR - 0.1;
const BRICK_FACE: Faces = ['brick', 'plaster', 'brick', 'brick', 'brick', 'brick'];

export const OWN_COLS: Col[] = [
  { a: -5.2, b: -4.0, sill: 0.0, h: 2.3 },
  { a: -2.4, b: -0.9, sill: 0.6, h: 1.7 },
  { a: LOGGIA_OPEN.z1, b: LOGGIA_OPEN.z2, sill: 0, h: LOGGIA_OPEN.h },
  { a: ZI_WINDOW.z1, b: ZI_WINDOW.z2, sill: ZI_WINDOW.sill, h: ZI_WINDOW.h - ZI_WINDOW.sill },
  { a: 7.9, b: 9.1, sill: 0, h: 2.3 },
  { a: 10.4, b: 13.2, sill: 0, h: 2.4 },
];
export const OPP_X = W + 0.25 + 5.5; // Haus C, 5.50 m across the gap
export const OPP_COLS: Col[] = Array.from({ length: 13 }, (_, i) => {
  const a = -14 + i * 2.75;
  return { a, b: a + (i % 3 === 1 ? 2.2 : 1.25), sill: i % 3 === 1 ? 0 : 0.55, h: i % 3 === 1 ? 2.35 : 1.8 };
});

// ---- Architecture -----------------------------------------------------------
export const BOXES: BoxDef[] = [
  // slabs
  { p: [-0.25, W, -0.3, -0.02, -0.25, D + 0.25], m: 'concrete' },
  { p: [-0.25, W, H, H + 0.3, -0.25, D + 0.25], m: 'ceiling' },
  // exterior / separating walls
  ...wall(-0.25, GLASS_X - 0.05, -0.25, 0, 'plaster'),
  ...wall(GLASS_X - 0.05, W, -0.25, 0.0, 'ext'),
  ...wall(-0.25, 0, 0, D, 'plaster', [{ a: ENTRANCE.z1, b: ENTRANCE.z2, y1: 0, y2: ENTRANCE.h }]),
  ...wall(-0.25, W, D, D + 0.25, 'plaster'),
  ...facade(W, W + 0.25, -7, 15, GROUND_Y, FLOOR + 0.7, OWN_COLS, FLOORS, BRICK_FACE),
  // opposite building (Haus C)
  // (does not cast shadows: keeps the morning sun reaching into the flat)
  ...facade(OPP_X, OPP_X + 0.4, -16, 22, GROUND_Y, FLOOR + 1.0, OPP_COLS, FLOORS, 'brick').map((b) => ({ ...b, cast: false })),
  // partitions
  ...wall(0, 2.99, 4.6, 4.7, 'plaster', [{ a: BAD_DOOR.x1, b: BAD_DOOR.x2, y1: 0, y2: BAD_DOOR.h }]),
  ...wall(2.99, 3.09, 3.6, D, 'plaster', [{ a: ABST_DOOR.z1, b: ABST_DOOR.z2, y1: 0, y2: ABST_DOOR.h }]),
  ...wall(2.99, GLASS_X - 0.05, 3.6, 3.7, 'plaster', [{ a: ZIMMER_DOOR.x1, b: ZIMMER_DOOR.x2, y1: 0, y2: ZIMMER_DOOR.h }]),
  ...wall(GLASS_X - 0.05, W, 3.48, 3.7, ['plaster', 'plaster', 'plaster', 'plaster', 'plaster', 'ext'], [{ a: ZI_LOGGIA_WIN.x1, b: ZI_LOGGIA_WIN.x2, y1: 0, y2: 2.4 }]),
  ...wall(4.33, 4.41, 3.7, D, 'plaster'),
  // L-shaped coat wall between kitchen and entrance (≈10 cm drywall)
  ...wall(0, 1.52, 2.72, 2.82, 'plaster'),
  ...wall(1.42, 1.52, 2.82, 3.43, 'plaster'),
  // lintel above the loggia glazing
  { p: [GLASS_X - 0.05, GLASS_X + 0.05, 2.45, H, 0, 3.48], m: 'plaster' },
  // bathroom installation wall (Vorwand) + shower wall tiles
  { p: [0, 2.99, 0, 1.15, 6.52, D], m: 'tileWhite' },
  { p: [0, 0.012, 0, 2.2, 5.6, 6.52], m: 'tileWhite' },
  { p: [0, 0.9, 1.15, 2.2, 6.728, D], m: 'tileWhite' },
  // rest of Haus B around the flat (so it reads as a building from outside) + roof
  { p: [-2.85, W, H + 0.3, H + 0.5, -7, 15], m: 'concrete', cast: false },
  { p: [-2.85, W, GROUND_Y, H + 0.3, -7, -0.25], m: 'brick', cast: false },
  { p: [-2.85, W, GROUND_Y, H + 0.3, D + 0.25, 15], m: 'brick', cast: false },
  { p: [-2.85, W, GROUND_Y, -0.3, -0.25, D + 0.25], m: 'brick', cast: false },
  { p: [-2.85, -0.25, -0.3, H + 0.3, -0.25, 1.35], m: 'brick', cast: false },
  { p: [-2.85, -0.25, -0.3, H + 0.3, 6.45, D + 0.25], m: 'brick', cast: false },
  { p: [OPP_X + 0.4, OPP_X + 14, GROUND_Y, FLOOR + 1.0, -16, 22], m: 'brick', cast: false },
  { p: [OPP_X + 0.4, OPP_X + 14, FLOOR + 1.0, FLOOR + 1.03, -16, 22], m: 'concrete', cast: false },
  // stairwell corridor outside the front door
  { p: [-2.6, -0.25, -0.3, 0.0, 1.6, 6.2], m: 'stair' },
  { p: [-2.6, -0.25, H, H + 0.3, 1.6, 6.2], m: 'ceiling' },
  { p: [-2.85, -2.6, 0, H, 1.6, OLD_ENTRANCE.z1], m: 'plaster' },
  { p: [-2.85, -2.6, OLD_ENTRANCE.h, H, OLD_ENTRANCE.z1, OLD_ENTRANCE.z2], m: 'plaster' },
  { p: [-2.85, -2.6, 0, H, OLD_ENTRANCE.z2, 6.2], m: 'plaster' },
  // old flat (west wing): building mass in the notch between hallway and kitchen ("301/80/114/232" walls)
  { p: [-4.72, -2.85, GROUND_Y, H + 0.3, 4.2, 7.57], m: ['brick', 'plaster', 'brick', 'brick', 'brick', 'plaster'], cast: false },
  { p: [-5.86, -4.72, GROUND_Y, H + 0.3, 4.2, 5.0], m: ['brick', 'plaster', 'brick', 'brick', 'plaster', 'plaster'], cast: false },
  { p: [-2.6, -0.25, 0, H, 1.35, 1.6], m: 'plaster' },
  { p: [-2.6, -0.25, 0, H, 6.2, 6.45], m: 'plaster' },
];

// ---- Collision ---------------------------------------------------------------
const wallColliders: AABB[] = BOXES.filter((b) => b.p[2] < 1.7 && b.p[3] > 0.2).map((b) => [b.p[0], b.p[1], b.p[4], b.p[5]]);

export const COLLIDERS: AABB[] = [
  ...wallColliders,
  [GLASS_X - 0.05, GLASS_X + 0.05, 0, LOGGIA_DOOR.z1], // fixed glazing
  [GLASS_X - 0.05, GLASS_X + 0.05, LOGGIA_DOOR.z2, 3.6],
  [W - 0.05, W + 0.3, ZI_WINDOW.z1, ZI_WINDOW.z2], // window (low sill + railing outside)
  [ZI_LOGGIA_WIN.x1, ZI_LOGGIA_WIN.x2, 3.54, 3.64], // fixed glazing bedroom ↔ loggia
  // furniture
  [0, 0.63, 0, 2.72], // kitchen run
  [1.2, 2.14, 0, 0.36], // IVAR pantry shelf (north wall, beyond the fridge door swing)
  [3.44, 3.72, 0.08, 0.36], // floor uplighter
  [2.14, 2.94, 0.02, 1.62], // dining table 80×160, turned 90°, against the north wall
  [1.64, 2.12, 0.58, 1.06], // dining chair west
  [2.96, 3.44, 0.58, 1.06], // dining chair east
  [5.67, 6.67, 0.03, 1.03], // armchair (north-east corner, turned)
  [4.45, 4.55, 1.8, 1.9], // dance pole
  [4.25, 4.75, 0, 0.55], // standing mirror (north wall, facing the pole)
  [2.95, 3.2, 3.2, 3.45], // spot floor lamp
  [6.08, 6.52, 3.34, 3.6], // tree bookshelf
  [3.18, 5.04, 3.15, 3.6], // sideboard 182×40
  [1.53, 1.93, 2.84, 3.4], // étagère
  [0, 1.42, 2.82, 3.15], // coats + shoe rack below
  [4.41, 5.9, 4.48, D], // bed 140×200, south-west corner, headboard on the south wall
  [5.88, 6.32, 6.3, D], // nightstand
  [6.7, 8.3, 5.88, D], // desk (south wall, south-east corner)
  [7.15, 7.85, 5.1, 5.8], // gaming chair
  [3.82, 4.33, 5.72, 6.5], // dresser (storage room, east wall)
  [6.37, 8.3, 3.7, 4.1], // bamboo clothes racks 190, leaning: 39 cm deep at the floor (north wall)
  [0, 0.92, 5.57, 5.63], // shower glass
  [1.3, 1.96, 6.05, D], // washbasin
  [2.36, 2.8, 5.95, D], // wc
  [0, 0.7, 4.94, 5.57], // washing machine (bathroom, next to the shower)
  [0.8, 1.69, 4.7, 5.02], // IVAR 179 (bathroom north wall)
  [3.9, 4.33, 3.73, 5.55], // black clothes rack 176×40 (storage room, east wall)
  [7.85, 8.25, 0.05, 0.45], // loggia planter
  ...OLD_COLLIDERS,
];

// ---- Rooms (for the HUD) ------------------------------------------------------
export const ROOMS: { name: string; area: string; r: AABB; poly?: [number, number][] }[] = [
  ...OLD_ROOMS.map((o) => ({ ...o, r: [-99, 99, -99, 99] as AABB })),
  { name: 'Treppenhaus', area: '', r: [-9, 0, -9, 9] },
  { name: 'Entrée', area: '3,90 m²', r: [0, 2.99, 3.43, 4.65] },
  { name: 'Bad', area: '5,25 m²', r: [0, 2.99, 4.65, D] },
  { name: 'Abstellraum', area: '3,39 m²', r: [3.04, 4.37, 3.65, D] },
  { name: 'Zimmer', area: '11,77 m²', r: [4.37, W, 3.65, D] },
  { name: 'Loggia', area: '5,14 m²', r: [GLASS_X, W + 0.3, 0, 3.6] },
  { name: 'Wohnen / Essen', area: '23,08 m²', r: [0, GLASS_X, 0, 3.65] },
];

export const roomAt = (x: number, z: number) =>
  ROOMS.find(({ r, poly }) => poly ? inPoly(poly, x, z) : x >= r[0] && x <= r[1] && z >= r[2] && z <= r[3]);

// plan.png pixel mapping (for the minimap)
export const PLAN_PX = { ox: 78, oy: 142, s: 87, w: 1372, h: 1058 };
