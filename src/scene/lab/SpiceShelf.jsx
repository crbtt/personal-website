import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { boxGeo } from '../geo.js';
import { scrollState } from '../store.js';
import { levelOpacityOf } from '../levelOpacity.js';
import { spiceLabels } from '../../content.js';
import { shell, lathe, rounded, facingPatch } from './glass.js';
import { powderTex, labelTex, drawLabel, labelFonts } from './spiceTextures.js';

// Reagent bottles of spices around the burner: five on a steel shelf, three on the bench. Their labels
// show the same scaled weights as the recipe menu (scrollState.labels, written by RecipesPage); when it
// is null, names only. In Burner's frame: origin at the burner's foot, metres, +x toward the camera.

const BIG = [0.045, 0.135];
const SMALL = [0.042, 0.125];
const SHELF_Y = 0.354;
// id: the ingredient (recipes.js); fill: share of the bottle's height
const BOTTLES = [
  { id: 'sweet', pos: [-0.205, SHELF_Y, 0.21], size: BIG, fill: 0.66, color: '#bd2c0b' },
  { id: 'hot', pos: [-0.205, SHELF_Y, 0.09], size: BIG, fill: 0.6, color: '#9c200a' },
  { id: 'caraway', pos: [-0.205, SHELF_Y, -0.03], size: BIG, fill: 0.58, color: '#a67330' },
  { id: 'marjoram', pos: [-0.205, SHELF_Y, -0.15], size: BIG, fill: 0.66, color: '#7d8c37' },
  { id: 'pepper', pos: [-0.205, SHELF_Y, -0.27], size: BIG, fill: 0.6, color: '#453c34' },
  { id: 'cayenne', pos: [-0.055, 0, -0.135], size: SMALL, fill: 0.57, color: '#c8400f' },
  { id: 'salt', pos: [-0.095, 0, -0.23], size: SMALL, fill: 0.64, color: '#ebe7dc' },
  { id: 'flour', pos: [-0.12, 0, -0.32], size: SMALL, fill: 0.66, color: '#ebe1ce' },
];
const LABEL = { from: 0.07, to: 0.42, deg: 92 }; // share of the bottle's height; degrees around it
const SHELF = { x: -0.21, y: 0.35, z: -0.03, d: 0.105, w: 0.66 };
const ENDS = [0.29, -0.35];

// the profiles at the larger size; the smaller bottles are the same geometry scaled
const [R, H] = BIG;
const at = (pts) => pts.map(([r, y]) => [Math.max(0.0001, r * R), y * H]);

function useParts() {
  return useMemo(() => {
    const grain = powderTex();
    const steel = { metalness: 0.65, roughness: 0.42 };
    const wall = 0.003;
    return {
      geo: {
        bottle: lathe(rounded(at([[0, 0], [1, 0], [1, 0.66], [0.5, 0.86], [0.46, 0.93], [0.6, 0.95], [0.6, 1]]), 0.005), 48),
        stopper: lathe(rounded(at([[0.36, 0.95], [0.36, 1], [0.3, 1.07], [0.62, 1.12], [0.62, 1.2], [0, 1.22]]), 0.0025), 40),
        // 1 tall, scaled to the fill: rounded at the foot, slightly domed on top
        powder: lathe([[0.0001, 0.03], [R * 0.8, 0.03], [R - wall, 0.09], [R - wall, 0.96], [R * 0.82, 0.985], [R * 0.5, 1], [0.0001, 1.012]], 40),
        label: facingPatch(R * 1.006, H * (LABEL.to - LABEL.from), LABEL.deg),
      },
      mat: {
        glass: new THREE.MeshStandardMaterial({ color: '#a9b4b0', transparent: true, opacity: 0.02, roughness: 0.05, depthWrite: false, side: THREE.DoubleSide }),
        outline: shell('#f3efe4', 0.6, { power: 5, rim: true, glint: [H * 0.46, H * 0.74] }),
        rim: shell('#f3efe4', 0.55, { power: 4.6, rim: true, glint: [H * 1.1, H * 1.2] }),
        powder: new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, map: grain, bumpMap: grain, bumpScale: 1.6 }),
        steel: new THREE.MeshStandardMaterial({ color: '#b9bab8', ...steel }),
        labels: BOTTLES.map((b) => new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.95, map: labelTex(spiceLabels[b.id]) })),
      },
    };
  }, []);
}

const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), COL = new THREE.Color();

export default function SpiceShelf(props) {
  const { geo, mat } = useParts();
  const root = useRef();
  const inst = useRef([]);
  const live = useRef({ drawn: BOTTLES.map(() => ''), stale: [] });

  useLayoutEffect(() => {
    const [bottle, bottleRim, stopper, stopperRim, powder] = inst.current;
    BOTTLES.forEach(({ pos, size: [r, h], fill, color }, i) => {
      P.set(...pos);
      M.compose(P, Q, S.set(r / R, h / H, r / R));
      for (const m of [bottle, bottleRim, stopper, stopperRim]) m.setMatrixAt(i, M);
      powder.setMatrixAt(i, M.compose(P, Q, S.set(r / R, h * fill, r / R)));
      powder.setColorAt(i, COL.set(color));
    });
    inst.current.forEach((m) => {
      m.instanceMatrix.needsUpdate = true;
      m.computeBoundingSphere();
    });
    powder.instanceColor.needsUpdate = true;
  }, []);

  // the first drawing may have used a fallback face: redraw once the fonts are in
  useEffect(() => {
    let on = true;
    labelFonts().then(() => on && (live.current.stale = BOTTLES.map((_, i) => i)));
    return () => (on = false);
  }, []);

  useFrame(() => {
    const o = root.current ? levelOpacityOf(root.current) : 0;
    if (o < 0.01) return;
    mat.outline.uniforms.uOpacity.value = mat.outline.userData.base * o;
    mat.rim.uniforms.uOpacity.value = mat.rim.userData.base * o;
    // at most two labels a frame: each redraw uploads a texture
    const s = live.current;
    let left = 2;
    for (let i = 0; i < BOTTLES.length && left; i++) {
      const text = scrollState.labels?.[BOTTLES[i].id] ?? '';
      if (text === s.drawn[i] && !s.stale.includes(i)) continue;
      const tex = mat.labels[i].map;
      drawLabel(tex.image.getContext('2d'), spiceLabels[BOTTLES[i].id], text);
      tex.needsUpdate = true;
      s.drawn[i] = text;
      s.stale = s.stale.filter((k) => k !== i);
      left--;
    }
  });

  const many = (k, g, m, order) => <instancedMesh key={k} ref={(el) => (inst.current[k] = el)} args={[g, m, BOTTLES.length]} renderOrder={order} />;
  return (
    <group ref={root} {...props}>
      <mesh position={[SHELF.x, SHELF.y, SHELF.z]} material={mat.steel} geometry={boxGeo(SHELF.d, 0.007, SHELF.w, 1)} />
      {ENDS.map((z) => (
        <group key={z}>
          <mesh position={[SHELF.x, SHELF.y + 0.025, z]} material={mat.steel} geometry={boxGeo(SHELF.d, 0.05, 0.004, 1)} />
          <mesh position={[-0.25, SHELF.y / 2, z]} material={mat.steel}><cylinderGeometry args={[0.0045, 0.0045, SHELF.y, 16]} /></mesh>
        </group>
      ))}
      {many(0, geo.bottle, mat.glass, 5)}
      {many(1, geo.bottle, mat.outline, 6)}
      {many(2, geo.stopper, mat.glass, 5)}
      {many(3, geo.stopper, mat.rim, 6)}
      {many(4, geo.powder, mat.powder, 0)}
      {BOTTLES.map(({ id, pos: [x, y, z], size: [r, h] }, i) => (
        <mesh key={id} geometry={geo.label} material={mat.labels[i]} position={[x, y + (h * (LABEL.from + LABEL.to)) / 2, z]} scale={[r / R, h / H, r / R]} />
      ))}
    </group>
  );
}
