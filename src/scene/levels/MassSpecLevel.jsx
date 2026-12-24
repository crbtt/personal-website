import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { levelOpacityOf } from '../levelOpacity.js';
import { scrollState, smooth, moleculeAt } from '../store.js';
import { cameraAt } from '../keyframes.js';
import { levelOpacity, levelLog } from '../useLevel.js';
import { useStudio } from '../studioEnv.js';
import { look } from '../looks.js';

// Inside the QTOF (modelled loosely on a high-resolution QTOF's front end): ions enter through an
// ion tunnel of stacked rings that narrows them into a beam, then fly down four gold quadrupole rods.
// Built along -z from the inlet at the origin; the group is turned so the path runs along -x,
// straight away from the camera after it turns to face the instrument.
// Drawn as a technical cut-away: every electrode, collar and the chamber is open on the side facing
// the camera (CUT), so the beam stays visible inside the hardware.

// Into the molecule: leaving this beat the whole instrument slides along its axis so a point deep in
// the quadrupole (local z = SLIDE_Z) arrives at the origin, where the molecule level sits; the zoom
// then grows the molecule from an ion-sized speck in the beam. The instrument scales at half rate
// past its own depth (MS_ZOOM, see useLevel), so the rods open out around the molecule as it nears.
export const SLIDE_Z = -11; // between the first and middle rod collars
export const MS_ZOOM = { rate: 0.5, reach: 1 };
// How much the mass-spec beat owns the frame: its gold grade, studio reflections and lower glare (Post, Stage).
// Gone before the molecule arrives, which keeps its own look.
export const msAt = (t) => smooth((t - 2.5) / 0.4) * (1 - smooth((t - 3.05) / 0.35));
export const msSlide = (t) => smooth((t - 3.0) / 0.42);

const TUNNEL = { z0: -0.4, z1: -6.5, r0: 2.4, r1: 0.95, rings: 22 };
const QUAD = { z0: -7.4, z1: -22, r: 1.35, rod: 0.5 };

const ionVertex = /* glsl */ `
  uniform float uTime;
  uniform float uSize;
  uniform float uScale;
  uniform float uNear;
  attribute vec3 aSeed;
  varying float vNear;
  varying float vHue;
  varying float vFade;
  varying float vQ;
  void main() {
    float L = ${(-QUAD.z1).toFixed(1)};
    float s = mod(aSeed.y * L + uTime * (1.2 + aSeed.x * 1.6), L);
    float z = -s;
    // radius: wide at the inlet, squeezed by the tunnel, then a tight corkscrew in the quad
    float tun = clamp((-z - ${(-TUNNEL.z0).toFixed(1)}) / ${(TUNNEL.z0 - TUNNEL.z1).toFixed(1)}, 0.0, 1.0);
    float rTun = mix(${(TUNNEL.r0 * 0.85).toFixed(2)}, 0.35, tun);
    float inQuad = step(${(-QUAD.z0).toFixed(1)}, -z);
    float r = mix(rTun, 0.28 + 0.22 * sin(z * 1.7 + aSeed.z * 6.28), inQuad) * (0.35 + 0.65 * aSeed.x);
    float ang = aSeed.z * 6.2831 + z * mix(0.6, 2.4, inQuad) + uTime * 0.8;
    vec3 p = vec3(cos(ang) * r, sin(ang) * r, z);
    vQ = smoothstep(0.0, 1.5, -z - ${(-QUAD.z0 + 0.5).toFixed(1)}) * 0.75 + tun * 0.25;
    vHue = fract(aSeed.x * 0.5 + uTime * 0.03 + z * 0.02);
    vFade = smoothstep(0.0, 1.2, s) * (1.0 - smoothstep(L - 3.0, L, s));
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    // ions right at the lens would balloon into blobs: fade them out and cap the sprite size
    vNear = smoothstep(uNear * 0.6, uNear * 1.8, -mv.z);
    gl_PointSize = min(uSize * uScale * (0.5 + aSeed.x) / -mv.z, 36.0);
    gl_Position = projectionMatrix * mv;
  }
`;
const ionFragment = /* glsl */ `
  uniform float uOpacity;
  varying float vNear;
  varying float vHue;
  varying float vFade;
  varying float vQ;
  vec3 hue(float h) { return clamp(abs(mod(h * 6.0 + vec3(0.0, 4.0, 2.0), 6.0) - 3.0) - 1.0, 0.0, 1.0); }
  void main() {
    float d = length(gl_PointCoord - 0.5);
    if (d > 0.5) discard;
    float a = smoothstep(0.5, 0.0, d);
    vec3 col = mix(vec3(0.71, 1.0, 0.23), hue(vHue), 0.3);
    gl_FragColor = vec4(col * 1.6, a * a * uOpacity * vFade * vNear * mix(0.3, 1.0, vQ));
  }
`;

// The open wedge, in local angle (x = 0°, y = 90°): it faces the camera at the ms rest.
const CUT0 = -0.75;
const CUT1 = 1.75;
const CERAMIC = new THREE.Color('#e6e1d3');
const PLATE_R = 3.15; // funnel plates: one outer size, shrinking apertures
const CHAMBER_R = 5.5;

// A flat electrode: an annulus with the cut-away wedge removed, extruded `t` thick (along -z).
function plateGeo(rIn, rOut, t) {
  const a0 = CUT1, a1 = CUT0 + Math.PI * 2;
  const sh = new THREE.Shape();
  sh.absarc(0, 0, rOut, a0, a1, false);
  sh.absarc(0, 0, rIn, a1, a0, true);
  sh.closePath();
  const g = new THREE.ExtrudeGeometry(sh, { depth: t, bevelEnabled: true, bevelThickness: t * 0.25, bevelSize: Math.min(0.03, t * 0.3), bevelSegments: 2, curveSegments: 40 });
  g.translate(0, 0, -t / 2);
  return g;
}
// Angles that are on the solid (not cut-away) side.
const solid = (a) => {
  const w = ((a % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
  const c0 = ((CUT0 % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
  const d = (w - c0 + Math.PI * 2) % (Math.PI * 2);
  return d > CUT1 - CUT0;
};

export default function MassSpecLevel({ lite }) {
  const groupRef = useRef();
  const slideRef = useRef();
  const count = lite ? 700 : 2200;

  const mats = useMemo(() => {
    const gold = new THREE.MeshStandardMaterial({ color: '#e0b25a', metalness: 1, roughness: 0.16, envMapIntensity: 1.5 });
    const steel = new THREE.MeshStandardMaterial({ color: '#aeb6b9', metalness: 0.95, roughness: 0.28, envMapIntensity: 1 });
    const plate = new THREE.MeshStandardMaterial({ color: '#9ea6a8', metalness: 0.9, roughness: 0.34, envMapIntensity: 0.8 });
    const ceramic = new THREE.MeshStandardMaterial({ color: CERAMIC, roughness: 0.72 });
    const housing = new THREE.MeshStandardMaterial({ color: '#2a3034', metalness: 0.75, roughness: 0.5, side: THREE.BackSide });
    const flange = new THREE.MeshStandardMaterial({ color: '#4a5257', metalness: 0.85, roughness: 0.38 });
    const beam = new THREE.MeshBasicMaterial({ color: '#b6ff3b', transparent: true, opacity: 0.22, depthWrite: false, blending: THREE.AdditiveBlending });
    beam.userData.dynamic = true;
    const ion = new THREE.ShaderMaterial({
      vertexShader: ionVertex,
      fragmentShader: ionFragment,
      uniforms: { uTime: { value: 0 }, uOpacity: { value: 1 }, uSize: { value: 125 }, uScale: { value: 1 }, uNear: { value: 1 } },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    ion.userData.dynamic = true;
    return { gold, steel, plate, ceramic, housing, flange, beam, ion };
  }, []);

  useStudio(mats, msAt, { kind: 'warm', release: true });

  const ionGeo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const seeds = new Float32Array(count * 3);
    for (let i = 0; i < seeds.length; i++) seeds[i] = Math.random();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
    g.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 3));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, -11), 14);
    return g;
  }, [count]);

  const geo = useMemo(() => {
    // ion funnel: plates of one outer size, apertures shrinking toward the quadrupole
    const plates = Array.from({ length: TUNNEL.rings }, (_, i) => {
      const k = i / (TUNNEL.rings - 1);
      const r = THREE.MathUtils.lerp(TUNNEL.r0, TUNNEL.r1, Math.pow(k, 0.8));
      return { z: THREE.MathUtils.lerp(TUNNEL.z0, TUNNEL.z1, k), g: plateGeo(r, PLATE_R, 0.06) };
    });
    // lens apertures between stages (entrance, funnel exit, quad exit)
    const lenses = [
      { z: 0.1, g: plateGeo(0.32, PLATE_R + 0.2, 0.12) },
      { z: -6.95, g: plateGeo(0.38, PLATE_R + 0.2, 0.12) },
      { z: QUAD.z1 - 0.45, g: plateGeo(0.38, PLATE_R + 0.2, 0.12) },
    ];
    // alumina collars that hold the rods
    const collar = plateGeo(QUAD.r + QUAD.rod * 0.55, QUAD.r + QUAD.rod + 0.7, 0.55);
    const flange = plateGeo(CHAMBER_R - 0.35, CHAMBER_R + 0.05, 0.4);
    // vacuum chamber, open on the camera side
    const chamber = new THREE.CylinderGeometry(CHAMBER_R, CHAMBER_R, 26, 64, 1, true);
    return { plates, lenses, collar, flange, chamber };
  }, []);

  // small hardware, one draw call each: spacer rods + their nuts, collar screws, flange bolts
  const hardware = useMemo(() => {
    const o = new THREE.Object3D();
    const place = (im, list) => {
      list.forEach(([p, r], i) => {
        o.position.set(...p);
        o.rotation.set(...r);
        o.updateMatrix();
        im.setMatrixAt(i, o.matrix);
      });
      return im;
    };
    const spacerA = [Math.PI * 0.72, Math.PI * 1.05, Math.PI * 1.38];
    const spacerR = PLATE_R - 0.32;
    const spacers = place(
      new THREE.InstancedMesh(new THREE.CylinderGeometry(0.09, 0.09, TUNNEL.z0 - TUNNEL.z1 + 1.4, 12), mats.ceramic, spacerA.length),
      spacerA.map((a) => [[Math.cos(a) * spacerR, Math.sin(a) * spacerR, (TUNNEL.z0 + TUNNEL.z1) / 2 - 0.25], [Math.PI / 2, 0, 0]])
    );
    const nutList = [];
    spacerA.forEach((a) => [0.25, -7.15].forEach((z) => nutList.push([[Math.cos(a) * spacerR, Math.sin(a) * spacerR, z], [Math.PI / 2, 0, 0]])));
    const nuts = place(new THREE.InstancedMesh(new THREE.CylinderGeometry(0.17, 0.17, 0.14, 6), mats.steel, nutList.length), nutList);
    const collarZ = [QUAD.z0 + 0.5, (QUAD.z0 + QUAD.z1) / 2, QUAD.z1 + 0.5];
    const screwList = [];
    const rodA = [0, Math.PI / 2, Math.PI, Math.PI * 1.5];
    collarZ.forEach((z) => rodA.forEach((a) => {
      if (!solid(a)) return;
      const rr = QUAD.r + QUAD.rod + 0.72;
      screwList.push([[Math.cos(a) * rr, Math.sin(a) * rr, z], [0, 0, a - Math.PI / 2]]);
    }));
    const screws = place(new THREE.InstancedMesh(new THREE.CylinderGeometry(0.13, 0.13, 0.1, 12), mats.steel, Math.max(1, screwList.length)), screwList);
    const boltList = [];
    [-0.9, -11.5, -23.1].forEach((z) => {
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2;
        if (!solid(a)) continue;
        const rr = CHAMBER_R - 0.17;
        boltList.push([[Math.cos(a) * rr, Math.sin(a) * rr, z + 0.24], [Math.PI / 2, 0, 0]]);
      }
    });
    const bolts = place(new THREE.InstancedMesh(new THREE.CylinderGeometry(0.1, 0.1, 0.1, 6), mats.steel, boltList.length), boltList);
    return { spacers, nuts, screws, bolts };
  }, [mats]);

  const rodLen = QUAD.z0 - QUAD.z1;
  const rodZ = (QUAD.z0 + QUAD.z1) / 2;
  const rodXY = [[QUAD.r, 0], [-QUAD.r, 0], [0, QUAD.r], [0, -QUAD.r]];

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const st = scrollState.t;
    const o = levelOpacityOf(groupRef.current);
    const k = msSlide(st);
    if (slideRef.current) slideRef.current.position.x = -SLIDE_Z * k;
    // ion sprites keep their size relative to the rods as the instrument grows around the camera
    const sc = slideRef.current?.parent?.scale.x ?? 1;
    mats.ion.uniforms.uTime.value = t;
    const arrive = smooth((st - 3.0) / 0.4); // heading down the axis, then the molecule takes over
    mats.ion.uniforms.uOpacity.value = o * (1 - 0.45 * arrive) * (1 - 0.75 * moleculeAt(st)); // and at the molecule's rest, a faint stream behind it
    mats.ion.uniforms.uScale.value = Math.pow(sc, 0.6);
    mats.ion.uniforms.uNear.value = 1.2 * sc;
    // the pale collars drop back behind the molecule, so its grey carbons stand clear of them
    mats.ceramic.color.copy(CERAMIC).multiplyScalar(look.benchRig ? 1 - 0.8 * moleculeAt(st) : 1);
    // the beam core eases off as the molecule arrives in it, so it doesn't run through the atoms
    // (looking straight down the additive beam stacks its glow, so it goes as the camera lines up)
    mats.beam.opacity = 0.22 * o * (1 - smooth((st - 3.02) / 0.28));
  });

  // chamber: back faces only, so from outside the near wall drops away and the far wall stays
  return (
    <group ref={slideRef}>
    <group ref={groupRef} rotation={[0, Math.PI / 2, 0]}>
      <mesh position={[0, 0, -11]} rotation={[Math.PI / 2, 0, 0]} geometry={geo.chamber} material={mats.housing} />
      {[-0.9, -11.5, -23.1].map((z) => (
        <mesh key={z} position={[0, 0, z]} geometry={geo.flange} material={mats.flange} />
      ))}
      <primitive object={hardware.bolts} />
      {/* ion funnel */}
      {geo.plates.map((p, i) => (
        <mesh key={i} position={[0, 0, p.z]} geometry={p.g} material={mats.plate} />
      ))}
      <primitive object={hardware.spacers} />
      <primitive object={hardware.nuts} />
      {geo.lenses.map((l, i) => (
        <mesh key={'l' + i} position={[0, 0, l.z]} geometry={l.g} material={mats.steel} />
      ))}
      {/* quadrupole: four gold rods held in alumina collars */}
      {rodXY.map(([x, y], i) => (
        <mesh key={i} position={[x, y, rodZ]} rotation={[Math.PI / 2, 0, 0]} material={mats.gold}>
          <cylinderGeometry args={[QUAD.rod, QUAD.rod, rodLen, 48]} />
        </mesh>
      ))}
      {[QUAD.z0 + 0.5, rodZ, QUAD.z1 + 0.5].map((z) => (
        <mesh key={z} position={[0, 0, z]} geometry={geo.collar} material={mats.ceramic} />
      ))}
      <primitive object={hardware.screws} />
      {/* the focused beam down the quad axis, a soft core under the ions */}
      <mesh position={[0, 0, rodZ]} rotation={[Math.PI / 2, 0, 0]} material={mats.beam} renderOrder={3}>
        <cylinderGeometry args={[0.07, 0.07, rodLen, 12, 1, true]} />
      </mesh>
      <mesh position={[0, 0, rodZ]} rotation={[Math.PI / 2, 0, 0]} material={mats.beam} renderOrder={3}>
        <cylinderGeometry args={[0.22, 0.22, rodLen, 16, 1, true]} />
      </mesh>
      <points geometry={ionGeo} material={mats.ion} frustumCulled={false} />
    </group>
    </group>
  );
}

// The beam's light on the rods and plates, at stage level so the light count never changes.
// A green point light on the quad axis and a faint warm one at the funnel; they follow the
// level's scale (local z -> world -x, from the group's quarter turn) and fade with it.
export function MassSpecRig({ lite, gate }) {
  const beam = useRef();
  const warm = useRef();
  useFrame(() => {
    const st = scrollState.t;
    const { d } = cameraAt(st);
    const s = Math.pow(10, levelLog(-2, d, MS_ZOOM.rate));
    const o = levelOpacity(-2, d, MS_ZOOM) * gate(st);
    const dx = -SLIDE_Z * msSlide(st); // follow the slide into the molecule
    const calm = msAt(st); // less green flood and more warm light at rest, so gold reads as gold
    const arrive = smooth((st - 2.98) / 0.35); // heading down the axis: the beam light would flood the rods
    if (beam.current) {
      beam.current.position.set((-14 + dx) * s, 0, 0);
      beam.current.distance = 16 * s;
      beam.current.intensity = 22 * o * s * s * (1 - 0.9 * arrive) * (1 - 0.65 * calm);
    }
    if (warm.current) {
      warm.current.position.set((-3 + dx) * s, 4 * s, 2 * s);
      warm.current.distance = 14 * s;
      warm.current.intensity = 10 * o * s * s * (1 - 0.6 * arrive) * (1 + 1.5 * calm);
    }
  });
  return (
    <>
      <pointLight ref={beam} color="#b6ff3b" decay={2} intensity={0} />
      {!lite && <pointLight ref={warm} color="#ffcf8a" decay={2} intensity={0} />}
    </>
  );
}
