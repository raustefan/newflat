'use client';
import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { COLLIDERS, roomAt, W, H, FLOOR, GROUND_Y, OPP_X, type AABB } from '@/lib/plan';
import { doors, type DoorHandle } from './parts';
import { inOld, OUTER_W } from '@/lib/oldflat';

const EYE = 1.63, R = 0.18, WALK = 1.45, RUN = 2.8, FLY = 3.5, FLY_FAST = 10, G = 9.81, DEG = Math.PI / 180, SENS = 0.0022;
export type Hud = { room: string; area: string; door: string; fly: boolean };

// Coarse volumes for walking outside the flat.
const BUILDING: AABB = [-2.85, W + 0.25, -7, 15];
const OLD_BOX: AABB = [Math.min(...OUTER_W.map((p) => p[0])), -2.85, Math.min(...OUTER_W.map((p) => p[1])), Math.max(...OUTER_W.map((p) => p[1]))];
const HOUSE_C: AABB = [OPP_X, OPP_X + 14, -16, 22];
const ROOF = H + 0.5, ROOF_C = FLOOR + 1.0;
const within = (b: AABB, x: number, z: number) => x >= b[0] && x <= b[1] && z >= b[2] && z <= b[3];

/** Height of the walkable surface under (x, z) for someone whose feet are at `feet`. */
function floorAt(x: number, z: number, feet: number) {
  if (within(BUILDING, x, z) || inOld(x, z)) {
    if (feet >= ROOF - 0.05) return ROOF;
    if (feet >= -0.1) return 0;
  }
  if (within(HOUSE_C, x, z) && feet >= ROOF_C - 0.05) return ROOF_C;
  return GROUND_Y;
}

function hits(x: number, z: number, lists: AABB[][]) {
  for (const list of lists) for (const [x1, x2, z1, z2] of list) {
    const dx = x - THREE.MathUtils.clamp(x, x1, x2), dz = z - THREE.MathUtils.clamp(z, z1, z2);
    if (dx * dx + dz * dz < R * R) return true;
  }
  return false;
}

export default function Player({ onHud, onLock }: { onHud: (h: Hud) => void; onLock: (l: boolean) => void }) {
  const camera = useThree((s) => s.camera);
  const gl = useThree((s) => s.gl);
  const keys = useRef(new Set<string>());
  const st = useRef({ yaw: 0, pitch: 0, feet: 0, vy: 0, fly: false, bob: 0, vx: 0, vz: 0 });
  const nearest = useRef<DoorHandle | null>(null);
  const last = useRef('');
  const tmp = useRef({ fwd: new THREE.Vector3(), extra: [] as AABB[] });

  useEffect(() => {
    const s = st.current, el = gl.domElement;
    const q = new URLSearchParams(location.search);
    camera.position.set(Number(q.get('x') ?? 0.75), EYE, Number(q.get('z') ?? 4.02));
    s.feet = q.has('y') ? Number(q.get('y')) - EYE : 0;
    s.fly = q.has('fly');
    if (s.fly) camera.position.y = s.feet + EYE;
    s.yaw = Number(q.get('yaw') ?? -62) * DEG;
    s.pitch = Number(q.get('pitch') ?? -4) * DEG;
    camera.rotation.set(s.pitch, s.yaw, 0, 'YXZ');

    // Raw mouse look (unadjustedMovement avoids OS acceleration; big spikes are a known Chrome glitch → dropped).
    const lock = () => {
      const p = (el.requestPointerLock as (o?: object) => Promise<void> | void).call(el, { unadjustedMovement: true });
      if (p && 'catch' in p) p.catch(() => el.requestPointerLock());
    };
    const click = (e: MouseEvent) => { if ((e.target as HTMLElement)?.id === 'enter') lock(); };
    const lockChange = () => onLock(document.pointerLockElement === el);
    const move = (e: MouseEvent) => {
      if (document.pointerLockElement !== el || Math.abs(e.movementX) > 250 || Math.abs(e.movementY) > 250) return;
      s.yaw -= e.movementX * SENS;
      s.pitch = THREE.MathUtils.clamp(s.pitch - e.movementY * SENS, -1.55, 1.55);
      camera.rotation.set(s.pitch, s.yaw, 0, 'YXZ');
    };
    const down = (e: KeyboardEvent) => {
      keys.current.add(e.code);
      if (e.code === 'Space') { e.preventDefault(); if (!s.fly && s.vy === 0) s.vy = 3.3; }
      if (e.code === 'KeyF') { s.fly = !s.fly; s.vy = 0; }
      if (e.code === 'KeyE' && nearest.current) nearest.current.toggle();
    };
    const up = (e: KeyboardEvent) => keys.current.delete(e.code);
    const blur = () => keys.current.clear();
    document.addEventListener('click', click);
    document.addEventListener('pointerlockchange', lockChange);
    document.addEventListener('mousemove', move);
    addEventListener('keydown', down); addEventListener('keyup', up); addEventListener('blur', blur);
    return () => {
      document.removeEventListener('click', click);
      document.removeEventListener('pointerlockchange', lockChange);
      document.removeEventListener('mousemove', move);
      removeEventListener('keydown', down); removeEventListener('keyup', up); removeEventListener('blur', blur);
    };
  }, [camera, gl, onLock]);

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.05), k = keys.current, s = st.current, p = camera.position;
    const f = (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0) - (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0);
    const sd = (k.has('KeyD') || k.has('ArrowRight') ? 1 : 0) - (k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0);
    const fast = k.has('ShiftLeft') || k.has('ShiftRight');
    const fwd = camera.getWorldDirection(tmp.current.fwd);
    const fx = fwd.x, fz = fwd.z, fl = Math.hypot(fx, fz) || 1;

    if (s.fly) {
      // free flight: no collision, move where you look; Space / C for up / down
      const sp = fast ? FLY_FAST : FLY;
      const vert = (k.has('Space') ? 1 : 0) - (k.has('KeyC') || k.has('ControlLeft') ? 1 : 0);
      p.x += (fwd.x * f - fz / fl * sd) * sp * dt;
      p.z += (fwd.z * f + fx / fl * sd) * sp * dt;
      p.y += (fwd.y * f + vert) * sp * dt;
      s.feet = p.y - EYE;
    } else {
      const dx = (fx * f - fz * sd) / fl, dz = (fz * f + fx * sd) / fl, dl = Math.hypot(dx, dz);
      const speed = fast ? RUN : WALK, a = 1 - Math.exp(-dt * 10);
      s.vx += ((dl ? dx / dl * speed : 0) - s.vx) * a;
      s.vz += ((dl ? dz / dl * speed : 0) - s.vz) * a;

      let lists: AABB[][];
      if (s.feet > 2.5) lists = [];
      else if (s.feet < -1) lists = [[BUILDING, HOUSE_C, OLD_BOX]];
      else {
        const extra = tmp.current.extra; extra.length = 0;
        doors.forEach((d) => { const b = d.aabb(); if (b) extra.push(b); });
        lists = [COLLIDERS, extra];
      }
      const stuck = hits(p.x, p.z, lists); // never trap the player inside a collider
      const nx = p.x + s.vx * dt, nz = p.z + s.vz * dt;
      if (stuck || !hits(nx, p.z, lists)) p.x = nx; else s.vx = 0;
      if (stuck || !hits(p.x, nz, lists)) p.z = nz; else s.vz = 0;

      const floor = floorAt(p.x, p.z, s.feet);
      if (s.feet > floor || s.vy > 0) {
        s.vy -= G * dt;
        s.feet += s.vy * dt;
        if (s.feet <= floor) { s.feet = floor; s.vy = 0; }
      } else { s.feet = floor; s.vy = 0; }

      const v = Math.hypot(s.vx, s.vz), grounded = s.feet === floor;
      s.bob += v * dt * 5.2;
      p.y = s.feet + EYE + (grounded ? Math.sin(s.bob) * 0.018 * Math.min(1, v / WALK) : 0);
    }

    // nearest door within reach, roughly in front of us
    let best: DoorHandle | null = null, bd = 1.8;
    if (!s.fly) doors.forEach((d) => {
      const ddx = d.x - p.x, ddz = d.z - p.z, dist = Math.hypot(ddx, ddz);
      if (dist < bd && Math.abs(s.feet) < 0.5 && (ddx * fx + ddz * fz) / (dist || 1) / fl > -0.2) { bd = dist; best = d; }
    });
    nearest.current = best;

    const room = Math.abs(s.feet) < 1 ? roomAt(p.x, p.z) : undefined;
    const label = (best as DoorHandle | null)?.label ?? '';
    const name = room?.name ?? 'Draußen';
    const key = `${name}|${label}|${s.fly}`;
    if (key !== last.current) {
      last.current = key;
      onHud({ room: name, area: room?.area ?? '', door: label, fly: s.fly });
    }
    const dot = document.getElementById('mm-dot');
    if (dot) {
      dot.style.left = `${p.x * 87 + 38}px`;
      dot.style.top = `${p.z * 87 + 102}px`;
      dot.style.transform = `translate(-50%,-50%) rotate(${Math.atan2(fx, -fz)}rad)`;
    }
  });

  return null;
}
