// Shared, render-free state between the scroll shell (DOM) and the 3D stage.
// The DOM writes `tScroll` (continuous beat position: 0 = first beat at rest, 1 = second beat at
// rest…). The stage's SceneClock follows it with a critically damped spring into `t`, which every
// part of the scene reads each frame, so the camera, levels, tags and pull-back all move together
// with a little weight. No React re-renders on scroll.

export const scrollState = {
  tScroll: 0, // continuous beat position, from the scroll (DOM)
  t: 0, // the scene's beat position: tScroll, damped (Stage → SceneClock)
  pointerX: 0, // -1..1
  pointerY: 0, // -1..1
  layout: 'desktop', // 'desktop' | 'mobile'
  quality: 0, // 0 full · 1 no zoom blur or depth of field · 2 also no AO (Stage → AdaptiveDpr)
  dive: 0, // 0..1, camera dive onto the résumé on John's desk (App eases it)
  press: 0, // 0..1, camera move onto an item on the pinboard (App eases it)
  hood: 0, // 0..1, camera move from the opening view to the burner in the fume hood (App eases it)
  recipeRight: 0, // px: the recipe panel's right edge (RecipesPage; 0: its normal width). The scene fits beside it
  recipeTop: 0, // px: the top edge of the phone's recipe sheet (0: its normal height)
  labels: null, // the spice bottles' weights, { ingredient id: '20 g' } (RecipesPage); null: names only
  pinTarget: 'clip-0', // which pinboard item (Desk.jsx → PIN_TARGETS) the camera aims at; it glides between them
};

if (import.meta.env.DEV && typeof window !== 'undefined') window.__scrollState = scrollState; // dev only, for tests

export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const smooth = (x) => {
  const c = clamp(x);
  return c * c * (3 - 2 * c);
};
// How much the molecule beat owns the frame at rest (t = 4): its grade, reflections and lower glare (Post, Stage,
// MoleculeLevel, MassSpecLevel). In once the zoom has arrived, out as the molecule starts to become data.
export const moleculeAt = (t) => smooth((t - 3.4) / 0.35) * (1 - smooth((t - 4.08) / 0.35));
// The same for the data beat (t = 5): out before the lab assembles in the pull-back.
export const dataAt = (t) => smooth((t - 4.6) / 0.35) * (1 - smooth((t - 5.1) / 0.35));
// And the system beat (t = 6): in as the lab assembles, out before the camera drops to the door.
export const systemAt = (t) => smooth((t - 5.6) / 0.35) * (1 - smooth((t - 6.1) / 0.35));
// And the last two: the door (t = 7) and John's desk (t = 8, where the run ends).
export const doorAt = (t) => smooth((t - 6.6) / 0.35) * (1 - smooth((t - 7.1) / 0.35));
export const deskRestAt = (t) => smooth((t - 7.6) / 0.35);
// Peak 1 at `at`, falling to 0 at ±width.
export const bump = (x, at, width) => smooth(1 - Math.abs(x - at) / width);
