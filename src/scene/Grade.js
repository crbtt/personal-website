import { Effect } from 'postprocessing';
import { SRGBColorSpace, Uniform } from 'three';

// A film-like toe for the recipe close-up (Post.jsx): deeper blacks and, since it works per channel, richer
// spices. `amount` 0 leaves the picture as it is. Never goes below zero, so it can't upset later effects.
// `steel` is the bench beat's grade: cool steel shadows, clean near-white highlights, a little more contrast
// and colour, so the green wells stand out. Same effect, same pass: a few multiplies, no extra texture reads.
const fragment = /* glsl */ `
uniform float amount;
uniform float steel;
void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  vec3 c = max(inputColor.rgb, 0.0);
  c = mix(c, min(1.55 * c * c / (c + 0.15), 1.0), amount);
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  vec3 g = c * mix(vec3(0.88, 0.98, 1.10), vec3(1.0, 1.01, 1.03), smoothstep(0.05, 0.6, l));
  g = clamp(mix(vec3(dot(g, vec3(0.2126, 0.7152, 0.0722))), g, 1.18), 0.0, 1.0);
  g = mix(g, g * g * (3.0 - 2.0 * g), 0.45);
  outputColor = vec4(mix(c, g, steel), inputColor.a);
}`;

export class GradeEffect extends Effect {
  constructor() {
    super('GradeEffect', fragment, { uniforms: new Map([['amount', new Uniform(0)], ['steel', new Uniform(0)]]) });
    this.inputColorSpace = SRGBColorSpace; // the curve is drawn in display values
    this.outputColorSpace = SRGBColorSpace;
  }
}
