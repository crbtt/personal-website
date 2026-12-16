import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { boxGeo } from '../geo.js';
import { scrollState } from '../store.js';
import { levelOpacityOf } from '../levelOpacity.js';

// A Bunsen burner heating an open vial, on the fume hood's work surface (LabDetails → FumeHood). Seen
// from the opening view it is a speck of blue; clicking the hood brings the camera here (Stage →
// CameraRig, keyframes → hoodPose) and opens the recipes. Origin: the foot of the burner; metres.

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

// A shell that is bright where it faces the camera and fades to nothing at its silhouette (soft flame
// edges), or with `rim` the other way round (the bright outline of clear glass). Additive.
const shell = (color, opacity, { power = 1.5, rim = false, fade = 0 } = {}) => {
  const m = new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(color) }, uOpacity: { value: opacity }, uPower: { value: power }, uRim: { value: rim ? 1 : 0 }, uFade: { value: fade } },
    vertexShader: `
      varying vec3 vN; varying vec3 vP; varying float vH;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vN = normalMatrix * normal; vP = mv.xyz; vH = uv.y;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform vec3 uColor; uniform float uOpacity, uPower, uRim, uFade;
      varying vec3 vN; varying vec3 vP; varying float vH;
      void main() {
        float facing = abs(dot(normalize(vN), normalize(vP)));
        float a = pow(mix(facing, 1.0 - facing, uRim), uPower);
        a *= 1.0 - uFade * smoothstep(0.3, 0.95, vH);
        a *= mix(1.0, smoothstep(0.0, 0.22, vH), step(0.001, uFade)); // no hard line where it leaves the barrel
        gl_FragColor = vec4(uColor, a * uOpacity);
      }`,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  m.userData.dynamic = true; // fades itself (below): useLevel would overwrite the flicker
  m.userData.base = opacity;
  return m;
};

const lathe = (pts, seg = 32) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);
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
const VIAL_Y = 0.175; // foot of the vial, just above the inner cone's tip
const VIAL_R = 0.017;
const VIAL_H = 0.078;
const LIQUID_H = 0.042;
const STAND_Z = -0.1;
const HOSE = [[-0.02, 0.028, 0.004], [-0.07, 0.022, 0.02], [-0.16, 0.01, 0.05], [-0.28, 0.012, 0.02], [-0.42, 0.05, 0], [-0.5, 0.1, -0.005], [-0.555, 0.11, -0.005]].map((p) => new THREE.Vector3(...p));
const HOSE_END = HOSE[HOSE.length - 1];
const BUBBLES = [[0.005, 0.004, 0, 0.0013], [-0.007, 0.006, 0.35, 0.0017], [0.002, -0.008, 0.62, 0.0011], [0.009, -0.003, 0.81, 0.0015]];

function useParts() {
  return useMemo(() => {
    const std = (color, o) => new THREE.MeshStandardMaterial({ color, ...o });
    const r = VIAL_R - 0.0015;
    return {
      mat: {
        brass: std('#8d9699', { metalness: 0.75, roughness: 0.3 }),
        rod: std('#a9b2b5', { metalness: 0.7, roughness: 0.3 }),
        base: std('#30383c', { metalness: 0.3, roughness: 0.5 }),
        hose: std('#34474d', { roughness: 0.6 }),
        grip: std('#1a1f22', { roughness: 0.8 }),
        glass: new THREE.MeshStandardMaterial({ color: '#9fb8c0', transparent: true, opacity: 0.05, roughness: 0.04, depthWrite: false, side: THREE.DoubleSide }),
        outline: shell('#d4f0fa', 0.8, { power: 3.6, rim: true }),
        lip: std('#e8f6fa', { roughness: 0.12, emissive: '#bfe6f2', emissiveIntensity: 0.35 }),
        liquid: std('#8a1002', { roughness: 0.3, emissive: '#b01400', emissiveIntensity: 0.2 }),
        meniscus: std('#c8300f', { roughness: 0.2, emissive: '#d02a08', emissiveIntensity: 0.45, side: THREE.DoubleSide }),
        bubble: std('#d8502c', { roughness: 0.2, emissive: '#d03a14', emissiveIntensity: 0.5 }),
        inner: shell('#6fd0ff', 0.8, { power: 1.3 }),
        mantle: shell('#3f74ff', 0.42, { power: 1.6, fade: 1 }),
        haze: shell('#3f74ff', 0.1, { power: 2.2, fade: 1 }),
      },
      geo: {
        foot: lathe([[0.0001, 0], [0.04, 0], [0.04, 0.005], [0.034, 0.011], [0.014, 0.015], [0.011, 0.024], [0.0001, 0.024]]),
        barrel: lathe([[0.0075, 0.02], [0.0075, 0.04], [0.0105, 0.041], [0.0105, 0.058], [0.0075, 0.059], [0.0075, 0.12], [0.0092, 0.123], [0.0092, BARREL], [0.0062, BARREL], [0.0062, BARREL - 0.02]]),
        hose: new THREE.TubeGeometry(new THREE.CatmullRomCurve3(HOSE), 60, 0.0055, 10, false),
        // the mantle and haze end at the vial's foot, so neither draws a line across the liquid
        inner: flameGeo(0.0068, 0.036),
        mantle: flameGeo(0.0125, 0.052),
        haze: flameGeo(0.021, 0.056),
        // open at the top: a flat foot, straight wall and a short neck under the rolled lip
        vial: lathe([[0.0001, 0], [VIAL_R - 0.003, 0], [VIAL_R, 0.003], [VIAL_R, VIAL_H - 0.016], [VIAL_R - 0.0035, VIAL_H - 0.008], [VIAL_R - 0.0035, VIAL_H]], 40),
        liquid: lathe([[0.0001, 0.0015], [r - 0.002, 0.0015], [r, 0.004], [r, LIQUID_H]], 40),
        // the surface climbs the glass at its edge
        meniscus: lathe([[0.0001, 0], [r * 0.6, 0.0001], [r * 0.82, 0.0007], [r * 0.94, 0.0019], [r, 0.0034]], 40),
      },
    };
  }, []);
}

export default function Burner(props) {
  const { mat, geo } = useParts();
  const flame = useRef();
  const bubbles = useRef([]);
  useFrame(({ clock }) => {
    const o = flame.current ? levelOpacityOf(flame.current) : 0;
    if (o < 0.01) return;
    const time = clock.elapsedTime;
    // from the opening view the flame is a few pixels tall: burn brighter there, so it can be noticed
    const far = 1 - scrollState.hood;
    const [inner, mantle, haze] = flame.current.children;
    inner.scale.y = 1 + 0.03 * flicker(time, 1);
    mantle.scale.set(1 + 0.02 * flicker(time, 7), 1 + 0.04 * flicker(time, 3), 1);
    haze.scale.y = 1 + 0.04 * flicker(time, 5);
    mat.inner.uniforms.uOpacity.value = mat.inner.userData.base * (1 + 0.05 * flicker(time, 11)) * (1 + 2 * far) * o;
    mat.mantle.uniforms.uOpacity.value = mat.mantle.userData.base * (1 + 0.08 * flicker(time, 13)) * (1 + 5 * far) * o;
    mat.haze.uniforms.uOpacity.value = mat.haze.userData.base * (1 + 0.08 * flicker(time, 17)) * (1 + 14 * far) * o;
    mat.outline.uniforms.uOpacity.value = mat.outline.userData.base * o;
    BUBBLES.forEach(([x, z, seed], i) => {
      const b = bubbles.current[i];
      if (!b) return;
      const k = (time * (0.11 + 0.03 * i) + seed) % 1;
      // against the near wall, where they show through the opaque liquid
      b.position.set(VIAL_R - 0.002, VIAL_Y + 0.004 + k * (LIQUID_H - 0.004), (x + z) * 0.6 + 0.0008 * Math.sin(time * 2 + i));
      b.scale.setScalar(Math.min(1, k * 5, (1 - k) * 12));
    });
  });
  const clampY = VIAL_Y + VIAL_H - 0.022;
  const arm = -STAND_Z - VIAL_R;
  return (
    <group {...props}>
      {/* burner, gas hose to the tap on the back panel */}
      <mesh geometry={geo.foot} material={mat.base} />
      <mesh geometry={geo.barrel} material={mat.brass} />
      <mesh geometry={geo.hose} material={mat.hose} />
      <mesh position={[-0.016, 0.028, 0.003]} rotation={[0, 0, Math.PI / 2]} material={mat.brass}><cylinderGeometry args={[0.004, 0.004, 0.02, 12]} /></mesh>
      <mesh position={[HOSE_END.x + 0.004, HOSE_END.y, HOSE_END.z]} rotation={[0, 0, Math.PI / 2]} material={mat.brass}><cylinderGeometry args={[0.0065, 0.009, 0.03, 14]} /></mesh>
      <mesh position={[HOSE_END.x + 0.004, HOSE_END.y + 0.012, HOSE_END.z]} material={mat.base} geometry={boxGeo(0.01, 0.012, 0.034, 1)} />
      <group ref={flame} position={[0, BARREL - 0.001, 0]}>
        <mesh geometry={geo.inner} material={mat.inner} renderOrder={4} />
        <mesh geometry={geo.mantle} material={mat.mantle} renderOrder={3} />
        <mesh geometry={geo.haze} material={mat.haze} renderOrder={2} />
      </group>
      {/* ring stand and clamp */}
      <mesh position={[-0.015, 0.005, STAND_Z]} material={mat.base} geometry={boxGeo(0.12, 0.01, 0.075, 1)} />
      <mesh position={[0, 0.17, STAND_Z]} material={mat.rod}><cylinderGeometry args={[0.0042, 0.0042, 0.33, 16]} /></mesh>
      <mesh position={[0, clampY, STAND_Z]} material={mat.base} geometry={boxGeo(0.018, 0.022, 0.02, 1)} />
      <mesh position={[0.013, clampY, STAND_Z]} rotation={[0, 0, Math.PI / 2]} material={mat.rod}><cylinderGeometry args={[0.005, 0.005, 0.01, 12]} /></mesh>
      <mesh position={[0, clampY, STAND_Z + arm / 2]} rotation={[Math.PI / 2, 0, 0]} material={mat.rod}><cylinderGeometry args={[0.0028, 0.0028, arm, 12]} /></mesh>
      <mesh position={[0, clampY, 0]} rotation={[Math.PI / 2, 0, 0]} material={mat.grip}><torusGeometry args={[VIAL_R + 0.0012, 0.0017, 8, 40]} /></mesh>
      {/* the vial: open, half full */}
      <group position={[0, VIAL_Y, 0]}>
        <mesh geometry={geo.liquid} material={mat.liquid} />
        <mesh geometry={geo.meniscus} material={mat.meniscus} position={[0, LIQUID_H - 0.0034, 0]} />
        <mesh geometry={geo.vial} material={mat.glass} renderOrder={5} />
        <mesh geometry={geo.vial} material={mat.outline} renderOrder={6} />
        <mesh position={[0, VIAL_H, 0]} rotation={[Math.PI / 2, 0, 0]} material={mat.lip}><torusGeometry args={[VIAL_R - 0.0028, 0.0011, 10, 40]} /></mesh>
      </group>
      {BUBBLES.map(([, , , r], i) => (
        <mesh key={i} ref={(el) => (bubbles.current[i] = el)} material={mat.bubble}><sphereGeometry args={[r, 10, 8]} /></mesh>
      ))}
    </group>
  );
}
