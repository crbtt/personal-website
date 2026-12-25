import { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { C } from '../palette.js';
import { FLOOR_Y, ROOM, benches, stations, linked } from './layout.js';
import { smooth, scrollState, systemAt } from '../store.js';
import { keyframes } from '../keyframes.js';
import { levelOpacityOf } from '../levelOpacity.js';
import { screenTex } from '../textures.js';
import { boxGeo } from '../geo.js';
import { look } from '../looks.js';
import LabDetails from './LabDetails.jsx';
import Desk from './Desk.jsx';
import DoorLight from './DoorLight.jsx';
import { contactTex } from '../levels/benchTextures.js';

// The lab in the "7b" look: dark floor and walls, light-grey instruments with crisp edges,
// lit screens, and LIMS links drawn as glowing traces on the floor (a circuit board in the lab).
// Reused by the Phase 2 free-roam scene; every position comes from layout.js.
//
// Props: glow() → 0..1 trace brightness, amber() → 0..1 door warmth,
// lights → render the practical lights here (Phase 2); the Stage renders its own (layout.js → practicals).

const H = -FLOOR_Y; // bench height

function useMats() {
  return useMemo(() => {
    const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.05, ...o });
    return {
      floor: std('#0b1416', { roughness: 0.9 }),
      grid: new THREE.LineBasicMaterial({ color: '#16262b', transparent: true, opacity: 0.9 }),
      wall: std('#0d1719', { roughness: 0.95 }),
      wallEdge: new THREE.MeshBasicMaterial({ color: '#4b7a70' }),
      benchTop: std('#22313a', { roughness: 0.6 }),
      cabinet: std('#111a1c', { roughness: 0.8 }),
      shell: std('#dfe6e7', { roughness: 0.42 }),
      shellMid: std('#b9c5c7', { roughness: 0.5 }),
      dark: std('#1b282b', { roughness: 0.6 }),
      vent: std('#7f8d8f', { roughness: 0.7 }),
      edge: new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.28 }),
      green: new THREE.MeshBasicMaterial({ color: C.signal }),
      amberLed: new THREE.MeshBasicMaterial({ color: C.amber }),
      offLed: new THREE.MeshBasicMaterial({ color: '#2e4a44' }),
      bottleA: std('#cfe9f2', { transparent: true, opacity: 0.75, roughness: 0.15 }),
      bottleB: std('#e9f2cf', { transparent: true, opacity: 0.75, roughness: 0.15 }),
      bottleC: std('#f2dccf', { transparent: true, opacity: 0.75, roughness: 0.15 }),
      cap: std('#4b6a62'),
      paper: std('#d4dcda'),
      scrTrace: new THREE.MeshBasicMaterial({ map: screenTex('trace') }),
      scrSpec: new THREE.MeshBasicMaterial({ map: screenTex('spectrum') }),
      scrIdle: new THREE.MeshBasicMaterial({ map: screenTex('idle') }),
      scrCode: new THREE.MeshBasicMaterial({ map: screenTex('code') }),
      // the QC monitor at John's desk: Provenance, his culture game (unlit, so it glows)
      scrGame: new THREE.MeshBasicMaterial({ map: screenTex('signal-to-noise'), color: new THREE.Color(0.86, 0.86, 0.86) }),
    };
  }, []);
}

// A box with crisp light edges (the 7b rim line).
function EBox({ size, pos, mat, mats, edges = true, rot }) {
  const geo = useMemo(() => boxGeo(size[0], size[1], size[2], 1), [size[0], size[1], size[2]]); // eslint-disable-line react-hooks/exhaustive-deps
  const eg = useMemo(() => (edges ? new THREE.EdgesGeometry(new THREE.BoxGeometry(...size)) : null), [size[0], size[1], size[2], edges]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <group position={pos} rotation={rot}>
      <mesh geometry={geo} material={mat} />
      {eg && <lineSegments geometry={eg} material={mats.edge} />}
    </group>
  );
}

function Panel({ w, h, pos, mat, rot }) {
  return (
    <mesh position={pos} rotation={rot} material={mat}>
      <planeGeometry args={[w, h]} />
    </mesh>
  );
}

function Floor({ mats }) {
  const grid = useMemo(() => {
    const pts = [];
    for (let x = ROOM.minX; x <= ROOM.maxX + 1e-3; x += 1) pts.push(x, 0, ROOM.minZ, x, 0, ROOM.maxZ);
    for (let z = ROOM.minZ; z <= ROOM.maxZ + 1e-3; z += 1) pts.push(ROOM.minX, 0, z, ROOM.maxX, 0, z);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    return g;
  }, []);
  return (
    <group position={[0, FLOOR_Y, 0]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.002, 0]} material={mats.floor}>
        <planeGeometry args={[ROOM.maxX - ROOM.minX, ROOM.maxZ - ROOM.minZ]} />
      </mesh>
      <lineSegments geometry={grid} material={mats.grid} />
    </group>
  );
}

function Walls({ mats }) {
  const { minX, maxX, minZ, maxZ, height } = ROOM;
  const dx = stations.door.pos[0], dw = 1.1, dh = 2.2;
  const lw = dx - dw / 2 - minX, rw = maxX - (dx + dw / 2);
  const y = FLOOR_Y;
  return (
    <group>
      <mesh position={[minX + lw / 2, y + height / 2, minZ - 0.08]} material={mats.wall}><boxGeometry args={[lw, height, 0.16]} /></mesh>
      <mesh position={[maxX - rw / 2, y + height / 2, minZ - 0.08]} material={mats.wall}><boxGeometry args={[rw, height, 0.16]} /></mesh>
      <mesh position={[dx, y + dh + (height - dh) / 2, minZ - 0.08]} material={mats.wall}><boxGeometry args={[dw, height - dh, 0.16]} /></mesh>
      <mesh position={[minX - 0.08, y + height / 2, 0]} material={mats.wall}><boxGeometry args={[0.16, height, maxZ - minZ]} /></mesh>
      {/* lit top edges */}
      <mesh position={[0, y + height + 0.01, minZ - 0.08]} material={mats.wallEdge}><boxGeometry args={[maxX - minX, 0.02, 0.17]} /></mesh>
      <mesh position={[minX - 0.08, y + height + 0.01, 0]} material={mats.wallEdge}><boxGeometry args={[0.17, 0.02, maxZ - minZ]} /></mesh>
      {/* a wall display, like the interior still */}
      <Panel w={1.5} h={0.8} pos={[-1.2, 1.25, minZ + 0.005]} mat={mats.scrCode} />
    </group>
  );
}

function Bench({ b, mats }) {
  return (
    <group position={[b.x, 0, b.z]}>
      <EBox size={[b.w, 0.06, b.d]} pos={[0, -0.03, 0]} mat={mats.benchTop} mats={mats} />
      <mesh position={[0, -H / 2 - 0.03, 0]} material={mats.cabinet} geometry={boxGeo(b.w - 0.08, H - 0.06, b.d - 0.1)} />
    </group>
  );
}

// High-resolution QTOF: long body, front screen and vents, ion source on the left.
function Qtof({ mats }) {
  const [x, , z] = stations.qtof.pos;
  return (
    <group position={[x, 0, z]}>
      <EBox size={[1.35, 0.78, 0.72]} pos={[0, 0.39, 0]} mat={mats.shell} mats={mats} />
      <Panel w={0.46} h={0.28} pos={[-0.36, 0.52, 0.361]} mat={mats.scrSpec} />
      {Array.from({ length: 8 }).map((_, i) => (
        <mesh key={i} position={[0.12 + i * 0.065, 0.34, 0.362]} material={mats.vent}><boxGeometry args={[0.025, 0.26, 0.004]} /></mesh>
      ))}
      <mesh position={[0.3, 0.66, 0.362]} material={mats.green}><boxGeometry args={[0.5, 0.025, 0.004]} /></mesh>
      {/* ion source housing */}
      <EBox size={[0.26, 0.42, 0.42]} pos={[-0.8, 0.37, 0.08]} mat={mats.shellMid} mats={mats} />
      <mesh position={[-0.8, 0.66, 0.08]} material={mats.vent}><cylinderGeometry args={[0.07, 0.07, 0.16, 20]} /></mesh>
      <EBox size={[0.34, 0.3, 0.5]} pos={[0.95, 0.15, 0]} mat={mats.dark} mats={mats} />
    </group>
  );
}

function LcmsStack({ mats, idle, pos, bottles = true }) {
  const [x, , z] = pos;
  return (
    <group position={[x, 0, z]}>
      <EBox size={[0.7, 0.86, 0.72]} pos={[0, 0.43, 0]} mat={mats.shell} mats={mats} />
      <Panel w={0.42} h={0.22} pos={[0, 0.66, 0.361]} mat={idle ? mats.scrIdle : mats.scrTrace} />
      <mesh position={[0, 0.2, 0.362]} material={mats.vent}><boxGeometry args={[0.5, 0.03, 0.004]} /></mesh>
      {/* LC modules */}
      {[0, 1, 2, 3].map((i) => (
        <group key={i} position={[0.62, 0.105 + i * 0.205, 0]}>
          <EBox size={[0.48, 0.19, 0.62]} pos={[0, 0, 0]} mat={mats.shell} mats={mats} />
          <Panel w={0.14} h={0.09} pos={[-0.12, 0, 0.311]} mat={mats.dark} />
          <mesh position={[0.17, 0, 0.312]} material={idle ? mats.offLed : i === 2 ? mats.amberLed : mats.green}><sphereGeometry args={[0.018, 10, 8]} /></mesh>
        </group>
      ))}
      {bottles &&
        [mats.bottleA, mats.bottleB, mats.bottleC].map((m, j) => (
          <group key={j} position={[0.48 + j * 0.13, 0.92, -0.05]}>
            <mesh material={m}><cylinderGeometry args={[0.045, 0.045, 0.2, 16]} /></mesh>
            <mesh position={[0, 0.12, 0]} material={mats.cap}><cylinderGeometry args={[0.022, 0.022, 0.05, 10]} /></mesh>
          </group>
        ))}
    </group>
  );
}

// John's desk monitor (the contact beat): stand, a 16:9 panel showing Signal to Noise (clicking it opens the game), base.
function QcStation({ mats }) {
  const [x, , z] = stations.qc.pos;
  return (
    <group position={[x, 0, z]}>
      <EBox size={[0.7, 0.42, 0.04]} pos={[0, 0.39, -0.1]} mat={mats.dark} mats={mats} />
      <Panel w={0.64} h={0.36} pos={[0, 0.39, -0.079]} mat={mats.scrGame} />
      <mesh position={[0, 0.12, -0.1]} material={mats.dark}><boxGeometry args={[0.06, 0.24, 0.06]} /></mesh>
      {/* foot under the stand, clear of the résumé on the bench */}
      <EBox size={[0.42, 0.02, 0.17]} pos={[0, 0.01, -0.04]} mat={mats.dark} mats={mats} />
    </group>
  );
}

function Intake({ mats }) {
  const [x, , z] = stations.intake.pos;
  return (
    <group position={[x, 0, z]}>
      {/* scanner gate */}
      <EBox size={[0.06, 0.46, 0.3]} pos={[-0.28, 0.23, 0]} mat={mats.shell} mats={mats} />
      <EBox size={[0.06, 0.46, 0.3]} pos={[0.28, 0.23, 0]} mat={mats.shell} mats={mats} />
      <EBox size={[0.62, 0.08, 0.3]} pos={[0, 0.5, 0]} mat={mats.shell} mats={mats} />
      <mesh position={[0, 0.455, 0]} material={mats.green}><boxGeometry args={[0.5, 0.01, 0.22]} /></mesh>
      <EBox size={[0.36, 0.02, 0.46]} pos={[-0.62, 0.01, 0.1]} mat={mats.paper} mats={mats} />
      <EBox size={[0.46, 0.3, 0.03]} pos={[0.55, 0.24, -0.25]} mat={mats.dark} mats={mats} />
      <Panel w={0.42} h={0.26} pos={[0.55, 0.24, -0.234]} mat={mats.scrCode} />
    </group>
  );
}

// The LIMS server's gold outline: twelve thin bars on the cabinet's edges. Full strength in the
// system beat (and the pull-back into it), a faint trace elsewhere.
const SYSTEM_BEAT = keyframes.findIndex((k) => k.beat === 'system');
const RACK = [0.72, 2.05, 0.9];
const OUTLINE_W = 0.03;
const OUTLINE = (() => {
  const [w, h, d] = RACK.map((v) => v + OUTLINE_W);
  const bars = [];
  for (const sy of [-1, 1]) for (const sz of [-1, 1]) bars.push({ s: [w + OUTLINE_W, OUTLINE_W, OUTLINE_W], p: [0, (sy * h) / 2, (sz * d) / 2] });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) bars.push({ s: [OUTLINE_W, h, OUTLINE_W], p: [(sx * w) / 2, 0, (sz * d) / 2] });
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) bars.push({ s: [OUTLINE_W, OUTLINE_W, d], p: [(sx * w) / 2, (sy * h) / 2, 0] });
  return bars;
})();
function RackOutline() {
  const mat = useMemo(() => {
    const m = new THREE.MeshBasicMaterial({ color: C.gold, transparent: true, opacity: 0.25, depthWrite: false });
    m.userData.lookDone = true; // keep its colour: LookApplier skips it
    return m;
  }, []);
  useFrame(() => {
    const k = 1 - smooth(Math.abs(scrollState.t - SYSTEM_BEAT) / 0.7);
    mat.opacity = 0.22 + 0.78 * k;
  });
  return (
    <group position={[0, RACK[1] / 2, 0]}>
      {OUTLINE.map((b, i) => (
        <mesh key={i} position={b.p} material={mat}>
          <boxGeometry args={b.s} />
        </mesh>
      ))}
    </group>
  );
}

function Rack({ mats }) {
  const [x, y, z] = stations.rack.pos;
  const leds = useRef();
  useFrame(({ clock }) => {
    leds.current?.children.forEach((c, i) => {
      c.visible = Math.sin(clock.elapsedTime * 1.4 + i * 2.3) > -0.7;
    });
  });
  return (
    <group position={[x, y, z]}>
      <EBox size={RACK} pos={[0, 1.025, 0]} mat={mats.dark} mats={mats} />
      <RackOutline />
      {Array.from({ length: 10 }).map((_, i) => (
        <mesh key={i} position={[0, 0.25 + i * 0.18, 0.452]} material={mats.cabinet}><boxGeometry args={[0.62, 0.13, 0.004]} /></mesh>
      ))}
      <group ref={leds}>
        {Array.from({ length: 30 }).map((_, i) => (
          <mesh key={i} position={[-0.24 + (i % 3) * 0.06, 0.25 + Math.floor(i / 3) * 0.18, 0.456]} material={mats.green}>
            <planeGeometry args={[0.025, 0.025]} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

function Door({ mats, amber, lights }) {
  const [x, , z] = stations.door.pos;
  const ref = useRef();
  const light = useRef();
  // Warm light spilling through the doorway onto the floor: a fan that widens into the room and
  // fades out, drawn additively so the floor texture shows through.
  const spillMat = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const g = c.getContext('2d');
    const grad = g.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.35, 'rgba(255,255,255,0.45)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grad;
    g.beginPath();
    g.moveTo(78, 0);
    g.lineTo(178, 0);
    g.lineTo(256, 256);
    g.lineTo(0, 256);
    g.closePath();
    g.filter = 'blur(10px)';
    g.fill();
    const map = new THREE.CanvasTexture(c);
    const m = new THREE.MeshBasicMaterial({ map, color: C.amber, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
    m.userData.dynamic = true;
    return m;
  }, []);
  useFrame(() => {
    const a = amber();
    const lvl = levelOpacityOf(ref.current);
    spillMat.opacity = 0.55 * a * lvl;
    if (light.current) light.current.intensity = (0.3 + 8 * a) * lvl * (look.ui === 'light' ? 0.3 : 1);
  });
  return (
    <group ref={ref} position={[x, FLOOR_Y, z]}>
      {/* the outside through the doorway, its light shaft and dust (DoorLight.jsx) */}
      <DoorLight amber={amber} />
      <mesh position={[0, 0.004, 1.0]} rotation={[-Math.PI / 2, 0, 0]} material={spillMat}><planeGeometry args={[2.2, 2.0]} /></mesh>
      <EBox size={[0.06, 2.24, 0.18]} pos={[-0.58, 1.12, 0]} mat={mats.shellMid} mats={mats} />
      <EBox size={[0.06, 2.24, 0.18]} pos={[0.58, 1.12, 0]} mat={mats.shellMid} mats={mats} />
      <EBox size={[1.22, 0.06, 0.18]} pos={[0, 2.23, 0]} mat={mats.shellMid} mats={mats} />
      <group position={[-0.55, 0, 0.02]} rotation={[0, 1.15, 0]}>
        <EBox size={[1.06, 2.16, 0.05]} pos={[0.53, 1.08, 0]} mat={mats.dark} mats={mats} />
      </group>
      {lights && <pointLight ref={light} position={[0, 1.4, 0.9]} color={C.amber} distance={7} decay={1.6} intensity={0.3} />}
    </group>
  );
}

const TAIL = 7; // squares per pulse: the head, then its tail (system beat only)
const PULSE_GEO = new THREE.BoxGeometry(0.12, 0.02, 0.12);
const PULSE = new THREE.Color('#efffd0');
const PULSE_GOLD = new THREE.Color('#ffd873');
const TRACE = new THREE.Color(C.signal);
// The point `dist` along a path of straight runs.
function pointAt(p, dist, out) {
  for (let s = 1; s < p.length; s++) {
    const L = p[s].distanceTo(p[s - 1]);
    if (dist <= L || s === p.length - 1) return out.copy(p[s - 1]).lerp(p[s], Math.min(1, dist / L));
    dist -= L;
  }
  return out;
}

// LIMS links as floor traces: orthogonal runs from every station to the server, with pads and vias.
// Brightness follows glow(); pulses of data travel toward the server.
function Traces({ glow }) {
  const ref = useRef();
  const { paths, segs } = useMemo(() => {
    const y = FLOOR_Y + 0.006;
    const [rx, , rz] = stations.rack.pos;
    const busZ = 1.05;
    const ps = linked.map((k) => {
      const [sx, , sz] = stations[k].pos;
      const fz = k === 'liquidHandler' ? 0.55 : k === 'intake' ? sz - 0.5 : sz + 0.5; // leave the bench toward the bus
      return [
        [sx, y, fz],
        [sx, y, busZ],
        [rx - 0.1, y, busZ],
        [rx - 0.1, y, rz - 0.5],
      ].map((p) => new THREE.Vector3(...p));
    });
    const sg = [];
    ps.forEach((p) => {
      for (let i = 0; i < p.length - 1; i++) sg.push([p[i], p[i + 1]]);
    });
    return { paths: ps, segs: sg };
  }, []);
  const lineMat = useMemo(() => {
    const m = new THREE.MeshBasicMaterial({ color: C.signal, transparent: true, opacity: 0.4 });
    m.userData.dynamic = true;
    return m;
  }, []);
  const padMat = useMemo(() => {
    const m = new THREE.MeshBasicMaterial({ color: C.signal, transparent: true, opacity: 0.6 });
    m.userData.dynamic = true;
    return m;
  }, []);
  const pulseMat = useMemo(() => {
    const m = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0 }); // tinted per instance
    m.userData.dynamic = true;
    return m;
  }, []);
  const chipMat = useMemo(() => {
    const m = new THREE.MeshBasicMaterial({ color: C.signal, transparent: true, opacity: 0, side: THREE.DoubleSide });
    m.userData.dynamic = true;
    return m;
  }, []);
  const pulses = useRef();
  // colours exist from the first frame, so the warm-up compiles the right shader
  useLayoutEffect(() => {
    const m = new THREE.Matrix4().makeScale(0, 0, 0);
    for (let i = 0; i < pulses.current.count; i++) {
      pulses.current.setMatrixAt(i, m);
      pulses.current.setColorAt(i, PULSE);
    }
  }, []);
  const lengths = useMemo(() => paths.map((p) => p.reduce((s, v, i) => (i ? s + v.distanceTo(p[i - 1]) : 0), 0)), [paths]);
  const tmp = useMemo(() => ({ o: new THREE.Object3D(), c: new THREE.Color() }), []);
  useFrame(({ clock }) => {
    const g = glow();
    const lvl = levelOpacityOf(ref.current);
    lineMat.opacity = (0.18 + 0.8 * g) * lvl;
    padMat.opacity = (0.3 + 0.7 * g) * lvl;
    pulseMat.opacity = smooth((g - 0.35) / 0.4) * lvl;
    chipMat.opacity = smooth((g - 0.55) / 0.35) * lvl;
    const time = clock.elapsedTime;
    // pulses: a square each; in the system beat they grow a tail and run gold into the server
    const im = pulses.current;
    if (!im || pulseMat.opacity <= 0) return;
    const sys = look.benchRig ? systemAt(scrollState.t) : 0;
    const { o, c } = tmp;
    for (let i = 0; i < paths.length * 2; i++) {
      const pi = i % paths.length;
      const p = paths[pi];
      const L = lengths[pi];
      const head = (time * 0.9 + i * 1.7) % L;
      for (let k = 0; k < TAIL; k++) {
        const at = head - k * 0.1;
        pointAt(p, Math.max(0, at), o.position);
        const f = k / TAIL;
        const size = k === 0 ? 1 + 0.25 * sys : at > 0 ? sys * (1 - 0.6 * f) : 0;
        o.position.y += 0.002 * (TAIL - k) * sys; // the head on top
        o.scale.setScalar(Math.max(size, 0.0001));
        o.updateMatrix();
        im.setMatrixAt(i * TAIL + k, o.matrix);
        c.copy(PULSE).lerp(PULSE_GOLD, sys * smooth((at / L - 0.55) / 0.35)).lerp(TRACE, f * 0.8);
        im.setColorAt(i * TAIL + k, c);
      }
    }
    im.instanceMatrix.needsUpdate = true;
    im.instanceColor.needsUpdate = true;
  });
  const [rx, , rz] = stations.rack.pos;
  return (
    <group ref={ref}>
      {segs.map(([a, b], i) => {
        const len = a.distanceTo(b);
        const mid = a.clone().add(b).multiplyScalar(0.5);
        const alongX = Math.abs(a.x - b.x) > Math.abs(a.z - b.z);
        return (
          <mesh key={i} position={mid} material={lineMat}>
            <boxGeometry args={[alongX ? len + 0.04 : 0.04, 0.004, alongX ? 0.04 : len + 0.04]} />
          </mesh>
        );
      })}
      {paths.map((p, i) => (
        <group key={i}>
          <mesh position={p[0]} material={padMat}><boxGeometry args={[0.16, 0.005, 0.16]} /></mesh>
          {p.slice(1, -1).map((v, j) => (
            <mesh key={j} position={v} material={padMat}><cylinderGeometry args={[0.05, 0.05, 0.006, 12]} /></mesh>
          ))}
        </group>
      ))}
      <instancedMesh ref={pulses} args={[PULSE_GEO, pulseMat, paths.length * 2 * TAIL]} frustumCulled={false} />
      {/* the server as the "chip": outline and pins, brightest in the system beat */}
      <group position={[rx, FLOOR_Y + 0.008, rz]} rotation={[-Math.PI / 2, 0, 0]}>
        <mesh material={chipMat}><ringGeometry args={[0.72, 0.76, 4, 1, Math.PI / 4]} /></mesh>
        {Array.from({ length: 16 }).map((_, i) => {
          const side = Math.floor(i / 4), k = (i % 4) - 1.5;
          const off = 0.86;
          const pos = [[k * 0.25, off], [k * 0.25, -off], [off, k * 0.25], [-off, k * 0.25]][side];
          return (
            <mesh key={i} position={[pos[0], pos[1], 0]} material={chipMat}>
              <planeGeometry args={side < 2 ? [0.05, 0.16] : [0.16, 0.05]} />
            </mesh>
          );
        })}
      </group>
    </group>
  );
}

// Contact shadows: a soft dark footprint where each bench meets the floor and each instrument
// meets its bench, one draw call. The key light's PCF shadow is soft but evenly so; these darken
// the shadow right at the contact and fade with distance from it, which reads as shadows hardening
// toward the caster. (On phones, where AO is off, they're the only grounding.)
const contactPlane = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
let contactMat;
function LabContactShadows() {
  const ref = useRef();
  const mat = useMemo(() => {
    contactMat ??= new THREE.MeshBasicMaterial({ color: '#000000', map: contactTex(), transparent: true, opacity: 0.55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
    contactMat.userData.lookDone = true; // LookApplier leaves it alone
    return contactMat;
  }, []);
  const items = useMemo(() => {
    const top = 0.003; // bench tops are at y = 0
    const floor = FLOOR_Y + 0.003;
    const at = (k) => stations[k].pos;
    // [x, y, z, w, d]: the footprint grown so the blurred edge falls just outside it
    return [
      ...benches.map((b) => [b.x, floor, b.z, b.w + 0.35, b.d + 0.35]),
      [at('qtof')[0], top, at('qtof')[2], 1.7, 1.05],
      [at('lcms')[0], top, at('lcms')[2], 1.0, 1.05],
      [at('lcms2')[0], top, at('lcms2')[2], 1.0, 1.05],
      [at('qc')[0], top, at('qc')[2] - 0.1, 0.9, 0.45],
      [at('intake')[0], top, at('intake')[2], 0.95, 0.6],
      [at('rack')[0], floor, at('rack')[2], 1.05, 1.25],
    ];
  }, []);
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    items.forEach(([x, y, z, w, d], i) => ref.current.setMatrixAt(i, m.makeScale(w, 1, d).setPosition(x, y, z)));
    ref.current.instanceMatrix.needsUpdate = true;
  }, [items]);
  return <instancedMesh ref={ref} args={[contactPlane, mat, items.length]} frustumCulled={false} renderOrder={1} />;
}

export default function LabModel({ glow = () => 0.5, amber = () => 0, lights = true, lite = false }) {
  const mats = useMats();
  return (
    <group>
      <Floor mats={mats} />
      <Walls mats={mats} />
      <Door mats={mats} amber={amber} lights={lights} />
      {benches.map((b) => (
        <Bench key={b.id} b={b} mats={mats} />
      ))}
      <Qtof mats={mats} />
      <LcmsStack mats={mats} pos={stations.lcms.pos} />
      <LcmsStack mats={mats} pos={stations.lcms2.pos} idle bottles={false} />
      <QcStation mats={mats} />
      <Desk />
      <Intake mats={mats} />
      <Rack mats={mats} />
      {look.shadows && <LabContactShadows />}
      <Traces glow={glow} />
      {look.detail && <LabDetails lights={lights} lite={lite} />}
    </group>
  );
}

export { stations };
