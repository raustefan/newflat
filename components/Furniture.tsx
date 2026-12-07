'use client';
import { useMemo } from 'react';
import * as THREE from 'three';
import { useMats, type Mats } from '@/lib/materials';
import { Box, RB, Model, SwingDoor, ColorBoxes, type B6 } from './parts';
import { Living, Bedroom } from './OurFurniture';
import { H, D, W } from '@/lib/plan';

type V3 = [number, number, number];
export const Cyl = ({ p, r, h, m, rt, seg = 32, rot }: { p: V3; r: number; h: number; m: THREE.Material; rt?: number; seg?: number; rot?: V3 }) => (
  <mesh position={p} rotation={rot} material={m} castShadow receiveShadow>
    <cylinderGeometry args={[rt ?? r, r, h, seg]} />
  </mesh>
);

// ---- Kitchen (west wall) ------------------------------------------------------
const KT = 0.87; // worktop underside
const KW = 0.91; // worktop top

function Kitchen({ m }: { m: Mats }) {
  const fronts: B6[] = [];
  const handles: B6[] = [];
  const g = 0.0015;
  // base run fronts at x 0.58‥0.6, segments along z
  const drawer = (z1: number, z2: number, ys: [number, number][]) => ys.forEach(([y1, y2]) => {
    fronts.push([0.58, 0.6, y1 + g, y2 - g, z1 + g, z2 - g]);
    handles.push([0.6, 0.618, y2 - 0.05, y2 - 0.038, (z1 + z2) / 2 - 0.08, (z1 + z2) / 2 + 0.08]);
  });
  drawer(0.62, 1.04, [[0.1, 0.36], [0.36, 0.62], [0.62, KT]]);
  drawer(1.64, 2.18, [[0.1, KT]]);
  drawer(2.18, 2.72, [[0.1, KT]]);
  // tall fridge unit
  fronts.push([0.58, 0.6, 0.1 + g, 0.88 - g, 0.01, 0.62 - g]);
  handles.push([0.6, 0.618, 0.6, 0.85, 0.55, 0.562]);
  // wall cabinets (4 doors) – handles along the bottom edge
  const wc = [0.62, 1.145, 1.67, 2.195, 2.72];
  for (let i = 0; i < 4; i++) {
    fronts.push([0.35, 0.37, 1.45 + g, 2.25, wc[i] + g, wc[i + 1] - g]);
    handles.push([0.37, 0.388, 1.47, 1.482, (wc[i] + wc[i + 1]) / 2 - 0.08, (wc[i] + wc[i + 1]) / 2 + 0.08]);
  }

  return (
    <group>
      {/* carcasses */}
      <Box b={[0, 0.58, 0.1, KT, 0.62, 2.18]} m={m.white} />
      <Box b={[0, 0.58, 0.1, 0.68, 2.18, 2.72]} m={m.white} />
      <Box b={[0, 0.58, 0, 2.25, 0, 0.62]} m={m.white} />
      <Box b={[0, 0.35, 1.45, 2.25, 0.62, 2.72]} m={m.white} />
      {/* plinths */}
      <Box b={[0, 0.54, 0, 0.1, 0.62, 2.72]} m={m.anthracite} />
      {fronts.map((b, i) => <Box key={'f' + i} b={b} m={m.white} />)}
      {handles.map((b, i) => <Box key={'h' + i} b={b} m={m.steel} />)}
      {/* fridge: interior + openable door (hinged at the wall, swings into the free zone) */}
      <Box b={[0.58, 0.584, 0.9, 2.22, 0.03, 0.59]} m={m.whiteMatt} cast={false} />
      {[1.2, 1.5, 1.8].map((y) => <Box key={y} b={[0.58, 0.586, y, y + 0.006, 0.03, 0.59]} m={m.glass} cast={false} />)}
      <Box b={[0.584, 0.59, 0.9, 1.0, 0.1, 0.17]} m={m.white} cast={false} />
      <Box b={[0.584, 0.59, 1.21, 1.32, 0.3, 0.38]} m={m.mustard} cast={false} />
      <Box b={[0.584, 0.59, 1.51, 1.58, 0.15, 0.45]} m={m.terracotta} cast={false} />
      <SwingDoor label="Kühlschrank" hinge={[0.595, 0.012]} angle0={0} sweep={Math.PI / 2 * 0.95} width={0.6} thick={0.02}>
        <Box b={[-0.01, 0.01, 0.88 + g, 2.25, 0, 0.6]} m={m.white} />
        <Box b={[0.01, 0.028, 0.92, 1.25, 0.535, 0.547]} m={m.steel} />
        <Box b={[-0.03, -0.01, 1.0, 1.06, 0.05, 0.55]} m={m.whiteMatt} />
        <Box b={[-0.03, -0.01, 1.4, 1.46, 0.05, 0.55]} m={m.whiteMatt} />
      </SwingDoor>
      {/* oven */}
      <Box b={[0.58, 0.6, 0.13, 0.72, 1.04, 1.64]} m={m.blackGlass} />
      <Box b={[0.58, 0.6, 0.72, 0.86, 1.04, 1.64]} m={m.black} />
      <Box b={[0.6, 0.625, 0.66, 0.675, 1.1, 1.58]} m={m.steel} />
      <Box b={[0.598, 0.6005, 0.77, 0.81, 1.3, 1.38]} m={m.lampOn} cast={false} />
      {[1.12, 1.2, 1.48, 1.56].map((z) => <Cyl key={z} p={[0.605, 0.79, z]} r={0.015} h={0.012} rot={[0, 0, Math.PI / 2]} m={m.steel} />)}
      {/* worktop with sink cut-out */}
      <Box b={[0, 0.62, KT, KW, 0.62, 2.2]} m={m.worktop} />
      <Box b={[0, 0.62, KT, KW, 2.65, 2.72]} m={m.worktop} />
      <Box b={[0, 0.08, KT, KW, 2.2, 2.65]} m={m.worktop} />
      <Box b={[0.5, 0.62, KT, KW, 2.2, 2.65]} m={m.worktop} />
      <Box b={[0, 0.58, 2.25, 2.27, 0, 0.62]} m={m.white} />
      {/* sink basin */}
      <Box b={[0.08, 0.5, 0.7, 0.71, 2.2, 2.65]} m={m.steel} />
      <Box b={[0.08, 0.088, 0.7, KW, 2.2, 2.65]} m={m.steel} />
      <Box b={[0.492, 0.5, 0.7, KW, 2.2, 2.65]} m={m.steel} />
      <Box b={[0.08, 0.5, 0.7, KW, 2.2, 2.208]} m={m.steel} />
      <Box b={[0.08, 0.5, 0.7, KW, 2.642, 2.65]} m={m.steel} />
      <Cyl p={[0.29, 0.712, 2.425]} r={0.035} h={0.004} m={m.chrome} />
      {/* faucet */}
      <Cyl p={[0.05, KW + 0.025, 2.425]} r={0.026} h={0.05} m={m.chrome} />
      <Cyl p={[0.05, KW + 0.17, 2.425]} r={0.012} h={0.26} m={m.chrome} />
      <mesh position={[0.14, KW + 0.3, 2.425]} material={m.chrome} castShadow><torusGeometry args={[0.09, 0.012, 16, 32, Math.PI]} /></mesh>
      <Box b={[0.03, 0.07, KW + 0.08, KW + 0.095, 2.47, 2.53]} m={m.chrome} />
      {/* induction hob */}
      <mesh position={[0.3, KW + 0.003, 1.34]} rotation={[-Math.PI / 2, 0, Math.PI / 2]} material={m.hob} receiveShadow>
        <planeGeometry args={[0.58, 0.51]} />
      </mesh>
      {/* backsplash + extractor */}
      <Box b={[0, 0.012, KW, 1.45, 0.62, 2.72]} m={m.worktop} />
      <Box b={[0.03, 0.36, 1.43, 1.45, 1.06, 1.62]} m={m.steel} />
      {/* props */}
      <Cyl p={[0.28, KW + 0.11, 0.82]} r={0.075} rt={0.065} h={0.22} m={m.steel} />
      <Box b={[0.265, 0.295, KW + 0.14, KW + 0.2, 0.89, 0.91]} m={m.black} />
      <Box b={[0.08, 0.42, KW, KW + 0.02, 1.8, 2.1]} m={m.oak} />
      <Cyl p={[0.12, KW + 0.14, 2.0]} r={0.035} h={0.28} m={m.darkGlass} />
      <Model id="ceramic_vase_01" pos={[0.25, KW, 1.95]} scale={0.6} />
    </group>
  );
}

// ---- Living / dining -------------------------------------------------------------
export function Frame({ p, w, h, rotY = 0, tex, m }: { p: V3; w: number; h: number; rotY?: number; tex: THREE.Texture; m: Mats }) {
  const art = useMemo(() => new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85 }), [tex]);
  const f = 0.025, d = 0.025;
  return (
    <group position={p} rotation={[0, rotY, 0]}>
      <Box b={[-w / 2, w / 2, -h / 2, -h / 2 + f, 0, d]} m={m.oakDark} />
      <Box b={[-w / 2, w / 2, h / 2 - f, h / 2, 0, d]} m={m.oakDark} />
      <Box b={[-w / 2, -w / 2 + f, -h / 2, h / 2, 0, d]} m={m.oakDark} />
      <Box b={[w / 2 - f, w / 2, -h / 2, h / 2, 0, d]} m={m.oakDark} />
      <Box b={[-w / 2 + f, w / 2 - f, -h / 2 + f, h / 2 - f, 0, 0.008]} m={m.paper} />
      <mesh position={[0, 0, 0.009]} material={art}><planeGeometry args={[w - 0.2, h - 0.2]} /></mesh>
      <mesh position={[0, 0, d - 0.004]} material={m.glass}><planeGeometry args={[w - 2 * f, h - 2 * f]} /></mesh>
    </group>
  );
}

/** Sheer linen curtain hanging from the ceiling track, gathered into soft folds. */
export function Curtain({ x, z1, z2, m }: { x: number; z1: number; z2: number; m: Mats }) {
  const geo = useMemo(() => {
    const w = z2 - z1, h = H - 0.06, folds = Math.round(w / 0.09);
    const g = new THREE.PlaneGeometry(w, h, folds * 8, 24);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const u = (p.getX(i) + w / 2) / w, v = (p.getY(i) + h / 2) / h;
      const a = u * folds * Math.PI * 2;
      p.setZ(i, (Math.sin(a + 0.9 * Math.sin(u * 5.3)) * 0.024 + Math.sin(a * 0.43 + 1.3) * 0.014) * (0.7 + 0.3 * v) + Math.sin(u * 7.3 + v * 2) * 0.006);
    }
    g.computeVertexNormals();
    return g;
  }, [z1, z2]);
  return <mesh geometry={geo} material={m.curtain} position={[x, (H - 0.06) / 2 + 0.01, (z1 + z2) / 2]} rotation={[0, Math.PI / 2, 0]} castShadow receiveShadow />;
}

// ---- Bathroom --------------------------------------------------------------------
function Bathroom({ m }: { m: Mats }) {
  const hose = useMemo(() => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.06, 1.02, 6.1), new THREE.Vector3(0.1, 0.7, 6.05), new THREE.Vector3(0.09, 0.55, 6.15),
    new THREE.Vector3(0.08, 0.9, 6.2), new THREE.Vector3(0.07, 1.6, 6.12), new THREE.Vector3(0.07, 1.78, 6.1),
  ]), 64, 0.008, 8), []);
  const bottles = useMemo(() => ['#2f5d62', '#e8e1d5', '#b46a4a', '#ffffff'].map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.3 })), []);
  return (
    <group>
      {/* walk-in shower: glass panel, profile, stabiliser bar */}
      <Box b={[0.012, 0.92, 0, 2.0, 5.596, 5.604]} m={m.glass} cast={false} receive={false} />
      <Box b={[0.012, 0.03, 0, 2.0, 5.588, 5.612]} m={m.chrome} />
      <Cyl p={[0.88, 1.98, (5.6 + D) / 2]} r={0.01} h={D - 5.6} rot={[Math.PI / 2, 0, 0]} m={m.chrome} />
      {/* shower set on the west wall */}
      <Cyl p={[0.05, 1.45, 6.1]} r={0.012} h={0.9} m={m.chrome} />
      <Box b={[0.012, 0.05, 0.99, 1.03, 6.07, 6.13]} m={m.chrome} />
      <Box b={[0.012, 0.05, 1.87, 1.91, 6.07, 6.13]} m={m.chrome} />
      <Box b={[0.012, 0.08, 1.0, 1.07, 5.92, 6.2]} m={m.chrome} />
      <Cyl p={[0.09, 1.08, 6.15]} r={0.012} h={0.05} m={m.chrome} />
      <mesh geometry={hose} material={m.chrome} castShadow />
      <group position={[0.07, 1.8, 6.1]} rotation={[0, 0, -0.5]}>
        <Cyl p={[0, -0.08, 0]} r={0.012} h={0.16} m={m.chrome} />
        <Cyl p={[0.0, 0.03, 0]} r={0.045} rt={0.05} h={0.03} m={m.chrome} rot={[0, 0, -1.2]} />
      </group>
      {/* bottles on the installation-wall shelf */}
      {[[0.25, 0.1], [0.36, 0.13], [0.5, 0.08], [0.62, 0.12]].map(([x, h], i) => (
        <mesh key={i} position={[x, 1.15 + h / 2, 6.63]} material={bottles[i]} castShadow><cylinderGeometry args={[0.028, 0.03, h, 24]} /></mesh>
      ))}
      {/* mirror edge + LED bar above */}
      <Box b={[1.325, 1.935, 1.215, 1.225, D - 0.012, D]} m={m.steel} />
      <Box b={[1.325, 1.935, 2.015, 2.025, D - 0.012, D]} m={m.steel} />
      <Box b={[1.325, 1.335, 1.215, 2.025, D - 0.012, D]} m={m.steel} />
      <Box b={[1.925, 1.935, 1.215, 2.025, D - 0.012, D]} m={m.steel} />
      <Box b={[1.4, 1.86, 2.07, 2.1, D - 0.06, D]} m={m.steel} />
      <Box b={[1.41, 1.85, 2.068, 2.07, D - 0.055, D - 0.01]} m={m.lampOn} cast={false} />
      {/* wall-hung washbasin */}
      {([[1.33, 1.93, 0.7, 0.86, 6.42, 6.52], [1.33, 1.93, 0.7, 0.86, 6.07, 6.13], [1.33, 1.39, 0.7, 0.86, 6.13, 6.42],
        [1.87, 1.93, 0.7, 0.86, 6.13, 6.42], [1.39, 1.87, 0.7, 0.73, 6.13, 6.42]] as B6[]).map((b, i) => <Box key={i} b={b} m={m.ceramic} />)}
      <Cyl p={[1.63, 0.732, 6.27]} r={0.022} h={0.004} m={m.chrome} />
      <Cyl p={[1.63, 0.94, 6.47]} r={0.022} h={0.16} m={m.chrome} />
      <Box b={[1.615, 1.645, 0.99, 1.015, 6.33, 6.47]} m={m.chrome} />
      <Box b={[1.62, 1.64, 1.02, 1.035, 6.43, 6.5]} m={m.chrome} />
      <Cyl p={[1.63, 0.58, 6.3]} r={0.018} h={0.24} m={m.chrome} />
      <Cyl p={[1.63, 0.46, 6.41]} r={0.018} h={0.22} rot={[Math.PI / 2, 0, 0]} m={m.chrome} />
      <Cyl p={[1.43, 0.92, 6.47]} r={0.03} h={0.12} m={m.darkGlass} />
      <Cyl p={[1.84, 0.91, 6.47]} r={0.03} h={0.1} m={m.ceramic} />
      {/* wall-hung WC + flush plate */}
      <RB p={[2.58, 0.31, 6.26]} s={[0.36, 0.22, 0.52]} r={0.1} m={m.ceramic} />
      <RB p={[2.58, 0.435, 6.24]} s={[0.37, 0.03, 0.49]} r={0.015} m={m.ceramic} />
      <RB p={[2.58, 0.465, 6.25]} s={[0.36, 0.028, 0.47]} r={0.014} m={m.ceramic} />
      <Box b={[2.48, 2.68, 0.98, 1.13, 6.512, 6.52]} m={m.white} />
      <Box b={[2.49, 2.575, 0.99, 1.12, 6.51, 6.512]} m={m.steel} cast={false} />
      <Box b={[2.585, 2.67, 0.99, 1.12, 6.51, 6.512]} m={m.steel} cast={false} />
      {/* toilet-roll holder */}
      <Box b={[2.975, 2.99, 0.68, 0.73, 6.1, 6.14]} m={m.chrome} />
      <Cyl p={[2.93, 0.7, 6.24]} r={0.055} h={0.1} rot={[Math.PI / 2, 0, 0]} m={m.paper} />
      {/* towel radiator + towel */}
      <Box b={[0.03, 0.05, 0.3, 1.5, 4.92, 4.94]} m={m.white} />
      <Box b={[0.03, 0.05, 0.3, 1.5, 5.44, 5.46]} m={m.white} />
      {Array.from({ length: 14 }, (_, i) => <Box key={i} b={[0.03, 0.055, 0.36 + i * 0.08, 0.38 + i * 0.08, 4.94, 5.44]} m={m.white} />)}
      <RB p={[0.075, 1.15, 5.19]} s={[0.035, 0.55, 0.42]} r={0.012} m={m.throw} />
      <RB p={[0.075, 1.43, 5.19]} s={[0.06, 0.05, 0.42]} r={0.02} m={m.throw} />
      {/* bath mat */}
      <Box b={[0.95, 1.28, 0, 0.01, 5.7, 6.3]} m={m.linen} cast={false} />
    </group>
  );
}

// ---- Storage room + entrance -----------------------------------------------------
const STORAGE_BOXES: [B6, string][] = ([[0.42, 3.95, 0.3, '#b48d5e'], [0.42, 4.4, 0.25, '#e9e5dc'], [0.82, 4.0, 0.28, '#b48d5e'],
  [0.82, 4.75, 0.3, '#5b6670'], [1.22, 4.1, 0.25, '#e9e5dc'], [1.22, 5.3, 0.3, '#b48d5e'], [1.62, 4.5, 0.32, '#b48d5e'], [0.02, 5.4, 0.36, '#3d4f5a'],
  [2.02, 4.2, 0.3, '#e9e5dc'], [2.02, 5.0, 0.28, '#b48d5e']] as [number, number, number, string][]).map(([y, z, h, c]) => [[3.98, 4.3, y + 0.02, y + 0.02 + h, z - 0.18, z + 0.18], c]);

function Storage({ m }: { m: Mats }) {
  const z = 6.09; // washing machine front (faces north)
  return (
    <group>
      <RB p={[3.95, 0.425, z + 0.3]} s={[0.6, 0.85, 0.6]} r={0.02} m={m.white} />
      <mesh position={[3.95, 0.45, z - 0.005]} material={m.chrome} castShadow><torusGeometry args={[0.16, 0.02, 16, 48]} /></mesh>
      <mesh position={[3.95, 0.45, z - 0.01]} rotation={[0, Math.PI, 0]} material={m.blackGlass}><circleGeometry args={[0.15, 48]} /></mesh>
      <Box b={[3.67, 4.23, 0.72, 0.82, z - 0.004, z]} m={m.whiteMatt} cast={false} />
      <Box b={[3.95, 4.07, 0.75, 0.79, z - 0.006, z - 0.004]} m={m.screen} cast={false} />
      <Cyl p={[4.15, 0.77, z - 0.01]} r={0.025} h={0.02} rot={[Math.PI / 2, 0, 0]} m={m.steel} />
      <Cyl p={[3.95, 0.97, z + 0.3]} r={0.2} rt={0.22} h={0.24} m={m.cardboard} />
      {/* shelving */}
      {[3.95, 4.31].flatMap((x) => [3.74, 5.88].map((z) => <Box key={`${x}${z}`} b={[x, x + 0.02, 0, 2.1, z, z + 0.02]} m={m.anthracite} />))}
      {[0.4, 0.8, 1.2, 1.6, 2.0].map((y) => <Box key={y} b={[3.95, 4.33, y, y + 0.02, 3.74, 5.9]} m={m.white} />)}
      <ColorBoxes items={STORAGE_BOXES} rough={0.95} />
      {/* distribution board */}
      <Box b={[3.25, 3.85, 1.3, 2.1, 3.7, 3.715]} m={m.white} />
      <Box b={[3.27, 3.83, 1.32, 2.08, 3.715, 3.717]} m={m.whiteMatt} cast={false} />
      {/* vacuum */}
      <RB p={[3.3, 0.15, 6.5]} s={[0.26, 0.3, 0.3]} r={0.08} m={m.anthracite} />
      <Cyl p={[3.3, 0.7, 6.6]} r={0.015} h={0.9} m={m.steel} rot={[0.12, 0, 0]} />
    </group>
  );
}

/** Coats hanging inside the L-shaped wall next to the entrance. */
function CoatNiche({ m }: { m: Mats }) {
  const coats = useMemo(() => ['#2b3442', '#a8865c', '#1d1d1f', '#59603f', '#4a3a36'].map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.95, normalMap: m.sofa.normalMap, normalScale: new THREE.Vector2(0.6, 0.6) })), [m]);
  const z = 2.82;
  return (
    <group>
      <Box b={[0.08, 1.38, 1.72, 1.8, z, z + 0.025]} m={m.oak} />
      {[0.25, 0.5, 0.75, 1.0, 1.25].map((x, i) => (
        <group key={x}>
          <Cyl p={[x, 1.74, z + 0.06]} r={0.008} h={0.07} rot={[Math.PI / 2, 0, 0]} m={m.anthracite} />
          {i !== 3 && (
            <group position={[x, 1.7, z + 0.13]} rotation={[0.04, (i - 2) * 0.08, 0]}>
              <RB p={[0, -0.1, 0]} s={[0.42, 0.16, 0.1]} r={0.05} m={coats[i]} />
              <RB p={[0, -0.58 - (i % 2) * 0.08, 0]} s={[0.4, 0.85 + (i % 2) * 0.15, 0.06]} r={0.025} m={coats[i]} />
              <Box b={[-0.004, 0.004, -1.0, -0.2, 0.03, 0.032]} m={m.black} cast={false} />
              <RB p={[-0.2, -0.5, 0.01]} s={[0.06, 0.62, 0.06]} r={0.025} m={coats[i]} rot={[0, 0, 0.05]} />
              <RB p={[0.2, -0.5, 0.01]} s={[0.06, 0.62, 0.06]} r={0.025} m={coats[i]} rot={[0, 0, -0.05]} />
            </group>
          )}
        </group>
      ))}
      <RB p={[1.0, 1.25, z + 0.07]} s={[0.05, 0.75, 0.03]} r={0.015} m={m.mustard} />
      {[[0.3, 0], [0.42, 0], [0.75, 0.2], [0.87, 0.2], [1.12, -0.1]].map(([x, r], i) => (
        <RB key={i} p={[x, 0.05, 3.2]} s={[0.1, 0.1, 0.28]} r={0.035} m={i < 2 ? m.anthracite : i < 4 ? m.whiteMatt : m.terracotta} rot={[0, r, 0]} />
      ))}
    </group>
  );
}

function Entrance({ m }: { m: Mats }) {
  return (
    <group>
      <Box b={[0.8, 1.6, 0.42, 0.45, 4.25, 4.6]} m={m.oak} />
      <Box b={[0.82, 0.85, 0, 0.42, 4.27, 4.58]} m={m.oak} />
      <Box b={[1.55, 1.58, 0, 0.42, 4.27, 4.58]} m={m.oak} />
      <Box b={[0.82, 1.58, 0.12, 0.14, 4.27, 4.58]} m={m.oak} />
      <RB p={[1.0, 0.185, 4.42]} s={[0.1, 0.09, 0.27]} r={0.03} m={m.anthracite} />
      <RB p={[1.12, 0.185, 4.42]} s={[0.1, 0.09, 0.27]} r={0.03} m={m.anthracite} />
      <RB p={[1.35, 0.04, 4.15]} s={[0.1, 0.08, 0.28]} r={0.03} m={m.terracotta} rot={[0, 0.3, 0]} />
      <CoatNiche m={m} />
    </group>
  );
}

export default function Furniture({ lightsOn }: { lightsOn: boolean }) {
  const m = useMats();
  return (
    <group>
      <Kitchen m={m} />
      <Living m={m} lightsOn={lightsOn} />
      <Bedroom m={m} lightsOn={lightsOn} />
      <Bathroom m={m} />
      <Storage m={m} />
      <Entrance m={m} />
      <Model id="potted_plant_02" pos={[8.05, -0.02, 0.27]} scale={1.1} />
    </group>
  );
}
