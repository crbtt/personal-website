import { EffectComposer, N8AO, Bloom, Vignette, Noise, ToneMapping } from '@react-three/postprocessing';
import { ToneMappingMode, BlendFunction } from 'postprocessing';
import { look } from './looks.js';

// Post-processing for the look directions: ambient occlusion (contact darkening in corners and under
// objects, the single biggest step away from "CG mockup"), bloom on screens and LEDs, a soft
// vignette and film grain, then tone mapping (AgX for dark looks; Khronos Neutral for light looks, which keeps whites white). Lite (mobile) skips AO.
export default function Post({ lite }) {
  const p = look.post;
  if (!p) return null;
  return (
    <EffectComposer multisampling={lite ? 0 : 4} enableNormalPass={false}>
      {p.ao && !lite ? (
        <N8AO aoRadius={p.ao.radius} intensity={p.ao.intensity} distanceFalloff={1} color={p.ao.color} quality="medium" halfRes />
      ) : (
        <></>
      )}
      {p.bloom ? <Bloom intensity={p.bloom.intensity} luminanceThreshold={p.bloom.threshold} luminanceSmoothing={0.2} mipmapBlur /> : <></>}
      <ToneMapping mode={p.tone === 'neutral' ? ToneMappingMode.NEUTRAL : ToneMappingMode.AGX} />
      {p.vignette ? <Vignette offset={0.3} darkness={p.vignette} /> : <></>}
      {p.noise ? <Noise opacity={p.noise} blendFunction={BlendFunction.OVERLAY} premultiply={false} /> : <></>}
    </EffectComposer>
  );
}
