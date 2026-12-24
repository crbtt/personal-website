import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { C } from '../palette.js';
import { scrollState, smooth, clamp } from '../store.js';
import { cameraAt } from '../keyframes.js';
import { levelOpacity } from '../useLevel.js';
import { levelOpacityOf } from '../levelOpacity.js';
import { boxGeo } from '../geo.js';
import { useStudio } from '../studioEnv.js';
import { vialLabelTex, cardTex, septumTex, trayFrontTex } from '../textures.js';

// ~10 cm: inside an LC autosampler, the moment of injection. 1 unit = 1 cm.
// A 2 mL screw-top vial (12 × 32 mm, 9 mm neck, blue cap, pre-slit septum) sits in the sample tray.
// The barcode reader turns the vial and reads its label while the AI intake fields fill in beside it;
// then the needle arm comes down, the spring-loaded puncture foot lands on the cap, and the needle
// goes through the septum to the draw position, dwells, and lifts out.
// Leaving this beat, the camera turns to the QTOF's inlet: the whole level slides so the inlet
// comes to the origin, and the zoom continues into the instrument from there.
export const INLET = new THREE.Vector3(-6, 0.6, 6); // where the QTOF inlet sits in this level

const CARDS = 8;
const FLAGGED = new Set([2, 6]);
const CYCLE = 14; // s: read 0.2–2.5, descend 2.6–4.1, dwell to 12, lift 12–13.2
const CAP_TOP = 1.42; // top of the cap, where the puncture foot lands
const NEEDLE = 4.3; // needle length below the holder
const TIP_UP = 2.2;
const TIP_DOWN = -1.45; // draw position, ~5 mm above the vial floor
const PITCH = 1.5; // tray pitch
// The autosampler around the vial (tray, arm, reader, cards) appears as the zoom arrives, and leaves
// as the camera turns to the QTOF. Seen from the liquid handler, only the vial itself is drawn.
export const vialContextAt = (t) => smooth((t - 1.55) / 0.35) * (1 - smooth((t - 2.12) / 0.3));

// The hand-off to the mass spec (t 2 → 3): the needle drops in, a glowing pulse of sample is drawn
// up the needle and runs along a transfer line to the spray probe, which sprays it into the QTOF.
// The camera follows the pulse to the inlet. Path in this level's units; the last point is the
// probe tip. Not plumbing-accurate: it reads as "the sample goes into the instrument".
const PROBE_TIP = new THREE.Vector3(1.3, 1.6, 0); // relative to INLET
const PROBE_TILT = -0.68;
const TRANSFER = [
  [0, -1.35, 0], [0, 1.6, 0], [0, 4.05, 0], [0.05, 4.85, 0.55], [-0.7, 5.5, 2.0], [-1.9, 5.75, 3.9], [-2.45, 5.25, 5.5],
  [-2.5, 4.85, 6.0], [-3.55, 3.55, 6.0], [INLET.x + PROBE_TIP.x, INLET.y + PROBE_TIP.y, INLET.z + PROBE_TIP.z],
].map((v) => new THREE.Vector3(...v));
const transferAt = (t) => smooth((t - 1.97) / 0.06) * (1 - smooth((t - 2.75) / 0.2));
const headAt = (t) => smooth((t - 2.0) / 0.42);

const glowVertex = /* glsl */ `
  varying float vU;
  void main() {
    vU = uv.x;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
const glowFragment = /* glsl */ `
  uniform float uHead;
  uniform float uOpacity;
  uniform float uTime;
  varying float vU;
  void main() {
    float d = uHead - vU;
    float head = d > 0.0 ? exp(-d * 14.0) : exp(d * 140.0);
    float trail = step(vU, uHead) * (0.16 + 0.06 * sin(vU * 160.0 - uTime * 14.0));
    float a = (head * 1.0 + trail) * uOpacity;
    gl_FragColor = vec4(vec3(0.71, 1.0, 0.23) * (1.0 + head * 1.6), a);
  }
`;
// Spray: droplets leave the probe tip and widen into a plume aimed at the orifice (QTOF-local).
const sprayVertex = /* glsl */ `
  uniform float uTime;
  uniform float uSize;
  uniform vec3 uTip;
  attribute vec3 aSeed;
  varying float vA;
  void main() {
    float s = fract(aSeed.y + uTime * (0.55 + aSeed.x * 0.5));
    vec3 dir = -uTip;
    vec3 side = normalize(cross(dir, vec3(0.0, 0.0, 1.0)));
    vec3 up = vec3(0.0, 0.0, 1.0);
    float ang = aSeed.z * 6.2831;
    float spread = s * (0.25 + 0.55 * aSeed.x);
    vec3 p = uTip + dir * s * 1.02 + (side * cos(ang) + up * sin(ang)) * spread;
    vA = smoothstep(0.0, 0.08, s) * (1.0 - smoothstep(0.75, 1.0, s));
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    float sc = length(modelViewMatrix[0].xyz);
    gl_PointSize = uSize * sc * (1.2 - s * 0.6) * (0.5 + aSeed.x) / -mv.z;
    gl_Position = projectionMatrix * mv;
  }
`;
const sprayFragment = /* glsl */ `
  uniform float uOpacity;
  varying float vA;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    if (d > 0.5) discard;
    gl_FragColor = vec4(vec3(0.71, 1.0, 0.23) * 1.7, smoothstep(0.5, 0.0, d) * vA * uOpacity);
  }
`;

const ease = (x) => {
  const c = clamp(x);
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
};
const lerp = THREE.MathUtils.lerp;

function tipAt(c) {
  if (c < 2.6) return TIP_UP;
  if (c < 3.3) return lerp(TIP_UP, CAP_TOP + 0.06, ease((c - 2.6) / 0.7)); // travel to the cap
  if (c < 4.1) return lerp(CAP_TOP + 0.06, TIP_DOWN, ease((c - 3.3) / 0.8)); // slower pierce
  if (c < 12) return TIP_DOWN;
  if (c < 13.2) return lerp(TIP_DOWN, TIP_UP, ease((c - 12) / 1.2));
  return TIP_UP;
}

// Glass: low base opacity, with a fresnel term that brightens and thickens the silhouette edges, the
// way real glass reads in the dark. Fades with the level through `opacity`.
function glassMaterial(lite) {
  const g = lite
    ? new THREE.MeshStandardMaterial({ color: '#e9f3f1', transparent: true, opacity: 0.12, roughness: 0.04, metalness: 0, depthWrite: false })
    : new THREE.MeshPhysicalMaterial({ color: '#eef6f4', transparent: true, opacity: 0.1, roughness: 0.02, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.03, ior: 1.5, specularIntensity: 1, envMapIntensity: 2.2, depthWrite: false });
  g.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      '#include <dithering_fragment>',
      `// clamped: face-on, |dot| can round a hair past 1, and pow of a negative base is NaN, which bloom spreads into a black frame
      float fr = pow(clamp(1.0 - abs(dot(normalize(vViewPosition), normal)), 0.0, 1.0), 2.6);
      float fk = clamp(opacity * 9.0, 0.0, 1.0);
      gl_FragColor.rgb += fr * fk * vec3(0.30, 0.36, 0.37);
      // reflections are as solid as they are bright, not as faint as the glass: strip highlights stay crisp
      vec3 sp = totalSpecular;
      #ifdef USE_CLEARCOAT
        sp += (clearcoatSpecularDirect + clearcoatSpecularIndirect) * material.clearcoat;
      #endif
      float hi = smoothstep(0.08, 0.9, dot(sp, vec3(0.2126, 0.7152, 0.0722)));
      gl_FragColor.a = clamp(gl_FragColor.a + (fr * 0.55 + hi * 0.6) * fk, 0.0, 1.0);
      #include <dithering_fragment>`
    );
  };
  g.customProgramCacheKey = () => `vialglass-${lite ? 1 : 0}`;
  return g;
}

// Vial profile (r, y): outer wall up to the lip, then the inner wall back down. 1 mm walls.
function vialProfile() {
  const p = [
    [0, -2], [0.5, -2], [0.565, -1.99], [0.597, -1.95], [0.6, -1.9], [0.6, 0.42], [0.585, 0.53], [0.54, 0.62], [0.47, 0.7], [0.45, 0.76],
    [0.45, 1.2], [0.43, 1.225], [0.385, 1.225], [0.37, 1.2], [0.37, 0.76], [0.39, 0.69], [0.46, 0.6], [0.505, 0.52], [0.52, 0.42],
    [0.52, -1.84], [0.5, -1.895], [0.44, -1.915], [0, -1.915],
  ];
  return p.map(([r, y]) => new THREE.Vector2(r, y));
}
// Liquid: follows the inner wall, with a concave meniscus that climbs the glass.
function liquidProfile(level) {
  const p = [new THREE.Vector2(0, -1.912), new THREE.Vector2(0.44, -1.912), new THREE.Vector2(0.497, -1.893), new THREE.Vector2(0.516, -1.84), new THREE.Vector2(0.516, level + 0.06)];
  for (let i = 1; i <= 10; i++) {
    const r = 0.516 * (1 - i / 10);
    p.push(new THREE.Vector2(r, level + 0.06 * Math.pow(r / 0.516, 5)));
  }
  return p;
}
// Screw cap: knurled skirt, open top with a lip around the septum.
function capProfile() {
  const p = [
    [0.47, 0.84], [0.6, 0.84], [0.605, 0.86], [0.605, 1.38], [0.59, 1.415], [0.56, CAP_TOP], [0.33, CAP_TOP], [0.31, 1.4], [0.31, 1.37], [0.3, 1.37],
  ];
  return p.map(([r, y]) => new THREE.Vector2(r, y));
}

class Helix extends THREE.Curve {
  constructor(r, turns) {
    super();
    this.r = r;
    this.turns = turns;
  }
  getPoint(t, out = new THREE.Vector3()) {
    const a = t * this.turns * Math.PI * 2;
    return out.set(Math.cos(a) * this.r, t, Math.sin(a) * this.r);
  }
}

// Tray layout: 7 columns × 4 rows; the hero vial is in the front row, column 4 (at the origin).
const COLS = 7;
const ROWS = 4;
const slots = [];
for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) slots.push([(c - 3) * PITCH, -r * PITCH, r, c]);
// The front row is left empty around the hero (it stands alone against the dark), and the slot
// straight behind it is empty so its silhouette stays clean.
const FILLED = slots.filter(([, , r, c]) => (r === 0 ? c === 6 : !(r === 1 && c >= 2 && c <= 4) && (r * 5 + c * 3) % 7 !== 2));
const CAP_COLORS = ['#2457b5', '#2457b5', '#2457b5', '#2457b5', '#b8352e', '#2457b5', '#2f8f4e'];

export default function VialLevel({ lite }) {
  const slide = useRef();
  const qtof = useRef();
  const transfer = useRef();
  const ring = useRef();
  const ctx = useRef();
  const spin = useRef();
  const holder = useRef();
  const foot = useRef();
  const spring = useRef();
  const fan = useRef();
  const scan = useRef();
  const led = useRef();
  const cards = useRef([]);

  const seg = lite ? 28 : 64;
  const geo = useMemo(() => {
    const knurl = new THREE.BoxGeometry(0.03, 0.46, 0.04);
    const fanGeo = new THREE.BufferGeometry();
    // a thin fan from the reader window to a vertical line on the label, 1.6 away
    fanGeo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 1.6, 0.3, 0, 1.6, -0.3, 0], 3));
    const tube = new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3([[0, 1.15, 0], [0, 1.7, 0], [-0.3, 2.35, -0.35], [-1.2, 2.8, -1.1], [-2.4, 3.1, -2.2], [-3.6, 3.6, -3.4]].map((v) => new THREE.Vector3(...v))),
      64, 0.055, 8
    );
    const path = new THREE.CatmullRomCurve3(TRANSFER, false, 'centripetal');
    const line = new THREE.CatmullRomCurve3(TRANSFER.slice(2), false, 'centripetal');
    const sprayGeo = new THREE.BufferGeometry();
    const n = lite ? 160 : 420;
    const seeds = new Float32Array(n * 3);
    for (let i = 0; i < seeds.length; i++) seeds[i] = Math.random();
    sprayGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    sprayGeo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 3));
    sprayGeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0.6, 0.8, 0), 3);
    return {
      glow: new THREE.TubeGeometry(path, 320, 0.075, 8),
      line: new THREE.TubeGeometry(line, 200, 0.055, 8),
      spray: sprayGeo,
      vial: new THREE.LatheGeometry(vialProfile(), seg),
      liquid: new THREE.LatheGeometry(liquidProfile(-0.15), seg),
      cap: new THREE.LatheGeometry(capProfile(), seg),
      // label wraps the back 260°, leaving a window toward the camera; bottom edge 5 mm above the base
      label: new THREE.CylinderGeometry(0.607, 0.607, 1.55, seg, 1, true, Math.PI * 0.16, Math.PI * 1.444).translate(0, -0.75, 0),
      knurl,
      fan: fanGeo,
      spring: new THREE.TubeGeometry(new Helix(0.15, 13), lite ? 120 : 260, 0.014, 5),
      tube,
      holder: boxGeo(0.9, 0.9, 0.8, 0.01),
      arm: boxGeo(2.4, 0.38, 0.5, 0.01),
      carriage: boxGeo(0.7, 1.3, 0.75, 0.01),
      rail: boxGeo(0.36, 12, 0.36, 0.01),
      reader: boxGeo(1.0, 0.55, 0.7, 0.01),
      tray: boxGeo(COLS * PITCH + 0.3, 1.1, ROWS * PITCH + 0.3, 0.01),
    };
  }, [seg, lite]);

  const m = useMemo(() => {
    const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.5, metalness: 0, ...o });
    const mats = {
      glass: glassMaterial(lite),
      liquid: new THREE.MeshPhysicalMaterial({ color: '#e6dc96', transparent: true, opacity: 0.14, roughness: 0.03, clearcoat: 1, envMapIntensity: 1.6, depthWrite: false }),
      cap: std('#2457b5', { roughness: 0.42 }),
      septum: std('#ffffff', { map: septumTex(), roughness: 0.75 }),
      label: std('#ffffff', { map: vialLabelTex('S-0414'), roughness: 0.62 }),
      // the autosampler: these fade with the context, not just the level
      tray: std('#23282b', { roughness: 0.55 }),
      trayFront: std('#ffffff', { map: trayFrontTex(COLS), roughness: 0.6 }),
      hole: new THREE.MeshBasicMaterial({ color: '#030405' }),
      floor: std('#15191c', { roughness: 0.35, metalness: 0.6 }),
      wall: std('#0e1113', { roughness: 0.7 }),
      nGlass: glassMaterial(true),
      nLiquid: std('#d9d4a8', { transparent: true, opacity: 0.18, depthWrite: false, roughness: 0.1 }),
      nCap: std('#ffffff', { roughness: 0.45 }),
      nLabel: std('#6b6d69', { map: vialLabelTex(null), roughness: 0.65 }),
      steel: std('#c4cacc', { roughness: 0.18, metalness: 1, envMapIntensity: 2.4 }),
      anod: std('#30363b', { roughness: 0.35, metalness: 0.6 }),
      plastic: std('#8a9093', { roughness: 0.4 }),
      rail: std('#7d8487', { roughness: 0.3, metalness: 0.85 }),
      peek: std('#c9a36b', { roughness: 0.4 }),
      readerBody: std('#2a2f33', { roughness: 0.45 }),
      readerWindow: std('#3a0805', { emissive: '#ff3b30', emissiveIntensity: 0.8, roughness: 0.1 }),
      led: new THREE.MeshBasicMaterial({ color: C.signal }),
      laser: new THREE.MeshBasicMaterial({ color: '#ff3b30', transparent: true, opacity: 0.14, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }),
      scan: new THREE.MeshBasicMaterial({ color: '#ff5a48', transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending }),
      cardMats: Array.from({ length: CARDS }, (_, i) => new THREE.MeshBasicMaterial({ map: cardTex(i, FLAGGED.has(i)), transparent: true, depthWrite: false })),
      // QTOF front (unchanged)
      shell: std('#dfe6e7', { roughness: 0.4 }),
      dark: std('#141f22'),
      metal: std('#cfd6d8', { roughness: 0.22, metalness: 0.9 }),
    };
    // the hand-off: transfer line, travelling pulse, spray droplets, the QTOF face
    mats.lineT = std('#c9a36b', { roughness: 0.4, transparent: true });
    mats.glow = new THREE.ShaderMaterial({ vertexShader: glowVertex, fragmentShader: glowFragment, uniforms: { uHead: { value: 0 }, uOpacity: { value: 0 }, uTime: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    mats.drops = new THREE.ShaderMaterial({ vertexShader: sprayVertex, fragmentShader: sprayFragment, uniforms: { uTime: { value: 0 }, uSize: { value: 90 }, uOpacity: { value: 0 }, uTip: { value: PROBE_TIP.clone() } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    mats.face = std('#161b1e', { roughness: 0.42, metalness: 0.55 });
    mats.faceDark = std('#0b0e10', { roughness: 0.6 });
    mats.ring = new THREE.MeshBasicMaterial({ color: C.signal });
    mats.probe = std('#2b3237', { roughness: 0.35, metalness: 0.6 });
    mats.qtofList = [mats.face, mats.faceDark, mats.ring, mats.probe, mats.metal];
    for (const f of [mats.lineT, mats.glow, mats.drops, ...mats.qtofList]) {
      f.userData.dynamic = true;
      f.userData.baseOpacity = 1;
    }
    // context materials drive their own opacity (level × context gate); see useFrame
    const fadeList = [
      'tray', 'trayFront', 'hole', 'floor', 'wall', 'nGlass', 'nLiquid', 'nCap', 'nLabel', 'steel', 'anod', 'plastic', 'rail', 'peek',
      'readerBody', 'readerWindow', 'led', 'laser', 'scan',
    ].map((k) => mats[k]).concat(mats.cardMats);
    for (const f of fadeList) {
      f.userData.dynamic = true;
      f.userData.base0 = f.opacity;
      f.userData.tr0 = f.transparent;
      f.userData.baseOpacity = 1; // for LookApplier's shadow test: these are solid at rest
    }
    mats.fadeList = fadeList;
    return mats;
  }, [lite]);

  // studio reflections on the vials and the sampler's hardware. The tray and compartment around them, the QTOF
  // front and the transfer line keep the room's: the studio is darker, and they would sink into black.
  const studio = useMemo(() => Object.fromEntries(Object.entries(m).filter(([k, v]) => !Array.isArray(v) && !['lineT', 'tray', 'trayFront', 'floor', 'wall'].includes(k) && !m.qtofList.includes(v))), [m]);
  useStudio(studio, vialContextAt);

  // neighbouring vials in the tray, one draw call per part
  const neighbours = useMemo(() => {
    const mk = (g, mat) => {
      const im = new THREE.InstancedMesh(g, mat, FILLED.length);
      const o = new THREE.Object3D();
      const col = new THREE.Color();
      FILLED.forEach(([x, z, r, c], i) => {
        o.position.set(x, 0, z);
        o.rotation.set(0, (i * 1.7) % 6.28, 0);
        o.scale.set(1, 1, 1);
        o.updateMatrix();
        im.setMatrixAt(i, o.matrix);
        if (mat === m.nCap) im.setColorAt(i, col.set(CAP_COLORS[(r * 3 + c) % CAP_COLORS.length]));
      });
      im.frustumCulled = false;
      return im;
    };
    const holes = new THREE.InstancedMesh(new THREE.CircleGeometry(0.64, 32), m.hole, slots.length);
    const o = new THREE.Object3D();
    slots.forEach(([x, z], i) => {
      o.position.set(x, -0.89, z);
      o.rotation.set(-Math.PI / 2, 0, 0);
      o.updateMatrix();
      holes.setMatrixAt(i, o.matrix);
    });
    return { glass: mk(geo.vial, m.nGlass), liquid: mk(geo.liquid, m.nLiquid), cap: mk(geo.cap, m.nCap), label: mk(geo.label, m.nLabel), holes };
  }, [geo, m]);

  const knurls = useMemo(() => {
    const n = lite ? 24 : 44;
    const im = new THREE.InstancedMesh(geo.knurl, m.cap, n);
    const o = new THREE.Object3D();
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      o.position.set(Math.sin(a) * 0.605, 1.115, Math.cos(a) * 0.605);
      o.rotation.set(0, a, 0);
      o.updateMatrix();
      im.setMatrixAt(i, o.matrix);
    }
    return im;
  }, [geo, m, lite]);

  // direction from the vial to the barcode reader (in the tray plane)
  const READER = useMemo(() => new THREE.Vector3(-1.6, -0.62, -1.05), []);
  const readerYaw = Math.atan2(READER.x, READER.z); // cylinder theta facing the reader

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const st = scrollState.t;
    const lvl = levelOpacityOf(slide.current);
    // slide the inlet to the origin while the camera turns (first half of the vial → ms segment)
    const k = smooth((st - 2) / 0.5);
    if (slide.current) slide.current.position.set(-INLET.x * k, -INLET.y * k, -INLET.z * k);
    // QTOF front: hidden until the turn starts
    const qa = smooth((st - 2.0) / 0.2) * lvl;
    if (qtof.current) qtof.current.visible = qa > 0.01;
    for (const f of m.qtofList) {
      f.opacity = qa;
      const tr = qa < 0.995;
      if (f.transparent !== tr) {
        f.transparent = tr;
        f.needsUpdate = true;
      }
    }
    // the travelling pulse and the spray
    const tp = transferAt(st) * lvl;
    if (transfer.current) transfer.current.visible = tp > 0.01;
    m.glow.uniforms.uHead.value = headAt(st) * 1.04;
    m.glow.uniforms.uOpacity.value = tp;
    m.glow.uniforms.uTime.value = t;
    m.lineT.opacity = tp;
    m.drops.uniforms.uTime.value = t;
    m.drops.uniforms.uOpacity.value = qa * smooth((headAt(st) - 0.88) / 0.12);
    if (ring.current) ring.current.scale.setScalar(1 + 0.04 * Math.sin(t * 3));

    // the autosampler context
    const co = lvl * vialContextAt(st);
    if (ctx.current) ctx.current.visible = co > 0.01;
    for (const f of m.fadeList) {
      const v = f.userData.base0 * co;
      f.opacity = v;
      const tr = f.userData.tr0 || co < 0.995;
      if (f.transparent !== tr) {
        f.transparent = tr;
        f.needsUpdate = true;
      }
    }
    m.peek.opacity *= 1 - smooth((st - 1.97) / 0.06);
    if (m.peek.opacity < 0.995 && !m.peek.transparent) {
      m.peek.transparent = true;
      m.peek.needsUpdate = true;
    }
    if (co <= 0.01) return;

    const c = t % CYCLE;
    // read: the reader turns the vial one full turn and the laser line sweeps the label
    const read = smooth((c - 0.1) / 0.3) * (1 - smooth((c - 2.35) / 0.3));
    if (spin.current) spin.current.rotation.y = ease((c - 0.2) / 2.3) * Math.PI * 2;
    m.laser.opacity = 0.14 * read * co;
    m.scan.opacity = 0.9 * read * co;
    m.readerWindow.emissiveIntensity = 0.15 + 0.85 * read;
    if (fan.current) fan.current.rotation.z = Math.sin(t * 9) * 0.04;
    if (scan.current) scan.current.position.y = -0.62 + Math.sin(t * 9) * 0.06;

    // needle, puncture foot, spring, guide rods
    // leaving the beat: the needle goes into the vial for the hand-off, whatever the cycle is doing
    const force = smooth((st - 1.96) / 0.07);
    const tip = lerp(tipAt(c), TIP_DOWN, force);
    const hb = tip + NEEDLE; // holder bottom
    const fy = Math.max(tip - 0.05, CAP_TOP); // foot bottom: rides with the needle until it lands on the cap
    if (holder.current) holder.current.position.y = hb;
    if (foot.current) foot.current.position.y = fy;
    if (spring.current) {
      spring.current.position.y = fy + 0.22;
      spring.current.scale.y = Math.max(0.05, hb - fy - 0.22);
    }
    // status LED: on while the needle is in the vial
    const inj = tip < CAP_TOP - 0.1 ? 1 : 0.15;
    m.led.color.set(C.signal).multiplyScalar(inj);

    // AI intake: fields lift off the label one by one into a column, two kicked out for review
    const mobile = scrollState.layout === 'mobile';
    const colX = mobile ? 1.78 : 1.95;
    const cw = mobile ? 1.25 : 1.4;
    const ch = cw * 0.2813;
    const step = ch + (mobile ? 0.07 : 0.1);
    const top = mobile ? 2.3 : 2.75;
    const out = 1 - smooth((c - 13.3) / 0.5);
    cards.current.forEach((card, i) => {
      if (!card) return;
      const p = clamp((c - (0.5 + i * 0.24)) / 0.85);
      const e = 1 - Math.pow(1 - p, 3);
      const flag = FLAGGED.has(i) ? 0.16 * smooth((c - (1.5 + i * 0.24)) / 0.4) : 0;
      card.position.set(lerp(0.35, colX + flag, e), lerp(-0.6, top - i * step, e), lerp(0.5, 0.25, e));
      const s = (p > 0 ? 1 : 0) * out * (0.35 + 0.65 * e);
      card.scale.set(cw * s, ch * s, 1);
    });
  });

  return (
    <group ref={slide}>
      {/* the hero vial: base at y = -2 (stands on the liquid-handler deck when seen from the bench) */}
      <group ref={spin}>
        <mesh geometry={geo.liquid} material={m.liquid} renderOrder={1} />
        <mesh geometry={geo.label} material={m.label} />
        <mesh geometry={geo.vial} material={m.glass} renderOrder={2} />
        <mesh geometry={geo.cap} material={m.cap} />
        <primitive object={knurls} />
        <mesh position={[0, 1.372, 0]} rotation={[-Math.PI / 2, 0, 0]} material={m.septum}><circleGeometry args={[0.31, 32]} /></mesh>
      </group>

      <group ref={ctx}>
        {/* sample tray in the thermostatted compartment */}
        <mesh geometry={geo.tray} material={m.tray} position={[0, -1.45, -((ROWS - 1) * PITCH) / 2]} />
        <primitive object={neighbours.holes} />
        <mesh position={[0, -1.48, 0.912]} material={m.trayFront}><planeGeometry args={[COLS * PITCH, 0.48]} /></mesh>
        <group position={[0, 0, 0]}>
          <primitive object={neighbours.liquid} />
          <primitive object={neighbours.label} />
          <primitive object={neighbours.glass} />
          <primitive object={neighbours.cap} />
        </group>
        <mesh position={[0, -2.02, -3]} rotation={[-Math.PI / 2, 0, 0]} material={m.floor}><planeGeometry args={[13.5, 14]} /></mesh>
        <mesh position={[0, 3, -8.5]} material={m.wall}><planeGeometry args={[16, 12]} /></mesh>

        {/* barcode reader: turns the vial and reads the label with a red line laser */}
        <group position={READER.toArray()} rotation={[0, readerYaw + Math.PI / 2, 0]}>
          <mesh geometry={geo.reader} material={m.readerBody} position={[-0.5, 0, 0]} />
          <mesh position={[0.005, 0, 0]} rotation={[0, Math.PI / 2, 0]} material={m.readerWindow}><planeGeometry args={[0.55, 0.22]} /></mesh>
          <mesh ref={fan} position={[0.01, 0.01, 0]} geometry={geo.fan} material={m.laser} />
        </group>
        <mesh ref={scan} position={[0, -0.62, 0]} material={m.scan}>
          <cylinderGeometry args={[0.612, 0.612, 0.018, 24, 1, true, readerYaw - 0.42, 0.84]} />
        </mesh>

        {/* Z rail and carriage, needle arm */}
        <mesh geometry={geo.rail} material={m.rail} position={[-2.35, 4, -0.75]} />
        <group ref={holder} position={[0, TIP_DOWN + NEEDLE, 0]}>
          <mesh geometry={geo.carriage} material={m.anod} position={[-2.35, 0.55, -0.32]} />
          <mesh geometry={geo.arm} material={m.plastic} position={[-1.15, 0.62, -0.05]} />
          <mesh geometry={geo.holder} material={m.anod} position={[0, 0.45, 0]} />
          {/* fitting on top of the needle, sample loop in PEEK running back to the injection valve */}
          <mesh position={[0, 1.0, 0]} material={m.steel}><cylinderGeometry args={[0.17, 0.17, 0.22, 6]} /></mesh>
          <mesh geometry={geo.tube} material={m.peek} />
          {/* needle: support sleeve, shaft, bevelled tip */}
          <mesh position={[0, -0.35, 0]} material={m.steel}><cylinderGeometry args={[0.075, 0.075, 0.7, 16]} /></mesh>
          <mesh position={[0, -NEEDLE / 2, 0]} material={m.steel}><cylinderGeometry args={[0.03, 0.03, NEEDLE, 12]} /></mesh>
          <mesh position={[0, -NEEDLE - 0.04, 0]} rotation={[Math.PI, 0, 0]} material={m.steel}><coneGeometry args={[0.03, 0.09, 12]} /></mesh>
          {/* status LED on the holder face */}
          <mesh ref={led} position={[0.25, 0.7, 0.405]} material={m.led}><boxGeometry args={[0.12, 0.05, 0.01]} /></mesh>
          {/* guide bushings the rods slide through */}
          {[-0.32, 0.32].map((x) => (
            <mesh key={x} position={[x, -0.02, 0]} material={m.steel}><cylinderGeometry args={[0.07, 0.07, 0.06, 12]} /></mesh>
          ))}
        </group>
        {/* puncture foot with its guide rods; it lands on the cap and holds the vial while the needle goes in */}
        <group ref={foot} position={[0, CAP_TOP, 0]}>
          <mesh position={[0, 0.11, 0]} material={m.anod}><cylinderGeometry args={[0.5, 0.42, 0.22, 40]} /></mesh>
          <mesh position={[0, 0.226, 0]} rotation={[-Math.PI / 2, 0, 0]} material={m.steel}><ringGeometry args={[0.07, 0.5, 40]} /></mesh>
          {[-0.32, 0.32].map((x) => (
            <mesh key={x} position={[x, 0.22 + 2.3, 0]} material={m.steel}><cylinderGeometry args={[0.028, 0.028, 4.6, 8]} /></mesh>
          ))}
        </group>
        <mesh ref={spring} geometry={geo.spring} material={m.steel} />

        {/* extracted fields */}
        {m.cardMats.map((cm, i) => (
          <mesh key={i} ref={(el) => (cards.current[i] = el)} material={cm} renderOrder={3}><planeGeometry args={[1, 1]} /></mesh>
        ))}
      </group>

      {/* sample transfer: the line from the needle to the spray probe, and the pulse that runs along it */}
      <group ref={transfer} visible={false}>
        <mesh geometry={geo.line} material={m.lineT} />
        <mesh geometry={geo.glow} material={m.glow} renderOrder={4} />
      </group>

      {/* the QTOF's front, where the sample is ionised: graphite face, curtain plate with a lit ring,
          orifice cone, and the spray probe angled at it */}
      <group ref={qtof} position={INLET.toArray()} visible={false}>
        <mesh position={[-1.4, 0, 0]} material={m.face}><boxGeometry args={[0.4, 26, 34]} /></mesh>
        <mesh position={[-1.15, 0, 0]} material={m.faceDark}><boxGeometry args={[0.2, 7, 7]} /></mesh>
        <mesh position={[-0.6, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={m.metal}><cylinderGeometry args={[1.7, 1.7, 0.12, 64]} /></mesh>
        <mesh ref={ring} position={[-0.52, 0, 0]} rotation={[0, Math.PI / 2, 0]} material={m.ring}><torusGeometry args={[1.25, 0.025, 8, 96]} /></mesh>
        <mesh position={[-0.25, 0, 0]} rotation={[0, 0, -Math.PI / 2]} material={m.metal}><coneGeometry args={[0.55, 0.7, 48]} /></mesh>
        <mesh position={[0.11, 0, 0]} rotation={[0, Math.PI / 2, 0]} material={m.faceDark}><circleGeometry args={[0.06, 16]} /></mesh>
        <group position={PROBE_TIP.toArray()} rotation={[0, 0, PROBE_TILT]}>
          <mesh position={[0, 1.4, 0]} material={m.metal}><cylinderGeometry args={[0.05, 0.05, 2.8, 12]} /></mesh>
          <mesh position={[0, 3.1, 0]} material={m.probe}><cylinderGeometry args={[0.32, 0.32, 0.9, 24]} /></mesh>
        </group>
        <points geometry={geo.spray} material={m.drops} frustumCulled={false} />
      </group>
    </group>
  );
}

// The autosampler's lighting, mounted at stage level so the scene's light count never changes
// (a light inside a level group drops out when the group hides, recompiling every shader).
// A cool compartment light from above-front and a faint rim from the back; both scale and fade with
// the vial level and its context.
export function VialRig({ lite }) {
  const key = useRef();
  const rim = useRef();
  const target = useMemo(() => new THREE.Object3D(), []);
  const KEY = [1.8, 8.5, 5.5];
  const RIM = [-3, 3.5, -5];
  useFrame(() => {
    const st = scrollState.t;
    const { d } = cameraAt(st);
    const s = Math.pow(10, -1 - d);
    const o = levelOpacity(-1, d) * vialContextAt(st);
    if (key.current) {
      key.current.position.set(KEY[0] * s, KEY[1] * s, KEY[2] * s);
      key.current.distance = 30 * s;
      key.current.intensity = 85 * o * s * s;
    }
    if (rim.current) {
      rim.current.position.set(RIM[0] * s, RIM[1] * s, RIM[2] * s);
      rim.current.distance = 16 * s;
      rim.current.intensity = 14 * o * s * s;
    }
    target.position.set(0, -0.2 * s, 0);
  });
  return (
    <>
      <primitive object={target} />
      <spotLight ref={key} target={target} color="#e4efff" angle={0.3} penumbra={0.9} decay={2} intensity={0} />
      {!lite && <pointLight ref={rim} color="#7fc8d8" decay={2} intensity={0} />}
    </>
  );
}
