import { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { EffectComposer, N8AO, Bloom, Vignette, Noise, ToneMapping, DepthOfField } from '@react-three/postprocessing';
import { ToneMappingMode, BlendFunction } from 'postprocessing';
import { look } from './looks.js';
import { scrollState, moleculeAt, dataAt, systemAt, doorAt, deskRestAt } from './store.js';
import { benchAt, benchFocus } from './levels/BenchLevel.jsx';
import { vialContextAt } from './levels/VialLevel.jsx';
import { msAt } from './levels/MassSpecLevel.jsx';
import { moleculeDofAt, moleculeFocus } from './levels/MoleculeLevel.jsx';
import { ZoomBlurEffect } from './ZoomBlur.js';
import { GradeEffect } from './Grade.js';
import { cameraAt, deskAt } from './keyframes.js';

const MOLECULE_DOF = 0.45; // lighter than the bench: just enough to set the molecule off the quadrupole behind

// Depth of field for the bench close-up (focus follows the active pipetting channel) and, lighter,
// for the molecule (focus on its centre); blur fades in with each beat. Elsewhere the effect is skipped entirely (no blur passes run), so other
// beats pay nothing; the skip toggles once on the way in and once on the way out.
function useBenchDof() {
  const camera = useThree((s) => s.camera);
  const ref = useRef();
  const on = useRef(null);
  useFrame(() => {
    const e = ref.current;
    if (!e) return;
    // The composer mounts its effects after this component, so hook in on the first frame they exist.
    if (!e.userData?.benchDof) {
      e.userData = { ...(e.userData || {}), benchDof: true };
      const update = e.update.bind(e);
      e.update = (...a) => {
        if (on.current) update(...a);
      };
    }
    const b = benchAt(scrollState.t);
    const mo = moleculeDofAt(scrollState.t) * MOLECULE_DOF;
    e.target = mo > b ? moleculeFocus : benchFocus;
    const w = Math.max(b, mo);
    const next = w > 0.02 && scrollState.quality < 1; // quality ladder: off from rung 1
    if (next !== on.current) {
      on.current = next;
      e.blendMode.blendFunction = next ? BlendFunction.NORMAL : BlendFunction.SKIP;
    }
    e.bokehScale = look.post.dof.bokeh * w;
    // CameraRig moves the near plane every frame, but the effect copies it only once, at setup. With a stale
    // near its distances come out wrong and the subject itself blurs, so keep it in step.
    if (next) e.cocMaterial.copyCameraSettings(camera);
  });
  return ref;
}

// Zoom blur strength from the camera's speed through the powers of ten: |Δd| / Δt in decades per
// second, smoothed, clamped to a short streak. Centred on the camera target as it appears on screen.
// SKIP (no pass at all) whenever it's effectively zero; the first frames run it once so its shader
// is compiled behind the loading screen, not on the first zoom.
const BLUR_PER_DECADE_S = 0.014; // strength per decade per second
const BLUR_MAX = 0.06;
function ZoomBlur() {
  const effect = useMemo(() => new ZoomBlurEffect(), []);
  if (import.meta.env.DEV) window.__zoomBlur = effect; // dev only: read its strength in tests
  const camera = useThree((s) => s.camera);
  const st = useRef({ d: null, k: 0, on: true, n: 0, v: new THREE.Vector3() });
  useFrame((_, dt) => {
    const s = st.current;
    const t = scrollState.t;
    const cam = cameraAt(t);
    const speed = s.d === null || dt <= 0 ? 0 : Math.abs(cam.d - s.d) / Math.min(dt, 0.1);
    s.d = cam.d;
    const want = Math.min(BLUR_MAX, speed * BLUR_PER_DECADE_S);
    // quick to rise, a little slower to fall, so it's gone the moment the camera settles
    s.k += (want - s.k) * (want > s.k ? 0.5 : 0.3);
    if (s.k < 0.0008) s.k = 0;
    effect.uniforms.get('strength').value = s.k;
    s.v.set(...cam.target).project(camera);
    effect.uniforms.get('center').value.set(s.v.x * 0.5 + 0.5, s.v.y * 0.5 + 0.5);
    const on = (++s.n < 60 || s.k > 0) && scrollState.quality < 1; // quality ladder: off from rung 1
    if (on !== s.on) {
      s.on = on;
      effect.blendMode.blendFunction = on ? BlendFunction.NORMAL : BlendFunction.SKIP;
    }
  });
  return <primitive object={effect} />;
}

// Post-processing for the look directions: ambient occlusion (contact darkening in corners and under
// objects, the single biggest step away from "CG mockup"), bloom on screens and LEDs, a soft
// vignette and film grain, a radial zoom blur while diving through the scales, then tone mapping (AgX by default; Khronos Neutral for the clean room, which keeps whites white). Lite (mobile) skips AO and depth of field.
export default function Post({ lite }) {
  const p = look.post;
  const dof = useBenchDof();
  const ao = useRef();
  const bloom = useRef();
  const noise = useRef();
  const vignette = useRef();
  const grade = useMemo(() => new GradeEffect(), []);
  // quality ladder: AO off from rung 2 (a disabled pass is skipped, nothing rebuilds)
  useFrame(() => {
    if (ao.current) ao.current.enabled = scrollState.quality < 2;
    // the desk (contact beat) and the burner in the hood: less bloom, grain and vignette, so the shot reads clear, not foggy
    const dk = p?.desk ? Math.max(deskAt(scrollState.t), scrollState.hood) : 0;
    if (bloom.current) bloom.current.intensity = p.bloom.intensity + ((p.desk?.bloom ?? p.bloom.intensity) - p.bloom.intensity) * dk;
    // the recipes: less bloom, deeper blacks and richer spices, like a lit still life
    const hv = scrollState.hood;
    if (bloom.current) bloom.current.intensity *= 1 - 0.5 * hv;
    grade.uniforms.get('amount').value = hv;
    // each restyled beat's own grade (Grade.js), and less bloom where it was hiding the subject: the mass
    // spec's rods and beam, the molecule's atoms, the data's digits
    if (look.benchRig) {
      const t = scrollState.t;
      const ms = msAt(t), mol = moleculeAt(t), data = dataAt(t);
      grade.setGrades({ steel: benchAt(t), clear: vialContextAt(t), gold: ms, ink: mol, signal: data, board: systemAt(t), dusk: doorAt(t), lamp: deskRestAt(t) });
      if (bloom.current) bloom.current.intensity *= 1 - 0.5 * Math.max(ms, mol, data);
    }
    if (noise.current) noise.current.blendMode.opacity.value = p.noise + ((p.desk?.noise ?? p.noise) - p.noise) * dk;
    if (vignette.current) vignette.current.darkness = p.vignette + ((p.desk?.vignette ?? p.vignette) - p.vignette) * dk;
  });
  if (!p) return null;
  return (
    <EffectComposer multisampling={lite ? 0 : 4} enableNormalPass={false}>
      {p.ao && !lite ? (
        <N8AO ref={ao} aoRadius={p.ao.radius} intensity={p.ao.intensity} distanceFalloff={1} color={p.ao.color} quality="medium" halfRes />
      ) : (
        <></>
      )}
      {/* its own pass (a convolution, so it won't merge into the next one), skipped at rest */}
      {!lite ? <ZoomBlur /> : <></>}
      {p.dof && !lite ? <DepthOfField ref={dof} focusRange={p.dof.range} bokehScale={0} resolutionScale={0.5} /> : <></>}
      {p.bloom ? <Bloom ref={bloom} intensity={p.bloom.intensity} luminanceThreshold={p.bloom.threshold} luminanceSmoothing={0.2} mipmapBlur /> : <></>}
      <ToneMapping mode={p.tone === 'neutral' ? ToneMappingMode.NEUTRAL : ToneMappingMode.AGX} />
      <primitive object={grade} />
      {p.vignette ? <Vignette ref={vignette} offset={0.3} darkness={p.vignette} /> : <></>}
      {p.noise ? <Noise ref={noise} opacity={p.noise} blendFunction={BlendFunction.OVERLAY} premultiply={false} /> : <></>}
    </EffectComposer>
  );
}
