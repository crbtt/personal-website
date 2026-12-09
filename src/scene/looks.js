// Visual directions for the scene. Pick one with ?look=<id> (the page reloads on switch).
// `current` is the original build, untouched. The others share the same geometry and detail pass
// and differ in palette, materials, lighting and post-processing.
//
// remap: original material colour role -> { color, roughness, metalness, map } for this look.
// Roles are matched by the original hex (see ROLES), so components keep their own palettes.

export const ROLES = {
  floor: ['0b1416'],
  grid: ['16262b'],
  wall: ['0d1719'],
  wallEdge: ['4b7a70'],
  benchTop: ['22313a'],
  cabinet: ['111a1c'],
  shell: ['dfe6e7', 'eef3f2', 'e8eeee', 'd6dfe0'],
  shellMid: ['b9c5c7'],
  dark: ['1b282b', '162225', '141f22', '25363a', '2b3b3f', '2c3f3a'],
  deck: ['1d2a2d', '2c3c40', '3a4d52'],
  vent: ['7f8d8f'],
  paper: ['d4dcda'],
  edge: ['ffffff'],
  glassEdge: ['9fe7d8'],
};
export const roleOf = (hex) => {
  for (const [role, list] of Object.entries(ROLES)) if (list.includes(hex)) return role;
  return null;
};

export const LOOKS = {
  current: {
    label: 'Current',
    blurb: 'The build as it is now.',
    bevel: false,
    detail: false,
  },

  cleanroom: {
    label: 'A · Clean room',
    blurb: 'Photoreal daytime lab: white walls, black epoxy benches, soft window light and real shadows.',
    bevel: true,
    detail: true,
    bg: { base: '#e8ecea', trip: '#dde3e1', warm: '#f1e7d8' },
    fog: { near: 80, far: 200 },
    env: 1.0,
    shadows: true,
    lights: {
      ambient: 0.05,
      hemi: ['#ffffff', '#9aa5a2', 0.4],
      key: { pos: [-7, 11, 5], intensity: 3.4, color: '#fff6ea' },
      rim: { pos: [6, 5, -4], intensity: 0.5, color: '#dfeeff' },
    },
    remap: {
      floor: { color: '#c3c8c6', roughness: 0.55, map: 'tiles' },
      grid: { hide: true },
      wall: { color: '#eceeec', roughness: 0.9 },
      wallEdge: { color: '#d4d8d6' },
      benchTop: { color: '#1c2023', roughness: 0.35, map: 'epoxy' },
      cabinet: { color: '#d3d8d7', roughness: 0.6 },
      shell: { color: '#f2f3f1', roughness: 0.38, map: 'grain' },
      shellMid: { color: '#c9cecd', roughness: 0.45 },
      dark: { color: '#2a2f33', roughness: 0.5 },
      deck: { color: '#3b4247', roughness: 0.5, metalness: 0.4 },
      vent: { color: '#9aa1a3', roughness: 0.6 },
      paper: { color: '#f4f4ef', roughness: 0.9 },
      edge: { hide: true },
      glassEdge: { color: '#c8d4d8', opacity: 0.35 },
    },
    post: { tone: 'neutral', ao: { radius: 0.9, intensity: 2.8, color: '#141a1d' }, bloom: { intensity: 0.25, threshold: 0.92 }, vignette: 0.18, noise: 0.02 },
    ui: 'light',
  },

  nightshift: {
    label: 'B · Night shift',
    blurb: 'Cinematic after-hours lab: dark room lit by instrument screens, LEDs and pools of task light.',
    bevel: true,
    detail: true,
    bg: { base: '#040607', trip: '#07060c', warm: '#0e0904' },
    fog: { near: 40, far: 120 },
    env: 0.22,
    shadows: true,
    practicals: true,
    lights: {
      ambient: 0.04,
      hemi: ['#8fb6c9', '#05080a', 0.18],
      key: { pos: [5, 12, 4], intensity: 0.45, color: '#bcd6ff' },
      rim: { pos: [-6, 4, -2], intensity: 0.25, color: '#7fd6c6' },
    },
    remap: {
      floor: { color: '#14181a', roughness: 0.32, map: 'concrete' },
      grid: { hide: true },
      wall: { color: '#15191b', roughness: 0.85 },
      wallEdge: { color: '#1d2427' },
      benchTop: { color: '#0e1113', roughness: 0.28, map: 'epoxy' },
      cabinet: { color: '#1b2023', roughness: 0.6 },
      shell: { color: '#d9dcd9', roughness: 0.35, map: 'grain' },
      shellMid: { color: '#9aa2a3', roughness: 0.45 },
      dark: { color: '#15191c', roughness: 0.45 },
      deck: { color: '#22282c', roughness: 0.45, metalness: 0.5 },
      vent: { color: '#5b6466', roughness: 0.6 },
      paper: { color: '#cfd2cc', roughness: 0.9 },
      edge: { hide: true },
      glassEdge: { color: '#7fd6c6', opacity: 0.3 },
    },
    post: { ao: { radius: 0.8, intensity: 2.6, color: '#000000' }, bloom: { intensity: 1.1, threshold: 0.55 }, vignette: 0.55, noise: 0.06 },
    ui: 'dark',
  },

  drawing: {
    label: 'C · Instrument drawing',
    blurb: 'Editorial technical illustration: warm clay model, ink linework, one signal-green accent.',
    bevel: true,
    detail: true,
    bg: { base: '#f3efe7', trip: '#ebe5da', warm: '#f2e8d8' },
    fog: { near: 90, far: 220 },
    env: 1.0,
    shadows: true,
    lights: {
      ambient: 0.3,
      hemi: ['#fffaf0', '#cdbfa9', 0.8],
      key: { pos: [-6, 12, 7], intensity: 1.8, color: '#fff3e2' },
      rim: { pos: [7, 6, -3], intensity: 0.3, color: '#ffffff' },
    },
    remap: {
      floor: { color: '#e2dccf', roughness: 1 },
      grid: { color: '#c9bfae', opacity: 0.8 },
      wall: { color: '#e9e3d8', roughness: 1 },
      wallEdge: { color: '#2b2824' },
      benchTop: { color: '#d8d0c1', roughness: 1 },
      cabinet: { color: '#ddd5c7', roughness: 1 },
      shell: { color: '#f3eee5', roughness: 0.95 },
      shellMid: { color: '#e2dacb', roughness: 0.95 },
      dark: { color: '#bfb4a3', roughness: 0.95 },
      deck: { color: '#cfc5b4', roughness: 0.95 },
      vent: { color: '#b3a895', roughness: 1 },
      paper: { color: '#faf7f1', roughness: 1 },
      edge: { color: '#2b2824', opacity: 0.7 },
      glassEdge: { color: '#2b2824', opacity: 0.6 },
    },
    clayAll: '#efe9df', // any other standard material becomes clay
    post: { tone: 'neutral', vignette: 0.1, noise: 0.025 }, // no AO: it erases the thin ink lines
    ui: 'paper',
  },
};

const param = typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('look') : null;
export const lookId = param && LOOKS[param] ? param : 'current';
export const look = LOOKS[lookId];
