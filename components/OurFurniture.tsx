'use client';
// Our own furniture, modelled after the photos (dimensions estimated where not given).
import { useMemo } from 'react';
import * as THREE from 'three';
import { artCanvas, type Mats } from '@/lib/materials';
import * as C from '@/lib/canvases';
import { FBox as Box, RB, Model, Mirror, ColorBoxes, type B6 } from './parts';
import { Cyl, Frame } from './Furniture';
import { H, D, W, ZIMMER_DOOR } from '@/lib/plan';

type V3 = [number, number, number];
const matCache = new Map<string, THREE.MeshStandardMaterial>();
const col = (c: string, rough = 0.6, metal = 0) => {
  const k = `${c}|${rough}|${metal}`;
  if (!matCache.has(k)) matCache.set(k, new THREE.MeshStandardMaterial({ color: c, roughness: rough, metalness: metal }));
  return matCache.get(k)!;
};
const rng = (seed: number) => { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647); };

export function useWoods(m: Mats) {
  return useMemo(() => {
    const tint = (c: THREE.ColorRepresentation, rough = 0.55) => { const x = m.oak.clone(); x.color = new THREE.Color(c); x.roughness = rough; return x; };
    return {
      pine: tint(new THREE.Color(1.2, 1.12, 1.0)),
      lightOak: tint(new THREE.Color(1.1, 1.0, 0.85)),
      goldenOak: tint(new THREE.Color(1.05, 0.82, 0.55), 0.45),
      bamboo: tint(new THREE.Color(1.15, 0.95, 0.62), 0.5),
      walnut: tint(new THREE.Color(0.55, 0.36, 0.25)),
      mahogany: tint(new THREE.Color(0.48, 0.27, 0.19), 0.62),
      darkWood: tint(new THREE.Color(0.36, 0.27, 0.22), 0.7),
      brass: col('#b08d57', 0.32, 1),
      blackMetal: col('#161617', 0.45, 0.5),
      greyFabric: (() => { const x = m.sofa.clone(); x.color = new THREE.Color('#6a6c70'); return x; })(),
      blackFabric: (() => { const x = m.sofa.clone(); x.color = new THREE.Color('#1b1b1d'); return x; })(),
      purple: (() => { const x = m.plaster.clone(); x.color = new THREE.Color('#6c3447'); return x; })(),
    };
  }, [m]);
}
export type Woods = ReturnType<typeof useWoods>;

/** Canvas / framed picture. Origin = bottom centre of the back; faces local +z. */
function Pic({ p, w, h, tex, rotY = 0, lean = 0, depth = 0.02, frame, mat = 0 }: {
  p: V3; w: number; h: number; tex: THREE.Texture; rotY?: number; lean?: number; depth?: number; frame?: THREE.Material; mat?: number;
}) {
  const art = useMemo(() => new THREE.MeshStandardMaterial({ map: tex, roughness: 0.75 }), [tex]);
  const f = frame ? 0.02 : 0;
  return (
    <group position={p} rotation={[0, rotY, 0]}>
      <group rotation={[-lean, 0, 0]}>
        {frame ? (
          <>
            <Box b={[-w / 2, w / 2, 0, f, 0, depth]} m={frame} />
            <Box b={[-w / 2, w / 2, h - f, h, 0, depth]} m={frame} />
            <Box b={[-w / 2, -w / 2 + f, 0, h, 0, depth]} m={frame} />
            <Box b={[w / 2 - f, w / 2, 0, h, 0, depth]} m={frame} />
            <Box b={[-w / 2 + f, w / 2 - f, f, h - f, 0, depth * 0.4]} m={col('#f1ede4', 0.9)} />
          </>
        ) : (
          <Box b={[-w / 2, w / 2, 0, h, 0, depth]} m={col('#efebe3', 0.9)} />
        )}
        <mesh position={[0, h / 2, (frame ? depth * 0.4 : depth) + 0.001]} material={art}>
          <planeGeometry args={[w - 2 * f - 2 * mat, h - 2 * f - 2 * mat]} />
        </mesh>
      </group>
    </group>
  );
}

/** Clothes hanging from a rod along z (centre x = cx). */
function hanging(cx: number, a: number, b: number, rodY: number, seed: number, maxLen = 1.0, palette = ['#1c1c1e', '#2f3b4c', '#e8e4dc', '#59603f', '#8a3a2e', '#b9a88f', '#3b3b3f', '#d9d4ca', '#6b4a3a', '#7d8a96']): [B6, string][] {
  const r = rng(seed), out: [B6, string][] = [];
  for (let z = a + 0.03; z < b - 0.05; z += 0.028 + r() * 0.03) {
    const t = 0.016 + r() * 0.026, len = 0.45 + r() * (maxLen - 0.45), w = 0.4 + r() * 0.08, y2 = rodY - 0.07;
    out.push([[cx - w / 2, cx + w / 2, y2 - len, y2, z, z + t], palette[Math.floor(r() * palette.length)]]);
    out.push([[cx - w * 0.42, cx + w * 0.42, y2, y2 + 0.02, z + t / 2 - 0.004, z + t / 2 + 0.004], r() < 0.5 ? '#c59a6a' : '#cfe0ea']);
  }
  return out;
}
const stack = (x1: number, x2: number, y: number, z1: number, z2: number, n: number, seed: number, palette = ['#5c6150', '#2c2c30', '#d8cfbf', '#7d8a96', '#5a3a2e']): [B6, string][] => {
  const r = rng(seed), out: [B6, string][] = [];
  for (let i = 0; i < n; i++) { const h = 0.035 + r() * 0.03, d = (r() - 0.5) * 0.02; out.push([[x1 + d, x2 + d, y, y + h, z1 - d, z2 - d], palette[Math.floor(r() * palette.length)]]); y += h; }
  return out;
};

// ---- Living / dining -------------------------------------------------------------
const TABLE = { x1: 1.74, x2: 3.34, z1: 0.42, z2: 1.22 }; // 160 × 80, built along x, shown turned 90°
const TC: V3 = [(TABLE.x1 + TABLE.x2) / 2, 0, (TABLE.z1 + TABLE.z2) / 2];

function Chandelier({ w, m, on }: { w: Woods; m: Mats; on: boolean }) {
  const [cx, , cz] = TC;
  const geo = useMemo(() => {
    const prof = [[0.012, 2.15], [0.03, 2.1], [0.045, 2.02], [0.028, 1.95], [0.048, 1.88], [0.062, 1.83], [0.035, 1.77], [0.052, 1.72], [0.03, 1.66], [0.045, 1.62], [0.01, 1.55]];
    const lathe = new THREE.LatheGeometry(prof.reverse().map(([r, y]) => new THREE.Vector2(r, y)), 28);
    const arm = (y0: number, R: number, drop: number) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.03, y0, 0), new THREE.Vector3(R * 0.45, y0 - drop, 0), new THREE.Vector3(R * 0.9, y0 - drop * 0.6, 0), new THREE.Vector3(R, y0 + 0.03, 0),
    ]), 32, 0.006, 8);
    return { lathe, upper: arm(1.98, 0.2, 0.08), lower: arm(1.76, 0.34, 0.12) };
  }, []);
  const bulb = on ? m.lampOn : col('#f4ecd8', 0.1);
  const tiers: [THREE.BufferGeometry, number, number, number, number][] = [[geo.upper, 1.98, 0.2, 3, 0.5], [geo.lower, 1.76, 0.34, 6, 0]];
  return (
    <group position={[cx, 0, cz]}>
      <Cyl p={[0, H - 0.02, 0]} r={0.075} rt={0.05} h={0.04} m={w.brass} />
      <Cyl p={[0, H - 0.17, 0]} r={0.007} h={0.26} m={w.brass} />
      {[0, 1, 2].map((i) => (
        <mesh key={i} position={[0, H - 0.33 - i * 0.04, 0]} rotation={[0, i * 1.57, 0]} material={w.brass}><torusGeometry args={[0.018, 0.004, 8, 16]} /></mesh>
      ))}
      <Cyl p={[0, 2.17, 0]} r={0.045} rt={0.02} h={0.04} m={w.brass} />
      <mesh geometry={geo.lathe} material={w.walnut} castShadow />
      {tiers.map(([g, y0, R, n, off]) => Array.from({ length: n }, (_, i) => {
        const a = ((i + off) / n) * Math.PI * 2;
        return (
          <group key={`${y0}-${i}`} rotation={[0, a, 0]}>
            <mesh geometry={g} material={w.brass} castShadow />
            <Cyl p={[R, y0 + 0.04, 0]} r={0.05} rt={0.045} h={0.022} m={w.walnut} />
            <Cyl p={[R, y0 + 0.09, 0]} r={0.013} h={0.075} m={col('#d7d9dc', 0.4, 0.6)} />
            <mesh position={[R, y0 + 0.155, 0]} scale={[1, 1.9, 1]} material={bulb}><sphereGeometry args={[0.017, 16, 12]} /></mesh>
          </group>
        );
      }))}
      <pointLight position={[0, 1.5, 0]} intensity={on ? 2.2 : 0} distance={7} decay={2} color="#ffcf91" />
    </group>
  );
}

export function DiningTable({ w, m, on }: { w: Woods; m: Mats; on: boolean }) {
  const { x1, x2, z1, z2 } = TABLE, zm = (z1 + z2) / 2;
  const legs: B6[] = [[x1 + 0.06, x1 + 0.12, 0, 0.71, z1 + 0.06, z1 + 0.12], [x2 - 0.12, x2 - 0.06, 0, 0.71, z1 + 0.06, z1 + 0.12],
    [x1 + 0.06, x1 + 0.12, 0, 0.71, z2 - 0.12, z2 - 0.06], [x2 - 0.12, x2 - 0.06, 0, 0.71, z2 - 0.12, z2 - 0.06]];
  return (
    <group position={[TC[0], 0, TC[2]]} rotation={[0, Math.PI / 2, 0]}><group position={[-TC[0], 0, -TC[2]]}>
      <Box b={[x1, x2, 0.71, 0.75, z1, zm - 0.0015]} m={w.lightOak} />
      <Box b={[x1 + 0.01, x2 - 0.01, 0.71, 0.75, zm + 0.0015, z2]} m={w.lightOak} />
      <Box b={[x1 + 0.12, x2 - 0.12, 0.63, 0.71, z1 + 0.08, z1 + 0.1]} m={w.lightOak} />
      <Box b={[x1 + 0.12, x2 - 0.12, 0.63, 0.71, z2 - 0.1, z2 - 0.08]} m={w.lightOak} />
      {legs.map((b, i) => <Cyl key={i} p={[(b[0] + b[1]) / 2, 0.355, (b[4] + b[5]) / 2]} r={0.022} rt={0.034} h={0.71} m={w.lightOak} />)}
      <Model id="dining_chair_02" pos={[TC[0], 0, z1 - 0.28]} rotY={0} />
      <Model id="dining_chair_02" pos={[TC[0], 0, z2 + 0.28]} rotY={Math.PI} />
      <Model id="ceramic_vase_03" pos={[TC[0] + 0.25, 0.75, zm - 0.05]} />
      <Box b={[TC[0] - 0.55, TC[0] - 0.2, 0.75, 0.752, zm - 0.12, zm + 0.12]} m={m.linen} cast={false} />
      <Chandelier w={w} m={m} on={on} />
    </group></group>
  );
}

export function PantryShelf({ w, m }: { w: Woods; m: Mats }) {
  const x1 = 0.66, x2 = 1.55, z1 = 0.02, z2 = 0.32, ys = [0.12, 0.5, 0.88, 1.25, 1.6, 1.95, 2.24];
  const frame: B6[] = [];
  for (const x of [x1, x2 - 0.045]) for (const z of [z1, z2 - 0.025]) frame.push([x, x + 0.045, 0, 2.26, z, z + 0.025]);
  for (const x of [x1, x2 - 0.045]) for (const y of [0.04, 2.18]) frame.push([x + 0.01, x + 0.035, y, y + 0.05, z1, z2]);
  const jars = useMemo(() => {
    const r = rng(77), out: { p: V3; c: string; f: number; rr: number }[] = [];
    const palette = ['#8a5a32', '#b7b39a', '#e8c25a', '#c9a77a', '#f2efe6', '#d8d0b0', '#c4552a', '#6b5a4a'];
    for (const y of [1.25, 1.6]) for (let x = x1 + 0.12; x < x2 - 0.1; x += 0.13 + r() * 0.03) out.push({ p: [x, y + 0.02, 0.17 + (r() - 0.5) * 0.06], c: palette[Math.floor(r() * 8)], f: 0.35 + r() * 0.6, rr: 0.05 + r() * 0.012 });
    return out;
  }, []);
  const small = useMemo(() => {
    const r = rng(91), out: { p: V3; c: string; h: number; rr: number }[] = [];
    const palette = ['#b23a2e', '#2f6b3a', '#e7c64a', '#2a3a6a', '#d9d4c9', '#7a4a2a', '#3c3c3c', '#c97a2a'];
    for (const y of [0.12, 0.5]) for (let x = x1 + 0.1; x < x2 - 0.07; x += 0.075 + r() * 0.03) out.push({ p: [x, y + 0.02, 0.12 + r() * 0.12], c: palette[Math.floor(r() * 8)], h: 0.08 + r() * 0.1, rr: 0.03 + r() * 0.012 });
    return out;
  }, []);
  const boxes = useMemo<[B6, string][]>(() => [
    [[0.75, 0.93, 1.97, 2.08, 0.06, 0.26], '#2c2f33'], [[0.95, 1.1, 1.97, 2.09, 0.06, 0.25], '#c9a56b'], [[1.12, 1.2, 1.97, 2.1, 0.08, 0.22], '#e8c43a'],
    [[1.22, 1.38, 1.97, 2.2, 0.08, 0.24], '#b5201f'], [[1.4, 1.5, 1.97, 2.18, 0.1, 0.26], '#d39a2a'], [[0.74, 1.0, 2.26, 2.33, 0.05, 0.28], '#b78b56'],
    [[1.05, 1.22, 2.26, 2.4, 0.07, 0.24], '#f3f1ec'], [[1.42, 1.52, 2.26, 2.47, 0.08, 0.22], '#5d8a5a'],
    [[0.96, 1.2, 0.9, 0.93, 0.04, 0.28], '#c9a77a'], [[0.96, 1.18, 0.93, 0.96, 0.06, 0.28], '#b78b56'],
  ], []);
  return (
    <group>
      {frame.map((b, i) => <Box key={i} b={b} m={w.pine} />)}
      {ys.map((y) => <Box key={y} b={[x1 + 0.045, x2 - 0.045, y, y + 0.02, z1 + 0.005, z2 - 0.005]} m={w.pine} />)}
      <ColorBoxes items={boxes} rough={0.7} />
      {jars.map(({ p, c, f, rr }, i) => (
        <group key={i} position={p}>
          <Cyl p={[0, 0.18 * f / 2, 0]} r={rr - 0.004} h={0.18 * f} m={col(c, 0.9)} />
          <Cyl p={[0, 0.1, 0]} r={rr} h={0.2} m={m.glass} />
          <Cyl p={[0, 0.205, 0]} r={rr - 0.006} h={0.012} m={m.glass} />
          <Box b={[-0.03, 0.03, 0.06, 0.1, rr - 0.001, rr + 0.001]} m={col('#e0b66a', 0.8)} cast={false} />
        </group>
      ))}
      {small.map(({ p, c, h, rr }, i) => <Cyl key={i} p={[p[0], p[1] + h / 2, p[2]]} r={rr} h={h} m={col(c, 0.4, i % 3 === 0 ? 0.6 : 0)} />)}
      {/* microwave + toaster on the middle shelf */}
      <Box b={[0.72, 1.2, 0.9, 1.17, 0.0, 0.34]} m={m.black} />
      <Box b={[0.74, 1.08, 0.93, 1.14, 0.338, 0.341]} m={m.blackGlass} />
      <Box b={[1.1, 1.18, 1.05, 1.12, 0.338, 0.341]} m={col('#3a7bd5', 0.3)} />
      <Box b={[1.25, 1.5, 0.9, 1.09, 0.08, 0.24]} m={m.black} />
      {[0.3, 0.5].map((y) => <Cyl key={y} p={[0.2 + 0.68, 2.27 + y * 0.3, 0.17]} r={0.035} h={0.3} m={col('#2f4a2c', 0.2)} />)}
    </group>
  );
}

/** Second IVAR (89 × 30 × 179) on the bathroom north wall: towels, baskets, toiletries. */
export function BathIvar({ m }: { m: Mats }) {
  const w = useWoods(m);
  const [x1, x2, z1, z2, h] = [0.8, 1.69, 4.72, 5.02, 1.79], ys = [0.12, 0.5, 0.88, 1.25, 1.56];
  const frame: B6[] = [];
  for (const x of [x1, x2 - 0.045]) for (const z of [z1, z2 - 0.025]) frame.push([x, x + 0.045, 0, h, z, z + 0.025]);
  for (const x of [x1, x2 - 0.045]) for (const y of [0.04, h - 0.08]) frame.push([x + 0.01, x + 0.035, y, y + 0.05, z1, z2]);
  const items = useMemo<[B6, string][]>(() => [
    ...stack(0.88, 1.2, 0.14, 4.76, 4.98, 4, 23, ['#e8e4dc', '#9fb7c7', '#e8e4dc', '#c9b6a0']),
    ...stack(1.28, 1.6, 0.14, 4.76, 4.98, 3, 29, ['#3d585c', '#e8e4dc', '#3d585c']),
    [[0.88, 1.22, 0.52, 0.72, 4.75, 4.99], '#b48d5e'], [[1.27, 1.61, 0.52, 0.72, 4.75, 4.99], '#b48d5e'],
    ...stack(0.9, 1.3, 1.27, 4.76, 4.98, 2, 31, ['#e8e4dc', '#d9c4b0']),
    [[0.88, 1.12, 1.58, 1.72, 4.76, 4.98], '#e9e5dc'],
  ], []);
  return (
    <group>
      {frame.map((b, i) => <Box key={i} b={b} m={w.pine} />)}
      {ys.map((y) => <Box key={y} b={[x1 + 0.045, x2 - 0.045, y, y + 0.02, z1 + 0.005, z2 - 0.005]} m={w.pine} />)}
      <ColorBoxes items={items} normalMap={m.sofa.normalMap} />
      {/* rolled towels */}
      {[0.95, 1.07, 1.19, 1.01, 1.13].map((x, i) => <Cyl key={i} p={[x, 0.96 + (i > 2 ? 0.1 : 0), 4.87]} r={0.055} h={0.22} rot={[Math.PI / 2, 0, 0]} m={col(i % 2 ? '#9fb7c7' : '#e8e4dc', 1)} />)}
      {/* toiletries */}
      {[[1.38, 0.14, '#2f5d62'], [1.46, 0.1, '#e8e1d5'], [1.54, 0.12, '#b46a4a']].map(([x, hh, c]) => <Cyl key={x as number} p={[x as number, 0.9 + (hh as number) / 2, 4.86]} r={0.03} h={hh as number} m={col(c as string, 0.3)} />)}
      {[[1.4, 0.16, '#ffffff'], [1.5, 0.12, '#2a3a6a']].map(([x, hh, c]) => <Cyl key={x as number} p={[x as number, 1.27 + (hh as number) / 2, 4.87]} r={0.032} h={hh as number} m={col(c as string, 0.3)} />)}
    </group>
  );
}

export function Uplighter({ x, z, on, m }: { x: number; z: number; on: boolean; m: Mats }) {
  return (
    <group position={[x, 0, z]}>
      <Cyl p={[0, 0.01, 0]} r={0.14} h={0.02} m={m.steel} />
      <Cyl p={[0, 0.9, 0]} r={0.012} h={1.78} m={m.steel} />
      <mesh position={[0, 1.83, 0]} material={on ? m.lampOn : col('#f2f2ef', 0.5)} castShadow><cylinderGeometry args={[0.17, 0.05, 0.12, 40, 1, true]} /></mesh>
      <Cyl p={[0.1, 1.2, 0]} r={0.008} h={0.22} rot={[0, 0, -1.1]} m={m.steel} />
      <Cyl p={[0.2, 1.25, 0]} r={0.025} rt={0.03} h={0.1} rot={[0, 0, -1.4]} m={m.steel} />
    </group>
  );
}

export function Desk({ w, m, on }: { w: Woods; m: Mats; on: boolean }) {
  const [x1, x2, z1, z2, top] = [4.5, 6.1, 0.03, 0.83, 0.75];
  const screen = (t: THREE.Texture) => new THREE.MeshStandardMaterial({ map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: 0.85, roughness: 0.25 });
  const screens = useMemo(() => [screen(C.screenVideo()), screen(C.screenCode()), screen(C.laptopScreen())], []);
  const black = w.blackMetal;
  return (
    <group>
      <Box b={[x1, x2, top - 0.035, top, z1, z2]} m={w.lightOak} />
      {[x1 + 0.13, x2 - 0.13].map((x) => (
        <group key={x}>
          <Box b={[x - 0.035, x + 0.035, 0, 0.03, z1 + 0.04, z2 - 0.04]} m={black} />
          <Box b={[x - 0.035, x + 0.035, 0.03, top - 0.06, 0.4, 0.48]} m={black} />
          <Box b={[x - 0.03, x + 0.03, top - 0.06, top - 0.035, z1 + 0.06, z2 - 0.06]} m={black} />
        </group>
      ))}
      <Box b={[x1 + 0.13, x2 - 0.13, 0.6, 0.64, 0.42, 0.46]} m={black} />
      <Box b={[x1 + 0.05, x1 + 0.2, top - 0.06, top - 0.035, z2 - 0.06, z2 - 0.02]} m={black} />
      {/* dual monitor arm on a wooden block */}
      <Box b={[5.22, 5.38, top, top + 0.08, 0.08, 0.22]} m={w.pine} />
      <Cyl p={[5.3, top + 0.35, 0.15]} r={0.015} h={0.56} m={black} />
      <Box b={[4.98, 5.62, 1.1, 1.13, 0.14, 0.17]} m={black} />
      {[[5.0, 0.12, 0], [5.62, -0.12, 1]].map(([x, ry, i]) => (
        <group key={x} position={[x, 1.13, 0.22]} rotation={[0, ry, 0]}>
          <Box b={[-0.31, 0.31, -0.19, 0.19, -0.03, 0]} m={black} />
          <mesh position={[0, 0.005, 0.001]} material={screens[i]}><planeGeometry args={[0.6, 0.345]} /></mesh>
        </group>
      ))}
      {/* laptop, mat, mouse, lamp, camera */}
      <Box b={[4.85, 5.75, top, top + 0.003, 0.32, 0.72]} m={m.black} cast={false} />
      <RB p={[5.3, top + 0.01, 0.56]} s={[0.31, 0.012, 0.22]} r={0.004} m={col('#2a2a2e', 0.35, 0.8)} />
      <ColorBoxes items={LAPTOP_KEYS} rough={0.5} />
      <Box b={[5.25, 5.35, top + 0.016, top + 0.0165, 0.6, 0.655]} m={col('#3a3a3f', 0.25, 0.8)} cast={false} />
      <group position={[5.3, top + 0.016, 0.45]} rotation={[-0.32, 0, 0]}>
        <Box b={[-0.155, 0.155, 0, 0.205, -0.006, 0]} m={col('#2a2a2e', 0.35, 0.8)} />
        <mesh position={[0, 0.103, 0.001]} material={screens[2]}><planeGeometry args={[0.29, 0.185]} /></mesh>
      </group>
      <RB p={[5.66, top + 0.018, 0.56]} s={[0.065, 0.035, 0.11]} r={0.015} m={m.black} />
      <Cyl p={[5.98, top + 0.06, 0.2]} r={0.06} h={0.12} m={m.black} />
      <mesh position={[5.98, top + 0.2, 0.2]} material={on ? m.lampOn : m.glass}><cylinderGeometry args={[0.065, 0.065, 0.16, 32]} /></mesh>
      <Box b={[5.76, 5.9, top, top + 0.1, 0.3, 0.38]} m={m.black} />
      <Cyl p={[5.83, top + 0.05, 0.45]} r={0.04} h={0.14} rot={[Math.PI / 2, 0, 0]} m={m.black} />
      {/* Spezi crate under the desk */}
      <Box b={[5.4, 5.82, 0, 0.07, 0.1, 0.38]} m={col('#e8a13a', 0.8)} />
      {[0, 1, 2].flatMap((i) => [0, 1].map((j) => <Cyl key={`${i}${j}`} p={[5.47 + i * 0.13, 0.07 + 0.058, 0.17 + j * 0.13]} r={0.033} h={0.115} m={col('#e9b43a', 0.3, 0.7)} />))}
    </group>
  );
}

const LAPTOP_KEYS: [B6, string][] = (() => {
  const out: [B6, string][] = [], y = 0.766, k = 0.0155, pitch = 0.0195;
  for (let row = 0; row < 6; row++) for (let i = 0; i < 14; i++) {
    const z = 0.468 + row * pitch, x = 5.163 + i * pitch, wide = row === 5 && i > 3 && i < 10;
    if (row === 5 && i > 4 && i < 10) continue;
    const x2 = wide ? x + 6 * pitch - 0.004 : x + (row === 0 ? k * 0.9 : k);
    out.push([[x, x2, y, y + 0.002, z, z + (row === 0 ? 0.009 : k)], '#151517']);
  }
  return out;
})();

export function GamingChair({ p, rotY, w }: { p: V3; rotY: number; w: Woods }) {
  const fab = w.blackFabric, grey = w.greyFabric;
  return (
    <group position={p} rotation={[0, rotY, 0]}>
      {Array.from({ length: 5 }, (_, i) => (
        <group key={i} rotation={[0, (i / 5) * Math.PI * 2, 0]}>
          <Box b={[-0.025, 0.025, 0.06, 0.1, 0.02, 0.32]} m={w.blackMetal} />
          <Cyl p={[0, 0.07, 0.31]} r={0.008} h={0.03} m={w.blackMetal} />
          {[-0.012, 0.012].map((x) => <Cyl key={x} p={[x, 0.03, 0.325]} r={0.03} h={0.018} rot={[0, 0, Math.PI / 2]} m={m0} />)}
          <Box b={[-0.004, 0.004, 0.035, 0.065, 0.3, 0.34]} m={w.blackMetal} />
        </group>
      ))}
      <Cyl p={[0, 0.1, 0]} r={0.06} rt={0.045} h={0.06} m={w.blackMetal} />
      <Cyl p={[0, 0.22, 0]} r={0.032} h={0.2} m={w.blackMetal} />
      <Cyl p={[0, 0.34, 0]} r={0.02} h={0.1} m={col('#8d9096', 0.25, 1)} />
      <Box b={[-0.14, 0.14, 0.38, 0.42, -0.12, 0.16]} m={w.blackMetal} />
      <Cyl p={[0.2, 0.39, 0.1]} r={0.008} h={0.12} rot={[0, 0, Math.PI / 2]} m={w.blackMetal} />
      <RB p={[0, 0.47, 0.02]} s={[0.52, 0.1, 0.5]} r={0.04} m={fab} />
      <RB p={[-0.22, 0.52, 0.02]} s={[0.07, 0.06, 0.48]} r={0.025} m={grey} />
      <RB p={[0.22, 0.52, 0.02]} s={[0.07, 0.06, 0.48]} r={0.025} m={grey} />
      <group position={[0, 0.55, -0.24]} rotation={[-0.14, 0, 0]}>
        <RB p={[0, 0.42, 0]} s={[0.52, 0.85, 0.1]} r={0.05} m={fab} />
        <RB p={[-0.22, 0.32, 0.05]} s={[0.08, 0.55, 0.1]} r={0.035} m={grey} />
        <RB p={[0.22, 0.32, 0.05]} s={[0.08, 0.55, 0.1]} r={0.035} m={grey} />
        <RB p={[0, 0.72, 0.06]} s={[0.26, 0.14, 0.08]} r={0.04} m={grey} />
      </group>
      {[-0.29, 0.29].map((x) => (
        <group key={x}>
          <Box b={[x - 0.015, x + 0.015, 0.47, 0.68, -0.06, -0.02]} m={w.blackMetal} />
          <RB p={[x, 0.69, 0.02]} s={[0.08, 0.03, 0.26]} r={0.012} m={w.blackMetal} />
        </group>
      ))}
    </group>
  );
}
const m0 = new THREE.MeshStandardMaterial({ color: '#111', roughness: 0.5 });

export function Armchair({ p, rotY, w, m }: { p: V3; rotY: number; w: Woods; m: Mats }) {
  const f = w.greyFabric;
  return (
    <group position={p} rotation={[0, rotY, 0]}>
      {[[-0.33, -0.33], [0.33, -0.33], [-0.33, 0.33], [0.33, 0.33]].map(([x, z], i) => <Cyl key={i} p={[x, 0.05, z]} r={0.02} rt={0.025} h={0.1} m={w.walnut} />)}
      <RB p={[0, 0.25, 0]} s={[0.8, 0.3, 0.82]} r={0.05} m={f} />
      <RB p={[0, 0.45, 0.05]} s={[0.58, 0.13, 0.66]} r={0.05} m={f} />
      {[0.514, 0.386].map((y) => <RB key={y} p={[0, y, 0.05]} s={[0.585, 0.008, 0.665]} r={0.004} m={col('#55575b', 1)} />)}
      <RB p={[0, 0.66, -0.23]} s={[0.56, 0.4, 0.1]} r={0.05} m={f} rot={[-0.16, 0, 0]} />
      <RB p={[0, 0.66, -0.33]} s={[0.8, 0.56, 0.17]} r={0.07} m={f} rot={[-0.1, 0, 0]} />
      <RB p={[-0.345, 0.5, 0.02]} s={[0.12, 0.26, 0.78]} r={0.05} m={f} />
      <RB p={[0.345, 0.5, 0.02]} s={[0.12, 0.26, 0.78]} r={0.05} m={f} />
      <RB p={[0.33, 0.6, 0.1]} s={[0.16, 0.03, 0.6]} r={0.012} m={col('#9a4a26', 1)} rot={[0, 0, -0.15]} />
      <RB p={[0.405, 0.42, 0.1]} s={[0.025, 0.3, 0.6]} r={0.01} m={col('#9a4a26', 1)} />
      <RB p={[-0.05, 0.56, 0.12]} s={[0.35, 0.06, 0.3]} r={0.03} m={m.linen} rot={[0, 0.4, 0]} />
    </group>
  );
}

export function Sideboard({ w, m }: { w: Woods; m: Mats }) {
  const [x1, x2, z1, z2, T] = [3.2, 5.02, 3.18, 3.58, 0.8]; // 182 × 40 × 80
  const sw = (x2 - x1 - 0.04) / 4, e = [0, 1, 2, 3, 4].map((k) => x1 + 0.02 + k * sw);
  const knob = (x: number, y: number) => <mesh key={`${x}${y}`} position={[x, y, z1 - 0.02]} material={w.brass} castShadow><sphereGeometry args={[0.014, 16, 12]} /></mesh>;
  // west → east: door, drawers, door, door (seen from the room: door, door, drawers, door)
  const fronts: B6[] = [0, 2, 3].map((k) => [e[k] + 0.02, e[k + 1] - 0.02, 0.08, 0.72, z1 - 0.008, z1] as B6);
  const dh = (0.72 - 0.08) / 5;
  const drawers: B6[] = Array.from({ length: 5 }, (_, i) => [e[1] + 0.02, e[2] - 0.02, 0.08 + i * dh + 0.002, 0.08 + (i + 1) * dh - 0.002, z1 - 0.012, z1] as B6);
  return (
    <group>
      <Box b={[x1 + 0.03, x2 - 0.03, 0, 0.06, z1 + 0.03, z2 - 0.02]} m={w.goldenOak} />
      <Box b={[x1, x2, 0.06, T - 0.035, z1, z2]} m={w.goldenOak} />
      <RB p={[(x1 + x2) / 2, T - 0.0175, (z1 + z2) / 2 - 0.01]} s={[x2 - x1 + 0.04, 0.035, z2 - z1 + 0.04]} r={0.014} m={w.goldenOak} />
      {[...fronts, ...drawers].map((b, i) => <Box key={i} b={b} m={w.goldenOak} />)}
      {fronts.map((b, i) => <Box key={'p' + i} b={[b[0] + 0.05, b[1] - 0.05, b[2] + 0.06, b[3] - 0.06, z1 - 0.013, z1 - 0.008]} m={w.goldenOak} />)}
      {e.map((x) => <Cyl key={x} p={[x, 0.4, z1 - 0.005]} r={0.018} h={0.66} m={w.goldenOak} />)}
      {[knob(e[1] - 0.07, 0.65), knob(e[2] + 0.07, 0.65), knob(e[4] - 0.07, 0.65), ...drawers.map((b) => knob((e[1] + e[2]) / 2, (b[2] + b[3]) / 2))]}
      {/* things on top */}
      <Pic p={[3.65, T, 3.52]} w={0.7} h={0.52} tex={C.sunset()} rotY={Math.PI} lean={0.12} depth={0.025} />
      <RB p={[4.3, T + 0.125, 3.42]} s={[0.2, 0.25, 0.17]} r={0.01} m={col('#1f4a35', 0.5)} />
      {[0.065, 0.125, 0.185].map((y) => <Box key={y} b={[4.24, 4.36, T + y, T + y + 0.006, 3.331, 3.335]} m={w.brass} />)}
      <Box b={[3.98, 4.24, T, T + 0.028, 3.24, 3.36]} m={w.walnut} />
      <Box b={[4.0, 4.22, T + 0.028, T + 0.043, 3.25, 3.35]} m={col('#2a2522', 0.6)} />
      <Box b={[4.5, 4.76, T, T + 0.013, 3.24, 3.42]} m={m.black} />
      <group position={[4.85, T, 3.48]}>
        <Box b={[-0.1, 0.1, 0, 0.02, -0.06, 0.06]} m={m.black} />
        <Box b={[-0.008, 0.008, 0.02, 0.06, -0.008, 0.008]} m={m.black} />
        <Box b={[-0.08, 0.08, 0.06, 0.3, -0.006, 0.0]} m={m.black} />
      </group>
      <Box b={[4.775, 4.925, T + 0.068, T + 0.288, 3.472, 3.474]} m={m.chrome} cast={false} />
      {[[3.32, '#cfa85a'], [3.38, '#9fb7c7'], [3.44, '#7a3048'], [3.29, '#e6ddd0']].map(([x, c], i) => (
        <Cyl key={i} p={[x as number, T + 0.05 + i * 0.01, 3.32 - i * 0.03]} r={0.025} h={0.1 + i * 0.02} m={col(c as string, 0.1)} />
      ))}
      <Cyl p={[4.97, T + 0.055, 3.3]} r={0.04} h={0.11} m={w.pine} />
    </group>
  );
}

/** Tree bookshelf (140 cm): zig-zag V-shelves on a central spine, drawer box at the base. Faces local +z. */
export function TreeShelf({ p, rotY, w }: { p: V3; rotY: number; w: Woods }) {
  const tiers = useMemo(() => {
    const r = rng(61), pal = ['#1f3d3a', '#e8e1d0', '#b8312f', '#2f4a7a', '#d9c8a0', '#2a2a2e', '#3f8a4a', '#8ab4c8', '#f2efe6', '#6a2d6a'];
    return Array.from({ length: 8 }, (_, i) => {
      const books: { x: number; t: number; h: number; d: number; c: string }[] = [];
      let x = 0.005;
      while (x < 0.15) { const t = 0.02 + r() * 0.035; books.push({ x, t, h: 0.16 + r() * 0.07, d: 0.12 + r() * 0.05, c: pal[Math.floor(r() * pal.length)] }); x += t + 0.002; }
      return { y: 0.34 + i * 0.13, s: i % 2 ? -1 : 1, books };
    });
  }, []);
  return (
    <group position={p} rotation={[0, rotY, 0]}>
      <Box b={[-0.2, 0.2, 0, 0.25, -0.11, 0.11]} m={w.darkWood} />
      <Box b={[-0.18, 0.18, 0.03, 0.2, 0.11, 0.115]} m={w.darkWood} />
      <Cyl p={[0, 0.13, 0.125]} r={0.01} h={0.02} rot={[Math.PI / 2, 0, 0]} m={m0} />
      <Box b={[-0.01, 0.01, 0.25, 1.4, -0.1, 0.1]} m={w.darkWood} />
      {tiers.map(({ y, s, books }) => (
        <group key={y} position={[s * 0.13, y, 0]} rotation={[0, 0, -s * Math.PI / 4]}>
          <Box b={[s > 0 ? -0.19 : 0, s > 0 ? 0 : 0.19, -0.015, 0, -0.1, 0.1]} m={w.darkWood} />
          <Box b={[s > 0 ? 0 : -0.015, s > 0 ? 0.015 : 0, -0.015, 0.22, -0.1, 0.1]} m={w.darkWood} />
          {books.map((b, i) => (
            <mesh key={i} position={[-s * (b.x + b.t / 2), b.h / 2, 0.1 - b.d / 2]} material={col(b.c, 0.7)} castShadow receiveShadow>
              <boxGeometry args={[b.t, b.h, b.d]} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

function Bat({ p, s = 1 }: { p: V3; s?: number }) {
  const geo = useMemo(() => {
    const sh = new THREE.Shape();
    const pts = [[0, 0.03], [0.02, 0.05], [0.03, 0.02], [0.08, 0.06], [0.16, 0.05], [0.2, 0.0], [0.15, -0.01], [0.12, -0.04], [0.08, -0.02], [0.05, -0.05], [0.02, -0.02], [0, -0.04]];
    sh.moveTo(0, 0.03);
    for (const [x, y] of pts) sh.lineTo(x, y);
    for (const [x, y] of [...pts].reverse()) sh.lineTo(-x, y);
    return new THREE.ShapeGeometry(sh);
  }, []);
  return <mesh geometry={geo} position={p} rotation={[0, Math.PI, 0]} scale={s} material={col('#121212', 0.7)} />;
}

export function WallBoard({ w, m }: { w: Woods; m: Mats }) {
  const z = 3.6, x1 = 3.15, x2 = 5.0; // 185 × 63
  const blossoms = useMemo(() => { const r = rng(5); return Array.from({ length: 26 }, (_, i) => [(i % 2 ? 1 : -1) * (0.02 + r() * 0.07), 1.95 + r() * 0.22, (r() - 0.5) * 0.03] as V3); }, []);
  return (
    <group position={[x1 + x2, 0, 0]} scale={[-1, 1, 1]}>
      <Box b={[x1, x2, 1.36, 1.99, z - 0.02, z]} m={w.goldenOak} />
      <Box b={[x1 - 0.05, x2, 1.75, 1.775, z - 0.2, z - 0.02]} m={w.goldenOak} />
      <Box b={[4.6, 4.625, 1.34, 2.02, z - 0.2, z - 0.02]} m={w.goldenOak} />
      <Box b={[4.15, x2, 1.44, 1.465, z - 0.16, z - 0.02]} m={w.goldenOak} />
      {/* top shelf */}
      <Pic p={[3.2, 1.8, z - 0.1]} w={0.16} h={0.22} tex={C.abstractNude()} rotY={Math.PI} lean={0.12} />
      <Box b={[3.12, 3.28, 1.775, 1.79, z - 0.16, z - 0.04]} m={w.pine} />
      <Pic p={[3.62, 1.775, z - 0.06]} w={0.34} h={0.26} tex={C.ship()} rotY={Math.PI} lean={0.06} frame={m.black} mat={0.04} />
      <RB p={[3.72, 1.81, z - 0.14]} s={[0.07, 0.06, 0.05]} r={0.015} m={col('#9fb7e0', 0.6)} />
      <RB p={[3.82, 1.815, z - 0.14]} s={[0.06, 0.07, 0.05]} r={0.015} m={col('#f0dc5a', 0.6)} />
      <Pic p={[4.05, 1.81, z - 0.1]} w={0.22} h={0.22} tex={C.galaxy()} rotY={Math.PI} lean={0.1} depth={0.025} />
      <Box b={[3.96, 4.14, 1.775, 1.79, z - 0.16, z - 0.04]} m={w.pine} />
      <RB p={[4.38, 1.8, z - 0.1]} s={[0.14, 0.045, 0.05]} r={0.02} m={m.ceramic} />
      <Cyl p={[4.36, 1.9, z - 0.1]} r={0.004} h={0.25} rot={[0, 0, 0.35]} m={col('#5a3a2a', 0.8)} />
      <Cyl p={[4.4, 1.9, z - 0.1]} r={0.004} h={0.25} rot={[0, 0, -0.35]} m={col('#5a3a2a', 0.8)} />
      {blossoms.map(([x, y, dz], i) => <mesh key={i} position={[4.38 + x * (y - 1.85) * 4, y, z - 0.1 + dz]} material={col(i % 3 ? '#e8a6c0' : '#f6eef0', 0.8)}><sphereGeometry args={[0.012, 8, 6]} /></mesh>)}
      <Pic p={[4.5, 1.775, z - 0.08]} w={0.13} h={0.17} tex={C.photo()} rotY={Math.PI} lean={0.08} frame={w.walnut} />
      <Box b={[4.78, 4.93, 1.775, 1.86, z - 0.12, z - 0.05]} m={m.black} />
      <Cyl p={[4.85, 1.815, z - 0.15]} r={0.032} h={0.07} rot={[Math.PI / 2, 0, 0]} m={m.black} />
      {/* lower shelf */}
      <Pic p={[4.25, 1.465, z - 0.08]} w={0.15} h={0.21} tex={artCanvas(17, ['#2f4a4f', '#c9875a', '#6a7d8a'])} rotY={Math.PI} lean={0.12} />
      <Pic p={[4.42, 1.465, z - 0.08]} w={0.18} h={0.22} tex={C.raven()} rotY={Math.PI} lean={0.14} depth={0.02} />
      <Box b={[4.27, 4.33, 1.465, 1.54, z - 0.14, z - 0.12]} m={m.white} />
      <Pic p={[4.8, 1.465, z - 0.05]} w={0.32} h={0.3} tex={C.mountain()} rotY={Math.PI} lean={0.05} depth={0.025} />
      {/* decals */}
      <Bat p={[4.0, 1.58, z - 0.021]} s={1.1} />
      <group position={[3.35, 1.5, z - 0.021]}>
        <mesh material={col('#121212', 0.7)} rotation={[0, Math.PI, 0]}><circleGeometry args={[0.022, 16]} /></mesh>
        {[-0.6, -0.2, 0.2, 0.6, Math.PI - 0.6, Math.PI - 0.2, Math.PI + 0.2, Math.PI + 0.6].map((a) => (
          <group key={a} rotation={[0, 0, a]}><Box b={[0.015, 0.075, -0.002, 0.002, -0.001, 0]} m={col('#121212', 0.7)} cast={false} /></group>
        ))}
      </group>
    </group>
  );
}

export function Etagere({ w, m }: { w: Woods; m: Mats }) {
  const [x1, x2, z1, z2] = [6.06, 6.6, 3.2, 3.58];
  const clock = useMemo(() => new THREE.MeshStandardMaterial({ map: C.clockFace(), roughness: 0.4 }), []);
  return (
    <group>
      {[[x1 + 0.04, z1 + 0.04], [x2 - 0.04, z1 + 0.04], [x1 + 0.04, z2 - 0.04], [x2 - 0.04, z2 - 0.04]].map(([x, z], i) => (
        <group key={i}>
          <Cyl p={[x, 0.4, z]} r={0.016} h={0.8} m={w.mahogany} />
          {[0.1, 0.32, 0.6].map((y) => <mesh key={y} position={[x, y, z]} scale={[1, 1.6, 1]} material={w.mahogany}><sphereGeometry args={[0.024, 12, 8]} /></mesh>)}
        </group>
      ))}
      {[0.18, 0.5].map((y) => <Box key={y} b={[x1, x2, y, y + 0.02, z1, z2]} m={w.mahogany} />)}
      <Box b={[x1 - 0.01, x2 + 0.01, 0.8, 0.94, z1 - 0.01, z2]} m={w.mahogany} />
      <Box b={[x1 + 0.02, x2 - 0.02, 0.81, 0.93, z1 - 0.014, z1 - 0.01]} m={w.mahogany} />
      <Cyl p={[(x1 + x2) / 2, 0.875, z1 - 0.03]} r={0.008} h={0.1} rot={[0, 0, Math.PI / 2]} m={w.brass} />
      <Box b={[x1, x2, 0.94, 0.96, z1, z2]} m={w.mahogany} />
      <Box b={[x1, x2, 0.96, 0.99, z1, z1 + 0.012]} m={w.mahogany} />
      <Box b={[x1, x1 + 0.012, 0.96, 0.99, z1, z2]} m={w.mahogany} />
      <Box b={[x2 - 0.012, x2, 0.96, 0.99, z1, z2]} m={w.mahogany} />
      {/* mantel clock */}
      <group position={[6.24, 0.96, 3.42]}>
        <Box b={[-0.11, 0.11, 0, 0.03, -0.07, 0.07]} m={w.goldenOak} />
        <Box b={[-0.095, 0.095, 0.03, 0.2, -0.05, 0.05]} m={w.goldenOak} />
        <mesh position={[0, 0.2, 0]} rotation={[Math.PI / 2, 0, 0]} material={w.goldenOak} castShadow><cylinderGeometry args={[0.095, 0.095, 0.1, 32, 1, false, -Math.PI / 2, Math.PI]} /></mesh>
        <mesh position={[0, 0.15, -0.051]} rotation={[0, Math.PI, 0]} material={clock}><circleGeometry args={[0.065, 40]} /></mesh>
        <mesh position={[0, 0.15, -0.052]} material={w.brass}><torusGeometry args={[0.068, 0.006, 8, 40]} /></mesh>
        <mesh position={[0, 0.33, 0]} rotation={[0, 0, 0]} material={w.brass}><torusGeometry args={[0.035, 0.005, 8, 20, Math.PI]} /></mesh>
      </group>
      <RB p={[6.48, 0.995, 3.33]} s={[0.16, 0.03, 0.1]} r={0.008} m={col('#1e2a4a', 0.5)} />
      <Cyl p={[6.52, 1.03, 3.47]} r={0.06} h={0.1} m={m.glass} />
      {/* polaroid camera on the lower shelf */}
      <Box b={[6.38, 6.53, 0.2, 0.33, 3.27, 3.4]} m={m.whiteMatt} />
      <Cyl p={[6.455, 0.27, 3.265]} r={0.03} h={0.01} rot={[Math.PI / 2, 0, 0]} m={col('#4fb0b0', 0.3)} />
    </group>
  );
}

export function SpotLamp({ p, m, on }: { p: V3; m: Mats; on: boolean }) {
  return (
    <group position={p}>
      <Cyl p={[0, 0.01, 0]} r={0.12} h={0.02} m={m.black} />
      <Cyl p={[0, 0.85, 0]} r={0.012} h={1.7} m={m.black} />
      {[[1.1, 0.9], [1.4, -0.7], [1.68, 0.3]].map(([y, a], i) => (
        <group key={i} position={[0, y, 0]} rotation={[0, a + Math.PI, 0.9]}>
          <Cyl p={[0, 0.08, 0]} r={0.05} h={0.13} m={m.black} />
          <mesh position={[0, 0.146, 0]} rotation={[-Math.PI / 2, 0, 0]} material={on ? m.lampOn : m.black}><circleGeometry args={[0.04, 24]} /></mesh>
        </group>
      ))}
    </group>
  );
}

export function Living({ m, lightsOn }: { m: Mats; lightsOn: boolean }) {
  const w = useWoods(m);
  return (
    <group>
      <DiningTable w={w} m={m} on={lightsOn} />
      {/* IVAR (90 × 30) on the north wall, right beyond the fridge door's swing */}
      <group position={[0.56, 0, 0]}><PantryShelf w={w} m={m} /></group>
      <Uplighter x={3.58} z={0.22} on={lightsOn} m={m} />
      {/* armchair in the north-east corner (where the desk was), turned towards the pole */}
      <Armchair p={[6.17, 0, 0.53]} rotY={-0.35} w={w} m={m} />
      <Pole p={POLE} m={m} />
      {/* standing mirror leaning against the north wall, facing the pole */}
      <group position={[4.5, 0, 0.23]} rotation={[0, Math.PI / 2, 0]}><group position={[0.23 - W, 0, -5.78]}><StandingMirror w={w} m={m} room="Wohnen / Essen" /></group></group>
      {/* aubergine accent wall behind sideboard + wall board */}
      <Box b={[3.09, ZD_X1, 0, H, 3.597, 3.6]} m={w.purple} cast={false} />
      <Box b={[ZD_X1, ZD_X2, ZIMMER_DOOR.h, H, 3.597, 3.6]} m={w.purple} cast={false} />
      <Box b={[ZD_X2, 6.7, 0, H, 3.597, 3.6]} m={w.purple} cast={false} />
      <Box b={[0, 6.7, 0, H, 0, 0.003]} m={w.purple} cast={false} />
      <Sideboard w={w} m={m} />
      <WallBoard w={w} m={m} />
      <SpotLamp p={[3.07, 0, 3.32]} m={m} on={lightsOn} />
      <TreeShelf p={[6.3, 0, 3.47]} rotY={Math.PI} w={w} />
      <group position={[1.73, 0, 3.12]} rotation={[0, -Math.PI / 2, 0]}><group position={[-6.33, 0, -3.39]}><Etagere w={w} m={m} /></group></group>
      <Frame p={[2.78, 1.62, 0.0]} w={0.5} h={0.7} tex={artCanvas(47, ['#d1a35a', '#6c7f86', '#efe2cf', '#3a3a38', '#b7735b'])} m={m} />
    </group>
  );
}
const ZD_X1 = 5.1, ZD_X2 = 5.95; // Zimmer door opening in the purple wall
export const POLE: V3 = [4.5, 0, 1.85]; // max. clearance (≈1.30 m to everything), found by grid search

/** Floor-to-ceiling dance pole (Ø 45 mm chrome); keep ~1 m free around it. */
function Pole({ p, m }: { p: V3; m: Mats }) {
  return (
    <group position={p}>
      <Cyl p={[0, H / 2, 0]} r={0.0225} h={H} m={m.chrome} seg={24} />
    </group>
  );
}

// ---- Bedroom -----------------------------------------------------------------------
export function Bed({ w, m }: { w: Woods; m: Mats }) {
  const [x1, x2, zf, zh] = [5.99, 7.46, 4.49, D - 0.01]; // 140 × 200 mattress + frame
  const plaid = useMemo(() => { const t = C.plaid(); return new THREE.MeshStandardMaterial({ map: t, roughness: 1, normalMap: m.linen.normalMap }); }, [m]);
  const duvet = useMemo(() => { const x = m.linen.clone(); x.color = new THREE.Color('#5f717c'); return x; }, [m]);
  const items = useMemo<[B6, string][]>(() => [
    [[6.08, 6.3, 1.09, 1.12, 6.55, 6.7], '#1c2a44'], [[6.09, 6.29, 1.12, 1.145, 6.56, 6.69], '#e8e4dc'], [[6.1, 6.3, 1.145, 1.17, 6.55, 6.69], '#20345a'],
    [[7.15, 7.25, 1.09, 1.14, 6.58, 6.66], '#d23b2e'],
  ], []);
  const cx = (x1 + x2) / 2;
  return (
    <group>
      {/* black steel frame */}
      {[[x1, x1 + 0.04], [x2 - 0.04, x2]].map(([a, b]) => <Box key={a} b={[a, b, 0.16, 0.3, zf, zh]} m={w.blackMetal} />)}
      <Box b={[x1, x2, 0.16, 0.3, zf, zf + 0.04]} m={w.blackMetal} />
      {[[x1, zf], [x2 - 0.04, zf], [x1, zh - 0.22], [x2 - 0.04, zh - 0.22]].map(([x, z], i) => <Box key={i} b={[x, x + 0.04, 0, 0.3, z, z + 0.04]} m={w.blackMetal} />)}
      {/* headboard with shelf and cubbies */}
      <Box b={[x1, x2, 0.3, 1.06, zh - 0.2, zh]} m={w.darkWood} />
      {[x1, x2 - 0.035].map((x) => <Box key={x} b={[x, x + 0.035, 0, 1.1, zh - 0.22, zh]} m={w.blackMetal} />)}
      <Box b={[x1, x2, 1.06, 1.09, zh - 0.22, zh]} m={w.blackMetal} />
      <Box b={[x1 + 0.03, x2 - 0.03, 0.97, 0.99, zh - 0.215, zh - 0.2]} m={m.lampOn} cast={false} />
      {[0, 1, 2].map((i) => <Box key={i} b={[x1 + 0.1 + i * 0.44, x1 + 0.48 + i * 0.44, 0.55, 0.9, zh - 0.205, zh - 0.2]} m={col('#2a211c', 0.9)} cast={false} />)}
      <ColorBoxes items={items} rough={0.6} />
      <RB p={[6.62, 1.13, 6.62]} s={[0.22, 0.08, 0.08]} r={0.035} m={col('#5a5d60', 0.6)} />
      {/* mattress + bedding */}
      <RB p={[cx, 0.42, (zf + zh - 0.2) / 2]} s={[1.4, 0.22, 2.0]} r={0.05} m={m.linen} />
      <RB p={[cx, 0.575, 5.15]} s={[1.46, 0.1, 1.15]} r={0.05} m={duvet} rot={[0, 0.02, 0]} />
      {[-1, 1].map((sd) => <RB key={sd} p={[cx + sd * 0.725, 0.47, 5.15]} s={[0.05, 0.24, 1.13]} r={0.024} m={duvet} rot={[0, 0.02, sd * 0.06]} />)}
      {[0.53, 0.31].map((y) => <RB key={y} p={[cx, y, (zf + zh - 0.2) / 2]} s={[1.405, 0.008, 2.005]} r={0.004} m={col('#d9d4ca', 1)} />)}
      <RB p={[cx + 0.3, 0.6, 5.95]} s={[0.75, 0.12, 0.5]} r={0.05} m={duvet} rot={[0.1, -0.3, 0]} />
      <RB p={[cx - 0.35, 0.6, 6.32]} s={[0.55, 0.11, 0.34]} r={0.05} m={col('#3d585c', 1)} />
      <RB p={[cx + 0.25, 0.64, 6.3]} s={[0.7, 0.16, 0.45]} r={0.075} m={m.linen} rot={[0.15, -0.1, 0]} />
      <RB p={[cx + 0.4, 0.7, 6.3]} s={[0.6, 0.15, 0.45]} r={0.06} m={plaid} rot={[0.35, -0.25, 0.05]} />
      <RB p={[cx - 0.15, 0.62, 4.85]} s={[0.5, 0.06, 0.4]} r={0.03} m={col('#c9b6a0', 1)} rot={[0, 0.5, 0.05]} />
    </group>
  );
}

export function BlackWardrobe({ w, m }: { w: Woods; m: Mats }) {
  const rackX1 = 4.42, rackX2 = 4.82, cx = (rackX1 + rackX2) / 2;
  const tubes = useMemo(() => {
    const out: B6[] = [], t = 0.02, posts = [3.8, 4.28, 5.08, 5.56];
    for (const z of posts) for (const x of [rackX1, rackX2 - t]) out.push([x, x + t, 0, 1.8, z - t / 2, z + t / 2]);
    for (const [a, b] of [[3.8, 4.28], [4.28, 5.08], [5.08, 5.56]]) for (const x of [rackX1, rackX2 - t]) out.push([x, x + t, 1.78, 1.8, a, b]);
    for (const z of posts) out.push([rackX1, rackX2, 1.78, 1.8, z - t / 2, z + t / 2]);
    return out;
  }, []);
  const clothes = useMemo(() => [
    ...hanging(cx, 3.82, 4.26, 1.7, 11, 0.6), ...hanging(cx, 4.3, 5.06, 1.7, 7, 0.95), ...hanging(cx, 5.1, 5.54, 1.7, 3, 1.0),
    ...stack(4.45, 4.79, 0.62, 3.85, 4.23, 5, 13), ...stack(4.45, 4.79, 0.27, 3.85, 4.23, 4, 17),
  ], []);
  return (
    <group>
      {/* black metal open wardrobe (176 × 180 × 40), built along local z, placed on the south wall facing north */}
      <group position={[2.52, 0, 11.15]} rotation={[0, Math.PI / 2, 0]}>
      {tubes.map((b, i) => <Box key={i} b={b} m={w.blackMetal} />)}
      {[[3.8, 4.28], [4.28, 5.08], [5.08, 5.56]].map(([a, b]) => <Cyl key={a} p={[cx, 1.7, (a + b) / 2]} r={0.011} h={b - a} rot={[Math.PI / 2, 0, 0]} m={w.blackMetal} />)}
      {[0.25, 0.6].map((y) => <Box key={y} b={[rackX1 + 0.02, rackX2 - 0.02, y, y + 0.02, 3.81, 4.27]} m={w.darkWood} />)}
      <Box b={[rackX1 + 0.02, rackX2 - 0.02, 0.6, 0.62, 4.29, 5.07]} m={w.darkWood} />
      {[0.05, 0.31].map((y) => <Box key={y} b={[rackX1 + 0.03, rackX2 - 0.02, y, y + 0.24, 4.32, 5.04]} m={w.blackFabric} />)}
      {[0.17, 0.43].map((y) => <Box key={y} b={[rackX2 - 0.02, rackX2 - 0.005, y, y + 0.02, 4.63, 4.73]} m={w.brass} />)}
      <ColorBoxes items={clothes} normalMap={m.sofa.normalMap} />
      </group>
    </group>
  );
}

export function Dresser({ w, m }: { w: Woods; m: Mats }) {
  const dresserTop = useMemo(() => stack(4.45, 4.85, 0.785, 3.81, 4.21, 3, 19, ['#3a3a3e', '#9fb0b8', '#2c2c30']), []);
  return (
    <group>
      {/* light-oak 3-drawer dresser in the corner next to the door */}
      <Box b={[4.42, 4.9, 0, 0.78, 3.705, 4.48]} m={w.lightOak} />
      {[[0.02, 0.27], [0.28, 0.52], [0.53, 0.77]].map(([a, b]) => <Box key={a} b={[4.9, 4.91, a, b, 3.715, 4.47]} m={w.lightOak} />)}
      <ColorBoxes items={dresserTop} normalMap={m.sofa.normalMap} />
      {[0, 1, 2, 3].map((i) => <Box key={i} b={[4.5 + i * 0.03, 4.84, 0.79 + i * 0.006, 0.794 + i * 0.006, 4.25 + i * 0.02, 4.27 + i * 0.02]} m={col(i % 2 ? '#e7c0b5' : '#bcd3e6', 0.6)} />)}
    </group>
  );
}

export function Nightstand({ w, m, on }: { w: Woods; m: Mats; on: boolean }) {
  return (
    <group>
      {/* nightstand + black lamp, right of the bed */}
      <group position={[0.4, 0, 0]}>
      <Box b={[5.5, 5.9, 0, 0.55, 6.32, 6.72]} m={w.lightOak} />
      {[[0.02, 0.27], [0.28, 0.53]].map(([a, b]) => <Box key={a} b={[5.51, 5.89, a, b, 6.31, 6.32]} m={w.lightOak} />)}
      <Box b={[5.56, 5.64, 0.55, 0.558, 6.38, 6.52]} m={m.black} />
      <Box b={[5.66, 5.84, 0.55, 0.565, 6.4, 6.52]} m={col('#2a2522', 0.5)} />
      <Cyl p={[5.82, 0.56, 6.62]} r={0.055} h={0.015} m={m.black} />
      <Cyl p={[5.8, 0.72, 6.6]} r={0.006} h={0.32} rot={[0.2, 0, 0.12]} m={m.black} />
      <group position={[5.77, 0.9, 6.55]} rotation={[0.9, 0, 0.3]}>
        <mesh material={m.black} castShadow><cylinderGeometry args={[0.03, 0.07, 0.11, 24, 1, true]} /></mesh>
        <mesh position={[0, -0.04, 0]} material={on ? m.lampOn : m.whiteMatt}><sphereGeometry args={[0.025, 12, 8]} /></mesh>
      </group>
      </group>
    </group>
  );
}

export function StandingMirror({ w, m, room = 'Zimmer' }: { w: Woods; m: Mats; room?: string }) {
  return (
    <group>
      {/* standing mirror leaning against the east wall */}
      <group position={[W - 0.23, 0, 5.78]} rotation={[0, Math.PI / 2, 0]}><group rotation={[0.14, 0, 0]}>
        {([[-0.22, -0.2, 0, 1.62], [0.2, 0.22, 0, 1.62], [-0.22, 0.22, 0, 0.02], [-0.22, 0.22, 1.6, 1.62]] as const).map(([a, b, y1, y2], i) => (
          <Box key={i} b={[a, b, y1, y2, 0, 0.02]} m={w.blackMetal} />
        ))}
        <Mirror p={[0, 0.81, -0.001]} w={0.4} h={1.58} room={room} />
        {[-0.08, 0.08].map((x) => <mesh key={x} position={[x, 1.7, 0.01]} material={w.blackMetal}><torusGeometry args={[0.07, 0.006, 8, 24, Math.PI]} /></mesh>)}
        {[-0.2, 0.2].map((x) => <mesh key={x} position={[x, 1.66, -0.02]} material={m.whiteMatt}><sphereGeometry args={[0.05, 16, 12]} /></mesh>)}
        {Array.from({ length: 9 }, (_, i) => (
          <mesh key={i} position={[-0.17 + (i % 2) * 0.34 + (i % 2 ? -1 : 1) * i * 0.012, 1.5 - i * 0.14, -0.02]} rotation={[Math.PI / 2, 0, 0]} material={i % 2 ? col('#c6a55a', 0.3, 1) : m.black}>
            <cylinderGeometry args={[0.045, 0.045, 0.004, 24]} />
          </mesh>
        ))}
      </group></group>
    </group>
  );
}

function BedroomStuff({ w, m, on }: { w: Woods; m: Mats; on: boolean }) {
  return (
    <group>
      {/* black steel shelf in the storage room, against its east wall, opening west */}
      <group position={[-2.41, 0, 11.84]} rotation={[0, Math.PI / 2, 0]}><BlackWardrobe w={w} m={m} /></group>
      {/* light-oak dresser (MALM-style) in the storage room, east wall below the black shelf, drawers facing west */}
      <group position={[8.74, 0, 10.2]} rotation={[0, Math.PI, 0]}><Dresser w={w} m={m} /></group>
      {/* nightstand on the open (east) side of the bed head */}
      <Nightstand w={w} m={m} on={on} />
      {/* pictures: above the headboard and on the wall along the bed */}
      <Pic p={[5.15, 1.42, D]} w={1.0} h={0.7} tex={C.milkyWay()} rotY={Math.PI} frame={w.pine} depth={0.025} />
      <Pic p={[4.41, 1.15, 5.55]} w={0.4} h={0.75} tex={C.figure()} rotY={Math.PI / 2} depth={0.003} />
      <Pic p={[4.41, 1.4, 4.95]} w={0.23} h={0.3} tex={C.photo()} rotY={Math.PI / 2} frame={m.white} mat={0.03} />
    </group>
  );
}

export function Bedroom({ m, lightsOn }: { m: Mats; lightsOn: boolean }) {
  const w = useWoods(m);
  return (
    <group>
      {/* bed in the south-west corner, headboard on the south wall */}
      <group position={[-1.57, 0, 0]}><Bed w={w} m={m} /></group>
      <BedroomStuff w={w} m={m} on={lightsOn} />
      <Box b={[W - 0.13, W - 0.07, H - 0.03, H, 4.2, 5.7]} m={m.whiteMatt} />
      <WalnutRacks m={m} />
      {/* desk against the south wall in the south-east corner, facing the wall; chair in front of it */}
      <group position={[12.8, 0, D]} rotation={[0, Math.PI, 0]}><Desk w={w} m={m} on={lightsOn} /></group>
      <GamingChair p={[7.5, 0, 5.45]} rotY={0.15} w={w} />
    </group>
  );
}

// ---- Bamboo clothes racks (bedroom north wall) ----------------------------------
/** Leaning A-frame: 39 cm deep at the floor, 18 cm at the top (160 cm). Back = local x2 (wall side). */
export function WalnutRacks({ m }: { m: Mats }) {
  const w = useWoods(m);
  const x2 = 4.32, Ht = 1.6, d = (y: number) => 0.39 - 0.21 * y / Ht, fx = (y: number) => x2 - d(y);
  const lean = Math.atan2(0.21, Ht), len = Math.hypot(0.21, Ht);
  const units: [number, number][] = [[3.76, 4.54], [4.88, 5.66]]; // 190 × 160 overall
  const parts = useMemo(() => {
    const out: B6[] = [];
    const posts = (a: number, b: number) => { for (const z of [a, b - 0.03]) out.push([x2 - 0.03, x2, 0, Ht, z, z + 0.03]); };
    const rail = (y: number, a: number, b: number) => out.push([fx(y + 0.02), x2, y, y + 0.02, a, b]);
    for (const [a, b] of units) {
      posts(a, b);
      rail(1.5, a, b);
      for (let i = 0; i < 4; i++) { const x = fx(0.14) + 0.01 + i * 0.09; out.push([x, x + 0.06, 0.12, 0.14, a + 0.03, b - 0.03]); }
      for (const z of [a, b - 0.03]) out.push([fx(Ht), x2, 1.55, Ht, z, z + 0.03]);
    }
    posts(4.54, 4.88);
    for (const y of [0.15, 0.45, 0.75, 1.05, 1.32, 1.58]) rail(y, 4.54, 4.88);
    return out;
  }, []);
  const frontZ = [...units.flatMap(([a, b]) => [a, b - 0.03]), 4.54, 4.85];
  const rodX = x2 - d(1.34) / 2;
  const clothes = useMemo(() => [
    ...hanging(rodX, units[0][0], units[0][1], 1.34, 23, 0.9, ['#1c1c1e', '#e8e4dc', '#9fb7c7', '#d9c4b0', '#3d4a3a', '#2a2a2e', '#f2efe9']),
    ...hanging(rodX, units[1][0], units[1][1], 1.34, 29, 0.95, ['#e8e4dc', '#8a8f9a', '#1c1c1e', '#7a2f2f', '#2f3b5a', '#cfd6dc', '#b23a2e']),
    ...stack(fx(1.52) + 0.01, x2 - 0.01, 1.52, 3.82, 4.15, 5, 31), ...stack(fx(1.52) + 0.01, x2 - 0.01, 1.52, 4.2, 4.5, 3, 37),
    ...stack(fx(1.52) + 0.01, x2 - 0.01, 1.52, 4.93, 5.28, 4, 41, ['#8fb0d0', '#6b8fb0', '#c9a56b', '#3a3a3a']), ...stack(fx(1.52) + 0.01, x2 - 0.01, 1.52, 5.3, 5.62, 3, 43),
    ...[0.17, 0.47, 0.77].map((y, i) => [[fx(y + 0.1) + 0.02, x2 - 0.03, y, y + 0.1, 4.58, 4.84], ['#2a2522', '#d9d4ca', '#5a4636'][i]] as [B6, string]),
  ], []);
  return (
    <group position={[2.63, 0, 8.03]} rotation={[0, Math.PI / 2, 0]}>
      {parts.map((b, i) => <Box key={i} b={b} m={w.bamboo} />)}
      {frontZ.map((z) => (
        <group key={z} position={[fx(0), 0, z]} rotation={[0, 0, -lean]}>
          <Box b={[0, 0.03, 0, len, 0, 0.03]} m={w.bamboo} />
        </group>
      ))}
      {units.map(([a, b]) => <Cyl key={a} p={[rodX, 1.34, (a + b) / 2]} r={0.013} h={b - a - 0.06} rot={[Math.PI / 2, 0, 0]} m={w.bamboo} />)}
      <ColorBoxes items={clothes} normalMap={m.sofa.normalMap} />
    </group>
  );
}
