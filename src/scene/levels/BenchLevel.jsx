import { useMemo, useRef, useLayoutEffect } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { C } from '../palette.js';
import { boxGeo } from '../geo.js';
import { look } from '../looks.js';
import { labelTex } from '../textures.js';
import { tipBoxTex } from '../lookTextures.js';
import { cameraAt } from '../keyframes.js';
import { scrollState } from '../store.js';
import { levelOpacity } from '../useLevel.js';
import { studioEnv } from '../studioEnv.js';
import { plateTopTex, deckTex, shieldTex, layerTex, meniscusTex, ventTex, contactTex, tapeTex, rackLabelTex } from './benchTextures.js';

// ~1 m: the liquid handler. Modelled on a Hamilton deck with the lab's own 3D-printed vial fixture at
// the centre. 1 unit = 10 cm. The deck top sits at y = -0.2 so the vial at the origin (drawn by the
// next level) stands on it.
const DECK = -0.2;
const PITCH = 0.09; // 9 mm well pitch (SBS)
const W = 10.6, D = 6.6;
const PW = 1.24, PD = 0.82; // plate top face
const CARRIER_TOP = DECK + 0.16;
const PLATE_TOP = CARRIER_TOP + 0.14;

// The 8 channels run one column operation per cycle: pick up reagent from the middle reservoir,
// carry it to the destination plate, dispense into the next column, rise, repeat.
const CYCLE = 6.4; // s
const SOURCE = [-1.6, 0.2]; // reservoir (x, z)
const TARGET = [1.6, -0.8]; // destination plate (x, z); its rows line up with the 8 channels
const TIP_END = DECK + 1.02; // tip end at travel height
const STROKE = 0.78; // down to 2 mm above the reservoir floor / into the well
const sm = (x) => {
  const c = Math.min(1, Math.max(0, x));
  return c * c * (3 - 2 * c);
};
const lerp = THREE.MathUtils.lerp;
const colX = (c) => TARGET[0] + (c - 5.5) * PITCH;

// How much the bench beat owns the frame (0..1 by scroll position): drives its light rig, the room
// lights dimming, and depth of field (Post.jsx).
export const benchAt = (t) => sm((t - 0.45) / 0.45) * (1 - sm((t - 1.25) / 0.5));
// World position of the active channel's tip end, updated every frame: the depth-of-field focus.
export const benchFocus = new THREE.Vector3();

function headPose(time) {
  const n = Math.floor(time / CYCLE);
  const u = time - n * CYCLE;
  const col = n % 12;
  const prev = (col + 11) % 12;
  const sx = SOURCE[0] + ((n % 3) - 1) * 0.14; // a slightly different spot in the reservoir each time
  let x, z, dip = 0, fill = 0;
  if (u < 1.1) {
    const k = sm(u / 1.1);
    x = lerp(colX(prev), sx, k);
    z = lerp(TARGET[1], SOURCE[1], k);
  } else if (u < 2.9) {
    x = sx;
    z = SOURCE[1];
    dip = u < 1.7 ? sm((u - 1.1) / 0.6) : u < 2.3 ? 1 : 1 - sm((u - 2.3) / 0.6);
    fill = sm((u - 1.75) / 0.5);
  } else if (u < 4.1) {
    const k = sm((u - 2.9) / 1.2);
    x = lerp(sx, colX(col), k);
    z = lerp(SOURCE[1], TARGET[1], k);
    fill = 1;
  } else {
    x = colX(col);
    z = TARGET[1];
    dip = u < 4.6 ? sm((u - 4.1) / 0.5) : u < 5.2 ? 1 : 1 - sm((u - 5.2) / 0.6);
    fill = 1 - sm((u - 4.65) / 0.45);
  }
  return { x, z, dip, fill, filled: col + (u > 4.9 ? 1 : 0), dispensing: u > 4.6 && u < 5.1, since: u > 4.9 ? u - 4.9 : u + CYCLE - 4.9 };
}

// A 300 µL disposable tip, collar top at y = 0.
const tipGeo = new THREE.LatheGeometry(
  [[0.0035, -0.59], [0.007, -0.57], [0.018, -0.36], [0.025, -0.16], [0.029, -0.13], [0.031, -0.03], [0.038, -0.02], [0.038, 0], [0.03, 0]].map(([x, y]) => new THREE.Vector2(x, y)),
  14
);
// Liquid drawn up into a tip: a cone with its apex at the tip end; scaling it uniformly fills it.
const tipLiquidGeo = (() => {
  const g = new THREE.ConeGeometry(0.0165, 0.24, 10);
  g.rotateX(Math.PI);
  g.translate(0, 0.12, 0);
  return g;
})();
const discGeo = new THREE.CircleGeometry(0.03, 18).rotateX(-Math.PI / 2);

function useMats() {
  return useMemo(() => {
    const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.5, metalness: 0.05, ...o });
    const decal = (o) => new THREE.MeshStandardMaterial({ polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, ...o });
    const layers = layerTex();
    return {
      shell: std('#dfe6e7', { roughness: 0.4 }),
      shellMid: std('#b9c5c7'),
      rail: std('#2c3c40', { roughness: 0.6, metalness: 0.3 }),
      carrier: std('#3a4d52', { roughness: 0.55 }),
      deckPlate: std('#6a7378', { roughness: 0.5, metalness: 0.55, map: deckTex() }),
      plate: std('#eef3f2', { roughness: 0.35 }),
      plateTop: decal({ color: '#fbfbf9', roughness: 0.42, map: plateTopTex(PW, PD, PITCH) }),
      wellLiquid: decal({ color: '#bfe07a', emissive: '#97c443', emissiveIntensity: 0.28, roughness: 0.06, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }),
      // destination plate: the LIMS-tracked wells carry the site's signal green and pulse as each column lands
      targetLiquid: decal({ color: '#c8ea84', emissive: C.signal, emissiveIntensity: 0.5, roughness: 0.06, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }),
      tip: std('#dde5e3', { roughness: 0.38, side: THREE.DoubleSide }),
      tipOnHead: std('#e6eeec', { roughness: 0.25, transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide }),
      tipLiquid: std('#d3ec9c', { emissive: '#97c443', emissiveIntensity: 0.2, roughness: 0.1 }),
      tipRack: std('#2b3b3f'),
      rackTop: decal({ map: tipBoxTex('#3a4246', 12), roughness: 0.6 }),
      trough: std('#d6dfe0', { roughness: 0.3 }),
      liquidClear: decal({ color: '#a9bcc0', roughness: 0.04, map: meniscusTex(), envMapIntensity: 2 }),
      liquidReagent: decal({ color: '#d4eba0', roughness: 0.04, map: meniscusTex(), emissive: '#7fa83a', emissiveIntensity: 0.12, envMapIntensity: 2 }),
      fixture: std('#a8e04a', { roughness: 0.72, emissive: '#7fb32a', emissiveIntensity: 0.05, bumpMap: layers, bumpScale: 1.2 }),
      vial: std('#e9f2ef', { transparent: true, opacity: 0.28, roughness: 0.05, depthWrite: false }),
      vialLiquid: std('#d6f59a', { emissive: '#a8d94a', emissiveIntensity: 0.12, transparent: true, opacity: 0.7, roughness: 0.15 }),
      vialCap: std('#2c3f3a'),
      vialLabel: std('#ffffff', { map: labelTex('S-0414'), roughness: 0.7 }),
      steel: std('#c9d2d3', { metalness: 0.85, roughness: 0.22 }),
      metal: std('#c9d2d3', { metalness: 0.7, roughness: 0.25 }),
      dark: std('#162225'),
      handle: std('#2d3437', { roughness: 0.4, metalness: 0.4 }),
      vent: decal({ color: '#fcfcfc', map: ventTex(), roughness: 0.6 }),
      glass: new THREE.MeshStandardMaterial({ color: '#cfe7e0', transparent: true, opacity: 0.07, roughness: 0.04, metalness: 0, envMapIntensity: 3, depthWrite: false, side: THREE.DoubleSide }),
      glassSheen: new THREE.MeshBasicMaterial({ color: '#a9c4e6', map: shieldTex(), transparent: true, opacity: 0.32, blending: THREE.AdditiveBlending, depthWrite: false }),
      glassCut: std('#86c9bb', { roughness: 0.2, emissive: '#4c8a7e', emissiveIntensity: 0.06, transparent: true, opacity: 0.6 }),
      edge: new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.3 }),
      green: new THREE.MeshBasicMaterial({ color: C.signal }),
      led: new THREE.MeshBasicMaterial({ color: '#e4eeff' }),
      contact: new THREE.MeshBasicMaterial({ color: '#000000', map: contactTex(), transparent: true, opacity: 0.7, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }),
      tapes: [0, 1, 2].map((i) => decal({ map: tapeTex(i), transparent: true, roughness: 0.8 })),
      rackLabel: decal({ map: rackLabelTex(), roughness: 0.7 }),
      chain: std('#1d2326', { roughness: 0.55 }),
    };
  }, []);
}

// Studio reflections (studioEnv.js) on the bench's own materials, faded in with the beat from the room's
// usual level. A material's own envMapIntensity (glass, liquids) scales its share.
const STUDIO = 0.3;
function useStudio(mats) {
  const gl = useThree((s) => s.gl);
  const list = useMemo(() => {
    if (!look.benchRig) return [];
    const env = studioEnv(gl);
    const all = Object.values(mats).flat().filter((m) => m.isMeshStandardMaterial);
    return all.map((m) => {
      const own = m.envMapIntensity;
      m.envMap = env;
      return { m, own };
    });
  }, [gl, mats]);
  useFrame(() => {
    const b = benchAt(scrollState.t);
    for (const { m, own } of list) m.envMapIntensity = lerp(look.env ?? 0.45, STUDIO * own, b);
  });
}

function EBox({ size, pos, mat, edge, rot }) {
  const geo = useMemo(() => boxGeo(size[0], size[1], size[2], 0.1), [size[0], size[1], size[2]]); // eslint-disable-line react-hooks/exhaustive-deps
  const eg = useMemo(() => (edge ? new THREE.EdgesGeometry(new THREE.BoxGeometry(...size)) : null), [size[0], size[1], size[2], edge]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <group position={pos} rotation={rot}>
      <mesh geometry={geo} material={mat} />
      {eg && <lineSegments geometry={eg} material={edge} />}
    </group>
  );
}

// Liquid in the wells of every plate, one draw call. The destination plate fills column by column.
function setWell(mesh, i, x, z, on, m) {
  m.makeTranslation(x, PLATE_TOP + 0.003, z);
  if (!on) m.scale(new THREE.Vector3(0.0001, 1, 0.0001));
  mesh.setMatrixAt(i, m);
}
function Wells({ plates, mats, wellsRef }) {
  const count = plates.length * 96;
  useLayoutEffect(() => {
    const mesh = wellsRef.current;
    const m = new THREE.Matrix4();
    let i = 0;
    plates.forEach(([px, pz, fill]) => {
      for (let r = 0; r < 8; r++)
        for (let c = 0; c < 12; c++) setWell(mesh, i++, px + (c - 5.5) * PITCH, pz + (r - 3.5) * PITCH, fill ? fill(r, c) : false, m);
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.userData.filled = -1;
  }, [plates, wellsRef]);
  return <instancedMesh ref={wellsRef} args={[discGeo, mats.wellLiquid, count]} frustumCulled={false} />;
}
function TargetWells({ mats, targetRef }) {
  useLayoutEffect(() => {
    const mesh = targetRef.current;
    const m = new THREE.Matrix4();
    for (let i = 0; i < 96; i++) setWell(mesh, i, TARGET[0], TARGET[1], false, m);
    mesh.instanceMatrix.needsUpdate = true;
    mesh.userData.filled = -1;
  }, [targetRef]);
  return <instancedMesh ref={targetRef} args={[discGeo, mats.targetLiquid, 96]} frustumCulled={false} />;
}

// Tips standing in their racks (the first `used` columns already picked up), one draw call.
function Tips({ racks, mats }) {
  const ref = useRef();
  const count = racks.length * 96;
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    let i = 0;
    racks.forEach(([px, pz, used]) => {
      for (let r = 0; r < 8; r++)
        for (let c = 0; c < 12; c++) {
          m.makeTranslation(px + (c - 5.5) * PITCH, DECK + 0.7, pz + (r - 3.5) * PITCH);
          if (c < used) m.scale(new THREE.Vector3(0.0001, 0.0001, 0.0001));
          ref.current.setMatrixAt(i++, m);
        }
    });
    ref.current.instanceMatrix.needsUpdate = true;
  }, [racks]);
  return <instancedMesh ref={ref} args={[tipGeo, mats.tip, count]} frustumCulled={false} />;
}

// Ejected tips lying in the waste chute at the right end of the deck.
function TipWaste({ mats }) {
  const ref = useRef();
  const N = 16;
  useLayoutEffect(() => {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3(1, 1, 1);
    let seed = 5;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < N; i++) {
      e.set(Math.PI / 2 + (rnd() - 0.5) * 0.6, rnd() * Math.PI * 2, (rnd() - 0.5) * 0.8);
      q.setFromEuler(e);
      const z = -0.5 + rnd() * 1.9;
      p.set(4.37 + (rnd() - 0.5) * 0.32, DECK + 0.1 + (z + 0.5) * 0.06 + rnd() * 0.05, z);
      m.compose(p, q, s);
      ref.current.setMatrixAt(i, m);
    }
    ref.current.instanceMatrix.needsUpdate = true;
  }, []);
  return (
    <group>
      {/* chute walls (open top) and a sloped floor */}
      <mesh position={[4.37, DECK + 0.22, -0.6]} material={mats.dark} geometry={boxGeo(0.56, 0.44, 0.04, 0.1)} />
      <mesh position={[4.37, DECK + 0.22, 1.6]} material={mats.dark} geometry={boxGeo(0.56, 0.44, 0.04, 0.1)} />
      <mesh position={[4.1, DECK + 0.22, 0.5]} material={mats.dark} geometry={boxGeo(0.04, 0.44, 2.2, 0.1)} />
      <mesh position={[4.64, DECK + 0.22, 0.5]} material={mats.dark} geometry={boxGeo(0.04, 0.44, 2.2, 0.1)} />
      <mesh position={[4.37, DECK + 0.08, 0.5]} rotation={[-0.06, 0, 0]} material={mats.dark}><boxGeometry args={[0.5, 0.02, 2.2]} /></mesh>
      <instancedMesh ref={ref} args={[tipGeo, mats.tip, N]} frustumCulled={false} />
    </group>
  );
}

// An open reagent reservoir: walls, floor and a liquid surface with a meniscus.
function Reservoir({ pos, liquid, tape, mats }) {
  const [w, h, d, t] = [1.2, 0.28, 0.9, 0.025];
  return (
    <group position={pos}>
      <mesh position={[0, -h / 2 + 0.015, 0]} material={mats.trough}><boxGeometry args={[w, 0.03, d]} /></mesh>
      {[-1, 1].map((s) => (
        <mesh key={`z${s}`} position={[0, 0, s * (d / 2 - t / 2)]} material={mats.trough}><boxGeometry args={[w, h, t]} /></mesh>
      ))}
      {[-1, 1].map((s) => (
        <mesh key={`x${s}`} position={[s * (w / 2 - t / 2), 0, 0]} material={mats.trough}><boxGeometry args={[t, h, d - 2 * t]} /></mesh>
      ))}
      <mesh position={[0, 0.06, 0]} rotation={[-Math.PI / 2, 0, 0]} material={liquid}><planeGeometry args={[w - 2 * t, d - 2 * t]} /></mesh>
      <mesh position={[0.1, 0.02, d / 2 + 0.001]} rotation={[0, 0, -0.03]} material={tape}><planeGeometry args={[0.62, 0.15]} /></mesh>
    </group>
  );
}

// Soft contact shadows under everything that sits on the deck or a carrier, one draw call.
// (Screen-space AO handles this on desktop; these keep the contact on phones, where AO is off.)
const flatPlane = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
function ContactShadows({ plates, racks, mats }) {
  const ref = useRef();
  const items = useMemo(() => {
    const list = [];
    [-3.3, -1.6, 1.6, 3.3].forEach((x) => list.push([x, DECK + 0.004, 0, 1.75, D - 0.9]));
    plates.forEach(([x, z]) => list.push([x, CARRIER_TOP + 0.002, z, 1.5, 1.08]));
    racks.forEach(([x, z]) => list.push([x, CARRIER_TOP + 0.002, z, 1.55, 1.12]));
    [-1.2, 0, 1.2].forEach((z) => list.push([SOURCE[0], CARRIER_TOP + 0.002, z + 0.2, 1.42, 1.12]));
    list.push([0, DECK + 0.004, 0, 1.5, 0.92]); // vial fixture
    list.push([4.37, DECK + 0.004, 0.5, 0.8, 2.5]); // tip waste
    return list;
  }, [plates, racks]);
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    items.forEach(([x, y, z, w, d], i) => {
      m.makeScale(w, 1, d).setPosition(x, y, z);
      ref.current.setMatrixAt(i, m);
    });
    ref.current.instanceMatrix.needsUpdate = true;
  }, [items]);
  return <instancedMesh ref={ref} args={[flatPlane, mats.contact, items.length]} frustumCulled={false} renderOrder={1} />;
}

// Cable drag chain on top of the arm: fixed end on the arm, moving end on the head. The loop rolls
// along as the head moves, at half its speed, as a real chain does.
const CHAIN = { n: 34, fix: -2.2, y: DECK + 5.04, r: 0.16, len: 7.6 };
const chainLinkGeo = boxGeo(0.21, 0.11, 0.24, 0.1);
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1);
function layChain(mesh, hx) {
  const { n, fix, y, r, len } = CHAIN;
  const arc = Math.PI * r;
  const a = (len - arc + (hx - fix)) / 2;
  const loopX = fix + a;
  for (let i = 0; i < n; i++) {
    const s = ((i + 0.5) / n) * len;
    let rot = 0;
    if (s < a) _p.set(fix + s, y, 0);
    else if (s < a + arc) {
      const th = (s - a) / r;
      _p.set(loopX + r * Math.sin(th), y + r - r * Math.cos(th), 0);
      rot = th;
    } else {
      _p.set(loopX - (s - a - arc), y + 2 * r, 0);
      rot = Math.PI;
    }
    _q.setFromEuler(_e.set(0, 0, rot));
    mesh.setMatrixAt(i, _m.compose(_p, _q, _s));
  }
  mesh.instanceMatrix.needsUpdate = true;
}

// Deck track numbers along the front edge (a printed strip, as on a real deck).
let trackTex;
function trackStrip() {
  if (trackTex) return trackTex;
  const c = document.createElement('canvas');
  c.width = 1024; c.height = 48;
  const g = c.getContext('2d');
  g.fillStyle = '#e9ecea'; g.fillRect(0, 0, 1024, 48);
  g.fillStyle = '#20282b'; g.font = '600 20px IBM Plex Mono, monospace';
  for (let i = 1; i <= 30; i++) {
    const x = (i - 0.5) * (1024 / 30);
    g.fillRect(x - 1, 0, 2, 12);
    if (i % 5 === 0 || i === 1) g.fillText(String(i), x - (i < 10 ? 6 : 12), 38);
  }
  trackTex = new THREE.CanvasTexture(c);
  trackTex.colorSpace = THREE.SRGBColorSpace;
  return trackTex;
}

function BenchDetails({ plates, mats }) {
  const strip = useMemo(() => new THREE.MeshStandardMaterial({ map: trackStrip(), roughness: 0.6 }), []);
  const barcode = useMemo(() => new THREE.MeshStandardMaterial({ map: labelTex('P-2207'), roughness: 0.7 }), []);
  return (
    <group>
      <mesh position={[0, DECK - 0.035, (D - 0.6) / 2 + 0.002]} material={strip}><planeGeometry args={[W - 1.2, 0.07]} /></mesh>
      {plates.map(([x, z], i) => (
        <mesh key={i} position={[x + 0.632, CARRIER_TOP + 0.08, z]} rotation={[0, Math.PI / 2, 0]} material={barcode}><planeGeometry args={[0.46, 0.11]} /></mesh>
      ))}
      {/* cable drag chain along the back of the top beam */}
      {Array.from({ length: 28 }).map((_, i) => (
        <mesh key={i} position={[-4.05 + i * 0.3, DECK + 6.15, -D / 2 + 0.5]} material={mats.dark} geometry={boxGeo(0.26, 0.2, 0.32, 0.1)} />
      ))}
      {/* mounting screws on the side towers */}
      {[-W / 2 + 0.3, W / 2 - 0.3].flatMap((x) => [1, 3, 5].map((y) => (
        <mesh key={`${x}-${y}`} position={[x, DECK + y, D / 2 + 0.002]} material={mats.metal}><circleGeometry args={[0.05, 12]} /></mesh>
      )))}
      {/* louvred vents on the inside faces of the towers */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * (W / 2 - 0.603), DECK + 2.3, -0.7]} rotation={[0, -s * Math.PI / 2, 0]} material={mats.vent}><planeGeometry args={[2.6, 0.95]} /></mesh>
      ))}
    </group>
  );
}

// One pipetting channel: a slim housing on the head, and the moving part (steel tube, tip-eject
// sleeve, disposable tip with liquid inside), which `stem` lowers.
const HOUSING = { w: 0.46, h: 1.6, t: 0.078, y: DECK + 3.2 };

export default function BenchLevel({ lite }) {
  const mats = useMats();
  useStudio(mats);
  const bridge = useRef();
  const head = useRef();
  const stem = useRef();
  const liquids = useRef([]);
  const wells = useRef();
  const target = useRef();
  const chain = useRef();

  const plates = useMemo(
    () => [
      [-3.3, -1.5, (r, c) => c < 9],
      [-3.3, 0, (r, c) => c < 5],
      [-3.3, 1.5, null],
      [TARGET[0], TARGET[1], null], // destination: filled live
      ...(lite ? [] : [[1.6, 0.9, (r, c) => c < 3]]),
    ],
    [lite]
  );
  const racks = useMemo(() => [[3.3, -1.2, 4], [3.3, 0.3, 0]], []); // by the tip waste

  useFrame(({ clock }) => {
    const p = headPose(clock.elapsedTime);
    if (bridge.current) bridge.current.position.z = p.z;
    if (head.current) head.current.position.x = p.x;
    if (stem.current) stem.current.position.y = -p.dip * STROKE;
    const f = Math.max(0.0001, p.fill);
    liquids.current.forEach((l) => l && l.scale.setScalar(f));
    mats.green.color.set(p.dispensing ? '#e6ffb8' : C.signal);
    mats.targetLiquid.emissiveIntensity = 0.5 + 0.9 * Math.exp(-p.since * 1.6);
    const w = target.current;
    if (w && w.userData.filled !== p.filled) {
      w.userData.filled = p.filled;
      const m = new THREE.Matrix4();
      for (let r = 0; r < 8; r++)
        for (let c = 0; c < 12; c++) setWell(w, r * 12 + c, colX(c), TARGET[1] + (r - 3.5) * PITCH, c < p.filled, m);
      w.instanceMatrix.needsUpdate = true;
    }
    if (chain.current) layChain(chain.current, p.x);
    // depth-of-field focus: the tip end of a middle channel
    liquids.current[4]?.getWorldPosition(benchFocus);
  });

  return (
    <group>
      {/* base and deck (the deck plate sits proud of the base so the two never z-fight) */}
      <EBox size={[W, 1.2, D]} pos={[0, DECK - 0.6, 0]} mat={mats.shell} edge={mats.edge} />
      <mesh position={[0, DECK - 0.035, 0]} material={mats.deckPlate}><boxGeometry args={[W - 1.2, 0.076, D - 0.6]} /></mesh>
      {Array.from({ length: 15 }).map((_, i) => (
        <mesh key={i} position={[-4.2 + i * 0.6, DECK + 0.013, 0]} material={mats.rail}><boxGeometry args={[0.04, 0.02, D - 1]} /></mesh>
      ))}
      {/* carriers, each with a front grip */}
      {[-3.3, -1.6, 1.6, 3.3].map((x) => (
        <group key={x}>
          <EBox size={[1.45, 0.16, D - 1.2]} pos={[x, DECK + 0.08, 0]} mat={mats.carrier} edge={mats.edge} />
          <mesh position={[x, DECK + 0.2, (D - 1.2) / 2 - 0.08]} material={mats.handle} geometry={boxGeo(0.5, 0.24, 0.14, 0.1)} />
        </group>
      ))}
      {/* 96-well plates: skirt, body, moulded top */}
      {plates.map(([x, z], i) => (
        <group key={i} position={[x, 0, z]}>
          <mesh position={[0, CARRIER_TOP + 0.0125, 0]} material={mats.plate} geometry={boxGeo(1.28, 0.025, 0.86, 0.1)} />
          <mesh position={[0, CARRIER_TOP + 0.07, 0]} material={mats.plate} geometry={boxGeo(1.26, 0.14, 0.84, 0.1)} />
          <mesh position={[0, PLATE_TOP + 0.0015, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.plateTop}><planeGeometry args={[PW, PD]} /></mesh>
        </group>
      ))}
      <Wells plates={plates} mats={mats} wellsRef={wells} />
      <TargetWells mats={mats} targetRef={target} />
      <ContactShadows plates={plates} racks={racks} mats={mats} />
      {/* tip racks */}
      {racks.map(([x, z], i) => (
        <group key={i} position={[x, 0, z]}>
          <mesh position={[0, CARRIER_TOP + 0.25, 0]} material={mats.tipRack} geometry={boxGeo(1.28, 0.5, 0.86, 0.1)} />
          <mesh position={[0, CARRIER_TOP + 0.5015, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.rackTop}><planeGeometry args={[12 * PITCH, 8 * PITCH]} /></mesh>
          <mesh position={[0.2, CARRIER_TOP + 0.3, 0.431]} material={mats.rackLabel}><planeGeometry args={[0.6, 0.15]} /></mesh>
        </group>
      ))}
      <Tips racks={racks} mats={mats} />
      {/* reagent reservoirs */}
      {[-1.2, 0, 1.2].map((z, i) => (
        <Reservoir key={z} pos={[SOURCE[0], CARRIER_TOP + 0.14, z + 0.2]} liquid={i === 1 ? mats.liquidReagent : mats.liquidClear} tape={mats.tapes[i]} mats={mats} />
      ))}
      <TipWaste mats={mats} />
      {/* the lab's 3D-printed vial fixture; vials stand in its pockets on the deck (the centre vial is drawn by the vial level) */}
      <EBox size={[1.2, 0.2, 0.62]} pos={[0, DECK + 0.1, 0]} mat={mats.fixture} edge={mats.edge} />
      {[-0.42, -0.21, 0.21, 0.42].map((x) => (
        <group key={x} position={[x, DECK + 0.2, 0]}>
          <mesh material={mats.vial} renderOrder={2}><cylinderGeometry args={[0.062, 0.062, 0.4, 20, 1, true]} /></mesh>
          <mesh position={[0, -0.075, 0]} material={mats.vialLiquid}><cylinderGeometry args={[0.057, 0.057, 0.245, 20]} /></mesh>
          <mesh position={[0, 0.05, 0]} material={mats.vialLabel}><cylinderGeometry args={[0.0632, 0.0632, 0.125, 20, 1, true, -1.15, 2.3]} /></mesh>
          <mesh position={[0, 0.231, 0]} material={mats.vialCap}><cylinderGeometry args={[0.07, 0.07, 0.062, 20]} /></mesh>
        </group>
      ))}
      {/* frame: side towers, back panel, top beam */}
      {[-W / 2 + 0.3, W / 2 - 0.3].map((x) => (
        <EBox key={x} size={[0.6, 6.4, D]} pos={[x, DECK + 3.2, 0]} mat={mats.shell} edge={mats.edge} />
      ))}
      <mesh position={[0, DECK + 3.2, -D / 2 + 0.05]} material={mats.dark}><boxGeometry args={[W - 1.2, 6.4, 0.1]} /></mesh>
      <EBox size={[W, 0.6, D]} pos={[0, DECK + 6.7, 0]} mat={mats.shell} edge={mats.edge} />
      <mesh position={[0, DECK + 6.42, D / 2 + 0.01]} material={mats.green}><boxGeometry args={[W - 1.6, 0.06, 0.02]} /></mesh>
      {/* deck light: an LED bar under the front of the top beam (the source of the bench key light) */}
      <mesh position={[0, DECK + 6.385, D / 2 - 0.4]} material={mats.led}><boxGeometry args={[W - 1.8, 0.025, 0.07]} /></mesh>
      {/* guide rods the arm rides on, along the inside of each tower */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * (W / 2 - 0.66), DECK + 4.8, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.steel}><cylinderGeometry args={[0.045, 0.045, D - 0.4, 12]} /></mesh>
      ))}
      {/* arm (moves front to back), head (moves along the arm), 8 independent channels */}
      <group ref={bridge}>
        <EBox size={[W - 1.2, 0.36, 0.5]} pos={[0, DECK + 4.8, 0]} mat={mats.shellMid} edge={mats.edge} />
        <mesh position={[0, DECK + 4.72, 0.26]} material={mats.steel}><boxGeometry args={[W - 1.5, 0.05, 0.025]} /></mesh>
        <instancedMesh ref={chain} args={[chainLinkGeo, mats.chain, CHAIN.n]} frustumCulled={false} />
        <group ref={head}>
          <mesh position={[0, DECK + 4.33, 0]} material={mats.shellMid} geometry={boxGeo(0.78, 0.7, 0.86, 0.1)} />
          <mesh position={[0.4, DECK + 4.33, 0]} material={mats.dark} geometry={boxGeo(0.03, 0.4, 0.5, 0.1)} />
          <mesh position={[0, CHAIN.y + CHAIN.r, 0]} material={mats.chain} geometry={boxGeo(0.14, 2 * CHAIN.r + 0.14, 0.28, 0.1)} />
          {Array.from({ length: 8 }).map((_, i) => (
            <group key={i} position={[0, 0, (i - 3.5) * PITCH]}>
              <mesh position={[0, HOUSING.y, 0]} material={mats.shell} geometry={boxGeo(HOUSING.w, HOUSING.h, HOUSING.t, 0.1)} />
              <mesh position={[HOUSING.w / 2 + 0.002, DECK + 2.56, 0]} material={mats.green}><boxGeometry args={[0.006, 0.05, 0.03]} /></mesh>
            </group>
          ))}
          <group ref={stem}>
            {Array.from({ length: 8 }).map((_, i) => (
              <group key={i} position={[0, 0, (i - 3.5) * PITCH]}>
                <mesh position={[0, DECK + 2.49, 0]} material={mats.steel}><cylinderGeometry args={[0.014, 0.014, 1.5, 10]} /></mesh>
                <mesh position={[0, DECK + 1.68, 0]} material={mats.steel}><cylinderGeometry args={[0.024, 0.024, 0.12, 14]} /></mesh>
                <mesh position={[0, DECK + 1.61, 0]} geometry={tipGeo} material={mats.tipOnHead} renderOrder={3} />
                <mesh ref={(el) => (liquids.current[i] = el)} position={[0, TIP_END + 0.004, 0]} geometry={tipLiquidGeo} material={mats.tipLiquid} />
              </group>
            ))}
          </group>
        </group>
      </group>
      {/* front shield: glass, the LED bar and room mirrored in it, green-tinted cut edges, handle and hinge */}
      <group position={[0, DECK + 3.6, D / 2 + 0.02]}>
        <mesh material={mats.glass} renderOrder={4}><planeGeometry args={[W - 1.2, 5.0]} /></mesh>
        <mesh position={[0, 0, 0.004]} material={mats.glassSheen} renderOrder={5}><planeGeometry args={[W - 1.2, 5.0]} /></mesh>
        {[-1, 1].map((s) => (
          <mesh key={`v${s}`} position={[s * ((W - 1.2) / 2), 0, 0]} material={mats.glassCut}><boxGeometry args={[0.03, 5.0, 0.03]} /></mesh>
        ))}
        <mesh position={[0, -2.5, 0]} material={mats.glassCut}><boxGeometry args={[W - 1.2, 0.03, 0.03]} /></mesh>
        <mesh position={[0, 2.5, 0.04]} material={mats.handle} geometry={boxGeo(W - 1.2, 0.14, 0.1, 0.1)} />
        <mesh position={[0, -2.15, 0.11]} material={mats.handle} geometry={boxGeo(2.0, 0.07, 0.07, 0.1)} />
        {[-0.95, 0.95].map((x) => (
          <mesh key={x} position={[x, -2.15, 0.05]} material={mats.handle} geometry={boxGeo(0.07, 0.07, 0.1, 0.1)} />
        ))}
      </group>
      {look.detail && <BenchDetails plates={plates} mats={mats} />}
    </group>
  );
}

// The bench's own light rig: the deck LED bar as key (a soft cool pool on the deck with real
// shadows) and a faint cool rim from the lab behind. Mounted at stage level so the light count never
// changes between beats; positions, range and intensity follow the bench level's scale and fade.
// `gate(t)` keeps it off outside the bench beat.
const KEY = { pos: [0.6, DECK + 6.3, D / 2 - 0.4], target: [1.4, DECK, -0.5], color: '#e1ebff', intensity: 75, distance: 16, angle: 0.88, penumbra: 0.85 };
const RIM = { pos: [-3.8, DECK + 5.4, -2.9], target: [2.4, DECK + 2.6, 0.3], color: '#6fa6c8', intensity: 18, distance: 16, angle: 0.6, penumbra: 1 };

export function BenchLights({ lite, gate }) {
  const key = useRef();
  const rim = useRef();
  const keyT = useMemo(() => new THREE.Object3D(), []);
  const rimT = useMemo(() => new THREE.Object3D(), []);
  useFrame(() => {
    const t = scrollState.t;
    const { d } = cameraAt(t);
    const s = Math.pow(10, -d);
    const o = levelOpacity(0, d) * gate(t);
    [[key.current, keyT, KEY], [rim.current, rimT, RIM]].forEach(([l, tg, spec]) => {
      if (!l) return;
      l.position.set(spec.pos[0] * s, spec.pos[1] * s, spec.pos[2] * s);
      tg.position.set(spec.target[0] * s, spec.target[1] * s, spec.target[2] * s);
      tg.updateMatrixWorld();
      l.distance = spec.distance * s;
      l.intensity = spec.intensity * o * s * s;
    });
    const l = key.current;
    if (l && l.castShadow) {
      const cam = l.shadow.camera;
      const near = 0.3 * s;
      if (Math.abs(cam.near - near) > near * 1e-3) {
        cam.near = near;
        cam.updateProjectionMatrix();
      }
    }
  });
  return (
    <>
      <primitive object={keyT} />
      <primitive object={rimT} />
      <spotLight
        ref={key}
        target={keyT}
        color={KEY.color}
        angle={KEY.angle}
        penumbra={KEY.penumbra}
        decay={2}
        intensity={0}
        castShadow={!lite && !!look.shadows}
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.02}
        shadow-radius={5}
      />
      <spotLight ref={rim} target={rimT} color={RIM.color} angle={RIM.angle} penumbra={RIM.penumbra} decay={2} intensity={0} />
    </>
  );
}
