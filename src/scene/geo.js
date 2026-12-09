import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { look } from './looks.js';

// Box geometry for instruments and furniture. In looks with `bevel`, corners get a small radius
// (about 12% of the thinnest side, capped) so edges catch light like moulded or folded parts.
// `scale` is the size of one unit in metres (lab = 1, liquid-handler level = 0.1), so the radius
// stays physically plausible at every zoom level.
const cache = new Map();
export function boxGeo(w, h, d, scale = 1) {
  const key = `${w}|${h}|${d}|${scale}|${look.bevel ? 1 : 0}`;
  if (cache.has(key)) return cache.get(key);
  let g;
  if (look.bevel) {
    const min = Math.min(w, h, d);
    const r = Math.min(min * 0.12, 0.012 / scale, min * 0.49);
    g = r > 1e-4 ? new RoundedBoxGeometry(w, h, d, 3, r) : new THREE.BoxGeometry(w, h, d);
  } else {
    g = new THREE.BoxGeometry(w, h, d);
  }
  cache.set(key, g);
  return g;
}
