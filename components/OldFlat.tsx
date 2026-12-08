'use client';
import { useMemo } from 'react';
import * as THREE from 'three';
import type { Mats } from '@/lib/materials';
import { Box, Place, SwingDoor, type B6 } from './parts';
import { H, GROUND_Y } from '@/lib/plan';
import {
  EDGES, THICK, edgeFrame, BED_POLY, MAIN_POLY, OUTER_W, PIECES, placeOf, toW,
  OLD_ENTRANCE, OLD_BED_DOOR, OLD_LAMPS, OLD_PURPLE_STUB, type Edge, type P2,
} from '@/lib/oldflat';
import { Kitchen } from './Furniture';
import { Leaf, Casing, CeilingLamp } from './Apartment';
import {
  useWoods, Bed, Nightstand, WalnutRacks, BlackWardrobe, Dresser, StandingMirror, SpotLamp, Sideboard, Desk,
  GamingChair, DiningTable, WallBoard, Armchair, PantryShelf, Uplighter, TreeShelf, Etagere,
} from './OurFurniture';

/** One wall face along a polygon edge, built in edge-local coords (x along, z outward). */
function WallFace({ e, m, purple }: { e: Edge; m: Mats; purple: THREE.Material }) {
  const t = THICK[e.kind];
  const { p, d, out } = edgeFrame(e);
  const L = edgeFrame(e).L;
  const rot = Math.atan2(-d[1], d[0]);
  const flip = Math.abs(Math.sin(rot) - out[0]) > 1e-3 || Math.abs(Math.cos(rot) - out[1]) > 1e-3; // local +z ≠ outward
  const zz = (a: number, b: number): [number, number] => (flip ? [-b, -a] : [a, b]);
  const inner = e.purple ? purple : m.plaster, outer = e.kind === 'ext' ? m.brick : m.plaster;
  // faces +x −x +y −y +z −z
  const mats = flip ? [m.plaster, m.plaster, m.plaster, m.plaster, inner, outer] : [m.plaster, m.plaster, m.plaster, m.plaster, outer, inner];
  const ext = e.kind === 'ext' ? t : 0;
  const { pieces, windows } = useMemo(() => {
    const pieces: B6[] = [], windows: B6[] = [];
    let s = -ext;
    for (const o of [...(e.open ?? [])].sort((a, b) => a.a - b.a)) {
      pieces.push([s, o.a, -0.02, H, ...zz(0, t)]);
      if (o.y1 > 0) pieces.push([o.a, o.b, -0.02, o.y1, ...zz(0, t)]);
      pieces.push([o.a, o.b, o.y2, H, ...zz(0, t)]);
      if (!o.door) windows.push([o.a, o.b, o.y1, o.y2, ...zz(0, t)]);
      s = o.b;
    }
    pieces.push([s, L + ext, -0.02, H, ...zz(0, t)]);
    return { pieces, windows };
  }, [e]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!t) return null;
  return (
    <group position={[p[0], 0, p[1]]} rotation={[0, rot, 0]}>
      {pieces.filter((b) => b[1] - b[0] > 1e-3).map((b, i) => <Box key={i} b={b} m={mats} />)}
      {windows.map(([a, b, y1, y2], i) => {
        const f = 0.06, mid = flip ? -t * 0.6 : t * 0.6, [z1, z2] = zz(t * 0.45, t * 0.75);
        return (
          <group key={i}>
            {([[a, a + f, y1, y2], [b - f, b, y1, y2], [a, b, y1, y1 + f], [a, b, y2 - f, y2], [(a + b) / 2 - 0.03, (a + b) / 2 + 0.03, y1, y2]] as const).map(([x1, x2, v1, v2], k) => (
              <Box key={k} b={[x1, x2, v1, v2, z1, z2]} m={m.whiteMatt} />
            ))}
            <Box b={[a + f, b - f, y1 + f, y2 - f, mid - 0.006, mid + 0.006]} m={m.glass} cast={false} receive={false} />
            {/* interior window board */}
            <Box b={[a - 0.03, b + 0.03, y1 - 0.025, y1, ...zz(-0.03, t * 0.45)]} m={m.whiteMatt} />
          </group>
        );
      })}
    </group>
  );
}

const shape = (pts: P2[], flipZ: boolean) => new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, flipZ ? -z : z)));

function Slabs({ m }: { m: Mats }) {
  const geo = useMemo(() => {
    const floors = [BED_POLY, MAIN_POLY].map((p) => new THREE.ShapeGeometry(shape(p.map(toW), true)));
    const ceilings = [BED_POLY, MAIN_POLY].map((p) => new THREE.ShapeGeometry(shape(p.map(toW), false)));
    const under = new THREE.ExtrudeGeometry(shape(OUTER_W, true), { depth: -0.02 - GROUND_Y, bevelEnabled: false });
    const roof = new THREE.ExtrudeGeometry(shape(OUTER_W, true), { depth: 0.5, bevelEnabled: false });
    return { floors, ceilings, under, roof };
  }, []);
  return (
    <>
      {geo.floors.map((g, i) => <mesh key={i} geometry={g} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.001, 0]} material={m.floor} receiveShadow />)}
      {geo.ceilings.map((g, i) => <mesh key={i} geometry={g} rotation={[Math.PI / 2, 0, 0]} position={[0, H - 0.004, 0]} material={m.ceiling} />)}
      <mesh geometry={geo.under} rotation={[-Math.PI / 2, 0, 0]} position={[0, GROUND_Y, 0]} material={m.brick} receiveShadow />
      <mesh geometry={geo.roof} rotation={[-Math.PI / 2, 0, 0]} position={[0, H, 0]} material={m.concrete} castShadow receiveShadow />
    </>
  );
}

const ROOM = 'Alte Wohnung · Schlafzimmer';

export default function OldFlat({ m, lightsOn }: { m: Mats; lightsOn: boolean }) {
  const w = useWoods(m);
  const purple = w.purple;
  const place = useMemo(() => Object.fromEntries(PIECES.map((p) => [p.id, placeOf(p)])), []);
  const g = 0.012, ew = OLD_ENTRANCE.z2 - OLD_ENTRANCE.z1 - 2 * g, bw = OLD_BED_DOOR.x2 - OLD_BED_DOOR.x1 - 2 * g;
  return (
    <group>
      {EDGES.map((e, i) => <WallFace key={i} e={e} m={m} purple={purple} />)}
      <Box b={[OLD_PURPLE_STUB.x - 0.003, OLD_PURPLE_STUB.x, 0, H, OLD_PURPLE_STUB.z1, OLD_PURPLE_STUB.z2]} m={purple} cast={false} />
      <Slabs m={m} />

      {/* entrance from the stairwell landing, opens into the hallway */}
      <Casing axis="z" c1={-2.85} c2={-2.6} a={OLD_ENTRANCE.z1} b={OLD_ENTRANCE.z2} h={OLD_ENTRANCE.h} m={m.oak} />
      <SwingDoor label="Alte Wohnung" hinge={[-2.725, OLD_ENTRANCE.z1 + g]} angle0={0} sweep={-Math.PI / 2 * 0.93} width={ew} thick={0.05}>
        <Leaf w={ew} h={OLD_ENTRANCE.h - 0.01} t={0.025} m={m} front />
      </SwingDoor>
      {/* bedroom door in the hallway wall, opens into the bedroom */}
      <Casing axis="x" c1={OLD_BED_DOOR.z1} c2={OLD_BED_DOOR.z2} a={OLD_BED_DOOR.x1} b={OLD_BED_DOOR.x2} h={OLD_BED_DOOR.h} m={m.oak} />
      <SwingDoor label="Schlafzimmer" hinge={[OLD_BED_DOOR.x2 - g, (OLD_BED_DOOR.z1 + OLD_BED_DOOR.z2) / 2]} angle0={-Math.PI / 2} sweep={-Math.PI / 2 * 0.9} width={bw} thick={0.04} open>
        <Leaf w={bw} h={OLD_BED_DOOR.h - 0.01} m={m} />
      </SwingDoor>

      {OLD_LAMPS.map(([x, z], i) => <CeilingLamp key={i} x={x} z={z} on={lightsOn} m={m} intensity={7} shadow={false} light={i % 2 === 0} />)}

      {/* furniture — same pieces as in the new flat, arranged like on the photos */}
      <Place {...place.bed}><Bed w={w} m={m} /></Place>
      <Place {...place.nightstand}><Nightstand w={w} m={m} on={lightsOn} /></Place>
      <Place {...place.racks}><WalnutRacks m={m} /></Place>
      <Place {...place.wardrobe}><BlackWardrobe w={w} m={m} /></Place>
      <Place {...place.dresser}><Dresser w={w} m={m} /></Place>
      <Place {...place.mirror}><StandingMirror w={w} m={m} room={ROOM} /></Place>
      <Place {...place.spot}><SpotLamp p={[0, 0, 0]} m={m} on={lightsOn} /></Place>
      <Place {...place.sideboard}><Sideboard w={w} m={m} /></Place>
      <Place {...place.desk}><Desk w={w} m={m} on={lightsOn} /></Place>
      <Place {...place.gamingChair}><GamingChair p={[0, 0, 0]} rotY={0.15} w={w} /></Place>
      <Place {...place.dining}><DiningTable w={w} m={m} on={lightsOn} /></Place>
      <Place {...place.wallboard}><WallBoard w={w} m={m} /></Place>
      <Place {...place.armchair}><Armchair p={[0, 0, 0]} rotY={0} w={w} m={m} /></Place>
      <Place {...place.kitchen}><Kitchen m={m} /></Place>
      <Place {...place.ivar}><PantryShelf w={w} m={m} /></Place>
      <Place {...place.uplighter}><Uplighter x={0} z={0} on={lightsOn} m={m} /></Place>
      <Place {...place.tree}><TreeShelf p={[0, 0, 0]} rotY={0} w={w} /></Place>
      <Place {...place.etagere}><Etagere w={w} m={m} /></Place>
    </group>
  );
}
