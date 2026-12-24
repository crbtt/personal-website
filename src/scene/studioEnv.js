import * as THREE from 'three';

// A product-photo studio for reflections: a dark room with a few long, soft light panels, so metal and
// moulded plastic catch crisp strip highlights. Rendered once, at load, into the same kind of prefiltered
// map as the room environment (Stage → Environment), so it costs nothing extra per frame and needs no
// new shaders. Used by the bench beat's materials only (BenchLevel → useStudio).
const PANELS = [
  // [position, width, height, colour, strength]; every panel faces the origin
  [[0, 7, 1.5], 9, 1.6, '#eaf2ff', 16], // overhead strip, along the deck like its LED bar
  [[8, 2.5, 3], 1.4, 7, '#dcebff', 13], // tall strip, camera side
  [[-8, 2, 1], 1, 7, '#8fc4e6', 9], // cooler, narrower strip opposite, for an edge light
  [[1, 1.5, -9], 6, 0.8, '#7fb2cf', 4], // low glow from behind
];

export function studioEnv(gl) {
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
  return tex;
}
