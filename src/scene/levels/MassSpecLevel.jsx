import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { levelOpacityOf } from '../levelOpacity.js';

// Inside the QTOF (modelled loosely on a high-resolution QTOF's front end): ions enter through an
// ion tunnel of stacked rings that narrows them into a beam, then fly down four gold quadrupole rods.
// Built along -z from the inlet at the origin; the group is turned so the path runs along -x,
// straight away from the camera after it turns to face the instrument.
// A first pass: the look of this beat gets refined later.

const TUNNEL = { z0: -0.4, z1: -6.5, r0: 2.4, r1: 0.95, rings: 22 };
const QUAD = { z0: -7.4, z1: -22, r: 1.35, rod: 0.5 };

const ionVertex = /* glsl */ `
  uniform float uTime;
  uniform float uSize;
  attribute vec3 aSeed;
  varying float vHue;
  varying float vFade;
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
    vHue = fract(aSeed.x * 0.5 + uTime * 0.03 + z * 0.02);
    vFade = smoothstep(0.0, 1.2, s) * (1.0 - smoothstep(L - 3.0, L, s));
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_PointSize = uSize * (0.5 + aSeed.x) / -mv.z;
    gl_Position = projectionMatrix * mv;
  }
`;
const ionFragment = /* glsl */ `
  uniform float uOpacity;
  varying float vHue;
  varying float vFade;
  vec3 hue(float h) { return clamp(abs(mod(h * 6.0 + vec3(0.0, 4.0, 2.0), 6.0) - 3.0) - 1.0, 0.0, 1.0); }
  void main() {
    float d = length(gl_PointCoord - 0.5);
    if (d > 0.5) discard;
    float a = smoothstep(0.5, 0.0, d);
    vec3 col = mix(vec3(0.71, 1.0, 0.23), hue(vHue), 0.35);
    gl_FragColor = vec4(col, a * uOpacity * vFade);
  }
`;

export default function MassSpecLevel({ lite }) {
  const groupRef = useRef();
  const count = lite ? 600 : 1600;

  const mats = useMemo(() => {
    const gold = new THREE.MeshStandardMaterial({ color: '#d9ad55', metalness: 1, roughness: 0.26 });
    const steel = new THREE.MeshStandardMaterial({ color: '#b7c1c4', metalness: 0.9, roughness: 0.3 });
    const ceramic = new THREE.MeshStandardMaterial({ color: '#eef2ee', roughness: 0.6 });
    const housing = new THREE.MeshStandardMaterial({ color: '#141f22', roughness: 0.7, side: THREE.BackSide });
    const ion = new THREE.ShaderMaterial({
      vertexShader: ionVertex,
      fragmentShader: ionFragment,
      uniforms: { uTime: { value: 0 }, uOpacity: { value: 1 }, uSize: { value: 120 } },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    ion.userData.dynamic = true;
    return { gold, steel, ceramic, housing, ion };
  }, []);

  const ionGeo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const seeds = new Float32Array(count * 3);
    for (let i = 0; i < seeds.length; i++) seeds[i] = Math.random();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
    g.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 3));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, -11), 14);
    return g;
  }, [count]);

  const rings = useMemo(
    () =>
      Array.from({ length: TUNNEL.rings }, (_, i) => {
        const k = i / (TUNNEL.rings - 1);
        return { z: THREE.MathUtils.lerp(TUNNEL.z0, TUNNEL.z1, k), r: THREE.MathUtils.lerp(TUNNEL.r0, TUNNEL.r1, Math.pow(k, 0.8)) };
      }),
    []
  );
  const rodLen = QUAD.z0 - QUAD.z1;
  const rodZ = (QUAD.z0 + QUAD.z1) / 2;
  const rodXY = [[QUAD.r, 0], [-QUAD.r, 0], [0, QUAD.r], [0, -QUAD.r]];

  useFrame(({ clock }) => {
    mats.ion.uniforms.uTime.value = clock.elapsedTime;
    mats.ion.uniforms.uOpacity.value = levelOpacityOf(groupRef.current);
  });

  return (
    <group ref={groupRef} rotation={[0, Math.PI / 2, 0]}>
      {/* dark vacuum housing around the ion path */}
      <mesh position={[0, 0, -11]} rotation={[Math.PI / 2, 0, 0]} material={mats.housing}>
        <cylinderGeometry args={[5.5, 5.5, 26, 40, 1, true]} />
      </mesh>
      {/* ion tunnel: stacked rings narrowing toward the quadrupole */}
      {rings.map((r, i) => (
        <mesh key={i} position={[0, 0, r.z]} material={mats.steel}>
          <torusGeometry args={[r.r, 0.07, 10, 48]} />
        </mesh>
      ))}
      {/* quadrupole: four gold rods held by ceramic mounts */}
      {rodXY.map(([x, y], i) => (
        <mesh key={i} position={[x, y, rodZ]} rotation={[Math.PI / 2, 0, 0]} material={mats.gold}>
          <cylinderGeometry args={[QUAD.rod, QUAD.rod, rodLen, 32]} />
        </mesh>
      ))}
      {[QUAD.z0 + 0.6, rodZ, QUAD.z1 - 0.6].map((z) => (
        <mesh key={z} position={[0, 0, z]} material={mats.ceramic}>
          <torusGeometry args={[QUAD.r + QUAD.rod + 0.25, 0.22, 12, 48]} />
        </mesh>
      ))}
      <points geometry={ionGeo} material={mats.ion} frustumCulled={false} />
    </group>
  );
}
