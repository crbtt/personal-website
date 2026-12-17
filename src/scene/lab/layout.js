// The lab's floor plan, in metres. Phase 2 (free-roam lab) reads the same layout,
// so stations stay in one place across both phases.
// Origin = top of the island bench, where the liquid handler sits. Floor is at y = FLOOR_Y.

export const FLOOR_Y = -0.9;
export const ROOM = { minX: -5, maxX: 5, minZ: -3.5, maxZ: 3.5, height: 3.0 };
export const BENCH_TOP = 0; // all bench tops

export const benches = [
  { id: 'back', x: -0.6, z: -2.75, w: 7.6, d: 0.85 }, // along the back wall
  { id: 'island', x: 0, z: 0, w: 2.8, d: 0.95 }, // liquid handler
  { id: 'intake', x: -3.6, z: 1.6, w: 1.6, d: 0.8 }, // sample receiving
];

export const stations = {
  qtof: { label: 'QTOF · HRMS', pos: [-3.1, 0, -2.75], status: 'running', beat: 'ms' },
  lcms: { label: 'LC-MS/MS', pos: [-1.35, 0, -2.75], status: 'running', beat: 'ms' },
  lcms2: { label: 'LC-MS/MS', pos: [0.75, 0, -2.75], status: 'idle', beat: 'ms' },
  qc: { label: 'Methods & QC', pos: [2.2, 0, -2.75], status: 'review', beat: 'molecule' },
  liquidHandler: { label: 'Liquid handler', pos: [0, 0, 0], status: 'batch 3 of 4', beat: 'bench' },
  intake: { label: 'Sample intake', pos: [-3.6, 0, 1.6], status: 'scanning', beat: 'vial' },
  rack: { label: 'LIMS server', pos: [4.1, FLOOR_Y, 2.2], status: 'online', beat: 'system' },
  door: { label: 'Outside', pos: [3.9, FLOOR_Y, -3.5], beat: 'door' },
};

// Where status tags and LIMS labels attach (top of each station).
export const tagAnchors = {
  qtof: [-3.1, 0.85, -2.75],
  lcms: [-1.35, 1.0, -2.75],
  lcms2: [0.75, 0.9, -2.75],
  qc: [2.2, 0.6, -2.75],
  liquidHandler: [0, 0.85, 0],
  intake: [-3.6, 0.6, 1.6],
  rack: [4.1, 1.25, 2.2],
};
// The fume hood on the left wall (LabDetails → FumeHood) opens toward +x. Its burner stands here,
// with the spice shelf around it.
export const hoodBurner = [-4.35, 0.04, -0.5];
// The hood's click target (Stage → PressHotspots): its opening, a box facing +x. `beat`: shown at rest
// on that beat only.
export const hoodOpening = { pos: [-4.1, 0.46, -0.5], w: 1.48, h: 0.84, rot: 0, side: true, beat: 0 };

// Practical lights (lab frame, metres). Rendered at stage level so the light count never changes
// between beats (Stage.jsx → PracticalLights); each sits under its visible source in LabDetails.
export const practicals = [
  { id: 'cabinetL', pos: [-3.2, 1.1, -3.07], color: '#ffd9a3', intensity: 1.6, distance: 2.2, decay: 2 }, // under-cabinet strip
  // over John's desk: a spot aimed down from the strip, so the desk, pinboard and diplomas take its
  // light (falling off down the wall) and every object casts a shadow away from it
  { id: 'cabinetR', pos: [2.15, 1.21, -3.1], color: '#ffd9a3', intensity: 2.0, distance: 2.8, decay: 2, spot: { target: [2.3, 0, -2.85], angle: 1.12, penumbra: 0.85 }, shadow: true, desk: 3.4 }, // desk: intensity at rest on the desk (keyframes → deskAt)
  { id: 'hood', pos: [-4.45, 1.3, -0.5], color: '#e6f3ff', intensity: 1.4, distance: 2, decay: 2, hood: 0.95, near: { pos: [-4.36, 0.86, -0.53], color: '#ffdcb0' } }, // fume-hood lamp (hood: intensity once the camera is at the burner; near: where and how warm it is by then, for a pool of light behind the shelf)
  { id: 'flame', pos: [-4.31, 0.185, -0.5], color: '#7fb4ff', intensity: 0.006, distance: 0.6, decay: 2, hood: 0.025, flame: true }, // the burner, flickering with it; low from afar, so the other beats keep their light
  { id: 'fridge', pos: [-4.44, 0.2, 2.95], color: '#d8f0ff', intensity: 0.8, distance: 1.4, decay: 2 }, // fridge interior
  { id: 'overhead', pos: [0, 2.4, 0.2], color: '#ffe2b8', intensity: 2.2, distance: 4, decay: 2 },
  { id: 'door', pos: [3.9, 0.5, -2.6], color: '#ffb347', intensity: 0.3, distance: 7, decay: 1.6, door: true }, // C.amber; driven by amber()
];

// Stations wired to the LIMS (floor traces run from each to the rack).
export const linked = ['qtof', 'lcms', 'lcms2', 'qc', 'liquidHandler', 'intake'];

// Backwards-compatible name used by the stage.
export const linkAnchors = tagAnchors;
