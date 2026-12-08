'use client';
import { createContext, useContext, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { RoundedBox, useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { worldBox } from '@/lib/materials';
import { roomAt, type AABB } from '@/lib/plan';

const fallbackMirror = new THREE.MeshStandardMaterial({ color: '#c9cdd0', metalness: 1, roughness: 0.08 });

type Mat = THREE.Material | THREE.Material[];
export type B6 = [number, number, number, number, number, number];

/** Box given by extents [x1,x2,y1,y2,z1,z2] in world metres. `r` = edge radius (0 = sharp). */
export function Box({ b, m, cast = true, receive = true, r = 0 }: { b: B6; m: Mat; cast?: boolean; receive?: boolean; r?: number }) {
  const geo = useMemo(() => worldBox(...b, r), [b[0], b[1], b[2], b[3], b[4], b[5], r]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => geo.dispose(), [geo]);
  return <mesh geometry={geo} position={[(b[0] + b[1]) / 2, (b[2] + b[3]) / 2, (b[4] + b[5]) / 2]} material={m} castShadow={cast} receiveShadow={receive} />;
}

/** Furniture box: like Box, but with a soft auto bevel so edges catch the light like real joinery. */
export const bevel = (b: B6) => { const t = Math.min(b[1] - b[0], b[3] - b[2], b[5] - b[4]); return t < 0.008 ? 0 : Math.min(0.006, t * 0.22); };
export function FBox(p: { b: B6; m: Mat; cast?: boolean; receive?: boolean; r?: number }) {
  return <Box r={bevel(p.b)} {...p} />;
}

/** Rounded box by centre + size. */
export function RB({ p, s, r = 0.03, m, rot }: { p: [number, number, number]; s: [number, number, number]; r?: number; m: THREE.Material; rot?: [number, number, number] }) {
  return <RoundedBox args={s} radius={Math.min(r, ...s.map((v) => v / 2 - 0.001))} smoothness={4} position={p} rotation={rot} material={m} castShadow receiveShadow />;
}

// ---- Placement ---------------------------------------------------------------
type Xf = (x: number, z: number) => [number, number];
/** Maps local (x, z) to world for doors inside a <Place>, so their hit boxes and E-prompts follow. */
const DoorXform = createContext<Xf | null>(null);
/** Re-places a piece built at absolute coords: moves its point `from` to `at` and turns it by `rot`. */
export function Place({ at, rot, from, children }: { at: [number, number]; rot: number; from: [number, number]; children: React.ReactNode }) {
  const parent = useContext(DoorXform);
  const xf = useMemo<Xf>(() => (x, z) => {
    const dx = x - from[0], dz = z - from[1], c = Math.cos(rot), s = Math.sin(rot);
    const r: [number, number] = [at[0] + dx * c + dz * s, at[1] - dx * s + dz * c];
    return parent ? parent(...r) : r;
  }, [at[0], at[1], rot, from[0], from[1], parent]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <DoorXform.Provider value={xf}>
      <group position={[at[0], 0, at[1]]} rotation={[0, rot, 0]}><group position={[-from[0], 0, -from[1]]}>{children}</group></group>
    </DoorXform.Provider>
  );
}

// ---- Doors -------------------------------------------------------------------
export type DoorHandle = { x: number; z: number; label: string; toggle: () => void; aabb: () => AABB | null; moving: () => boolean };
export const doors = new Set<DoorHandle>();
export const shadowDirty = { frames: 240 };

function useDoor(label: string, x: number, z: number, initiallyOpen: boolean, aabb: (t: number) => AABB) {
  const state = useRef({ target: initiallyOpen ? 1 : 0, t: initiallyOpen ? 1 : 0 });
  useEffect(() => {
    const h: DoorHandle = {
      x, z, label,
      toggle: () => { state.current.target = 1 - state.current.target; },
      aabb: () => aabb(state.current.t),
      moving: () => Math.abs(state.current.t - state.current.target) > 1e-3,
    };
    doors.add(h);
    return () => { doors.delete(h); };
  }, [label, x, z, aabb]);
  return state;
}

const ease = (t: number) => t * t * (3 - 2 * t);

/** Hinged leaf. Leaf runs along local +z from the hinge; angle0 = closed yaw, sweep = opening yaw delta. */
export function SwingDoor({ label, hinge, angle0, sweep, width, thick = 0.06, open = false, children }: {
  label: string; hinge: [number, number]; angle0: number; sweep: number; width: number; thick?: number; open?: boolean; children: React.ReactNode;
}) {
  const g = useRef<THREE.Group>(null!);
  const xf = useContext(DoorXform);
  const aabb = useMemo(() => (t: number): AABB => {
    const a = angle0 + sweep * ease(t);
    const ex = hinge[0] + Math.sin(a) * width, ez = hinge[1] + Math.cos(a) * width, r = thick / 2 + 0.02;
    const b: AABB = [Math.min(hinge[0], ex) - r, Math.max(hinge[0], ex) + r, Math.min(hinge[1], ez) - r, Math.max(hinge[1], ez) + r];
    if (!xf) return b;
    const ps = [xf(b[0], b[2]), xf(b[1], b[2]), xf(b[0], b[3]), xf(b[1], b[3])];
    return [Math.min(...ps.map((p) => p[0])), Math.max(...ps.map((p) => p[0])), Math.min(...ps.map((p) => p[1])), Math.max(...ps.map((p) => p[1]))];
  }, [angle0, sweep, hinge, width, thick, xf]);
  const [cx, cz] = (xf ?? ((x: number, z: number) => [x, z]))(hinge[0] + Math.sin(angle0) * width / 2, hinge[1] + Math.cos(angle0) * width / 2);
  const s = useDoor(label, cx, cz, open, aabb);
  useFrame((_, dt) => {
    const st = s.current;
    if (st.t === st.target) return;
    st.t = THREE.MathUtils.clamp(st.t + Math.sign(st.target - st.t) * dt * 0.9, 0, 1);
    g.current.rotation.y = angle0 + sweep * ease(st.t);
    shadowDirty.frames = Math.max(shadowDirty.frames, 2);
  });
  return (
    <group ref={g} userData={{ dynamic: true }} position={[hinge[0], 0, hinge[1]]} rotation={[0, angle0 + (open ? sweep : 0), 0]}>
      {children}
    </group>
  );
}

// ---- glTF models (Poly Haven, CC0) -------------------------------------------
/**
 * Loads /models/{id}/{id}.gltf, keeps only nodes matching `only`, rests it on y=0 centred
 * on its footprint, optionally scales so its x-size equals `fitX`.
 */
export function Model({ id, pos, rotY = 0, fitX, only, scale = 1 }: {
  id: string; pos: [number, number, number]; rotY?: number; fitX?: number; only?: string; scale?: number;
}) {
  const { scene } = useGLTF(`/models/${id}/${id}.gltf`);
  const obj = useMemo(() => {
    const root = scene.clone(true);
    if (only) {
      const drop: THREE.Object3D[] = [];
      root.children.forEach((c) => { if (!new RegExp(only).test(c.name)) drop.push(c); });
      drop.forEach((c) => root.remove(c));
    }
    root.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh) {
        m.castShadow = m.receiveShadow = true;
        const mat = m.material as THREE.MeshStandardMaterial;
        if (mat.alphaMap || mat.transparent) { mat.alphaTest = 0.5; mat.transparent = false; }
      }
    });
    const box = new THREE.Box3().setFromObject(root);
    const size = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
    const k = (fitX ? fitX / size.x : 1) * scale;
    const inner = new THREE.Group();
    root.position.set(-c.x, -box.min.y, -c.z);
    inner.add(root);
    inner.scale.setScalar(k);
    return inner;
  }, [scene, only, fitX, scale]);
  return <primitive object={obj} position={pos} rotation={[0, rotY, 0]} />;
}

/** Real-time mirror facing local −z (only renders while visible). */
/** `room`: only render the reflection while the camera is in that room (it re-renders the whole scene). */
export function Mirror({ p, w, h, rot = [0, 0, 0], room }: { p: [number, number, number]; w: number; h: number; rot?: [number, number, number]; room?: string }) {
  const mirror = useMemo(() => {
    const r = new Reflector(new THREE.PlaneGeometry(w, h), { textureWidth: 512, textureHeight: Math.round(512 * h / w), color: 0xd8dcdc, clipBias: 0.003 });
    r.rotation.y = Math.PI;
    return r;
  }, [w, h]);
  useEffect(() => () => { mirror.dispose(); }, [mirror]);
  // Stays visible (so it is precompiled); only the expensive reflection render is skipped outside its room.
  useEffect(() => {
    const render = mirror.onBeforeRender.bind(mirror);
    let frames = 0;
    mirror.onBeforeRender = (r, s, cam, ...rest) => {
      if (!room || frames++ < 3 || roomAt(cam.position.x, cam.position.z)?.name === room) render(r, s, cam, ...rest);
    };
  }, [mirror, room]);
  return (
    <group position={p} rotation={rot}>
      <primitive object={mirror} />
      <mesh position={[0, 0, 0.001]} rotation={[0, Math.PI, 0]} material={fallbackMirror}><planeGeometry args={[w, h]} /></mesh>
    </group>
  );
}

/** Many coloured boxes (clothes, jars, books …) merged into a single vertex-coloured mesh. */
export function ColorBoxes({ items, rough = 0.9, normalMap }: { items: [B6, string][]; rough?: number; normalMap?: THREE.Texture | null }) {
  const geo = useMemo(() => mergeGeometries(items.map(([b, c]) => {
    const w = worldBox(...b, bevel(b)), g = (w.index ? w.toNonIndexed() : w).translate((b[0] + b[1]) / 2, (b[2] + b[3]) / 2, (b[4] + b[5]) / 2);
    const col = new THREE.Color(c), n = g.attributes.position.count, arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) arr.set([col.r, col.g, col.b], i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
    return g;
  })), [items]);
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: rough, normalMap: normalMap ?? null }), [rough, normalMap]);
  useEffect(() => () => geo.dispose(), [geo]);
  return <mesh geometry={geo} material={mat} castShadow receiveShadow />;
}

/**
 * Static batching: after the subtree mounts, every static mesh is baked into one merged mesh per
 * material (≈1000 → ≈100 draw calls). Subtrees with userData.dynamic (doors) and mirrors stay live.
 * Bump `version` to rebuild (e.g. when lamp materials switch).
 */
export function Batched({ version, children }: { version: unknown; children: React.ReactNode }) {
  const ref = useRef<THREE.Group>(null!);
  const { gl, scene, camera } = useThree();
  useEffect(() => {
    const root = ref.current;
    root.updateMatrixWorld(true);
    const inv = root.matrixWorld.clone().invert();
    const buckets = new Map<string, { mat: THREE.Material; cast: boolean; receive: boolean; geos: THREE.BufferGeometry[]; src: THREE.Mesh[] }>();
    const visit = (o: THREE.Object3D) => {
      if (o.userData.dynamic || !o.visible) return;
      const m = o as THREE.Mesh;
      if (m.isMesh && !(m as unknown as { isReflector?: boolean }).isReflector && o.children.length === 0) {
        const g = m.geometry, rel = inv.clone().multiply(m.matrixWorld);
        if (rel.determinant() < 0) return; // mirrored: merging would flip winding → keep as normal mesh
        // multi-material meshes (walls) are split per material group
        const parts: [THREE.Material, THREE.BufferGeometry][] = [];
        if (Array.isArray(m.material)) {
          if (!g.index) return;
          for (const grp of g.groups) {
            const sub = g.clone();
            sub.setIndex(Array.from(g.index.array.slice(grp.start, grp.start + grp.count)));
            sub.clearGroups();
            parts.push([m.material[grp.materialIndex ?? 0], sub]);
          }
        } else parts.push([m.material, g.clone()]);
        for (const [mat, geo] of parts) {
          const key = [mat.uuid, m.castShadow, m.receiveShadow, !!geo.index, Object.keys(geo.attributes).sort().join()].join('|');
          let bk = buckets.get(key);
          if (!bk) buckets.set(key, (bk = { mat, cast: m.castShadow, receive: m.receiveShadow, geos: [], src: [] }));
          bk.geos.push(geo.applyMatrix4(rel));
          bk.src.push(m);
        }
        return;
      }
      o.children.forEach(visit);
    };
    root.children.forEach(visit);
    const made: THREE.Mesh[] = [], hidden: THREE.Mesh[] = [];
    buckets.forEach((b) => {
      const merged = mergeGeometries(b.geos, false);
      b.geos.forEach((g) => g.dispose());
      if (!merged) return;
      const mesh = new THREE.Mesh(merged, b.mat);
      mesh.castShadow = b.cast; mesh.receiveShadow = b.receive;
      root.add(mesh); made.push(mesh);
      b.src.forEach((s) => { s.visible = false; hidden.push(s); });
    });
    shadowDirty.frames = Math.max(shadowDirty.frames, 3);
    gl.compile(scene, camera); // compile every shader now instead of when it first comes into view
    return () => {
      made.forEach((m) => { root.remove(m); m.geometry.dispose(); });
      hidden.forEach((s) => { s.visible = true; });
    };
  }, [version]); // eslint-disable-line react-hooks/exhaustive-deps
  return <group ref={ref}>{children}</group>;
}
