import { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { boxGeo } from '../geo.js';
import { scrollState } from '../store.js';
import { levelOpacityOf } from '../levelOpacity.js';
import { shell, lathe, rounded, facingPatch } from './glass.js';
import { gauzeTex, sauceTex, graduationTex } from './spiceTextures.js';

// A Bunsen burner under a beaker of goulash sauce on a tripod, on the fume hood's work surface (LabDetails
// → FumeHood), with the spices around it (SpiceShelf.jsx). Seen from the opening view it is a speck of
// blue; clicking the hood brings the camera here (Stage → CameraRig, keyframes → hoodPose) and opens the
// recipes. Origin: the foot of the burner; metres, +x toward the camera; screen right is −z.

// Smooth value noise, about ±1, so the flame wavers without a visible loop.
const hash = (n) => {
  const x = Math.sin(n * 91.7) * 43758.5453;
  return x - Math.floor(x);
};
const noise = (x) => {
  const i = Math.floor(x), f = x - i;
  return (hash(i) + (hash(i + 1) - hash(i)) * f * f * (3 - 2 * f)) * 2 - 1;
};
export const flicker = (time, seed = 0) => 0.65 * noise(time * 5 + seed) + 0.35 * noise(time * 11 + seed * 2.3);

// a teardrop, widest a third of the way up
const flameGeo = (r, h) => {
  const pts = [];
  for (let i = 0; i <= 20; i++) {
    const k = i / 20;
    pts.push([Math.max(0.0001, r * (0.55 + 1.5 * k) * Math.pow(1 - k, 0.75)), h * k]);
  }
  return lathe(pts);
};

const BARREL = 0.13; // top of the barrel, where the flame starts
const RING = { r: 0.055, y: 0.17 }; // the tripod
const GAUZE_Y = 0.174;
const BEAKER = { y: 0.177, r: 0.052, h: 0.115, wall: 0.003 };
const FILL = 0.62;
// to the gas tap on the back panel, in a loop over the bench to the left
const HOSE = [[0, 0.028, 0.022], [-0.005, 0.02, 0.07], [-0.03, 0.009, 0.14], [-0.09, 0.012, 0.21], [-0.2, 0.06, 0.262], [-0.36, 0.13, 0.285], [-0.5, 0.165, 0.288], [-0.555, 0.17, 0.288]].map((p) => new THREE.Vector3(...p));
const HOSE_END = HOSE[HOSE.length - 1];
// From the opening view (yaw 45, pitch 33) the gauze covers the flame. A copy of the flame, moved toward
// that camera until it is clear of the beaker, stands in for it and fades out as the camera sets off.
const FAR_FLAME = [0.089, 0.082, 0.089];

// open at the top, with a rolled lip drawn out into a small spout on the left (+z)
function beakerGeo() {
  const { r, h } = BEAKER;
  const g = lathe([...rounded([[0.0001, 0], [r, 0], [r, h * 0.94]], 0.007, 5), [r + 0.0012, h * 0.965], [r + 0.0034, h * 0.988], [r + 0.0036, h], [r + 0.0018, h + 0.001], [r - 0.001, h * 0.99]], 64);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const up = Math.max(0, (p.getY(i) / h - 0.86) / 0.14);
    const a = Math.atan2(p.getX(i), p.getZ(i)); // 0 at +z
    const k = up * up * Math.exp(-(a * a) / 0.045);
    p.setZ(i, p.getZ(i) + 0.013 * k);
    p.setY(i, p.getY(i) + 0.002 * k);
  }
  g.computeVertexNormals();
  return g;
}

// One slow wisp: noise rising through a soft column, on a plane facing the camera. Additive.
const steamMat = () => {
  const m = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uOpacity: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `
      uniform float uTime, uOpacity; varying vec2 vUv;
      float h(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
      float n(vec2 p) {
        vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y);
      }
      void main() {
        float y = vUv.y, t = uTime * 0.16;
        float x = vUv.x - 0.5 + (n(vec2(y * 2.2 - t * 1.6, 3.0)) - 0.5) * 0.42 * y;
        float col = exp(-x * x / (0.008 + 0.028 * y));
        float w = n(vec2(x * 9.0 + 4.0, y * 3.0 - t * 2.4)) * 0.65 + n(vec2(x * 20.0, y * 6.0 - t * 4.0)) * 0.35;
        w = smoothstep(0.38, 0.85, w);
        gl_FragColor = vec4(vec3(0.82, 0.78, 0.72), col * w * smoothstep(0.0, 0.18, y) * (1.0 - smoothstep(0.35, 1.0, y)) * uOpacity);
      }`,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  m.userData.dynamic = true;
  return m;
};

// oil droplets on the sauce: [x, z, radius], scattered evenly, a little denser toward the rim
const DROPS = Array.from({ length: 25 }, (_, i) => {
  const a = i * 2.39996, r = (BEAKER.r - 0.008) * Math.pow((i + 0.5) / 25, 0.42);
  return [Math.cos(a) * r, Math.sin(a) * r, 0.0007 + 0.001 * hash(i + 3)];
});

function useParts() {
  return useMemo(() => {
    const std = (color, o) => new THREE.MeshStandardMaterial({ color, ...o });
    const inner = BEAKER.r - BEAKER.wall;
    const top = BEAKER.h * FILL;
    return {
      mat: {
        brass: std('#8d9699', { metalness: 0.75, roughness: 0.34 }),
        base: std('#30383c', { metalness: 0.3, roughness: 0.5 }),
        iron: std('#23262a', { metalness: 0.5, roughness: 0.55 }),
        hose: std('#49544c', { roughness: 0.6 }),
        gauze: std('#e6e1d6', { roughness: 0.85, map: gauzeTex() }),
        ceramic: std('#d8d3c8', { roughness: 0.95 }),
        glass: new THREE.MeshStandardMaterial({ color: '#a9b4b0', transparent: true, opacity: 0.02, roughness: 0.04, depthWrite: false, side: THREE.DoubleSide }),
        outline: shell('#f3efe4', 0.6, { power: 4.5, rim: true }),
        print: new THREE.MeshBasicMaterial({ color: '#b9b5ac', map: graduationTex([0.16, 0.31, 0.46, 0.61], 0.88), transparent: true, depthWrite: false }),
        sauce: std('#b83f12', { roughness: 0.24, map: sauceTex() }),
        drop: std('#b8390f', { roughness: 0.15 }),
        inner: shell('#6fd0ff', 0.8, { power: 1.3 }),
        mantle: shell('#3f74ff', 0.42, { power: 1.6, fade: 1 }),
        haze: shell('#3f74ff', 0.1, { power: 2.2, fade: 1 }),
        spread: shell('#3f74ff', 0.16, { power: 1.2 }),
        farInner: shell('#6fd0ff', 0.8, { power: 1.3 }),
        farMantle: shell('#3f74ff', 0.42, { power: 1.6, fade: 1 }),
        farHaze: shell('#3f74ff', 0.1, { power: 2.2, fade: 1 }),
        steam: steamMat(),
      },
      geo: {
        foot: lathe([[0.0001, 0], [0.04, 0], [0.04, 0.005], [0.034, 0.011], [0.014, 0.015], [0.011, 0.024], [0.0001, 0.024]], 48),
        barrel: lathe([[0.0075, 0.02], [0.0075, 0.04], [0.0105, 0.041], [0.0105, 0.058], [0.0075, 0.059], [0.0075, 0.12], [0.0092, 0.123], [0.0092, BARREL], [0.0062, BARREL], [0.0062, BARREL - 0.02]]),
        hose: new THREE.TubeGeometry(new THREE.CatmullRomCurve3(HOSE), 80, 0.0055, 12, false),
        // all end under the gauze, where the flame spreads a little
        inner: flameGeo(0.0068, 0.032),
        mantle: flameGeo(0.0135, 0.041),
        haze: flameGeo(0.022, 0.041),
        spread: lathe([[0.004, 0.036], [0.012, 0.0385], [0.022, 0.041], [0.031, 0.0422]]),
        farInner: flameGeo(0.0068, 0.036),
        farMantle: flameGeo(0.0125, 0.052),
        farHaze: flameGeo(0.026, 0.064),
        beaker: beakerGeo(),
        print: facingPatch(BEAKER.r + 0.0004, BEAKER.h, 60),
        sauce: lathe([[0.0001, 0.003], [inner - 0.005, 0.003], [inner, 0.008], [inner, top + 0.0012], [inner - 0.0012, top + 0.0003], [inner - 0.003, top], [0.0001, top]], 56),
      },
    };
  }, []);
}

// a round rod from a to b
function Rod({ a, b, r, m }) {
  const { pos, quat, len } = useMemo(() => {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A);
    return { pos: A.clone().add(B).multiplyScalar(0.5), len: d.length(), quat: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()) };
  }, [a, b]);
  return <mesh position={pos} quaternion={quat} material={m}><cylinderGeometry args={[r, r, len, 12]} /></mesh>;
}
const LEGS = [60, -60, 180].map((deg) => {
  const c = Math.cos((deg * Math.PI) / 180), s = Math.sin((deg * Math.PI) / 180);
  return [[c * RING.r, RING.y, s * RING.r], [c * (RING.r + 0.016), 0, s * (RING.r + 0.016)]];
});

// `lite` (phones): no steam
export default function Burner({ lite = false, ...props }) {
  const { mat, geo } = useParts();
  const flame = useRef();
  const farFlame = useRef();
  const drops = useRef();
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    DROPS.forEach(([x, z, r], i) => drops.current.setMatrixAt(i, m.makeScale(r, r * 0.25, r).setPosition(x, 0, z)));
    drops.current.instanceMatrix.needsUpdate = true;
  }, []);
  useFrame(({ clock }) => {
    const o = flame.current ? levelOpacityOf(flame.current) : 0;
    if (o < 0.01) return;
    const time = clock.elapsedTime;
    // from the opening view the flame is a few pixels tall: burn brighter there, so it can be noticed
    const far = 1 - scrollState.hood;
    const [inner, mantle, haze] = flame.current.children;
    inner.scale.y = 1 + 0.03 * flicker(time, 1);
    mantle.scale.set(1 + 0.02 * flicker(time, 7), 1 + 0.03 * flicker(time, 3), 1);
    haze.scale.y = 1 + 0.03 * flicker(time, 5);
    const glow = (m, v) => (m.uniforms.uOpacity.value = m.userData.base * v * o);
    glow(mat.inner, (1 + 0.05 * flicker(time, 11)) * (1 + 2 * far));
    glow(mat.mantle, (1 + 0.08 * flicker(time, 13)) * (1 + 5 * far));
    glow(mat.haze, (1 + 0.08 * flicker(time, 17)) * (1 + 14 * far));
    glow(mat.spread, 1 + 0.1 * flicker(time, 19));
    glow(mat.outline, 1);
    const stand = Math.max(0, 1 - scrollState.hood / 0.35);
    farFlame.current.visible = stand > 0;
    glow(mat.farInner, (1 + 0.05 * flicker(time, 11)) * 4 * stand);
    glow(mat.farMantle, (1 + 0.08 * flicker(time, 13)) * 8 * stand);
    glow(mat.farHaze, (1 + 0.08 * flicker(time, 17)) * 22 * stand);
    mat.steam.uniforms.uTime.value = time;
    mat.steam.uniforms.uOpacity.value = 0.1 * Math.max(0, scrollState.hood * 2 - 1) * o;
  });
  return (
    <group {...props}>
      {/* burner, gas hose to the tap on the back panel */}
      <mesh geometry={geo.foot} material={mat.base} />
      <mesh geometry={geo.barrel} material={mat.brass} />
      <mesh geometry={geo.hose} material={mat.hose} />
      <mesh position={[0, 0.028, 0.015]} rotation={[Math.PI / 2, 0, 0]} material={mat.brass}><cylinderGeometry args={[0.004, 0.004, 0.022, 12]} /></mesh>
      <mesh position={[HOSE_END.x + 0.004, HOSE_END.y, HOSE_END.z]} rotation={[0, 0, Math.PI / 2]} material={mat.brass}><cylinderGeometry args={[0.0065, 0.009, 0.03, 14]} /></mesh>
      <mesh position={[HOSE_END.x + 0.004, HOSE_END.y + 0.012, HOSE_END.z]} material={mat.base} geometry={boxGeo(0.01, 0.012, 0.034, 1)} />
      <group ref={flame} position={[0, BARREL - 0.001, 0]}>
        <mesh geometry={geo.inner} material={mat.inner} renderOrder={4} />
        <mesh geometry={geo.mantle} material={mat.mantle} renderOrder={3} />
        <mesh geometry={geo.haze} material={mat.haze} renderOrder={2} />
        <mesh geometry={geo.spread} material={mat.spread} renderOrder={2} />
      </group>
      <group ref={farFlame} position={[FAR_FLAME[0], BARREL + FAR_FLAME[1], FAR_FLAME[2]]}>
        <mesh geometry={geo.farInner} material={mat.farInner} renderOrder={8} />
        <mesh geometry={geo.farMantle} material={mat.farMantle} renderOrder={7} />
        <mesh geometry={geo.farHaze} material={mat.farHaze} renderOrder={7} />
      </group>
      {/* tripod and gauze */}
      <mesh position={[0, RING.y, 0]} rotation={[Math.PI / 2, 0, 0]} material={mat.iron}><torusGeometry args={[RING.r, 0.003, 10, 48]} /></mesh>
      {LEGS.map(([a, b], i) => <Rod key={i} a={a} b={b} r={0.003} m={mat.iron} />)}
      <group position={[0, GAUZE_Y, 0]} rotation={[0, (12 * Math.PI) / 180, 0]}>
        <mesh material={mat.gauze}><boxGeometry args={[0.135, 0.0016, 0.135]} /></mesh>
        <mesh position={[0, 0.0012, 0]} material={mat.ceramic}><cylinderGeometry args={[0.045, 0.045, 0.0012, 40]} /></mesh>
      </group>
      {/* the beaker: a smooth sauce, oil on top */}
      <group position={[0, BEAKER.y, 0]}>
        <mesh geometry={geo.sauce} material={mat.sauce} />
        <instancedMesh ref={drops} args={[undefined, undefined, DROPS.length]} position={[0, BEAKER.h * FILL + 0.0002, 0]} material={mat.drop}><sphereGeometry args={[1, 12, 6]} /></instancedMesh>
        <mesh geometry={geo.beaker} material={mat.glass} renderOrder={5} />
        <mesh geometry={geo.beaker} material={mat.outline} renderOrder={6} />
        <mesh geometry={geo.print} material={mat.print} position={[0, BEAKER.h / 2, 0]} renderOrder={7} />
      </group>
      {!lite && (
        <mesh position={[0.02, BEAKER.y + 0.175, 0]} rotation={[0, Math.PI / 2, 0]} material={mat.steam} renderOrder={9}><planeGeometry args={[0.11, 0.21]} /></mesh>
      )}
    </group>
  );
}
