import { Effect, EffectAttribute, BlendFunction } from 'postprocessing';
import { Uniform, Vector2 } from 'three';

// Radial speed blur for the powers-of-ten zooms: each pixel averages 8 samples taken back along
// the line to `center` (the camera target on screen), weighted toward the pixel itself, so a fast
// zoom streaks outward from what the camera is diving into. Post.jsx drives `strength` from how
// fast the camera's depth is changing, and sets BlendFunction.SKIP at rest, so its pass is skipped
// entirely and costs nothing.

const fragment = /* glsl */ `
  uniform float strength;
  uniform vec2 center;
  void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
    vec2 dir = uv - center;
    vec4 acc = inputColor;
    float wsum = 1.0;
    for (int i = 1; i < 8; i++) {
      float s = float(i) / 7.0;
      float w = 1.0 - 0.7 * s;
      acc += texture2D(inputBuffer, uv - dir * strength * s) * w;
      wsum += w;
    }
    outputColor = acc / wsum;
  }
`;

export class ZoomBlurEffect extends Effect {
  constructor() {
    super('ZoomBlurEffect', fragment, {
      blendFunction: BlendFunction.NORMAL,
      attributes: EffectAttribute.CONVOLUTION,
      uniforms: new Map([
        ['strength', new Uniform(0)],
        ['center', new Uniform(new Vector2(0.5, 0.5))],
      ]),
    });
  }
}
