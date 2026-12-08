'use client';
import { Suspense, memo, useEffect, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, useProgress } from '@react-three/drei';
import { EffectComposer, N8AO, Bloom, ToneMapping, Vignette, SMAA } from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';
import * as THREE from 'three';
import { MaterialsProvider } from '@/lib/materials';
import { H } from '@/lib/plan';
import Apartment from './Apartment';
import Furniture from './Furniture';
import Player, { type Hud } from './Player';
import { shadowDirty, Batched } from './parts';

/** Static scene → render shadow maps only while something moves. */
function ShadowManager({ lightsOn }: { lightsOn: boolean }) {
  const gl = useThree((s) => s.gl);
  useEffect(() => { gl.shadowMap.autoUpdate = false; (window as unknown as { __gl: unknown }).__gl = gl; }, [gl]);
  useEffect(() => { shadowDirty.frames = Math.max(shadowDirty.frames, 3); }, [lightsOn]);
  useFrame(() => {
    if (shadowDirty.frames > 0) { gl.shadowMap.needsUpdate = true; shadowDirty.frames--; }
  });
  return null;
}

/** Roof off = clip everything above the ceiling line (dollhouse view). Global plane → works on batched meshes too. */
const ROOF_CUT = [new THREE.Plane(new THREE.Vector3(0, -1, 0), H - 0.02)];
function RoofClip({ off }: { off: boolean }) {
  const gl = useThree((s) => s.gl);
  useEffect(() => { gl.clippingPlanes = off ? ROOF_CUT : []; }, [gl, off]);
  return null;
}

function Sun() {
  const [target] = useState(() => { const o = new THREE.Object3D(); o.position.set(-1.4, 0, 2.6); return o; });
  return (
    <>
      <primitive object={target} />
      <directionalLight
        target={target} position={[-1.4 + 15, 10.5, 2.6 + 6.5]} intensity={4.2} color="#fff0dc" castShadow
        shadow-mapSize={[3072, 3072]} shadow-bias={-0.00015} shadow-normalBias={0.025}
        shadow-camera-left={-13} shadow-camera-right={13} shadow-camera-top={13} shadow-camera-bottom={-13}
        shadow-camera-near={1} shadow-camera-far={45}
      />
    </>
  );
}

function Loader() {
  const { progress, active } = useProgress();
  if (!active && progress >= 100) return null;
  return (
    <div className="loader">
      <div className="loader-bar"><span style={{ width: `${progress}%` }} /></div>
      <p>Wohnung wird eingerichtet … {Math.round(progress)} %</p>
    </div>
  );
}

/** Memoised so HUD state changes never re-render the 3D tree (that caused hitches). */
const Scene = memo(function Scene({ lightsOn }: { lightsOn: boolean }) {
  return (
    <Suspense fallback={null}>
      <Environment files="/hdri/sky.hdr" background environmentIntensity={0.45} backgroundIntensity={0.95} />
      <Sun />
      <hemisphereLight args={['#fbf8f2', '#e6d6bf', 1.35]} />
      <MaterialsProvider>
        <Batched version={lightsOn}>
          <Apartment lightsOn={lightsOn} />
          <Furniture lightsOn={lightsOn} />
        </Batched>
      </MaterialsProvider>
      <EffectComposer multisampling={0}>
        <N8AO aoRadius={0.55} intensity={2.4} distanceFalloff={0.5} quality="performance" halfRes />
        <SMAA />
        <Bloom mipmapBlur luminanceThreshold={1.1} intensity={0.35} />
        <ToneMapping mode={ToneMappingMode.AGX} />
        <Vignette offset={0.3} darkness={0.38} />
      </EffectComposer>
    </Suspense>
  );
});

const PLAN_CROP = { x: 40, y: 40, w: 820, h: 760, scale: 0.3 };

export default function Experience() {
  const [lightsOn, setLightsOn] = useState(true);
  const [roofOff, setRoofOff] = useState(false);
  const [locked, setLocked] = useState(false);
  const [hud, setHud] = useState<Hud>({ room: '', area: '', door: '', fly: false });
  const [shot, setShot] = useState(false);
  const [dpr] = useState(() => Math.min(1.25, typeof devicePixelRatio === 'number' ? devicePixelRatio : 1));

  useEffect(() => {
    setShot(new URLSearchParams(location.search).has('shot'));
    const k = (e: KeyboardEvent) => { if (e.code === 'KeyL') setLightsOn((v) => !v); if (e.code === 'KeyR') setRoofOff((v) => !v); };
    addEventListener('keydown', k);
    return () => removeEventListener('keydown', k);
  }, []);

  return (
    <>
      <Canvas
        shadows={{ type: THREE.PCFSoftShadowMap }} dpr={dpr}
        gl={{ antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: shot }}
        camera={{ fov: 72, near: 0.04, far: 250 }}
      >
        <Scene lightsOn={lightsOn} />
        <Player onHud={setHud} onLock={setLocked} />
        <ShadowManager lightsOn={lightsOn} />
        <RoofClip off={roofOff} />
      </Canvas>

      {!shot && (
        <>
          <Loader />
          {locked && <div className="crosshair" />}
          <button className="roof-toggle" onClick={(e) => { setRoofOff((v) => !v); e.currentTarget.blur(); }}>{roofOff ? 'Dach einblenden' : 'Dach ausblenden'} <kbd>R</kbd></button>
          <div className={`hud ${locked ? '' : 'dim'}`}>
            <div className="room">{hud.room}</div>
            {hud.area && <div className="area">{hud.area}</div>}
            {hud.fly && <div className="area">Flugmodus · Leertaste hoch · C runter · F landen</div>}
          </div>
          {locked && hud.door && <div className="hint"><kbd>E</kbd> {hud.door} öffnen / schließen</div>}
          <div className="minimap" style={{ width: PLAN_CROP.w * PLAN_CROP.scale, height: PLAN_CROP.h * PLAN_CROP.scale }}>
            <div style={{ transform: `scale(${PLAN_CROP.scale})`, transformOrigin: '0 0', width: PLAN_CROP.w, height: PLAN_CROP.h, position: 'relative' }}>
              <div className="plan" style={{ backgroundPosition: `-${PLAN_CROP.x}px -${PLAN_CROP.y}px` }} />
              <div id="mm-dot" />
            </div>
          </div>
          {!locked && (
            <div className="intro">
              <div className="card">
                <p className="eyebrow">Dichter4 · Haus B · 4. OG (Dachgeschoss)</p>
                <h1>TOP B-04-05</h1>
                <p className="meta">2 Zimmer · 47,39 m² Wohnfläche · Loggia 5,14 m²</p>
                <button id="enter">Wohnung betreten</button>
                <ul className="keys">
                  <li><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> gehen</li>
                  <li><kbd>Maus</kbd> umsehen</li>
                  <li><kbd>⇧</kbd> schneller</li>
                  <li><kbd>Leertaste</kbd> springen</li>
                  <li><kbd>F</kbd> fliegen an/aus</li>
                  <li><kbd>E</kbd> Tür / Fenster</li>
                  <li><kbd>L</kbd> Licht {lightsOn ? 'aus' : 'an'}</li>
                  <li><kbd>R</kbd> Dach {roofOff ? 'ein' : 'aus'}</li>
                  <li><kbd>Esc</kbd> Pause</li>
                </ul>
                <p className="note">Grundriss maßstabsgetreu (1:100). Möblierung und Materialien frei interpretiert nach dem Ausstattungsstandard.</p>
              </div>
            </div>
          )}
        </>
      )}
    </>
  );
}
