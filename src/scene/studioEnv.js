import { useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { look } from './looks.js';
import { scrollState } from './store.js';

// A product-photo studio for reflections: a dark room with a few long, soft light panels, so metal and
// moulded plastic catch crisp strip highlights. Rendered once, at load, into the same kind of prefiltered
// map as the room environment (Stage → Environment), so it costs nothing extra per frame and needs no
// new shaders. Used by the bench and vial beats' own materials only (useStudio), which share one map.
const PANELS = [
  // [position, width, height, colour, strength]; every panel faces the origin
  [[0, 7, 1.5], 9, 1.6, '#eaf2ff', 16], // overhead strip, along the deck like its LED bar
  [[8, 2.5, 3], 1.4, 7, '#dcebff', 13], // tall strip, camera side
  [[-8, 2, 1], 1, 7, '#8fc4e6', 9], // cooler, narrower strip opposite, for an edge light
  [[1, 1.5, -9], 6, 0.8, '#7fb2cf', 4], // low glow from behind
];

const made = new WeakMap(); // one map per renderer
function studioEnv(gl) {
  if (made.has(gl)) return made.get(gl);
  const room = new THREE.Scene();
  room.background = new THREE.Color('#0b1115');
  const geo = new THREE.PlaneGeometry(1, 1);
  const mats = PANELS.map(([pos, w, h, color, k]) => {
    const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), side: THREE.DoubleSide });
    const m = new THREE.Mesh(geo, mat);
    m.position.set(...pos);
    m.scale.set(w, h, 1);
    m.lookAt(0, 0, 0);
    room.add(m);
    return mat;
  });
  const pmrem = new THREE.PMREMGenerator(gl);
  const tex = pmrem.fromScene(room, 0.02).texture;
  pmrem.dispose();
  geo.dispose();
  mats.forEach((m) => m.dispose());
  made.set(gl, tex);
  return tex;
}

// Puts the studio on a level's materials (an object of materials, or arrays of them), faded in by `at(t)`
// from the room's usual level. A material's own envMapIntensity (glass, liquids, steel) scales its share.
const STUDIO = 0.3;
export function useStudio(mats, at) {
  const gl = useThree((s) => s.gl);
  const list = useMemo(() => {
    if (!look.benchRig) return [];
    const env = studioEnv(gl);
    const all = Object.values(mats).flat().filter((m) => m.isMeshStandardMaterial);
    return all.map((m) => {
      const own = m.envMapIntensity;
      m.envMap = env;
      return { m, own };
    });
  }, [gl, mats]);
  useFrame(() => {
    const k = at(scrollState.t);
    for (const { m, own } of list) m.envMapIntensity = THREE.MathUtils.lerp(look.env ?? 0.45, STUDIO * own, k);
  });
}
