import { useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { look } from './looks.js';
import { scrollState } from './store.js';

// A product-photo studio for reflections: a dark room with a few long, soft light panels, so metal and
// moulded plastic catch crisp strip highlights. Rendered once, at load, into the same kind of prefiltered
// map as the room environment (Stage → Environment), so it costs nothing extra per frame and needs no
// new shaders. Used by the bench, vial and molecule beats' own materials (`cool`, one shared map) and the mass spec's (`warm`).
const ROOMS = {
  // panels: [position, width, height, colour, strength]; every panel faces the origin
  cool: { bg: '#0b1115', panels: [
    [[0, 7, 1.5], 9, 1.6, '#eaf2ff', 16], // overhead strip, along the deck like its LED bar
    [[8, 2.5, 3], 1.4, 7, '#dcebff', 13], // tall strip, camera side
    [[-8, 2, 1], 1, 7, '#8fc4e6', 9], // cooler, narrower strip opposite, for an edge light
    [[1, 1.5, -9], 6, 0.8, '#7fb2cf', 4], // low glow from behind
  ] },
  // placed for the mass-spec camera (+x, -z, looking back along the rods), so the gold has something bright to mirror
  warm: { bg: '#1a140c', panels: [
    [[0, 7, -2], 12, 1.2, '#fff8e4', 16], // overhead strip along the rods: one crisp line down each
    [[-6.5, 2, -6.5], 8, 5, '#eef2c8', 4], // broad soft box where the rods' near faces mirror it: the body of the gold
    [[0, -6, -5], 12, 2, '#cfb070', 2], // bronze bounce from below
    [[-5, 3, 7], 1.2, 7, '#bcd6ea', 6], // cool edge light from behind, to set steel off from gold
  ] },
};

const made = new WeakMap(); // one map of each kind per renderer
function studioEnv(gl, kind) {
  if (!made.has(gl)) made.set(gl, {});
  const maps = made.get(gl);
  if (maps[kind]) return maps[kind];
  const room = new THREE.Scene();
  room.background = new THREE.Color(ROOMS[kind].bg);
  const geo = new THREE.PlaneGeometry(1, 1);
  const mats = ROOMS[kind].panels.map(([pos, w, h, color, k]) => {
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
  maps[kind] = tex;
  return tex;
}

// Puts the studio on a level's materials (an object of materials, or arrays of them), faded in by `at(t)`
// from the room's usual level. A material's own envMapIntensity (glass, liquids, steel) scales its share.
// `release`: hand the materials back to the room's map outside the beat, for a level that stays in view after it.
const STUDIO = 0.3;
export function useStudio(mats, at, { kind = 'cool', release = false } = {}) {
  const gl = useThree((s) => s.gl);
  const list = useMemo(() => {
    if (!look.benchRig) return [];
    const env = studioEnv(gl, kind);
    const all = Object.values(mats).flat().filter((m) => m.isMeshStandardMaterial);
    return all.map((m) => {
      const own = m.envMapIntensity;
      m.envMap = env;
      return { m, own, env };
    });
  }, [gl, mats, kind]);
  useFrame(() => {
    const k = at(scrollState.t);
    for (const { m, own, env } of list) {
      m.envMapIntensity = THREE.MathUtils.lerp(look.env ?? 0.45, STUDIO * own, k);
      if (release) m.envMap = k > 0 ? env : null; // same shader either way, so no recompile
    }
  });
}
