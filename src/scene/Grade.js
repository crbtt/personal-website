import { Effect } from 'postprocessing';
import { SRGBColorSpace, Uniform } from 'three';

// A film-like toe for the recipe close-up (Post.jsx): deeper blacks and, since it works per channel, richer
// spices. `amount` 0 leaves the picture as it is. Never goes below zero, so it can't upset later effects.
const fragment = /* glsl */ `
uniform float amount;
void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  vec3 c = max(inputColor.rgb, 0.0);
  outputColor = vec4(mix(c, min(1.55 * c * c / (c + 0.15), 1.0), amount), inputColor.a);
}`;

export class GradeEffect extends Effect {
  constructor() {
    super('GradeEffect', fragment, { uniforms: new Map([['amount', new Uniform(0)]]) });
    this.inputColorSpace = SRGBColorSpace; // the curve is drawn in display values
    this.outputColorSpace = SRGBColorSpace;
  }
}
