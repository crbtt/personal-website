import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { levelOpacityOf } from '../levelOpacity.js';
import { scrollState, doorAt } from '../store.js';

// The door beat's outside, in the door's own frame (origin on the floor at the doorway's centre,
// +z into the room). Four parts, all scaled by amber() (0 → 1 as the run reaches the door):
//   Outside: a valley at dusk seen through the doorway, with the lab's trace running on into it.
//   Trace:   the line on the lab floor that leads there.
//   Shaft:   the volume of light the doorway casts onto the floor (its sides and top as open
//            sheets), fading with distance from the door and softer where seen face-on.
//   Motes:   slow dust drifting inside the shaft.
// The floor spill and the warm point light stay in Door (LabModel.jsx).

const W = 1.1; // opening width
const H = 2.18; // opening height
const DIR = new THREE.Vector3(0.12, -0.92, 1).normalize(); // sunlight direction, into the room and down
const MOTES = 70;

// The place outside, drawn in one shader on a sheet that fills the opening. Each pixel follows the
// camera's ray through the doorway (door frame, metres), so the view has real parallax as the camera
// moves: a dark field with the lab's trace running out across it to five lamps, three ridges, a low sun.
const outsideVert = /* glsl */ `
  varying vec3 vP;
  varying vec3 vCam;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vP = position;
    vCam = (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
const outsideFrag = /* glsl */ `
  uniform float uAmber;
  uniform float uLevel;
  uniform float uTime;
  varying vec3 vP;
  varying vec3 vCam;
  varying vec2 vUv;

  float ridge(float x, float s) {
    return sin(x * 0.45 + s) * 0.55 + sin(x * 1.1 + s * 2.3) * 0.22 + sin(x * 2.7 + s * 4.1) * 0.07;
  }
  // distance to a segment, and how far along it (0..1)
  vec2 seg(vec2 p, vec2 a, vec2 b) {
    vec2 d = b - a;
    float h = clamp(dot(p - a, d) / dot(d, d), 0.0, 1.0);
    return vec2(length(p - a - d * h), h);
  }
  // one run of the trace: a crisp line, a soft glow, and a pulse travelling outward
  float run(vec2 p, vec2 a, vec2 b, float phase) {
    vec2 s = seg(p, a, b);
    float aa = fwidth(s.x) + 1e-4;
    float line = 1.0 - smoothstep(0.018, 0.018 + aa * 1.2, s.x);
    float pulse = exp(-pow((s.y - fract(uTime * 0.16 + phase) * 1.3 + 0.15) * 7.0, 2.0));
    return line * (0.55 + 1.6 * pulse) + exp(-s.x * 12.0) * (0.07 + 0.22 * pulse);
  }

  void main() {
    vec3 ro = vCam;
    vec3 rd = vP - vCam;
    rd /= max(1e-4, -rd.z); // one unit of t is one metre away from the room
    float t0 = ro.z;        // the threshold

    // sky: ember at the horizon, rose, then a cool dusk above
    vec2 sk = (ro + rd * (t0 + 44.0)).xy;
    float el = clamp((sk.y - 1.5) / 7.5, 0.0, 1.0);
    vec3 col = mix(vec3(1.25, 0.52, 0.16), vec3(0.62, 0.24, 0.17), smoothstep(0.0, 0.42, el));
    col = mix(col, vec3(0.10, 0.15, 0.24), smoothstep(0.3, 1.0, el));
    // thin cloud bars, lit from below
    float cl = sin(sk.y * 3.1 + sin(sk.x * 0.55) * 0.9) * sin(sk.y * 1.3 + sk.x * 0.22 + 1.0);
    col += vec3(0.5, 0.17, 0.08) * smoothstep(0.35, 0.95, cl) * (1.0 - el) * 0.8;
    float sd = length(sk - vec2(10.2, 3.5));
    col += vec3(1.0, 0.45, 0.14) * exp(-sd * 0.55) * 0.9;
    col = mix(col, vec3(2.6, 1.9, 1.05), 1.0 - smoothstep(0.74, 0.8, sd));

    // three ridges, darker and cooler as they come nearer
    float x = (ro + rd * (t0 + 44.0)).x;
    float y = (ro + rd * (t0 + 44.0)).y;
    col = mix(col, vec3(0.50, 0.19, 0.12), 1.0 - smoothstep(-0.03, 0.03, y - 2.75 - ridge(x, 0.6)));
    x = (ro + rd * (t0 + 31.0)).x;
    y = (ro + rd * (t0 + 31.0)).y;
    col = mix(col, vec3(0.19, 0.085, 0.075), 1.0 - smoothstep(-0.02, 0.02, y - 1.75 - ridge(x * 1.2, 2.4) * 0.8));
    x = (ro + rd * (t0 + 21.0)).x;
    y = (ro + rd * (t0 + 21.0)).y;
    col = mix(col, vec3(0.045, 0.034, 0.036), 1.0 - smoothstep(-0.015, 0.015, y - 0.95 - ridge(x * 1.5, 5.1) * 0.5));

    // the field, catching the last light far out
    float tg = rd.y < -1e-4 ? ro.y / -rd.y : 1e4;
    float D = tg - t0;
    if (D < 21.0) {
      vec2 g = vec2(ro.x + rd.x * tg, D);
      vec3 field = mix(vec3(0.055, 0.04, 0.03), vec3(0.26, 0.11, 0.05), smoothstep(1.0, 21.0, D));
      field *= 0.88 + 0.12 * sin(g.x * 3.0 + sin(D * 0.7) * 1.5);
      field += vec3(0.5, 0.2, 0.07) * exp(-abs(g.x - 0.232 * D) * 1.6) * smoothstep(4.0, 21.0, D) * 0.5; // the sun's path
      float tr = run(g, vec2(0.0, -0.3), vec2(0.0, 1.6), 0.0)
        + run(g, vec2(0.0, 1.6), vec2(4.0, 19.0), 0.2)
        + run(g, vec2(0.0, 1.6), vec2(0.35, 4.2), 0.55)
        + run(g, vec2(0.62, 4.3), vec2(2.1, 6.5), 0.4)
        + run(g, vec2(1.24, 7.0), vec2(1.5, 10.5), 0.75)
        + run(g, vec2(2.16, 11.0), vec2(3.8, 14.0), 0.9);
      field += mix(vec3(0.75, 0.95, 0.12), vec3(1.45, 0.58, 0.1), smoothstep(0.0, 3.5, D)) * tr;
      col = field;
    }

    // the lamps the trace runs to: a post, a small bright head, a halo
    for (int i = 0; i < 5; i++) {
      vec3 n = i == 0 ? vec3(0.35, 0.62, 4.2) : i == 1 ? vec3(2.1, 0.62, 6.5) : i == 2 ? vec3(1.5, 0.66, 10.5) : i == 3 ? vec3(3.8, 0.7, 14.0) : vec3(4.0, 0.75, 19.0);
      vec2 q = (ro + rd * (t0 + n.z)).xy - n.xy;
      float px = fwidth(q.x) + 1e-4;
      float post = (1.0 - smoothstep(0.012, 0.012 + px, abs(q.x))) * step(q.y, 0.0) * step(-n.y, q.y);
      col = mix(col, vec3(0.02, 0.015, 0.012), post * 0.9);
      float r = length(q);
      float b = 0.9 + 0.1 * sin(uTime * 1.3 + float(i) * 2.1);
      col += vec3(1.7, 1.05, 0.42) * b * ((1.0 - smoothstep(0.06, 0.06 + px * 1.5, r)) * 2.0 + exp(-r * 5.5) * 0.42);
    }

    // from across the room it's only a warm, dim opening; the view comes up with the door beat
    vec3 far = mix(vec3(0.10, 0.04, 0.02), vec3(0.42, 0.24, 0.10), smoothstep(0.35, 0.95, vUv.y)) * 0.6;
    gl_FragColor = vec4(mix(far, col, smoothstep(0.0, 0.6, uAmber)) * uLevel, 1.0);
    #include <colorspace_fragment>
  }
`;

// The trace on the lab floor, from the server's run to the threshold: green in the room, amber by the
// door, with pulses heading out. It picks up outside (outsideFrag).
const TRACE_LEN = 4.55; // door (z = 0) to the LIMS trace (lab z = 1.05)
const traceFrag = /* glsl */ `
  uniform float uOpacity;
  uniform float uTime;
  uniform float uSettle;
  varying vec2 vUv;
  void main() {
    float across = abs(vUv.x - 0.5) * 2.0; // the sheet is wider than the line, for its glow
    float out1 = vUv.y; // 0 at the server's run, 1 at the threshold
    float pulse = exp(-pow((fract(out1 * 1.5 - uTime * 0.3) - 0.8) * 9.0, 2.0));
    float line = 1.0 - smoothstep(0.13, 0.17, across);
    float a = (line * (0.75 + 0.9 * pulse) + pow(1.0 - across, 3.0) * (0.12 + 0.2 * pulse)) * uOpacity;
    a *= mix(1.0, smoothstep(0.3, 0.72, out1), uSettle); // at rest the near end fades, clear of the scroll cue
    vec3 c = mix(vec3(0.42, 0.95, 0.05), vec3(1.0, 0.45, 0.07), smoothstep(0.35, 0.95, out1));
    gl_FragColor = vec4(c * a, a);
  }
`;
const plainVert = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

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
    const m = new THREE.ShaderMaterial({
      vertexShader: outsideVert,
      fragmentShader: outsideFrag,
      uniforms: { uAmber: { value: 0 }, uLevel: { value: 1 }, uTime: { value: 0 } },
    });
    m.userData.dynamic = true;
    return m;
  }, []);
  const trace = useMemo(() => {
    const m = new THREE.ShaderMaterial({
      vertexShader: plainVert,
      fragmentShader: traceFrag,
      uniforms: { uOpacity: { value: 0 }, uTime: { value: 0 }, uSettle: { value: 0 } },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    m.userData.dynamic = true;
    return m;
  }, []);
  const sheet = useMemo(() => new THREE.PlaneGeometry(1.2, 2.3).translate(0, 1.12, -0.17), []); // just behind the wall; door frame, which the shader reads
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
  useEffect(() => () => { outside.dispose(); trace.dispose(); sheet.dispose(); shaftGeo.dispose(); shaft.dispose(); moteGeo.dispose(); motes.dispose(); }, [outside, trace, sheet, shaftGeo, shaft, moteGeo, motes]);

  const shaftRef = useRef();
  const motesRef = useRef();
  const traceRef = useRef();
  const _s = useMemo(() => new THREE.Vector3(), []);
  useFrame(({ clock }) => {
    const a = amber();
    const lvl = levelOpacityOf(ref.current);
    outside.uniforms.uAmber.value = a;
    outside.uniforms.uLevel.value = lvl;
    outside.uniforms.uTime.value = trace.uniforms.uTime.value = clock.elapsedTime;
    trace.uniforms.uOpacity.value = a * lvl;
    trace.uniforms.uSettle.value = doorAt(scrollState.t);
    shaft.uniforms.uOpacity.value = 0.32 * a * lvl;
    motes.uniforms.uOpacity.value = 0.9 * a * lvl;
    motes.uniforms.uTime.value = clock.elapsedTime;
    ref.current.getWorldScale(_s);
    motes.uniforms.uScale.value = _s.x;
    shaftRef.current.visible = motesRef.current.visible = traceRef.current.visible = a * lvl > 0.01;
  });

  return (
    <group ref={ref}>
      <mesh geometry={sheet} material={outside} />
      <mesh ref={traceRef} position={[0, 0.012, TRACE_LEN / 2]} rotation={[-Math.PI / 2, 0, 0]} material={trace} renderOrder={4} visible={false}>
        <planeGeometry args={[0.26, TRACE_LEN]} />
      </mesh>
      <mesh ref={shaftRef} geometry={shaftGeo} material={shaft} renderOrder={5} visible={false} />
      <points ref={motesRef} geometry={moteGeo} material={motes} renderOrder={6} visible={false} />
    </group>
  );
}
