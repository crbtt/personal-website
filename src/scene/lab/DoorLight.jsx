import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { levelOpacityOf } from '../levelOpacity.js';

// The door beat's outside, in the door's own frame (origin on the floor at the doorway's centre,
// +z into the room). Three parts, all scaled by amber() (0 → 1 as the run reaches the door):
//   Outside: an evening gradient seen through the doorway, brightest at the top and drawn above 1
//            so bloom gives the opening a glowing edge.
//   Shaft:   the volume of light the doorway casts onto the floor (its sides and top as open
//            sheets), fading with distance from the door and softer where seen face-on.
//   Motes:   slow dust drifting inside the shaft.
// The floor spill and the warm point light stay in Door (LabModel.jsx).

const W = 1.1; // opening width
const H = 2.18; // opening height
const DIR = new THREE.Vector3(0.12, -0.92, 1).normalize(); // sunlight direction, into the room and down
const MOTES = 70;

function outsideTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 256;
  const g = c.getContext('2d');
  // evening sky over a lit corridor: warm and bright at the top, dusky amber at the horizon, a darker floor
  const sky = g.createLinearGradient(0, 0, 0, 256);
  sky.addColorStop(0, '#fff1d6');
  sky.addColorStop(0.28, '#ffcf87');
  sky.addColorStop(0.55, '#f29a45');
  sky.addColorStop(0.62, '#b8622a');
  sky.addColorStop(1, '#3a2114');
  g.fillStyle = sky;
  g.fillRect(0, 0, 128, 256);
  // corridor walls converging on a vanishing point, and a far window
  g.fillStyle = 'rgba(40, 20, 10, 0.35)';
  g.beginPath();
  g.moveTo(0, 40);
  g.lineTo(44, 132);
  g.lineTo(44, 168);
  g.lineTo(0, 256);
  g.closePath();
  g.fill();
  g.beginPath();
  g.moveTo(128, 40);
  g.lineTo(84, 132);
  g.lineTo(84, 168);
  g.lineTo(128, 256);
  g.closePath();
  g.fill();
  g.fillStyle = 'rgba(255, 244, 220, 0.9)';
  g.fillRect(54, 128, 20, 30);
  // blur it all: it's out of focus beyond the threshold
  const out = document.createElement('canvas');
  out.width = 128;
  out.height = 256;
  const o = out.getContext('2d');
  o.filter = 'blur(6px)';
  o.drawImage(c, 0, 0);
  const tex = new THREE.CanvasTexture(out);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Shaft sheets: the left, right and top edges of the doorway swept along DIR to the floor.
function shaftGeometry() {
  const reach = (y) => y / -DIR.y; // distance along DIR from height y to the floor
  const at = (x, y, s) => [x + DIR.x * s, y + DIR.y * s, DIR.z * s];
  const pos = [];
  const uv = [];
  const quad = (a, b, c, d) => {
    // a,b at the door (v = 0), c,d at the floor (v = 1); u runs across the sheet
    pos.push(...a, ...b, ...c, ...a, ...c, ...d);
    uv.push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1);
  };
  const xl = -W / 2, xr = W / 2;
  // sides: triangles, since the foot of each door edge is already on the floor (a quad there would
  // be degenerate, and its NaN normal turns the whole frame black through bloom)
  for (const x of [xl, xr]) {
    pos.push(x, 0.001, 0, x, H, 0, ...at(x, H, reach(H)));
    uv.push(0.5, 0, 0.5, 0, 0.5, 1); // both door corners v = 0, the swept corner v = 1
  }
  // top: the lintel swept down
  quad([xl, H, 0], [xr, H, 0], at(xr, H, reach(H)), at(xl, H, reach(H)));
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}

const shaftVert = /* glsl */ `
  varying vec2 vUv;
  varying float vFacing;
  void main() {
    vUv = uv;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vec3 n = mat3(modelMatrix) * normal;
    vFacing = abs(dot(n, cameraPosition - wp.xyz)) / max(1e-5, length(n) * length(cameraPosition - wp.xyz));
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;
const shaftFrag = /* glsl */ `
  uniform vec3 uColor;
  uniform float uOpacity;
  varying vec2 vUv;
  varying float vFacing;
  void main() {
    // brightest at the door, gone by the floor; soft along the sheet's edges; a sheet seen face-on
    // is thin air, seen edge-on it's a long path through the light
    float along = pow(clamp(1.0 - vUv.y, 0.0, 1.0), 1.6); // clamped: pow of a hair below 0 is NaN, and bloom spreads NaN over the frame
    float edge = smoothstep(0.0, 0.18, vUv.x) * (1.0 - smoothstep(0.82, 1.0, vUv.x)); // (smoothstep with edge0 > edge1 is undefined in GLSL)
    float thick = mix(1.0, 0.35, vFacing);
    float a = along * edge * thick * uOpacity;
    if (a < 0.002) discard;
    gl_FragColor = vec4(uColor * a, a);
  }
`;

const moteVert = /* glsl */ `
  uniform float uTime;
  uniform float uScale;
  attribute vec4 aSeed; // xyz: start in the shaft (door frame), w: phase
  varying float vA;
  void main() {
    vec3 p = aSeed.xyz;
    float ph = aSeed.w * 6.2831;
    // slow Brownian-ish drift, a little settling
    p += vec3(sin(uTime * 0.21 + ph) * 0.05, sin(uTime * 0.13 + ph * 1.7) * 0.06 - 0.02 * sin(uTime * 0.05 + ph), cos(uTime * 0.17 + ph) * 0.05);
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = 0.022 * uScale * projectionMatrix[1][1] * 450.0 / -mv.z;
    // twinkle as they turn through the light, fainter far from the door
    vA = (0.55 + 0.45 * sin(uTime * 0.7 + ph * 3.0)) * (1.0 - smoothstep(0.4, 2.6, p.z));
  }
`;
const moteFrag = /* glsl */ `
  uniform vec3 uColor;
  uniform float uOpacity;
  varying float vA;
  void main() {
    float r = length(gl_PointCoord - 0.5) * 2.0;
    float a = (1.0 - smoothstep(0.0, 1.0, r)) * vA * uOpacity;
    if (a < 0.003) discard;
    gl_FragColor = vec4(uColor * a, a);
  }
`;

export default function DoorLight({ amber }) {
  const ref = useRef();
  const outside = useMemo(() => {
    const m = new THREE.MeshBasicMaterial({ map: outsideTexture(), toneMapped: true });
    m.userData.dynamic = true;
    m.userData.lookDone = true; // LookApplier: not a colour role
    return m;
  }, []);
  const shaftGeo = useMemo(shaftGeometry, []);
  const shaft = useMemo(() => {
    const m = new THREE.ShaderMaterial({
      vertexShader: shaftVert,
      fragmentShader: shaftFrag,
      uniforms: { uColor: { value: new THREE.Color('#ffc477') }, uOpacity: { value: 0 } },
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    });
    m.userData.dynamic = true;
    return m;
  }, []);
  const moteGeo = useMemo(() => {
    const seeds = [];
    for (let i = 0; i < MOTES; i++) {
      // a point in the shaft: somewhere in the doorway, carried some way along the light
      const x = (Math.random() - 0.5) * W * 0.9;
      const y = 0.15 + Math.random() * (H - 0.25);
      const s = Math.random() * (y / -DIR.y) * 0.85;
      seeds.push(x + DIR.x * s, y + DIR.y * s, DIR.z * s, Math.random());
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(MOTES * 3), 3));
    g.setAttribute('aSeed', new THREE.Float32BufferAttribute(seeds, 4));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, 1.2), 3);
    return g;
  }, []);
  const motes = useMemo(() => {
    const m = new THREE.ShaderMaterial({
      vertexShader: moteVert,
      fragmentShader: moteFrag,
      uniforms: { uColor: { value: new THREE.Color('#ffe2b0') }, uOpacity: { value: 0 }, uTime: { value: 0 }, uScale: { value: 1 } },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    m.userData.dynamic = true;
    return m;
  }, []);
  useEffect(() => () => { outside.map.dispose(); outside.dispose(); shaftGeo.dispose(); shaft.dispose(); moteGeo.dispose(); motes.dispose(); }, [outside, shaftGeo, shaft, moteGeo, motes]);

  const shaftRef = useRef();
  const motesRef = useRef();
  const _s = useMemo(() => new THREE.Vector3(), []);
  useFrame(({ clock }) => {
    const a = amber();
    const lvl = levelOpacityOf(ref.current);
    // the opening: dim and cool-ish while it's just a door in the room, glowing at the door beat
    outside.color.setScalar((0.25 + 1.75 * a) * lvl);
    shaft.uniforms.uOpacity.value = 0.32 * a * lvl;
    motes.uniforms.uOpacity.value = 0.9 * a * lvl;
    motes.uniforms.uTime.value = clock.elapsedTime;
    ref.current.getWorldScale(_s);
    motes.uniforms.uScale.value = _s.x;
    shaftRef.current.visible = motesRef.current.visible = a * lvl > 0.01;
  });

  return (
    <group ref={ref}>
      <mesh position={[0, 1.1, -0.4]} material={outside}>
        <planeGeometry args={[1.6, 2.6]} />
      </mesh>
      <mesh ref={shaftRef} geometry={shaftGeo} material={shaft} renderOrder={5} visible={false} />
      <points ref={motesRef} geometry={moteGeo} material={motes} renderOrder={6} visible={false} />
    </group>
  );
}
