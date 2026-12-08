'use client';
import { createContext, useContext, useMemo } from 'react';
import { useTexture } from '@react-three/drei';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

// All box geometry carries world-space UVs in metres, so `size` = real-world tile size.
function prep(t: THREE.Texture, size: number, srgb = false, rot = 0) {
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1 / size, 1 / size);
  t.rotation = rot;
  t.anisotropy = 16;
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.needsUpdate = true;
  return t;
}

const rnd = (() => { let s = 7; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })();

/** Rift-sawn light oak veneer: fine vertical grain with gentle waviness and knots. */
function oakCanvas() {
  const c = document.createElement('canvas');
  c.width = c.height = 1024;
  const g = c.getContext('2d')!;
  g.fillStyle = '#c99a62';
  g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 520; i++) {
    const x = rnd() * 1024, w = 0.5 + rnd() * 2.6, dark = rnd() < 0.6;
    g.strokeStyle = dark ? `rgba(120,78,40,${0.05 + rnd() * 0.18})` : `rgba(235,196,140,${0.05 + rnd() * 0.15})`;
    g.lineWidth = w;
    g.beginPath();
    const amp = 2 + rnd() * 8, f = 0.002 + rnd() * 0.006, ph = rnd() * 6;
    for (let y = -10; y <= 1034; y += 16) g.lineTo(x + Math.sin(y * f + ph) * amp, y);
    g.stroke();
  }
  for (let k = 0; k < 5; k++) { // small pin knots
    const x = rnd() * 1024, y = rnd() * 1024;
    const gr = g.createRadialGradient(x, y, 0, x, y, 9);
    gr.addColorStop(0, 'rgba(70,40,18,0.7)');
    gr.addColorStop(1, 'rgba(70,40,18,0)');
    g.fillStyle = gr;
    g.beginPath(); g.ellipse(x, y, 4, 12, 0, 0, Math.PI * 2); g.fill();
  }
  const t = prep(new THREE.CanvasTexture(c), 0.9, true);
  t.repeat.y = 1 / 2.4; // one grain tile per door height → no visible seam
  return t;
}

/** White 30×60 wall tiles, stack bond, light grey joints. */
function wallTileCanvas() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 1024;
  const g = c.getContext('2d')!;
  g.fillStyle = '#f4f4f2';
  g.fillRect(0, 0, 512, 1024);
  g.fillStyle = '#c9c9c6';
  g.fillRect(0, 0, 512, 3); g.fillRect(0, 512, 512, 3);
  g.fillRect(0, 0, 3, 1024); g.fillRect(256, 0, 3, 1024);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1 / 0.6, 1 / 1.2);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** Abstract print for the frames on the wall. */
export function artCanvas(seed: number, palette: string[]) {
  const c = document.createElement('canvas');
  c.width = 600; c.height = 800;
  const g = c.getContext('2d')!;
  g.fillStyle = '#efe9df';
  g.fillRect(0, 0, 600, 800);
  let s = seed;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 5; i++) {
    g.fillStyle = palette[i % palette.length];
    g.globalAlpha = 0.85;
    g.beginPath();
    if (i % 2) g.arc(120 + r() * 360, 160 + r() * 480, 60 + r() * 140, 0, Math.PI * 2);
    else g.ellipse(150 + r() * 300, 200 + r() * 400, 40 + r() * 200, 20 + r() * 90, r() * 3, 0, Math.PI * 2);
    g.fill();
  }
  g.globalAlpha = 1;
  g.strokeStyle = '#2b2b2b'; g.lineWidth = 3;
  g.beginPath(); g.moveTo(80, 650); g.bezierCurveTo(240, 520, 360, 760, 520, 600); g.stroke();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Induction hob: black ceramic glass with printed zones. */
function hobCanvas() {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const g = c.getContext('2d')!;
  g.fillStyle = '#0b0b0c';
  g.fillRect(0, 0, 512, 512);
  g.strokeStyle = '#6a6a6a'; g.lineWidth = 2;
  for (const [x, y, r] of [[140, 140, 95], [370, 150, 75], [140, 380, 75], [370, 370, 100]]) {
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.arc(x, y, r - 10, 0, Math.PI * 2); g.stroke();
  }
  g.fillStyle = '#bbb'; g.font = '20px sans-serif';
  g.fillText('−  1  2  3  4  5  6  7  8  9  P  +', 30, 495);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const T = (id: string) => ({
  [`${id}_d`]: `/textures/${id}/diff.jpg`,
  [`${id}_n`]: `/textures/${id}/nor.jpg`,
  [`${id}_r`]: `/textures/${id}/rough.jpg`,
});

function useMaterialSet() {
  const t = useTexture({
    ...T('laminate_floor_02'), ...T('grey_tiles'), ...T('red_brick'), ...T('wood_floor_deck'),
    ...T('concrete_floor_02'),
    linen_n: '/textures/rough_linen/nor.jpg',
    plaster_n: '/textures/white_plaster_rough_01/nor.jpg',
  }) as Record<string, THREE.Texture>;

  return useMemo(() => {
    const S = (a: number, b: number, c: number) => new THREE.Color(a, b, c);
    const std = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(o);
    const plasterN = prep(t.plaster_n, 1.6);

    const floor = std({
      map: prep(t.laminate_floor_02_d, 1.62, true), normalMap: prep(t.laminate_floor_02_n, 1.62),
      roughnessMap: prep(t.laminate_floor_02_r, 1.62), color: S(1.55, 1.2, 0.78), roughness: 0.85,
      normalScale: new THREE.Vector2(0.6, 0.6),
    });
    const tile = std({
      map: prep(t.grey_tiles_d, 2.4, true), normalMap: prep(t.grey_tiles_n, 2.4),
      roughnessMap: prep(t.grey_tiles_r, 2.4), color: S(1.45, 1.75, 2.9), roughness: 0.7,
    });
    const brick = std({
      map: prep(t.red_brick_d, 1.25, true), normalMap: prep(t.red_brick_n, 1.25),
      roughnessMap: prep(t.red_brick_r, 1.25), color: S(0.95, 0.85, 0.82),
    });
    const deck = std({
      map: prep(t.wood_floor_deck_d, 1.6, true, Math.PI / 2), normalMap: prep(t.wood_floor_deck_n, 1.6, false, Math.PI / 2),
      roughnessMap: prep(t.wood_floor_deck_r, 1.6, false, Math.PI / 2), color: S(1.0, 1.25, 1.7),
    });
    const concrete = std({
      map: prep(t.concrete_floor_02_d, 3, true), normalMap: prep(t.concrete_floor_02_n, 3),
      roughnessMap: prep(t.concrete_floor_02_r, 3), color: S(1.1, 1.1, 1.15),
    });
    const linenN = prep(t.linen_n, 0.35);

    const oakMap = oakCanvas();
    const m = {
      floor, tile, brick, deck, concrete,
      plaster: std({ color: '#f3f1ec', roughness: 0.93, normalMap: plasterN, normalScale: new THREE.Vector2(0.12, 0.12) }),
      ceiling: std({ color: '#f7f6f2', emissive: '#f7f3ea', emissiveIntensity: 0.07, roughness: 0.95, normalMap: plasterN, normalScale: new THREE.Vector2(0.08, 0.08) }),
      ext: std({ color: '#dcd7cf', roughness: 0.95, normalMap: plasterN, normalScale: new THREE.Vector2(0.5, 0.5) }),
      tileWhite: std({ map: wallTileCanvas(), roughness: 0.18, color: '#ffffff' }),
      stair: std({ map: t.grey_tiles_d, color: S(1.8, 1.9, 2.4), roughness: 0.5 }),
      oak: std({ map: oakMap, roughness: 0.55, color: '#ffffff' }),
      oakDark: std({ map: oakMap, roughness: 0.6, color: '#8a6a4a' }),
      white: std({ color: '#f4f3ef', roughness: 0.42 }),
      whiteMatt: std({ color: '#f2f1ed', roughness: 0.7 }),
      worktop: std({ color: '#2a2a2c', roughness: 0.38, metalness: 0.05 }),
      steel: std({ color: '#c9cacc', metalness: 1, roughness: 0.28 }),
      chrome: std({ color: '#ffffff', metalness: 1, roughness: 0.06 }),
      anthracite: std({ color: '#33363a', metalness: 0.6, roughness: 0.45 }),
      black: std({ color: '#0d0d0e', roughness: 0.3 }),
      blackGlass: std({ color: '#050506', roughness: 0.05, metalness: 0.3 }),
      ceramic: std({ color: '#fbfbfa', roughness: 0.07 }),
      glass: new THREE.MeshPhysicalMaterial({
        color: '#f2f7f6', transparent: true, opacity: 0.1, roughness: 0.02, metalness: 0,
        envMapIntensity: 2.2, depthWrite: false, side: THREE.DoubleSide, specularIntensity: 1,
      }),
      darkGlass: std({ color: '#2b343c', roughness: 0.06, metalness: 0.65, envMapIntensity: 2.6 }),
      blind: std({ color: '#b9b9b4', roughness: 0.5, metalness: 0.4 }),
      sofa: std({ color: '#8b877d', roughness: 1, normalMap: linenN, normalScale: new THREE.Vector2(0.7, 0.7) }),
      linen: std({ color: '#f1eee8', roughness: 1, normalMap: linenN, normalScale: new THREE.Vector2(0.5, 0.5) }),
      throw: std({ color: '#9c8e78', roughness: 1, normalMap: linenN, normalScale: new THREE.Vector2(1, 1) }),
      rug: std({ color: '#d8cfbf', roughness: 1, normalMap: prep(t.linen_n.clone(), 0.12), normalScale: new THREE.Vector2(1.4, 1.4) }),
      mustard: std({ color: '#c08f3a', roughness: 1, normalMap: linenN }),
      terracotta: std({ color: '#a85b3c', roughness: 1, normalMap: linenN }),
      sage: std({ color: '#7c8670', roughness: 1, normalMap: linenN }),
      curtain: std({ color: '#f6f2ea', roughness: 1, side: THREE.DoubleSide, transparent: true, opacity: 0.7, normalMap: linenN, depthWrite: false }),
      hob: std({ map: hobCanvas(), roughness: 0.08, metalness: 0.2 }),
      lampOn: std({ color: '#ffffff', emissive: '#fff3df', emissiveIntensity: 3 }),
      lampOff: std({ color: '#f5f5f3', roughness: 0.3 }),
      paper: std({ color: '#e9e4d8', roughness: 1 }),
      cardboard: std({ color: '#b48d5e', roughness: 1 }),
      screen: std({ color: '#030304', roughness: 0.08, metalness: 0.5 }),
      soil: std({ color: '#2e241b', roughness: 1 }),
    };
    return m;
  }, [t]);
}

export type Mats = ReturnType<typeof useMaterialSet>;
const Ctx = createContext<Mats | null>(null);
export const useMats = () => useContext(Ctx)!;
export function MaterialsProvider({ children }: { children: React.ReactNode }) {
  return <Ctx.Provider value={useMaterialSet()}>{children}</Ctx.Provider>;
}

/** Box geometry with world-space planar UVs (metres) so textures line up across pieces. `r` > 0 = rounded edges. */
export function worldBox(x1: number, x2: number, y1: number, y2: number, z1: number, z2: number, r = 0) {
  const g = r > 0 ? new RoundedBoxGeometry(x2 - x1, y2 - y1, z2 - z1, 2, r) : new THREE.BoxGeometry(x2 - x1, y2 - y1, z2 - z1);
  const pos = g.attributes.position, nor = g.attributes.normal, uv = g.attributes.uv;
  const cx = (x1 + x2) / 2, cy = (y1 + y2) / 2, cz = (z1 + z2) / 2;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i) + cx, y = pos.getY(i) + cy, z = pos.getZ(i) + cz;
    const nx = Math.abs(nor.getX(i)), ny = Math.abs(nor.getY(i)), nz = Math.abs(nor.getZ(i));
    if (nx >= ny && nx >= nz) uv.setXY(i, z, y);
    else if (ny >= nz) uv.setXY(i, x, z);
    else uv.setXY(i, x, y);
  }
  return g;
}
