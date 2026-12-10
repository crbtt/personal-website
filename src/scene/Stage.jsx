import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { cameraAt } from './keyframes.js';
import { scrollState, smooth } from './store.js';
import { useLevel, levelOpacity } from './useLevel.js';
import { C } from './palette.js';
import LabModel from './lab/LabModel.jsx';
import { RESUME_SHEET } from './lab/Desk.jsx';
import { tagAnchors, practicals } from './lab/layout.js';
import BenchLevel, { BenchLights, benchAt } from './levels/BenchLevel.jsx';
import VialLevel, { VialRig } from './levels/VialLevel.jsx';
import MassSpecLevel, { MassSpecRig, MS_ZOOM } from './levels/MassSpecLevel.jsx';
import MoleculeLevel from './levels/MoleculeLevel.jsx';
import { DataBeacon } from './levels/DataField.jsx';
import { pullbackAt } from './pullback.js';
import { look, lookId } from './looks.js';
import LookApplier from './LookApplier.jsx';
import Post from './Post.jsx';

// Beat indices (keyframes.js): 0 lab · 1 bench · 2 vial · 3 ms · 4 molecule · 5 data · 6 system · 7 door · 8 contact
// LIMS traces: visible in the 7b opening, quiet in between, a lit circuit board in the system beat.
const glowAt = (t) => Math.max(0, 0.5 - 0.3 * smooth(t / 0.6) + 0.8 * smooth((t - 5.35) / 0.6) - 0.75 * smooth((t - 6.2) / 0.6));
const amberAt = (t) => smooth((t - 6.3) / 0.7);
const tripAt = (t) => smooth((t - 2.6) / 0.6) * (1 - smooth((t - 5.0) / 0.8));
// The bench beat has its own light rig (BenchLights); the room lights dim while it is on (benchAt).
// Status tags float over the 7b opening; LIMS labels over the system beat.
export const tagsAt = (t) => 1 - smooth(t / 0.3);
export const limsLabelsAt = (t) => smooth((t - 5.65) / 0.3) * (1 - smooth((t - 6.35) / 0.3));
// The QTOF interior appears only once the camera has turned to the inlet, and stays around the
// molecule (which sits in its quadrupole) until the molecule turns into data.
const msGate = (t) => smooth((t - 2.3) / 0.25) * (1 - smooth((t - 4.2) / 0.45));
// The molecule shows only once the camera is heading down the quadrupole towards it.
const moleculeGate = (t) => smooth((t - 3.08) / 0.3);
// The pull-back from the data (t 5 → 6) passes through dark: the bench and vial levels, which would
// otherwise sweep past at giant scale, stay off until the lab has assembled around the server.
const pullGate = (t) => 1 - smooth((t - 5.0) / 0.04) * (1 - smooth((t - 5.85) / 0.15));
const labOffset = (t) => pullbackAt(t).lab;
const coreOffset = (t) => pullbackAt(t).core;

// Phones: the panel docks as a compact sheet (about 30% of the screen) under the topbar and scale
// strip, so the subject is raised to the middle of the window left between them (~40% down).
const MOBILE_SHIFT = 0.1;

const BG_BASE = new THREE.Color(look.bg?.base ?? '#05090a');
const BG_TRIP = new THREE.Color(look.bg?.trip ?? '#0a0710');
const BG_WARM = new THREE.Color(look.bg?.warm ?? '#0e0a05');

function Level({ depth, gate, zoom, offset, children }) {
  const ref = useLevel(depth, { gate, offset, ...zoom });
  return <group ref={ref}>{children}</group>;
}

function Environment() {
  const { gl, scene } = useThree();
  useMemo(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = look.env ?? 0.45;
    pmrem.dispose();
  }, [gl, scene]);
  return null;
}

function CameraRig() {
  const { camera, size, scene } = useThree();
  const target = useMemo(() => new THREE.Vector3(), []);
  const dive = useMemo(() => new THREE.Vector3(), []);
  const bg = useMemo(() => new THREE.Color(), []);
  // Damped pointer: the raw value jumps per pointermove event; easing it keeps the whole frame
  // (scene and DOM tags, which share this camera) moving together as one smooth camera drift.
  const ptr = useMemo(() => ({ x: 0, y: 0 }), []);
  useMemo(() => {
    scene.background = bg;
    scene.fog = new THREE.Fog('#05090a', look.fog?.near ?? 60, look.fog?.far ?? 160);
  }, [scene, bg]);

  useFrame(({ clock }, dt) => {
    const t = scrollState.t;
    const k = cameraAt(t);
    const time = clock.elapsedTime;
    const ease = 1 - Math.exp(-Math.min(dt, 0.1) * 5);
    ptr.x += (scrollState.pointerX - ptr.x) * ease;
    ptr.y += (scrollState.pointerY - ptr.y) * ease;
    const px = ptr.x, py = ptr.y;
    const trip = tripAt(t);
    // "View résumé": the App eases scrollState.dive 0 → 1 and the camera drops onto the printed
    // résumé on John's desk; drift and pointer parallax fade out on the way down.
    const dv = scrollState.dive || 0;
    const still = 1 - dv;
    let yaw = THREE.MathUtils.degToRad(k.yaw + (px * 3 + Math.sin(time * 0.13) * (0.5 + trip * 2.5)) * still);
    let pitch = THREE.MathUtils.degToRad(k.pitch + (-py * 2 + Math.sin(time * 0.11) * 0.4) * still);
    target.set(k.target[0], k.target[1], k.target[2]);
    // narrow screens: pull the long-lens overview shots back so the whole lab fits the width
    const aspect = size.width / size.height;
    const narrow = aspect < 1.2 ? Math.min(2.4, 1.3 / aspect) : 1;
    const longLens = 1 - Math.min(1, Math.max(0, (k.fov - 16) / 14));
    let dist = k.dist * (1 + (narrow - 1) * longLens) * (aspect < 1.2 ? 1.08 : 1);
    if (dv > 0) {
      const { pos, rotY, w: pw, h: ph } = RESUME_SHEET;
      // end pose: straight down, paper as wide as the résumé page's column, its top under the nav
      const tanH = Math.tan(THREE.MathUtils.degToRad(k.fov / 2));
      const colFrac = Math.min(920, size.width - 24) / size.width;
      const dEnd = pw / (colFrac * 2 * tanH * aspect);
      const visH = 2 * dEnd * tanH;
      const topFrac = 88 / size.height;
      const up = ph / 2 - (visH / 2 - topFrac * visH); // shift toward the paper's top edge
      dive.set(pos[0] - Math.sin(rotY) * up, pos[1], pos[2] - Math.cos(rotY) * up);
      target.lerp(dive, dv);
      yaw += (rotY - yaw) * dv;
      pitch += (THREE.MathUtils.degToRad(89) - pitch) * dv;
      dist += (dEnd - dist) * dv;
    }
    camera.position.set(
      target.x + Math.sin(yaw) * Math.cos(pitch) * dist,
      target.y + Math.sin(pitch) * dist,
      target.z + Math.cos(yaw) * Math.cos(pitch) * dist
    );
    camera.lookAt(target);
    // Fog follows the narrow-screen pull-back, so phones (camera up to ~2.6x farther out) don't
    // fog the whole lab to black. On desktop fogK is 1.
    const fogK = dist / k.dist;
    scene.fog.near = (look.fog?.near ?? 60) * fogK;
    scene.fog.far = (look.fog?.far ?? 160) * fogK;
    if (Math.abs(camera.fov - k.fov) > 0.01) camera.fov = k.fov;
    // Near plane follows the camera distance. A fixed 0.01 near at 56 m left ~2 cm of depth
    // precision, so screens, LEDs, labels and floor traces (1–8 mm proud) z-fought and shimmered.
    camera.near = THREE.MathUtils.clamp(dist * 0.012, 0.01, 1);
    const w = size.width, h = size.height;
    if (scrollState.layout === 'desktop') camera.setViewOffset(w, h, -w * 0.17 * still, 0, w, h);
    else camera.setViewOffset(w, h, 0, h * MOBILE_SHIFT * still, w, h);
    camera.updateProjectionMatrix();
    bg.copy(BG_BASE).lerp(BG_TRIP, trip).lerp(BG_WARM, amberAt(t) * 0.8);
    scene.fog.color.copy(bg);
  });
  return null;
}

// Projects lab anchors to the screen and moves the DOM tags (status tags and LIMS labels).
function TagProjector({ tagEls, labelEls }) {
  const { camera, size } = useThree();
  const v = useMemo(() => new THREE.Vector3(), []);
  useFrame(() => {
    const t = scrollState.t;
    const { d } = cameraAt(t);
    const s = Math.pow(10, 1 - d);
    const sets = [
      [tagEls, tagsAt(t)],
      [labelEls, limsLabelsAt(t)],
    ];
    for (const [els, show] of sets) {
      for (const key of Object.keys(tagAnchors)) {
        const el = els.current?.[key];
        if (!el) continue;
        if (show < 0.01) {
          el.style.opacity = '0';
          continue;
        }
        v.set(...tagAnchors[key]).multiplyScalar(s).add(pullbackAt(t).lab);
        v.project(camera);
        const x = (v.x * 0.5 + 0.5) * size.width;
        const y = (-v.y * 0.5 + 0.5) * size.height;
        el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
        el.style.opacity = v.z < 1 ? show.toFixed(3) : '0';
      }
    }
  });
  return null;
}

// The lab's practical lights live at stage level, outside the lab's zoom group: a group going
// invisible removes its lights, which changes the light count and recompiles every shader (the
// hitch between the lab and bench beats). Here the count never changes; position, range and
// intensity follow the lab level's scale and fade.
function PracticalLights() {
  const refs = useRef([]);
  const list = useMemo(() => practicals.filter((p) => p.door || look.practicals), []);
  useFrame(() => {
    const t = scrollState.t;
    const { d } = cameraAt(t);
    const s = Math.pow(10, 1 - d);
    const o = levelOpacity(1, d);
    const a = amberAt(t);
    const off = pullbackAt(t).lab;
    list.forEach((p, i) => {
      const l = refs.current[i];
      if (!l) return;
      l.position.set(p.pos[0] * s, p.pos[1] * s, p.pos[2] * s).add(off);
      l.distance = p.distance * s;
      const base = p.door ? (0.3 + 8 * a) * (look.ui === 'light' ? 0.3 : 1) : p.intensity;
      l.intensity = base * o * Math.pow(s, p.decay); // keep the same pools as the room scales
    });
  });
  return list.map((p, i) => <pointLight key={p.id} ref={(el) => (refs.current[i] = el)} color={p.color} decay={p.decay} distance={p.distance} intensity={0} />);
}

// Shadows only re-render when the scene moves: every frame while scrolling, otherwise every
// third frame (enough for the liquid handler's moving head at this scale).
function ShadowThrottle() {
  const gl = useThree((s) => s.gl);
  const st = useRef({ t: -1, n: 0 });
  useEffect(() => {
    if (!look.shadows) return;
    gl.shadowMap.autoUpdate = false;
    gl.shadowMap.needsUpdate = true;
    return () => {
      gl.shadowMap.autoUpdate = true;
    };
  }, [gl]);
  useFrame(() => {
    if (!look.shadows) return;
    const s = st.current;
    s.n++;
    if (scrollState.t !== s.t || s.n % 3 === 0) {
      s.t = scrollState.t;
      gl.shadowMap.needsUpdate = true;
    }
  });
  return null;
}

// Drops the pixel ratio in 0.25 steps when frames run slow, and creeps it back up when there is
// headroom. Skips the first two seconds (shader compiles).
function AdaptiveDpr({ max }) {
  const setDpr = useThree((s) => s.setDpr);
  const st = useRef({ acc: 0, n: 0, frames: 0, dpr: max, good: 0 });
  useFrame((_, dt) => {
    const s = st.current;
    if (++s.frames < 120) return;
    s.acc += Math.min(dt, 0.1);
    if (++s.n < 40) return;
    const avg = s.acc / s.n;
    s.acc = 0;
    s.n = 0;
    let next = s.dpr;
    if (avg > 1 / 50) {
      next = Math.max(1, s.dpr - 0.25);
      s.good = 0;
    } else if (avg < 1 / 58 && ++s.good >= 4) {
      next = Math.min(max, s.dpr + 0.125);
      s.good = 0;
    }
    if (next !== s.dpr) {
      s.dpr = next;
      setDpr(next);
    }
  });
  return null;
}

// Compiles every shader up front, behind the loading screen. Levels, the autosampler and the QTOF
// front are hidden until the scroll reaches them, and useLevel flips materials to transparent while
// a level fades (a second shader variant), so without this the first visit stalls for a few hundred
// ms mid-zoom. Runs once, after LookApplier has re-skinned materials (frames 2 and 40), then the
// shadow map once, then reports ready.
const WARM_FRAMES = 44;
function Warmup({ onDone, onProgress }) {
  const { gl, scene, camera } = useThree();
  const st = useRef({ n: 0, done: false });
  useFrame(() => {
    const s = st.current;
    if (s.done) return;
    // the loader's "Warming up" bar: frames before the compile count for 80%, the compile the rest
    if (++s.n < WARM_FRAMES) {
      onProgress?.((s.n / WARM_FRAMES) * 0.8);
      return;
    }
    s.done = true;
    const shown = [];
    scene.traverse((o) => {
      if (!o.visible) {
        o.visible = true;
        shown.push(o);
      }
    });
    const flipped = [];
    try {
      gl.compile(scene, camera);
      // one real render with everything shown: builds the shadow-pass shaders as well (hidden
      // behind the loading screen)
      if (look.shadows) gl.shadowMap.needsUpdate = true;
      gl.render(scene, camera);
      // upload every texture now too (canvas labels, screens, surface maps); compile doesn't
      const seen = new Set();
      scene.traverse((o) => {
        const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
        for (const m of ms) {
          for (const k of ['map', 'roughnessMap', 'normalMap', 'emissiveMap', 'alphaMap', 'bumpMap']) {
            const tex = m[k];
            if (tex && tex.isTexture && !seen.has(tex)) {
              seen.add(tex);
              gl.initTexture(tex);
            }
          }
        }
      });
      scene.traverse((o) => {
        const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
        for (const m of ms) {
          if (!m.visible || flipped.includes(m)) continue;
          const u = m.userData;
          const always = u.baseTransparent || u.tr0 || (u.baseOpacity ?? 1) < 1 || m.blending === THREE.AdditiveBlending || m.isShaderMaterial;
          if (always) continue;
          m.transparent = !m.transparent;
          m.needsUpdate = true;
          flipped.push(m);
        }
      });
      gl.compile(scene, camera);
      // draw the flipped variants once too: some drivers (ANGLE on Metal) finish a pipeline only
      // on its first draw with a given blend state
      gl.render(scene, camera);
    } finally {
      for (const m of flipped) {
        m.transparent = !m.transparent;
        m.needsUpdate = true;
      }
      for (const o of shown) o.visible = false;
      if (look.shadows) gl.shadowMap.needsUpdate = true;
    }
    // one more frame so the restored state has rendered before the loading screen lifts
    onProgress?.(1);
    requestAnimationFrame(() => onDone && onDone());
  });
  return null;
}

// Dev only: reads the finished frame (after Post, which renders at priority 1) under a screen rect,
// so panel text contrast can be measured against the real scene. Call window.__probeCanvas(rect)
// at rest; it resolves with { w, h, data } (RGBA rows, bottom-up) on the next frame.
function ContrastProbe() {
  const gl = useThree((s) => s.gl);
  const req = useRef(null);
  useEffect(() => {
    window.__probeCanvas = (rect) => new Promise((res) => (req.current = { rect, res }));
    return () => delete window.__probeCanvas;
  }, []);
  useFrame(() => {
    const r = req.current;
    if (!r) return;
    req.current = null;
    const c = gl.domElement;
    const k = c.width / c.clientWidth;
    const x = Math.max(0, Math.round(r.rect.x * k));
    const w = Math.min(c.width - x, Math.round(r.rect.width * k));
    const h = Math.round(r.rect.height * k);
    const y = Math.max(0, c.height - Math.round((r.rect.y + r.rect.height) * k));
    const ctx = gl.getContext();
    const data = new Uint8Array(w * h * 4);
    ctx.readPixels(x, y, w, h, ctx.RGBA, ctx.UNSIGNED_BYTE, data);
    r.res({ w, h, k, data });
  }, 2);
  return null;
}

function Lights() {
  const fill = useRef();
  const key = useRef();
  const hemi = useRef();
  const scene = useThree((s) => s.scene);
  const L = look.lights;
  useFrame(() => {
    const t = scrollState.t;
    const b = look.benchRig ? benchAt(t) : 0;
    if (fill.current) fill.current.intensity = (1.0 + tripAt(t) * 1.5) * (1 - 0.85 * b);
    if (!L || !look.benchRig) return;
    if (key.current) key.current.intensity = L.key.intensity * (1 - 0.9 * b);
    if (hemi.current) hemi.current.intensity = L.hemi[2] * (1 - 0.6 * b);
    scene.environmentIntensity = (look.env ?? 0.45) * (1 - 0.7 * b);
  });
  if (L) {
    return (
      <>
        <ambientLight intensity={L.ambient} />
        <hemisphereLight ref={hemi} args={L.hemi} />
        <directionalLight
          ref={key}
          position={L.key.pos}
          intensity={L.key.intensity}
          color={L.key.color}
          castShadow={!!look.shadows}
          shadow-mapSize={[2048, 2048]}
          shadow-bias={-0.0004}
          shadow-normalBias={0.02}
          shadow-radius={6}
          shadow-camera-left={-9}
          shadow-camera-right={9}
          shadow-camera-top={9}
          shadow-camera-bottom={-9}
          shadow-camera-near={0.5}
          shadow-camera-far={40}
        />
        <directionalLight position={L.rim.pos} intensity={L.rim.intensity} color={L.rim.color} />
        <pointLight ref={fill} position={[0, 2.2, 1.5]} color={C.signal} intensity={1} distance={14} decay={1.5} />
      </>
    );
  }
  return (
    <>
      <ambientLight intensity={0.25} />
      <hemisphereLight args={['#cfe7e0', '#0a1412', 0.45]} />
      <directionalLight position={[6, 10, 6]} intensity={1.4} />
      <directionalLight position={[-6, 4, -2]} intensity={0.35} color="#9fe7d8" />
      <pointLight ref={fill} position={[0, 2.2, 1.5]} color={C.signal} intensity={1} distance={14} decay={1.5} />
    </>
  );
}

export default function Stage({ lite = false, tagEls, labelEls, onWarm, onWarmProgress }) {
  const maxDpr = lite ? 1 : Math.min(1.75, typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1);
  return (
    <Canvas
      className="stage-canvas"
      dpr={lite ? 1 : [1, 1.75]}
      gl={{ antialias: !lite, powerPreference: 'high-performance', alpha: false }}
      camera={{ fov: 13, near: 0.01, far: 260, position: [30, 25, 30] }}
      shadows={look.shadows ? 'soft' : false}
      aria-hidden="true"
      tabIndex={-1}
      data-look={lookId}
    >
      <Environment />
      <CameraRig />
      <Lights />
      <PracticalLights />
      {look.benchRig && <BenchLights lite={lite} gate={benchAt} />}
      <VialRig lite={lite} />
      <MassSpecRig lite={lite} gate={msGate} />
      <ShadowThrottle />
      <Warmup onDone={onWarm} onProgress={onWarmProgress} />
      {!lite && <AdaptiveDpr max={maxDpr} />}
      <Level depth={1} offset={labOffset}>
        <LabModel glow={() => glowAt(scrollState.t)} amber={() => amberAt(scrollState.t)} lights={false} />
      </Level>
      <Level depth={0} gate={pullGate} offset={labOffset}>
        <BenchLevel lite={lite} />
      </Level>
      <Level depth={-1} gate={pullGate} offset={labOffset}>
        <VialLevel lite={lite} />
      </Level>
      <Level depth={-2} gate={msGate} zoom={MS_ZOOM}>
        <MassSpecLevel lite={lite} />
      </Level>
      <Level depth={-3.5} gate={moleculeGate} offset={coreOffset}>
        <MoleculeLevel lite={lite} />
      </Level>
      <DataBeacon />
      <TagProjector tagEls={tagEls} labelEls={labelEls} />
      {import.meta.env.DEV && <ContrastProbe />}
      {lookId !== 'current' && <LookApplier />}
      {lookId !== 'current' && <Post lite={lite} />}
    </Canvas>
  );
}
