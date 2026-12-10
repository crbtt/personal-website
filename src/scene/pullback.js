import * as THREE from 'three';
import { cameraAt, keyframes } from './keyframes.js';
import { tagAnchors } from './lab/layout.js';
import { smooth } from './store.js';

// The data → system pull-back (t 5 → 6) as a match cut: the vortex core *is* the LIMS server.
//
// Every zoom level normally scales about the world origin, which in the lab is the liquid handler.
// For this one segment the stack is translated so the zoom-out is centred on the server instead:
// the core sits at the server's spot in the lab, and from the moment the camera has turned to the
// top-down angle (the system keyframe's `via`) it holds the same place on screen that the server
// takes in the system shot, while the lab assembles around it.
//
// In lab units, the camera target drifts from the server toward the system shot's target in
// proportion to the frame size (so the core keeps a fixed offset from the frame centre), and the
// world is laid out so the camera's own pose, from cameraAt(), is untouched.
//
//   core: world position of the molecule / data level's origin (the core)
//   lab:  world offset for the lab-scale levels (lab, bench, vial) and their anchors
// Both are zero outside the segment.

const SERVER = new THREE.Vector3(...tagAnchors.rack);
const DATA = keyframes.findIndex((k) => k.beat === 'data');
const DATA_T = new THREE.Vector3(...keyframes[DATA].target);
const SYS = keyframes[DATA + 1];
const SYS_T = new THREE.Vector3(...SYS.target);
const SYS_FRAME = SYS.dist * Math.tan(THREE.MathUtils.degToRad(SYS.fov / 2));
const TO_SYS = SYS_T.clone().sub(SERVER);

const state = { t: NaN, core: new THREE.Vector3(), lab: new THREE.Vector3(), k: 0 };
const tmp = new THREE.Vector3();

export function pullbackAt(t) {
  if (t === state.t) return state;
  state.t = t;
  const k = t - DATA;
  state.k = k;
  if (!(k > 0 && k < 1)) {
    state.core.set(0, 0, 0);
    state.lab.set(0, 0, 0);
    return state;
  }
  const cam = cameraAt(t);
  const s = Math.pow(10, 1 - cam.d); // lab scale
  // e: the core slides from frame centre to the server's screen spot over the first third
  const e = smooth(k / 0.35);
  const frame = cam.dist * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
  const w = e * Math.min(1, frame / (s * SYS_FRAME));
  // core = target − (1 − e)·dataTarget − s·w·(sysTarget − server)
  state.core.set(...cam.target).addScaledVector(DATA_T, -(1 - e)).addScaledVector(TO_SYS, -s * w);
  // the lab is placed so its server lands on the core
  state.lab.copy(state.core).addScaledVector(tmp.copy(SERVER), -s);
  return state;
}
