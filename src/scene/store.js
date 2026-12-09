// Shared, render-free state between the scroll shell (DOM) and the 3D stage.
// The DOM writes `t` (continuous beat position: 0 = first beat at rest, 1 = second beat at rest…);
// the stage reads it every frame. No React re-renders on scroll.

export const scrollState = {
  t: 0, // continuous beat position
  pointerX: 0, // -1..1
  pointerY: 0, // -1..1
  layout: 'desktop', // 'desktop' | 'mobile'
  dive: 0, // 0..1, camera dive onto the résumé on John's desk (App eases it)
};

export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const smooth = (x) => {
  const c = clamp(x);
  return c * c * (3 - 2 * c);
};
// Peak 1 at `at`, falling to 0 at ±width.
export const bump = (x, at, width) => smooth(1 - Math.abs(x - at) / width);
