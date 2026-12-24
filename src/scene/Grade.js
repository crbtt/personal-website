import { Effect } from 'postprocessing';
import { SRGBColorSpace, Uniform } from 'three';

// A film-like toe for the recipe close-up (Post.jsx): deeper blacks and, since it works per channel, richer
// spices. `amount` 0 leaves the picture as it is. Never goes below zero, so it can't upset later effects.
// `steel` is the bench beat's grade: cool steel shadows, clean near-white highlights, a little more contrast
// and colour, so the green wells stand out. `clear` is the vial beat's: deep neutral shadows and clean blue-white
// glass. `gold` is the mass spec's: warm metal, cream highlights. Same effect, same pass: a few multiplies, no extra texture reads.
const fragment = /* glsl */ `
uniform float amount;
uniform float steel;
uniform float clear;
uniform float gold;
vec3 tone(vec3 c, vec3 lo, vec3 hi, float sat, float contrast) {
  const vec3 LUM = vec3(0.2126, 0.7152, 0.0722);
  vec3 g = c * mix(lo, hi, smoothstep(0.05, 0.6, dot(c, LUM)));
  g = clamp(mix(vec3(dot(g, LUM)), g, sat), 0.0, 1.0);
  return mix(g, g * g * (3.0 - 2.0 * g), contrast);
}
void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  vec3 c = max(inputColor.rgb, 0.0);
  c = mix(c, min(1.55 * c * c / (c + 0.15), 1.0), amount);
  c = mix(c, tone(c, vec3(0.88, 0.98, 1.10), vec3(1.0, 1.01, 1.03), 1.18, 0.45), steel);
  c = mix(c, tone(c, vec3(0.94, 1.0, 1.08), vec3(1.0, 1.03, 1.07), 1.12, 0.2), clear);
  c = mix(c, tone(c, vec3(1.01, 0.985, 0.92), vec3(1.03, 1.02, 0.95), 1.06, 0.3), gold);
  outputColor = vec4(c, inputColor.a);
}`;

export class GradeEffect extends Effect {
  constructor() {
    super('GradeEffect', fragment, { uniforms: new Map([['amount', new Uniform(0)], ['steel', new Uniform(0)], ['clear', new Uniform(0)], ['gold', new Uniform(0)]]) });
    this.inputColorSpace = SRGBColorSpace; // the curve is drawn in display values
    this.outputColorSpace = SRGBColorSpace;
  }
}
