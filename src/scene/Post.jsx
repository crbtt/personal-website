import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { EffectComposer, N8AO, Bloom, Vignette, Noise, ToneMapping, DepthOfField } from '@react-three/postprocessing';
import { ToneMappingMode, BlendFunction } from 'postprocessing';
import { look } from './looks.js';
import { scrollState } from './store.js';
import { benchAt, benchFocus } from './levels/BenchLevel.jsx';
import { moleculeDofAt, moleculeFocus } from './levels/MoleculeLevel.jsx';

const MOLECULE_DOF = 0.45; // lighter than the bench: just enough to set the molecule off the quadrupole behind

// Depth of field for the bench close-up (focus follows the active pipetting channel) and, lighter,
// for the molecule (focus on its centre); blur fades in with each beat. Elsewhere the effect is skipped entirely (no blur passes run), so other
// beats pay nothing; the skip toggles once on the way in and once on the way out.
function useBenchDof() {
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
    const next = w > 0.02;
    if (next !== on.current) {
      on.current = next;
      e.blendMode.blendFunction = next ? BlendFunction.NORMAL : BlendFunction.SKIP;
    }
    e.bokehScale = look.post.dof.bokeh * w;
  });
  return ref;
}

// Post-processing for the look directions: ambient occlusion (contact darkening in corners and under
// objects, the single biggest step away from "CG mockup"), bloom on screens and LEDs, a soft
// vignette and film grain, then tone mapping (AgX by default; Khronos Neutral for the clean room, which keeps whites white). Lite (mobile) skips AO and depth of field.
export default function Post({ lite }) {
  const p = look.post;
  const dof = useBenchDof();
  if (!p) return null;
  return (
    <EffectComposer multisampling={lite ? 0 : 4} enableNormalPass={false}>
      {p.ao && !lite ? (
        <N8AO aoRadius={p.ao.radius} intensity={p.ao.intensity} distanceFalloff={1} color={p.ao.color} quality="medium" halfRes />
      ) : (
        <></>
      )}
      {p.dof && !lite ? <DepthOfField ref={dof} focusRange={p.dof.range} bokehScale={0} resolutionScale={0.5} /> : <></>}
      {p.bloom ? <Bloom intensity={p.bloom.intensity} luminanceThreshold={p.bloom.threshold} luminanceSmoothing={0.2} mipmapBlur /> : <></>}
      <ToneMapping mode={p.tone === 'neutral' ? ToneMappingMode.NEUTRAL : ToneMappingMode.AGX} />
      {p.vignette ? <Vignette offset={0.3} darkness={p.vignette} /> : <></>}
      {p.noise ? <Noise opacity={p.noise} blendFunction={BlendFunction.OVERLAY} premultiply={false} /> : <></>}
    </EffectComposer>
  );
}
