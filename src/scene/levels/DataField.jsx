import { useMemo, useRef, useEffect } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { C } from '../palette.js';
import { scrollState, smooth, dataAt } from '../store.js';
import { levelOpacityOf } from '../levelOpacity.js';
import { cameraAt } from '../keyframes.js';
import { pullbackAt } from '../pullback.js';
import { stations } from '../lab/layout.js';

// The data beat: the molecule's atoms break into shells of binary digits, which spill out into a
// flattened vortex of byte-strings that all spiral into one bright core ("every instrument writes
// to one place"). Leaving the beat, the vortex collapses into the core, and the core (DataBeacon,
// from t = 5) rides the pull-back to the lab, where it lands on the LIMS server (pullback.js).
// Far out the digits are a mess: cool, scattered and tumbled. They straighten, fall into line and turn
// signal green on the way in (vMess).
// Everything is driven on the GPU from per-instance attributes plus three uniforms (time, scroll,
// opacity), so the CPU cost per frame is a few uniform writes.

// Glyph atlas: "0" | "1", white on transparent, in the site's mono face.
function makeAtlas() {
  const cv = document.createElement('canvas');
  cv.width = 256;
  cv.height = 128;
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const draw = () => {
    const g = cv.getContext('2d');
    g.clearRect(0, 0, 256, 128);
    g.fillStyle = '#fff';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = '500 112px "IBM Plex Mono", ui-monospace, monospace';
    g.fillText('0', 64, 68);
    g.fillText('1', 192, 68);
    tex.needsUpdate = true;
  };
  draw();
  // redraw once the web font is in, so the digits match the UI type
  document.fonts?.load('500 112px "IBM Plex Mono"').then(draw).catch(() => {});
  return tex;
}

// Stream names: the instruments that write to the LIMS, as on the status tags. Each rides the head
// of one stream (the first streams are laid out for it) and fades as it nears the core.
const NAMED = ['qtof', 'lcms', 'liquidHandler', 'intake', 'qc', 'lcms2'].map((k) => stations[k].label);
function makeLabel(text) {
  const cv = document.createElement('canvas');
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const font = '500 44px "IBM Plex Mono", ui-monospace, monospace';
  const draw = () => {
    const g = cv.getContext('2d');
    g.font = font;
    const w = Math.ceil(g.measureText(text.toUpperCase()).width + 40);
    cv.width = w;
    cv.height = 72;
    g.font = font;
    g.textBaseline = 'middle';
    g.fillStyle = 'rgba(4, 8, 7, 0.72)';
    g.fillRect(0, 6, w, 60);
    g.fillStyle = C.signal;
    g.fillText(text.toUpperCase(), 20, 38);
    tex.userData.aspect = w / 72;
    tex.needsUpdate = true;
  };
  draw();
  document.fonts?.load(font).then(draw).catch(() => {});
  return tex;
}

function makeGlow() {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 128;
  const g = cv.getContext('2d');
  const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grd.addColorStop(0, 'rgba(255,255,255,1)');
  grd.addColorStop(0.12, 'rgba(255,255,255,0.85)');
  grd.addColorStop(0.35, 'rgba(255,255,255,0.22)');
  grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const vert = /* glsl */ `
  uniform float uTime;
  uniform float uT;
  attribute vec4 aStream;   // xyz: unit direction the stream starts from, w: start radius
  attribute vec4 aDigit;    // x: slot along the stream (0 = head), y: stream length, z: seed, w: stream speed
  attribute vec3 aAnchor;   // where this digit sits on the molecule before it streams out
  varying vec2 vUv;
  varying float vAlpha;
  varying float vBit;
  varying float vHot;
  varying float vMess;

  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  vec3 rotY(vec3 v, float a) { float c = cos(a), s = sin(a); return vec3(c * v.x + s * v.z, v.y, -s * v.x + c * v.z); }

  void main() {
    float slot = aDigit.x, len = aDigit.y, seed = aDigit.z, speed = aDigit.w;

    // --- the stream: a byte-string spiralling in to the core along a flattened disc
    float phase = uTime * speed + seed * 7.0 - slot * 0.034;
    float u = fract(phase);                       // 0 = far end, 1 = at the core
    float r = aStream.w * pow(1.0 - u, 1.35);
    vec3 dir = rotY(aStream.xyz, (2.4 + seed) * u);
    // leaving the beat, the whole vortex is drawn into the core
    float collapse = smoothstep(5.02, 5.45, uT);
    vec3 streamPos = dir * r * (1.0 - 0.92 * collapse);

    // --- the hand-off from the molecule: each digit starts on its atom, then joins its stream
    float d = seed * 0.16;
    float appear = smoothstep(4.46 + d, 4.62 + d, uT);
    float join = smoothstep(4.66 + d, 5.0 + d * 0.5, uT);
    float jw = join * join * (3.0 - 2.0 * join);
    // disorder: 1 far out, 0 well before the core; only once the digit has joined its stream
    vMess = smoothstep(1.6, 5.2, r) * jw;
    vec3 rnd = vec3(hash(vec2(seed * 57.0 + slot, 1.0)), hash(vec2(seed * 57.0 + slot, 2.0)), hash(vec2(seed * 57.0 + slot, 5.0))) - 0.5;
    vec3 center = mix(aAnchor, streamPos + rnd * vec3(0.7, 0.9, 0.7) * vMess, jw);
    // a little arc as it leaves the atom, so the spill reads as motion, not a cross-fade
    center.y += sin(jw * 3.14159) * (0.6 + seed * 0.8);

    // --- look: head of each string bright, tail fading; fade in at the far end, out at the core
    float tail = 1.0 - slot / len;
    float ends = smoothstep(0.0, 0.08, u) * (1.0 - smoothstep(0.82, 0.97, u));
    float onStream = mix(1.0, ends, jw);
    vAlpha = appear * onStream * mix(0.22, 1.0, tail * tail) * (1.0 - smoothstep(5.3, 5.6, uT));
    vHot = (slot < 0.5 ? 1.0 : 0.0) * jw + smoothstep(0.75, 1.0, u) * jw * 0.6;

    // the bit: fixed per packet (a new value each time the string loops), with a few live flips
    float cycle = floor(phase);
    float b = hash(vec2(seed * 91.0 + slot, cycle));
    float flicker = step(0.86, hash(vec2(seed * 13.0 + slot, 3.0))) * step(0.5, hash(vec2(slot + seed, floor(uTime * 4.0 + seed * 9.0))));
    vBit = step(0.5, abs(b - flicker));

    // --- billboard in view space; size shrinks into the core, scales with the level
    float lvlScale = length(modelMatrix[0].xyz);
    float size = mix(0.26, 0.2 + 0.1 * tail, jw) * mix(1.0, 0.35 + 0.65 * smoothstep(0.0, 1.6, r), jw);
    vec4 mv = modelViewMatrix * vec4(center, 1.0);
    // digits that drift right up to the lens would fill the frame: fade them before they get there
    vAlpha *= smoothstep(3.0, 6.5, -mv.z);
    // the far side of the vortex sits back, so the disc reads in depth
    vAlpha *= 1.0 - 0.6 * smoothstep(15.0, 27.0, -mv.z) * jw;
    float ang = rnd.x * 2.6 * vMess;
    vec2 q = position.xy * vec2(0.62, 1.0);
    mv.xy += vec2(cos(ang) * q.x - sin(ang) * q.y, sin(ang) * q.x + cos(ang) * q.y) * size * lvlScale;
    gl_Position = projectionMatrix * mv;
    vUv = uv;
  }
`;

const frag = /* glsl */ `
  uniform sampler2D uAtlas;
  uniform float uOpacity;
  uniform vec3 uColor;
  varying vec2 vUv;
  varying float vAlpha;
  varying float vBit;
  varying float vHot;
  varying float vMess;
  void main() {
    vec2 uv = vec2((vUv.x + vBit) * 0.5, vUv.y);
    float g = texture2D(uAtlas, uv).a;
    float a = g * vAlpha * uOpacity;
    if (a < 0.003) discard;
    // signal green, heads and digits nearing the core run hotter (and only they reach bloom)
    vec3 tint = mix(uColor, vec3(0.16, 0.64, 0.70), vMess * 0.85);
    vec3 col = tint * mix(0.62, 1.0, vHot) + vec3(0.55, 0.6, 0.45) * vHot * 0.5 * (1.0 - 0.7 * vMess);
    gl_FragColor = vec4(col * (0.9 + 1.3 * vHot), a);
  }
`;

// Size (in the data level's units) and opacity of the core and its halo at beat position t. It
// swells as the vortex collapses into it.
const look = { core: { size: 1, opacity: 0 }, halo: { size: 1, opacity: 0 } };
function coreLook(t, time) {
  const on = smooth((t - 4.7) / 0.3);
  const swell = smooth((t - 5.05) / 0.35);
  const pulse = 1 + 0.06 * Math.sin(time * 2.2);
  look.core.size = (0.85 + 0.5 * swell) * pulse;
  look.core.opacity = on;
  look.halo.size = (3.0 + 1.4 * swell) * (2 - pulse);
  look.halo.opacity = on * (0.28 + 0.2 * swell) * (1 - 0.5 * dataAt(t)); // at rest, a light around the core, not a disc
  return look;
}

const _p = new THREE.Vector3();
const sstep = (a, b, x) => {
  const k = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return k * k * (3 - 2 * k);
};
// A stream head's position and how readable its label is: the vertex shader's maths for slot 0.
function headAt(st, time, t, out) {
  const u = (((time * st.speed + st.seed * 7) % 1) + 1) % 1;
  const r = st.R * Math.pow(1 - u, 1.35);
  const a = (2.4 + st.seed) * u;
  const c = Math.cos(a), sn = Math.sin(a);
  const collapse = sstep(5.02, 5.45, t);
  out.set(c * st.dir.x + sn * st.dir.z, st.dir.y, -sn * st.dir.x + c * st.dir.z).multiplyScalar(r * (1 - 0.92 * collapse));
  const d = st.seed * 0.16;
  const join = sstep(4.66 + d, 5.0 + d * 0.5, t);
  // readable from just after it enters to well before the core; all gone before the collapse
  return join * sstep(0.04, 0.12, u) * (1 - sstep(0.5, 0.7, u)) * (1 - sstep(5.04, 5.2, t));
}

export default function DataField({ anchors, lite }) {
  const ref = useRef();
  const labelRefs = useRef([]);
  const named = useMemo(() => [], []);
  const coreRef = useRef();
  const haloRef = useRef();
  const STREAMS = lite ? 30 : 72;

  const geo = useMemo(() => {
    const base = new THREE.PlaneGeometry(1, 1);
    const g = new THREE.InstancedBufferGeometry();
    g.index = base.index;
    g.setAttribute('position', base.attributes.position);
    g.setAttribute('uv', base.attributes.uv);
    const stream = [], digit = [], anchor = [];
    let n = 0;
    named.length = 0;
    for (let s = 0; s < STREAMS; s++) {
      // directions on a flattened shell: mostly a disc, some streams arriving from above and below.
      // The first few carry a name: in the disc, on the outside, slower, spread around and in phase
      // (seed · 7) so about half are readable at once, and early seeds so they've joined by t = 5.
      const isNamed = s < NAMED.length;
      const th = isNamed ? (s / NAMED.length) * Math.PI * 2 + 0.4 : Math.random() * Math.PI * 2;
      const y = isNamed ? (s % 2 ? 0.08 : -0.06) : (Math.random() * 2 - 1) * (Math.random() < 0.25 ? 0.75 : 0.28);
      const rr = Math.sqrt(1 - y * y);
      const R = isNamed ? 5.6 + (s % 3) * 0.5 : 2.6 + Math.pow(Math.random(), 0.8) * 4.4;
      const len = isNamed ? 12 : 6 + Math.floor(Math.random() * (lite ? 6 : 11));
      const seed = isNamed ? s * 0.05 : Math.random();
      const speed = isNamed ? 0.036 + s * 0.002 : 0.045 + Math.random() * 0.05;
      if (isNamed) named.push({ dir: new THREE.Vector3(Math.cos(th) * rr, y, Math.sin(th) * rr), R, seed, speed });
      for (let k = 0; k < len; k++) {
        stream.push(Math.cos(th) * rr, y, Math.sin(th) * rr, R);
        digit.push(k, len, seed, speed);
        // each atom becomes a small shell of digits
        const a = anchors[n % anchors.length];
        const v = new THREE.Vector3().randomDirection().multiplyScalar(0.18 + Math.random() * 0.22);
        anchor.push(a[0] + v.x, a[1] + v.y, a[2] + v.z);
        n++;
      }
    }
    g.setAttribute('aStream', new THREE.InstancedBufferAttribute(new Float32Array(stream), 4));
    g.setAttribute('aDigit', new THREE.InstancedBufferAttribute(new Float32Array(digit), 4));
    g.setAttribute('aAnchor', new THREE.InstancedBufferAttribute(new Float32Array(anchor), 3));
    g.instanceCount = n;
    return g;
  }, [STREAMS, anchors, lite]);

  const atlas = useMemo(makeAtlas, []);
  const glow = useMemo(makeGlow, []);
  const mat = useMemo(() => {
    const m = new THREE.ShaderMaterial({
      vertexShader: vert,
      fragmentShader: frag,
      uniforms: { uTime: { value: 0 }, uT: { value: 0 }, uOpacity: { value: 0 }, uAtlas: { value: atlas }, uColor: { value: new THREE.Color(C.signal) } },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    m.userData.dynamic = true;
    return m;
  }, [atlas]);
  const coreMat = useMemo(() => {
    const m = new THREE.SpriteMaterial({ map: glow, color: '#efffd6', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
    m.userData.dynamic = true;
    return m;
  }, [glow]);
  const haloMat = useMemo(() => {
    const m = new THREE.SpriteMaterial({ map: glow, color: C.signal, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
    m.userData.dynamic = true;
    return m;
  }, [glow]);
  const labelMats = useMemo(
    () =>
      NAMED.map((text) => {
        const m = new THREE.SpriteMaterial({ map: makeLabel(text), transparent: true, opacity: 0, depthWrite: false, depthTest: false });
        m.userData.dynamic = true;
        return m;
      }),
    []
  );
  useEffect(() => () => { geo.dispose(); mat.dispose(); atlas.dispose(); glow.dispose(); coreMat.dispose(); haloMat.dispose(); labelMats.forEach((m) => (m.map.dispose(), m.dispose())); }, [geo, mat, atlas, glow, coreMat, haloMat, labelMats]);

  useFrame(({ clock }) => {
    const t = scrollState.t;
    const o = levelOpacityOf(ref.current);
    mat.uniforms.uTime.value = clock.elapsedTime;
    mat.uniforms.uT.value = t;
    mat.uniforms.uOpacity.value = o;
    ref.current.visible = o > 0.002 && t > 4.4;
    // the core: where everything is written. From t = 5 DataBeacon draws it instead, outside this
    // level, so it can outlive the level's fade on the way out.
    const { core, halo } = coreLook(t, clock.elapsedTime);
    const mine = t <= 5 ? 1 : 0;
    coreRef.current.scale.setScalar(core.size);
    coreMat.opacity = o * core.opacity * mine;
    coreRef.current.visible = coreMat.opacity > 0.002;
    haloRef.current.scale.setScalar(halo.size);
    haloMat.opacity = o * halo.opacity * mine;
    haloRef.current.visible = haloMat.opacity > 0.002;
    // stream names ride their heads, a little above, at a fixed size in the level's units
    labelMats.forEach((m, i) => {
      const sp = labelRefs.current[i];
      const st = named[i];
      if (!sp || !st) return;
      const k = ref.current.visible ? headAt(st, clock.elapsedTime, t, _p) : 0;
      m.opacity = o * k;
      sp.visible = m.opacity > 0.01;
      if (!sp.visible) return;
      sp.position.set(_p.x, _p.y + 0.34, _p.z);
      const h = 0.38;
      sp.scale.set(h * (m.map.userData.aspect || 4), h, 1);
    });
  });

  return (
    <group>
      <mesh ref={ref} geometry={geo} material={mat} frustumCulled={false} />
      <sprite ref={haloRef} material={haloMat} />
      <sprite ref={coreRef} material={coreMat} />
      {labelMats.map((m, i) => (
        <sprite key={i} ref={(el) => (labelRefs.current[i] = el)} material={m} visible={false} renderOrder={12} center={[0, 0.5]} />
      ))}
    </group>
  );
}

// The core during the pull-back (t 5 → 6), drawn at stage level so the data level's fade can't take
// it. It follows the data level's scale until that would make it smaller than a small fixed size on
// screen, then holds that size as a point of light, sitting where the LIMS server will be. It fades as
// the lab finishes assembling, so the server's own light is what's left.
const DOT = 0.022; // core size floor, as a fraction of the frame's half-height
export function DataBeacon() {
  const camera = useThree((s) => s.camera);
  const coreRef = useRef();
  const haloRef = useRef();
  const glow = useMemo(makeGlow, []);
  const coreMat = useMemo(() => {
    const m = new THREE.SpriteMaterial({ map: glow, color: '#efffd6', transparent: true, opacity: 0, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending });
    m.userData.dynamic = true;
    return m;
  }, [glow]);
  const haloMat = useMemo(() => {
    const m = new THREE.SpriteMaterial({ map: glow, color: C.signal, transparent: true, opacity: 0, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending });
    m.userData.dynamic = true;
    return m;
  }, [glow]);
  useEffect(() => () => { glow.dispose(); coreMat.dispose(); haloMat.dispose(); }, [glow, coreMat, haloMat]);

  useFrame(({ clock }) => {
    const t = scrollState.t;
    const on = t > 5 && t < 6;
    coreRef.current.visible = haloRef.current.visible = on;
    if (!on) return;
    const pos = pullbackAt(t).core;
    const { d } = cameraAt(t);
    const lvl = Math.pow(10, -3.5 - d); // the data level's scale
    const frame = camera.position.distanceTo(pos) * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const { core, halo } = coreLook(t, clock.elapsedTime);
    const out = 1 - smooth((t - 5.86) / 0.13);
    coreRef.current.position.copy(pos);
    haloRef.current.position.copy(pos);
    coreRef.current.scale.setScalar(Math.max(core.size * lvl, frame * DOT));
    haloRef.current.scale.setScalar(Math.max(halo.size * lvl, frame * DOT * 3.2));
    coreMat.opacity = core.opacity * out;
    haloMat.opacity = halo.opacity * out;
  });

  return (
    <group>
      <sprite ref={haloRef} material={haloMat} visible={false} renderOrder={10} />
      <sprite ref={coreRef} material={coreMat} visible={false} renderOrder={11} />
    </group>
  );
}
