'use client';
import { useMemo, useState } from 'react';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { useMats, worldBox, type Mats } from '@/lib/materials';
import { Box, SwingDoor, SlideDoor, Mirror, type B6 } from './parts';
import {
  BOXES, H, W, D, GLASS_X, GLASS_POSTS, LOGGIA_DOOR, LOGGIA_OPEN, ZI_LOGGIA_WIN, ZI_WINDOW, ENTRANCE, BAD_DOOR, ABST_DOOR, ZIMMER_DOOR,
  OWN_COLS, OPP_COLS, OPP_X, FLOORS, FLOOR, GROUND_Y, roomAt, type BoxDef, type MatKey,
} from '@/lib/plan';

/** Many static boxes sharing one material → one draw call. */
function Merged({ boxes, m, cast = true }: { boxes: B6[]; m: THREE.Material; cast?: boolean }) {
  const geo = useMemo(() => (boxes.length ? mergeGeometries(boxes.map((b) => worldBox(...b).translate((b[0] + b[1]) / 2, (b[2] + b[3]) / 2, (b[4] + b[5]) / 2))) : null), [boxes]);
  if (!geo) return null;
  return <mesh geometry={geo} material={m} castShadow={cast} receiveShadow />;
}

const rand = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

/** Window pane + frame + (sometimes) a half-lowered external blind, set into a facade opening. */
function windowParts(xGlass: number, outward: 1 | -1, a: number, b: number, y1: number, y2: number, seed: number) {
  const f = 0.06, gx: B6 = [xGlass - 0.01, xGlass + 0.01, y1, y2, a, b];
  const frames: B6[] = [
    [xGlass - 0.035, xGlass + 0.035, y1, y1 + f, a, b], [xGlass - 0.035, xGlass + 0.035, y2 - f, y2, a, b],
    [xGlass - 0.035, xGlass + 0.035, y1, y2, a, a + f], [xGlass - 0.035, xGlass + 0.035, y1, y2, b - f, b],
  ];
  if (b - a > 1.6) frames.push([xGlass - 0.035, xGlass + 0.035, y1, y2, (a + b) / 2 - 0.03, (a + b) / 2 + 0.03]);
  const blinds: B6[] = [];
  const r = rand(seed);
  if (r < 0.45) {
    const drop = 0.15 + rand(seed + 9) * (y2 - y1 - 0.15);
    const x = xGlass + outward * 0.08;
    blinds.push([x - 0.015, x + 0.015, y2 - drop, y2, a + 0.02, b - 0.02]);
  }
  return { glass: gx, frames, blinds };
}

function Facades({ m }: { m: Mats }) {
  const parts = useMemo(() => {
    const glass: B6[] = [], frames: B6[] = [], blinds: B6[] = [], opp: B6[] = [], oppBlinds: B6[] = [];
    let seed = 1;
    for (const f of FLOORS) {
      for (const c of OWN_COLS) {
        const own = f === 0 && c.b > 0 && c.a < D;
        if (own) continue;
        const w = windowParts(W + 0.12, 1, c.a, c.b, f + c.sill, f + c.sill + c.h, seed++);
        glass.push(w.glass); frames.push(...w.frames); blinds.push(...w.blinds);
      }
      for (const c of OPP_COLS) {
        const w = windowParts(OPP_X + 0.14, -1, c.a, c.b, f + c.sill, f + c.sill + c.h, seed++ * 3);
        glass.push(w.glass); opp.push(...w.frames); oppBlinds.push(...w.blinds);
      }
    }
    // copings on both roofs
    frames.push([W - 0.02, W + 0.3, FLOOR + 0.7, FLOOR + 0.76, -7, 15]);
    opp.push([OPP_X - 0.04, OPP_X + 0.44, FLOOR + 1.0, FLOOR + 1.06, -16, 22]);
    return { glass, frames, blinds, opp, oppBlinds };
  }, []);
  return (
    <>
      <Merged boxes={parts.glass} m={m.darkGlass} cast={false} />
      <Merged boxes={parts.frames} m={m.anthracite} />
      <Merged boxes={parts.blinds} m={m.blind} />
      <Merged boxes={parts.opp} m={m.anthracite} cast={false} />
      <Merged boxes={parts.oppBlinds} m={m.blind} cast={false} />
      {/* courtyard below: paving + lawn strip */}
      <Box b={[-25, 45, GROUND_Y - 0.3, GROUND_Y, -40, 40]} m={m.concrete} />
      <mesh position={[(W + OPP_X) / 2 + 0.1, GROUND_Y + 0.011, 3]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[3, 50]} />
        <meshStandardMaterial color="#5f6f42" roughness={1} />
      </mesh>
    </>
  );
}

/** Skirting boards along every full-height wall face that borders a dry room. */
function Skirting({ m }: { m: Mats }) {
  const boxes = useMemo(() => {
    const out: B6[] = [];
    const dry = (x: number, z: number) => {
      const r = roomAt(x, z)?.name;
      return r === 'Wohnen / Essen' || r === 'Entrée' || r === 'Zimmer';
    };
    const t = 0.012, h = 0.06;
    for (const { p } of BOXES) {
      const [x1, x2, y1, y2, z1, z2] = p;
      if (y1 > 0 || y2 < 2 || x2 > W + 0.01 || x1 < -0.3 || z1 < -0.3 || z2 > D + 0.3) continue;
      if (x2 - x1 > z2 - z1) {
        const mx = (x1 + x2) / 2;
        if (dry(mx, z1 - 0.1)) out.push([x1, x2, 0, h, z1 - t, z1]);
        if (dry(mx, z2 + 0.1)) out.push([x1, x2, 0, h, z2, z2 + t]);
      } else {
        const mz = (z1 + z2) / 2;
        if (dry(x1 - 0.1, mz)) out.push([x1 - t, x1, 0, h, z1, z2]);
        if (dry(x2 + 0.1, mz)) out.push([x2, x2 + t, 0, h, z1, z2]);
      }
    }
    out.push([W - t, W, 0, h, 3.7, ZI_WINDOW.z1], [W - t, W, 0, h, ZI_WINDOW.z2, D]);
    return out;
  }, []);
  return <Merged boxes={boxes} m={m.oak} cast={false} />;
}

/** Door casing (architrave + jamb linings) around an opening in a wall. */
function Casing({ axis, c1, c2, a, b, h, m }: { axis: 'x' | 'z'; c1: number; c2: number; a: number; b: number; h: number; m: THREE.Material }) {
  const boxes = useMemo(() => {
    const w = 0.065, t = 0.012, out: B6[] = [];
    for (const [s1, s2] of [[c1 - t, c1], [c2, c2 + t]]) {
      const raw: [number, number, number, number][] = [[a - w, a, 0, h + w], [b, b + w, 0, h + w], [a - w, b + w, h, h + w]];
      for (const [p, q, y1, y2] of raw) out.push(axis === 'x' ? [p, q, y1, y2, s1, s2] : [s1, s2, y1, y2, p, q]);
    }
    const lin: [number, number, number, number][] = [[a, a + 0.01, 0, h], [b - 0.01, b, 0, h], [a, b, h - 0.01, h]];
    for (const [p, q, y1, y2] of lin) out.push(axis === 'x' ? [p, q, y1, y2, c1, c2] : [c1, c2, y1, y2, p, q]);
    return out;
  }, [axis, c1, c2, a, b, h]);
  return <Merged boxes={boxes} m={m} />;
}

function PocketLeaf({ axis, c, a, b, h, m }: { axis: 'x' | 'z'; c: number; a: number; b: number; h: number; m: Mats }) {
  const t = 0.02;
  const leaf: B6 = axis === 'x' ? [a, b, 0.008, h - 0.008, c - t, c + t] : [c - t, c + t, 0.008, h - 0.008, a, b];
  // recessed flush pulls near the leading edge (the edge at `b`)
  const pulls: B6[] = axis === 'x'
    ? [[b - 0.09, b - 0.05, 0.95, 1.13, c - t - 0.002, c - t + 0.004], [b - 0.09, b - 0.05, 0.95, 1.13, c + t - 0.004, c + t + 0.002]]
    : [[c - t - 0.002, c - t + 0.004, 0.95, 1.13, b - 0.09, b - 0.05], [c + t - 0.004, c + t + 0.002, 0.95, 1.13, b - 0.09, b - 0.05]];
  return (
    <>
      <Box b={leaf} m={m.oak} />
      {pulls.map((p, i) => <Box key={i} b={p} m={m.steel} cast={false} />)}
    </>
  );
}

function Lever({ x, y, z, side, m }: { x: number; y: number; z: number; side: 1 | -1; m: THREE.Material }) {
  // rose + L-shaped lever pointing towards −z (towards the hinge side is +z for our leaves)
  return (
    <group position={[x, y, z]}>
      <mesh rotation={[0, 0, Math.PI / 2]} material={m} castShadow><cylinderGeometry args={[0.026, 0.026, 0.01, 24]} /></mesh>
      <mesh position={[side * 0.03, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={m} castShadow><cylinderGeometry args={[0.009, 0.009, 0.06, 12]} /></mesh>
      <mesh position={[side * 0.058, 0, 0.06]} rotation={[Math.PI / 2, 0, 0]} material={m} castShadow><cylinderGeometry args={[0.009, 0.009, 0.13, 12]} /></mesh>
    </group>
  );
}

// frame split: warm larch inside, anthracite aluminium outside — like the sample flat
function GlazingFrame({ z1, z2, inner, outer }: { z1: number; z2: number; inner: THREE.Material; outer: THREE.Material }) {
  const x = GLASS_X;
  return (
    <>
      <Box b={[x - 0.05, x, 0, 0.06, z1, z2]} m={inner} />
      <Box b={[x, x + 0.05, 0, 0.06, z1, z2]} m={outer} />
      <Box b={[x - 0.05, x, 2.39, 2.45, z1, z2]} m={inner} />
      <Box b={[x, x + 0.05, 2.39, 2.45, z1, z2]} m={outer} />
    </>
  );
}

function LoggiaGlazing({ m }: { m: Mats }) {
  const x = GLASS_X;
  const panes: [number, number][] = [];
  for (let i = 0; i < GLASS_POSTS.length - 1; i++) {
    const a = GLASS_POSTS[i], b = GLASS_POSTS[i + 1];
    if (a === LOGGIA_DOOR.z1) continue;
    panes.push([a, b]);
  }
  const pw = 0.035;
  return (
    <>
      <GlazingFrame z1={0} z2={3.6} inner={m.oak} outer={m.anthracite} />
      {GLASS_POSTS.map((z, i) => {
        const a = Math.max(0, z - pw), b = Math.min(3.6, z + pw);
        return (
          <group key={i}>
            <Box b={[x - 0.05, x, 0.06, 2.39, a, b]} m={m.oak} />
            <Box b={[x, x + 0.05, 0.06, 2.39, a, b]} m={m.anthracite} />
          </group>
        );
      })}
      {panes.map(([a, b], i) => (
        <Box key={i} b={[x - 0.006, x + 0.006, 0.06, 2.39, a + pw, b - pw]} m={m.glass} cast={false} receive={false} />
      ))}
      {/* threshold */}
      <Box b={[x - 0.05, x + 0.05, -0.02, 0.012, LOGGIA_DOOR.z1, LOGGIA_DOOR.z2]} m={m.steel} />
      {/* door leaf: hinge at the south post, swings into the living room */}
      <SwingDoor label="Loggiatür" hinge={[x, LOGGIA_DOOR.z2 - pw]} angle0={Math.PI} sweep={Math.PI / 2 * 0.96} width={LOGGIA_DOOR.z2 - LOGGIA_DOOR.z1 - 2 * pw - 0.004} thick={0.08}>
        <GlassLeaf w={LOGGIA_DOOR.z2 - LOGGIA_DOOR.z1 - 2 * pw - 0.004} h={2.32} y0={0.065} m={m} />
      </SwingDoor>
    </>
  );
}

/** Fixed (non-opening) glazing between bedroom and loggia, same profile as the living-room front. */
function BedroomLoggiaGlazing({ m }: { m: Mats }) {
  const z = 3.59, pw = 0.035, { x1, x2, posts } = ZI_LOGGIA_WIN;
  return (
    <>
      {[[0, 0.06], [2.36, 2.4]].map(([y1, y2]) => (
        <group key={y1}>
          <Box b={[x1, x2, y1, y2, z, z + 0.05]} m={m.oak} />
          <Box b={[x1, x2, y1, y2, z - 0.05, z]} m={m.anthracite} />
        </group>
      ))}
      {posts.map((x) => {
        const a = Math.max(x1, x - pw), b = Math.min(x2, x + pw);
        return (
          <group key={x}>
            <Box b={[a, b, 0.06, 2.36, z, z + 0.05]} m={m.oak} />
            <Box b={[a, b, 0.06, 2.36, z - 0.05, z]} m={m.anthracite} />
          </group>
        );
      })}
      {posts.slice(1).map((b, i) => (
        <Box key={i} b={[posts[i] + pw, b - pw, 0.06, 2.36, z - 0.006, z + 0.006]} m={m.glass} cast={false} receive={false} />
      ))}
    </>
  );
}

/** Glazed sash in local coords: along +z from hinge, interior side = local +x. */
function GlassLeaf({ w, h, y0, m }: { w: number; h: number; y0: number; m: Mats }) {
  const p = 0.075, t = 0.04;
  return (
    <>
      {[[0, t, m.oak], [-t, 0, m.anthracite]].map(([a, b, mat], i) => (
        <group key={i}>
          <Box b={[a as number, b as number, y0, y0 + p, 0, w]} m={mat as THREE.Material} />
          <Box b={[a as number, b as number, y0 + h - p, y0 + h, 0, w]} m={mat as THREE.Material} />
          <Box b={[a as number, b as number, y0 + p, y0 + h - p, 0, p]} m={mat as THREE.Material} />
          <Box b={[a as number, b as number, y0 + p, y0 + h - p, w - p, w]} m={mat as THREE.Material} />
        </group>
      ))}
      <Box b={[-0.006, 0.006, y0 + p, y0 + h - p, p, w - p]} m={m.glass} cast={false} receive={false} />
      {/* window olive (handle) on the room side */}
      <group position={[t + 0.012, y0 + 1.05, w - 0.04]}>
        <mesh material={m.steel} castShadow><boxGeometry args={[0.02, 0.07, 0.035]} /></mesh>
        <mesh position={[0.022, -0.05, 0]} material={m.steel} castShadow><boxGeometry args={[0.016, 0.12, 0.018]} /></mesh>
      </group>
    </>
  );
}

function ZimmerWindow({ m }: { m: Mats }) {
  const { z1, z2, h } = ZI_WINDOW;
  const x = W + 0.12, f = 0.05;
  return (
    <>
      {/* plastered inner reveal */}
      <Box b={[W - 0.001, x - 0.035, 0, h, z1, z1 + 0.012]} m={m.plaster} />
      <Box b={[W - 0.001, x - 0.035, 0, h, z2 - 0.012, z2]} m={m.plaster} />
      <Box b={[W - 0.001, x - 0.035, h - 0.012, h, z1, z2]} m={m.plaster} />
      {/* fixed frame */}
      <Box b={[x - 0.035, x + 0.035, 0, f, z1, z2]} m={m.oak} />
      <Box b={[x - 0.035, x + 0.035, h - f, h, z1, z2]} m={m.oak} />
      <Box b={[x - 0.035, x + 0.035, f, h - f, z1, z1 + f]} m={m.oak} />
      <Box b={[x - 0.035, x + 0.035, f, h - f, z2 - f, z2]} m={m.oak} />
      <SwingDoor label="Fenster" hinge={[x - 0.01, z2 - f]} angle0={Math.PI} sweep={Math.PI / 2 * 0.92} width={z2 - z1 - 2 * f - 0.004} thick={0.08}>
        <GlassLeaf w={z2 - z1 - 2 * f - 0.004} h={h - 2 * f - 0.004} y0={f + 0.002} m={m} />
      </SwingDoor>
      {/* french balcony bars outside */}
      <Box b={[W + 0.27, W + 0.29, 0.93, 0.98, z1 + 0.02, z2 - 0.02]} m={m.anthracite} />
      <Box b={[W + 0.27, W + 0.29, 0.5, 0.53, z1 + 0.02, z2 - 0.02]} m={m.anthracite} />
      {/* window board-less floor window: steel threshold */}
      <Box b={[W - 0.001, x, -0.02, 0.008, z1, z2]} m={m.oak} />
    </>
  );
}

/** Loggia railing as a gate: press E to swing it open outwards (then F to fly out). */
function LoggiaRailing({ m }: { m: Mats }) {
  const L = LOGGIA_OPEN.z2 - LOGGIA_OPEN.z1 - 0.02;
  const boxes = useMemo(() => {
    const out: B6[] = [[-0.03, 0.03, 0.98, 1.02, 0, L], [-0.015, 0.015, 0.08, 0.11, 0, L], [-0.012, 0.012, 0.08, 1.0, 0, 0.03], [-0.012, 0.012, 0.08, 1.0, L - 0.03, L]];
    for (let z = 0.06; z < L - 0.03; z += 0.11) out.push([-0.006, 0.006, 0.11, 0.98, z, z + 0.04]);
    return out;
  }, [L]);
  return (
    <SwingDoor label="Geländer" hinge={[W + 0.13, LOGGIA_OPEN.z1 + 0.01]} angle0={0} sweep={Math.PI / 2 * 0.95} width={L} thick={0.06}>
      <Merged boxes={boxes} m={m.anthracite} />
    </SwingDoor>
  );
}

function FrontDoor({ m }: { m: Mats }) {
  const w = ENTRANCE.z2 - ENTRANCE.z1 - 0.03, h = ENTRANCE.h - 0.02, t = 0.035;
  return (
    <>
      <Casing axis="z" c1={-0.25} c2={0} a={ENTRANCE.z1} b={ENTRANCE.z2} h={ENTRANCE.h} m={m.white} />
      <SwingDoor label="Wohnungstür" hinge={[-0.09, ENTRANCE.z1 + 0.015]} angle0={0} sweep={Math.PI / 2 * 0.93} width={w} thick={0.07}>
        <Box b={[-t, t, 0.01, h, 0, w]} m={m.white} />
        <Lever x={t + 0.005} y={1.05} z={w - 0.08} side={1} m={m.steel} />
        <Lever x={-t - 0.005} y={1.05} z={w - 0.08} side={-1} m={m.steel} />
        <mesh position={[0, 1.5, w / 2]} rotation={[0, 0, Math.PI / 2]} material={m.chrome}><cylinderGeometry args={[0.012, 0.012, 2 * t + 0.01, 16]} /></mesh>
      </SwingDoor>
      {/* stairwell side: door mat */}
      <Box b={[-1.0, -0.3, 0, 0.012, ENTRANCE.z1 + 0.05, ENTRANCE.z2 - 0.05]} m={m.throw} />
    </>
  );
}

function InteriorDoors({ m }: { m: Mats }) {
  return (
    <>
      <Casing axis="x" c1={4.6} c2={4.7} a={BAD_DOOR.x1} b={BAD_DOOR.x2} h={BAD_DOOR.h} m={m.oak} />
      <SlideDoor label="Badtür" axis="x" c={BAD_DOOR.z} from={BAD_DOOR.x1} to={BAD_DOOR.x2} travel={-(BAD_DOOR.x2 - BAD_DOOR.x1) + 0.06}>
        <PocketLeaf axis="x" c={BAD_DOOR.z} a={BAD_DOOR.x1} b={BAD_DOOR.x2} h={BAD_DOOR.h} m={m} />
      </SlideDoor>
      <Casing axis="z" c1={2.99} c2={3.09} a={ABST_DOOR.z1} b={ABST_DOOR.z2} h={ABST_DOOR.h} m={m.oak} />
      <SlideDoor label="Abstellraum" axis="z" c={ABST_DOOR.x} from={ABST_DOOR.z1} to={ABST_DOOR.z2} travel={ABST_DOOR.z2 - ABST_DOOR.z1 - 0.06} open={false}>
        <PocketLeaf axis="z" c={ABST_DOOR.x} a={ABST_DOOR.z1} b={ABST_DOOR.z2} h={ABST_DOOR.h} m={m} />
      </SlideDoor>
      <Casing axis="x" c1={3.6} c2={3.7} a={ZIMMER_DOOR.x1} b={ZIMMER_DOOR.x2} h={ZIMMER_DOOR.h} m={m.oak} />
      <SlideDoor label="Zimmertür" axis="x" c={ZIMMER_DOOR.z} from={ZIMMER_DOOR.x1} to={ZIMMER_DOOR.x2} travel={-(ZIMMER_DOOR.x2 - ZIMMER_DOOR.x1) + 0.06}>
        <PocketLeaf axis="x" c={ZIMMER_DOOR.z} a={ZIMMER_DOOR.x1} b={ZIMMER_DOOR.x2} h={ZIMMER_DOOR.h} m={m} />
      </SlideDoor>
    </>
  );
}

function Floors({ m }: { m: Mats }) {
  const parquet: B6[] = [
    [0, GLASS_X - 0.05, -0.02, 0, 0, 3.6], [0, 2.99, -0.02, 0, 3.6, 4.6],
    [4.33, W, -0.02, 0, 3.6, D], [GLASS_X - 0.05, W, -0.02, 0, 3.48, 3.7],
  ];
  const tiles: B6[] = [[0, 2.99, -0.02, 0, 4.6, D], [2.99, 4.33, -0.02, 0, 3.7, D]];
  return (
    <>
      <Merged boxes={parquet} m={m.floor} cast={false} />
      <Merged boxes={tiles} m={m.tile} cast={false} />
      <Box b={[GLASS_X + 0.05, W, -0.05, -0.008, 0, 3.48]} m={m.deck} cast={false} />
      {/* shower drain */}
      <Box b={[0.4, 0.52, 0, 0.002, 6.0, 6.12]} m={m.steel} cast={false} />
    </>
  );
}

// ---- lights ------------------------------------------------------------------
export const CEILING_LAMPS: [number, number][] = [[1.5, 4.12], [1.45, 5.55], [3.7, 5.1], [6.3, 5.15], [1.1, 1.5], [5.0, 1.85], [7.55, 1.75]];

function CeilingLamp({ x, z, on, m, intensity = 5, shadow = true, light = true }: { x: number; z: number; on: boolean; m: Mats; intensity?: number; shadow?: boolean; light?: boolean }) {
  const [target] = useState(() => new THREE.Object3D());
  return (
    <>
      <mesh position={[x, H - 0.012, z]} material={m.whiteMatt}><cylinderGeometry args={[0.16, 0.16, 0.022, 48]} /></mesh>
      <mesh position={[x, H - 0.0235, z]} rotation={[Math.PI / 2, 0, 0]} material={on ? m.lampOn : m.lampOff}><circleGeometry args={[0.135, 48]} /></mesh>
      <primitive object={target} position={[x, 0, z]} />
      {light && <spotLight
        position={[x, H - 0.04, z]} target={target} angle={1.3} penumbra={1} decay={2} intensity={on ? intensity : 0}
        color="#fff1dc" distance={shadow ? 7 : 3.2} castShadow={shadow} shadow-mapSize={[512, 512]} shadow-bias={-0.0015} shadow-normalBias={0.04} shadow-camera-near={0.05}
      />}
    </>
  );
}

function Fixtures({ m, lightsOn }: { m: Mats; lightsOn: boolean }) {
  const white = m.white;
  // switches & sockets: [x, y, z, normal axis, sign, w, h]
  const plates: [number, number, number, 'x' | 'z', 1 | -1, number, number][] = [
    [0.25, 1.05, 4.6, 'z', -1, 0.08, 0.08], [1.66, 1.05, 4.6, 'z', -1, 0.08, 0.08], [1.66, 1.05, 4.7, 'z', 1, 0.08, 0.08],
    [3.09, 1.05, 4.68, 'x', 1, 0.08, 0.08], [6.1, 1.05, 3.7, 'z', 1, 0.08, 0.16], [4.95, 1.05, 3.6, 'z', -1, 0.08, 0.08],
    [3.4, 0.3, 3.6, 'z', -1, 0.15, 0.08], [6.3, 0.3, 3.6, 'z', -1, 0.15, 0.08], [3.65, 0.3, 0, 'z', 1, 0.15, 0.08],
    [6.2, 0.3, 0, 'z', 1, 0.08, 0.08], [5.45, 0.7, D, 'z', -1, 0.15, 0.08], [7.9, 0.7, D, 'z', -1, 0.15, 0.08],
    [0, 1.12, 0.95, 'x', 1, 0.15, 0.08], [0, 1.12, 2.05, 'x', 1, 0.15, 0.08], [W, 0.3, 6.3, 'x', -1, 0.08, 0.08],
    [2.99, 1.05, 3.48, 'x', -1, 0.08, 0.08], [2.99, 1.2, 5.3, 'x', -1, 0.08, 0.08],
  ];
  return (
    <>
      {plates.map(([x, y, z, ax, s, w, h], i) => {
        const d = 0.012;
        const b: B6 = ax === 'z' ? [x - w / 2, x + w / 2, y - h / 2, y + h / 2, s > 0 ? z : z - d, s > 0 ? z + d : z]
          : [s > 0 ? x : x - d, s > 0 ? x + d : x, y - h / 2, y + h / 2, z - w / 2, z + w / 2];
        return <Box key={i} b={b} m={white} cast={false} />;
      })}
      {/* video intercom by the front door */}
      <Box b={[0.48, 0.62, 1.38, 1.6, 4.585, 4.6]} m={white} cast={false} />
      <Box b={[0.505, 0.595, 1.47, 1.55, 4.583, 4.585]} m={m.screen} cast={false} />
      {/* smoke detectors */}
      {[[3.2, 1.9], [6.2, 4.6], [1.9, 4.1], [7.5, 1.0]].map(([x, z], i) => (
        <mesh key={i} position={[x, H - 0.025, z]} material={white} castShadow><cylinderGeometry args={[0.055, 0.06, 0.05, 32]} /></mesh>
      ))}
      {/* exhaust vents (windowless rooms) */}
      {[[0.6, 4.95], [3.7, 6.3]].map(([x, z], i) => (
        <mesh key={i} position={[x, H - 0.01, z]} material={m.whiteMatt}><cylinderGeometry args={[0.08, 0.08, 0.02, 32]} /></mesh>
      ))}
      {CEILING_LAMPS.map(([x, z], i) => (
        <CeilingLamp key={i} x={x} z={z} on={lightsOn && i !== 6} m={m} intensity={i === 6 ? 0 : i === 5 ? 6 : 9} shadow={i < 4 || i === 5} light={i !== 6} />
      ))}
      {/* under-cabinet LED strip */}
      <Box b={[0.32, 0.34, 1.448, 1.452, 0.65, 2.68]} m={lightsOn ? m.lampOn : m.lampOff} cast={false} />
      {/* stairwell */}
      <CeilingLamp x={-1.4} z={4.0} on m={m} light={false} />
    </>
  );
}

export default function Apartment({ lightsOn }: { lightsOn: boolean }) {
  const m = useMats();
  const mat = (k: MatKey) => m[k];
  const boxes = useMemo(() => BOXES.map((d: BoxDef) => ({ b: d.p as B6, cast: d.cast ?? true, m: Array.isArray(d.m) ? d.m.map(mat) : mat(d.m) })), [m]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <group>
      {boxes.map((d, i) => <Box key={i} b={d.b} m={d.m} cast={d.cast} />)}
      <Floors m={m} />
      <Skirting m={m} />
      <Facades m={m} />
      <LoggiaGlazing m={m} />
      <BedroomLoggiaGlazing m={m} />
      <LoggiaRailing m={m} />
      <ZimmerWindow m={m} />
      <FrontDoor m={m} />
      <InteriorDoors m={m} />
      <Fixtures m={m} lightsOn={lightsOn} />
      <Mirror p={[1.63, 1.62, D - 0.004]} w={0.6} h={0.8} room="Bad" />
    </group>
  );
}
