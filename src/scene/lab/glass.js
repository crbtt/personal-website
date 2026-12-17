import * as THREE from 'three';

// Shared by the burner and the spice bottles: additive shells (soft flames, the outline of clear glass)
// and small lathe helpers.

// A shell that is bright where it faces the camera and fades to nothing at its silhouette (soft flame
// edges), or with `rim` the other way round (the bright outline of clear glass). Additive.
// `glint: [fromY, toY]` adds two tall window reflections to a glass shell, between those heights.
export const shell = (color, opacity, { power = 1.5, rim = false, fade = 0, glint = null } = {}) => {
  const m = new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(color) }, uOpacity: { value: opacity }, uPower: { value: power }, uRim: { value: rim ? 1 : 0 }, uFade: { value: fade }, uGlint: { value: new THREE.Vector3(...(glint || [0, 1]), glint ? 1 : 0) } },
    vertexShader: `
      varying vec3 vN; varying vec3 vP; varying float vH; varying float vY;
      void main() {
        vec4 p = vec4(position, 1.0);
        #ifdef USE_INSTANCING
          p = instanceMatrix * p;
        #endif
        vec4 mv = modelViewMatrix * p;
        vN = normalMatrix * normal; vP = mv.xyz; vH = uv.y; vY = position.y;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform vec3 uColor; uniform float uOpacity, uPower, uRim, uFade; uniform vec3 uGlint;
      varying vec3 vN; varying vec3 vP; varying float vH; varying float vY;
      float band(float x, float a, float b) { return smoothstep(a - 0.025, a + 0.025, x) * (1.0 - smoothstep(b - 0.025, b + 0.025, x)); }
      void main() {
        vec3 n = normalize(vN);
        float facing = abs(dot(n, normalize(vP)));
        float a = pow(mix(facing, 1.0 - facing, uRim), uPower);
        a *= 1.0 - uFade * smoothstep(0.3, 0.95, vH);
        a *= mix(1.0, smoothstep(0.0, 0.22, vH), step(0.001, uFade)); // no hard line where it leaves the barrel
        float tall = smoothstep(uGlint.x, uGlint.x + 0.004, vY) * (1.0 - smoothstep(uGlint.y - 0.004, uGlint.y, vY));
        a += uGlint.z * tall * (0.5 * band(n.x, -0.4, -0.24) + 0.28 * band(n.x, 0.36, 0.5));
        gl_FragColor = vec4(uColor, a * uOpacity);
      }`,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  m.userData.dynamic = true; // fades itself: useLevel would overwrite the flicker
  m.userData.base = opacity;
  return m;
};

export const lathe = (pts, seg = 32) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);

// Rounds the inner corners of a lathe profile by about `r` (less where the sides are short).
export function rounded(pts, r, n = 4) {
  const out = [pts[0]];
  for (let i = 1; i < pts.length - 1; i++) {
    const [p, c, q] = [pts[i - 1], pts[i], pts[i + 1]];
    const toward = (t) => {
      const l = Math.hypot(t[0] - c[0], t[1] - c[1]);
      const k = Math.min(r, l * 0.48) / l;
      return [c[0] + (t[0] - c[0]) * k, c[1] + (t[1] - c[1]) * k];
    };
    const a = toward(p), b = toward(q);
    for (let j = 0; j <= n; j++) {
      const t = j / n, u = 1 - t;
      out.push([u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]]);
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}

// Part of an upright cylinder facing +x (the camera at the hood), `deg` wide: paper on a bottle, print on
// a beaker. Its texture reads left to right from outside.
export const facingPatch = (r, h, deg) => {
  const a = THREE.MathUtils.degToRad(deg);
  return new THREE.CylinderGeometry(r, r, h, 24, 1, true, Math.PI / 2 - a / 2, a);
};
