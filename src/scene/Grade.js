import { Effect } from 'postprocessing';
import { SRGBColorSpace, Uniform, Vector3 } from 'three';

// `amount`: a film-like toe for the recipe close-up (Post.jsx): deeper blacks and, since it works per channel,
// richer spices. 0 leaves the picture as it is. Never goes below zero, so it can't upset later effects.
//
// Beat grades (GRADES): a tint for shadows (`lo`) and highlights (`hi`), saturation and contrast. The shader
// applies one grade per pixel; setGrades() blends the beats' numbers on the CPU, so another beat's grade
// costs nothing extra to draw.
const GRADES = {
  // the bench: cool steel shadows, clean near-white highlights, so the green wells stand out
  steel: { lo: [0.88, 0.98, 1.1], hi: [1.0, 1.01, 1.03], sat: 1.18, contrast: 0.45 },
  // the vial: deep neutral shadows and clean blue-white glass
  clear: { lo: [0.94, 1.0, 1.08], hi: [1.0, 1.03, 1.07], sat: 1.12, contrast: 0.2 },
  // the mass spec: warm metal, cream highlights
  gold: { lo: [1.01, 0.985, 0.92], hi: [1.03, 1.02, 0.95], sat: 1.06, contrast: 0.3 },
  // the data: near-black with teal shadows, crisp digits
  signal: { lo: [0.82, 0.98, 1.04], hi: [1.0, 1.01, 0.98], sat: 1.12, contrast: 0.35 },
  // the system: the lab drops back like a dark board, so the traces and the gold server lead
  board: { lo: [0.9, 1.0, 0.98], hi: [1.0, 1.01, 0.99], sat: 1.15, contrast: 0.4 },
  // the door: cool room, warm evening
  dusk: { lo: [0.9, 0.98, 1.08], hi: [1.04, 1.0, 0.95], sat: 1.12, contrast: 0.35 },
  // the desk: clean paper whites under the lamp, richer wood
  lamp: { lo: [0.95, 0.98, 1.04], hi: [1.02, 1.01, 0.99], sat: 1.12, contrast: 0.3 },
  // the molecule: dark, quiet surroundings and saturated atoms
  ink: { lo: [0.88, 0.97, 1.03], hi: [1.0, 1.02, 1.02], sat: 1.2, contrast: 0.45 },
};

const fragment = /* glsl */ `
uniform float amount;
uniform float weight;
uniform vec3 lo;
uniform vec3 hi;
uniform float sat;
uniform float contrast;
void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  const vec3 LUM = vec3(0.2126, 0.7152, 0.0722);
  vec3 c = max(inputColor.rgb, 0.0);
  c = mix(c, min(1.55 * c * c / (c + 0.15), 1.0), amount);
  vec3 g = c * mix(lo, hi, smoothstep(0.05, 0.6, dot(c, LUM)));
  g = clamp(mix(vec3(dot(g, LUM)), g, sat), 0.0, 1.0);
  g = mix(g, g * g * (3.0 - 2.0 * g), contrast);
  outputColor = vec4(mix(c, g, weight), inputColor.a);
}`;

const v = new Vector3();

export class GradeEffect extends Effect {
  constructor() {
    super('GradeEffect', fragment, {
      uniforms: new Map([
        ['amount', new Uniform(0)],
        ['weight', new Uniform(0)],
        ['lo', new Uniform(new Vector3(1, 1, 1))],
        ['hi', new Uniform(new Vector3(1, 1, 1))],
        ['sat', new Uniform(1)],
        ['contrast', new Uniform(0)],
      ]),
    });
    this.inputColorSpace = SRGBColorSpace; // the curve is drawn in display values
    this.outputColorSpace = SRGBColorSpace;
  }

  // weights: { steel: 0..1, clear: 0..1, … }; between two beats the grades cross-fade
  setGrades(weights) {
    const u = this.uniforms;
    let sum = 0;
    for (const k in GRADES) sum += weights[k] || 0;
    u.get('weight').value = Math.min(1, sum);
    if (sum <= 0) return;
    const lo = u.get('lo').value.set(0, 0, 0);
    const hi = u.get('hi').value.set(0, 0, 0);
    let sat = 0;
    let contrast = 0;
    for (const k in GRADES) {
      const w = (weights[k] || 0) / sum;
      if (!w) continue;
      const g = GRADES[k];
      lo.addScaledVector(v.fromArray(g.lo), w);
      hi.addScaledVector(v.fromArray(g.hi), w);
      sat += g.sat * w;
      contrast += g.contrast * w;
    }
    u.get('sat').value = sat;
    u.get('contrast').value = contrast;
  }
}
