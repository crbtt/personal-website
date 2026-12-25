// The camera path: one keyframe per beat, in the same order as `beats` in content.js.
//
// `d` is the zoom depth in display decades. Each zoom level is modelled at a comfortable size and
// drawn scaled by 10^(levelDepth - d), so a 10x step in scale is one unit of `d`.
//
// yaw / pitch are degrees around `target`; dist is the camera distance; fov is vertical degrees.
// A keyframe may carry:
//   via:      [{ at, yaw, pitch, dist, fov, target }]  waypoints inside the segment arriving at it
//   zoomFrom: fraction of the segment at which `d` starts to change (default 0)

export const keyframes = [
  // 7b: the whole lab, near-isometric (long lens, high angle)
  { beat: 'lab', d: 1, yaw: 45, pitch: 33, dist: 56, fov: 13, target: [1.1, -0.7, -0.3] },
  // drop to eye level inside the lab (still 2), then zoom into the liquid handler
  {
    beat: 'bench', d: 0, yaw: 30, pitch: 16, dist: 12, fov: 40, target: [0.4, 1.6, -0.3], zoomFrom: 0.5,
    via: [{ at: 0.5, yaw: 24, pitch: 7, dist: 7.2, fov: 50, target: [-0.3, 0.15, -1.2] }],
  },
  // inside the autosampler: a low product-shot angle on the vial and needle, intake fields to the right
  { beat: 'vial', d: -1, yaw: -22, pitch: 10, dist: 15, fov: 30, target: [0.9, 0.9, 0] },
  // turn to the QTOF inlet (the vial level slides it to the origin), then fly inside
  {
    beat: 'ms', d: -2, yaw: 134, pitch: 14, dist: 15, fov: 42, target: [-9.5, 0.2, 0], zoomFrom: 0.5,
    via: [{ at: 0.5, yaw: 70, pitch: 9, dist: 8.5, fov: 38, target: [0.2, 0.5, 0] }],
  },
  // dive down the quadrupole: onto the beam axis (the instrument slides a point mid-quad to the
  // origin), then a 1.5-decade zoom that grows the molecule out of the ion stream, rods all around
  {
    beat: 'molecule', d: -3.5, yaw: 104, pitch: 9, dist: 11.5, fov: 40, target: [0.3, 0, -0.3], zoomFrom: 0.42,
    via: [{ at: 0.42, yaw: 95, pitch: 6, dist: 3.6, fov: 48, target: [0, 0.05, 0] }],
  },
  // the data: a vortex of binary streaming into one core, seen just above the plane of the disc
  { beat: 'data', d: -3.7, yaw: 98, pitch: 15, dist: 17, fov: 40, target: [0, 0.2, 0] },
  // the system: straight down onto the lab, traces lit like a circuit board
  // The pull-back from the data is centred on the LIMS server (pullback.js): the camera turns to this
  // top-down angle while it is still dark (via), then pulls straight out as the lab assembles around
  // the core. d changes linearly, so the decades pass at a steady rate.
  {
    beat: 'system', d: 1, yaw: 45, pitch: 70, dist: 52, fov: 16, target: [0.8, -0.9, 0.0],
    via: [{ at: 0.45, yaw: 45, pitch: 70, dist: 47, fov: 16, target: [0.8, -0.9, 0.0] }],
  },
  { beat: 'door', d: 1, yaw: -10, pitch: 2, dist: 5.6, fov: 40, target: [3.35, 0.12, -3.0] },
  // contact: John's desk at the QC station, nearly square-on with a longer lens: pinboard, diplomas,
  // the desk row and the résumé fill the right of the frame; the idle LC-MS/MS stack sits behind the card
  { beat: 'contact', d: 1, yaw: 17, pitch: 18, dist: 4.0, fov: 24, target: [2.6, 0.47, -3.0] },
];

// Phones (Stage → CameraRig with `lite`): the last shot frames the whole desk, because on a phone the
// desk is the menu (tap the résumé, the board, the diplomas, the monitor) and the contact card is only
// a strip. Blended in by deskAt(t), so the run arrives the same way. Portrait puts the desk above the
// strip at the bottom; landscape puts it right of the strip pinned top-left.
export const deskPhone = {
  portrait: { yaw: 6, pitch: 20, dist: 3.9, fov: 24, target: [2.36, 0.68, -2.9] },
  landscape: { yaw: 14, pitch: 18, dist: 5.6, fov: 24, target: [2.2, 0.95, -2.95] },
};

// The recipes (Stage → CameraRig, scrollState.hood): from the opening view down to the burner and spice
// shelf in the fume hood, square on. `portrait` is for phones held upright, where the menu is a sheet below.
export const hoodPose = {
  desktop: { yaw: 90, pitch: 6, dist: 2.25, fov: 16.5, target: [-4.37, 0.335, -0.53] },
  portrait: { yaw: 90, pitch: 6, dist: 2.7, fov: 28, target: [-4.35, 0.27, -0.5] },
};
// The menu's normal left edge, width and right edge in px (app.css → .rec uses the same numbers).
export const recipePanelLeft = (w) => Math.min(96, Math.max(20, w * 0.06));
export const recipePanelWidth = (w) => Math.min(540, Math.max(340, w * 0.4));
export const recipePanelRight = (w) => recipePanelLeft(w) + recipePanelWidth(w);

// Fits the close-up into the space right of the menu, whose right edge is at `right` px of a w × h window.
// The camera backs off until shelf and bottles fit, down to 73% of their size at the menu's normal width;
// past that the menu covers them. Returns the distance and the view offset (px) that centres the shot in
// that space and keeps the bench at the bottom of the frame.
const HOOD_SPAN = 0.71; // m: the shelf and the flour bottle, with a little air
const HOOD_BEHIND = 0.19; // m: the shelf stands this far behind the target
const HOOD_MIN = 0.73;
export function hoodFit(w, h, right) {
  const q = hoodPose.desktop;
  const f = h / (2 * Math.tan((q.fov * Math.PI) / 360)); // px per unit of slope
  const need = (space) => Math.max(q.dist, (HOOD_SPAN * f) / Math.max(1, space) - HOOD_BEHIND);
  const normal = need(w - recipePanelRight(w));
  const most = (normal + HOOD_BEHIND) / HOOD_MIN - HOOD_BEHIND;
  const dist = Math.min(need(w - right), most);
  const span = (HOOD_SPAN * f) / (dist + HOOD_BEHIND);
  const centre = Math.min((right + w) / 2, w - span / 2);
  // the bench, below the target, would rise as the camera backs off: shift the frame to hold it down
  const p = (q.pitch * Math.PI) / 180;
  const drop = q.target[1] - 0.01;
  const below = (d) => (f * drop * Math.cos(p)) / (d + drop * Math.sin(p));
  return { dist, x: w / 2 - centre, y: below(dist) - below(q.dist) };
}

const DEPTH_TO_POWER = [
  [1, 1],
  [0, 0],
  [-1, -1],
  [-2, -2],
  [-3.5, -9],
  [-3.7, -9],
];
export function depthToPower(d) {
  if (d >= DEPTH_TO_POWER[0][0]) return DEPTH_TO_POWER[0][1];
  for (let i = 0; i < DEPTH_TO_POWER.length - 1; i++) {
    const [d0, p0] = DEPTH_TO_POWER[i];
    const [d1, p1] = DEPTH_TO_POWER[i + 1];
    if (d <= d0 && d >= d1) return p0 + ((d - d0) / (d1 - d0)) * (p1 - p0);
  }
  return DEPTH_TO_POWER[DEPTH_TO_POWER.length - 1][1];
}

const lerp = (a, b, k) => a + (b - a) * k;
const ease = (x) => {
  const c = Math.min(1, Math.max(0, x));
  return c * c * (3 - 2 * c);
};
const pose = (k) => ({ yaw: k.yaw, pitch: k.pitch, dist: k.dist, fov: k.fov ?? 40, target: k.target });
const mix = (a, b, k) => ({
  yaw: lerp(a.yaw, b.yaw, k),
  pitch: lerp(a.pitch, b.pitch, k),
  dist: lerp(a.dist, b.dist, k),
  fov: lerp(a.fov, b.fov, k),
  target: [lerp(a.target[0], b.target[0], k), lerp(a.target[1], b.target[1], k), lerp(a.target[2], b.target[2], k)],
});

// Camera at continuous beat position t (segments already eased by the scroll shell).
export function cameraAt(t) {
  const n = keyframes.length - 1;
  const tc = Math.min(n, Math.max(0, t));
  const i = Math.min(n - 1, Math.floor(tc));
  const k = tc - i;
  const a = keyframes[i];
  const b = keyframes[i + 1];
  // pose: piecewise through any waypoints
  const stops = [{ at: 0, ...pose(a) }, ...(b.via || []).map((v) => ({ at: v.at, ...pose({ ...v, fov: v.fov ?? b.fov }) })), { at: 1, ...pose(b) }];
  let j = 0;
  while (j < stops.length - 2 && k > stops[j + 1].at) j++;
  const s0 = stops[j], s1 = stops[j + 1];
  const local = (k - s0.at) / Math.max(1e-6, s1.at - s0.at);
  const p = mix(s0, s1, stops.length > 2 ? ease(local) : local);
  // zoom depth: changes only after zoomFrom
  const zf = b.zoomFrom ?? 0;
  const kd = zf > 0 ? ease((k - zf) / (1 - zf)) : k;
  return { ...p, d: lerp(a.d, b.d, kd) };
}

// Blend a pose toward another (the phone desk shot) by k; depth and the rest stay as they were.
export const towardPose = (p, q, k) => (k <= 0 ? p : { ...p, ...mix(p, q, k) });

// 0 → 1 as the camera settles on John's desk (the last keyframe): the contact shot gets clearer
// air (less bloom and grain, Post.jsx) and a brighter desk strip (layout.js → practicals.cabinetR).
const CONTACT = keyframes.length - 1;
export const deskAt = (t) => ease((t - (CONTACT - 0.6)) / 0.6);
