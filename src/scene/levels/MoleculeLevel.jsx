import { useMemo, useRef, useLayoutEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { C } from '../palette.js';
import { scrollState, smooth, moleculeAt } from '../store.js';
import { levelOpacityOf } from '../levelOpacity.js';
import { useStudio } from '../studioEnv.js';
import DataField from './DataField.jsx';

// ~1 nm: a small molecule as a ball-and-stick model. Leaving this beat it morphs into a
// graph / neural-net view, then each atom breaks into binary digits that stream into one core
// (DataField).
// Morph and dissolve are driven by scroll position (beat index 4 = molecule, 5 = data).

function buildMolecule() {
  const atoms = []; // [x, y, z, element]
  const bonds = [];
  const ring = (cx, rot) => {
    const start = atoms.length;
    for (let i = 0; i < 6; i++) {
      const a = rot + (i / 6) * Math.PI * 2;
      atoms.push([cx + Math.cos(a) * 0.9, Math.sin(a) * 0.9, (i % 2 ? 0.12 : -0.12), 'C']);
      bonds.push([start + i, start + ((i + 1) % 6)]);
    }
    return start;
  };
  const r1 = ring(-1.75, 0);
  const r2 = ring(1.75, Math.PI);
  const l1 = atoms.push([-0.5, 0.35, 0.2, 'C']) - 1;
  const l2 = atoms.push([0.5, -0.35, -0.2, 'N']) - 1;
  bonds.push([r1, l1], [l1, l2], [l2, r2]);
  const o1 = atoms.push([-0.5, 1.35, 0.35, 'O']) - 1;
  bonds.push([l1, o1]);
  const o2 = atoms.push([-1.75 + Math.cos(2.09) * 1.9, Math.sin(2.09) * 1.9, 0, 'O']) - 1;
  bonds.push([r1 + 2, o2]);
  const n2 = atoms.push([1.75 + Math.cos(Math.PI + 2.09) * 1.9, Math.sin(Math.PI + 2.09) * 1.9, 0, 'N']) - 1;
  bonds.push([r2 + 2, n2]);
  const f1 = atoms.push([-1.75 + Math.cos(4.19) * 1.9, Math.sin(4.19) * 1.9, 0.1, 'F']) - 1;
  bonds.push([r1 + 4, f1]);
  return { atoms, bonds };
}

function graphLayout(n) {
  // four layers, like a small network: 4 · 5 · 5 · rest
  const sizes = [4, 5, 5, n - 14];
  const out = [];
  const layers = [];
  let k = 0;
  sizes.forEach((size, li) => {
    const layer = [];
    for (let j = 0; j < size; j++) {
      out.push([-3.3 + li * 2.2, (j - (size - 1) / 2) * 0.95, 0]);
      layer.push(k++);
    }
    layers.push(layer);
  });
  return { pos: out, layers };
}

const TURN = THREE.MathUtils.degToRad(4); // rad per second
// Depth-of-field weight on the molecule (Post.jsx): on at the molecule's rest, off either side.
export const moleculeFocus = new THREE.Vector3(0, 0, 0);
export const moleculeDofAt = (t) => 1 - smooth((Math.abs(t - 4) - 0.12) / 0.3);

const ELEMENT_COLOR = { C: C.ink, N: C.signal, O: C.flag, F: '#3fe0c5' };

export default function MoleculeLevel({ lite }) {
  const groupRef = useRef();
  const spin = useRef();
  const atomsRef = useRef();
  const bondsRef = useRef();
  const netRef = useRef();
  const { atoms, bonds } = useMemo(buildMolecule, []);
  const graph = useMemo(() => graphLayout(atoms.length), [atoms.length]);

  // rendered atoms: a clear lacquer over the element colour, so each reads as a solid ball
  const atomMat = useMemo(() => {
    const m = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.26, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 1.3, sheen: 0.3, sheenRoughness: 0.5, sheenColor: '#d8ffe8', emissive: '#0c1a10', transparent: true });
    m.userData.dynamic = true;
    return m;
  }, []);
  // electron-density halos: soft additive clouds around every atom. Back faces only, so the glow
  // sits behind each atom (its front half would wash green over the ball).
  const haloRef = useRef();
  const haloMat = useMemo(() => {
    const m = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.1, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.BackSide });
    m.userData.dynamic = true;
    return m;
  }, []);
  const shellMat = useMemo(() => {
    const m = new THREE.MeshBasicMaterial({ color: C.signal, transparent: true, opacity: 0.12, wireframe: true, depthWrite: false });
    m.userData.dynamic = true;
    return m;
  }, []);
  const shellRef = useRef();
  const bondMat = useMemo(() => {
    const m = new THREE.MeshStandardMaterial({ color: '#9fb4ad', roughness: 0.5, transparent: true });
    m.userData.dynamic = true;
    return m;
  }, []);
  useStudio(useMemo(() => ({ atomMat, bondMat }), [atomMat, bondMat]), moleculeAt);
  const netGeo = useMemo(() => {
    const pts = [];
    for (let li = 0; li < graph.layers.length - 1; li++)
      for (const a of graph.layers[li]) for (const b of graph.layers[li + 1]) pts.push(...graph.pos[a], ...graph.pos[b]);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    return g;
  }, [graph]);
  const netMat = useMemo(() => {
    // no depth writes: invisible lines would otherwise still darken the frame through AO
    const m = new THREE.LineBasicMaterial({ color: C.signal, transparent: true, opacity: 0, depthWrite: false });
    m.userData.dynamic = true;
    return m;
  }, []);


  useLayoutEffect(() => {
    const col = new THREE.Color();
    atoms.forEach((a, i) => {
      atomsRef.current.setColorAt(i, col.set(ELEMENT_COLOR[a[3]]));
      haloRef.current.setColorAt(i, col.set(ELEMENT_COLOR[a[3]]).multiplyScalar(0.55));
    });
    atomsRef.current.instanceColor.needsUpdate = true;
    haloRef.current.instanceColor.needsUpdate = true;
  }, [atoms]);

  const tmp = useMemo(
    () => ({ o: new THREE.Object3D(), a: new THREE.Vector3(), b: new THREE.Vector3(), up: new THREE.Vector3(0, 1, 0), cur: atoms.map(() => new THREE.Vector3()) }),
    [atoms]
  );

  useFrame(({ clock }) => {
    const time = clock.elapsedTime;
    const t = scrollState.t;
    const lvl = levelOpacityOf(groupRef.current);
    const m = smooth((t - 4.05) / 0.55); // morph to graph
    const f = smooth((t - 4.55) / 0.45); // dissolve into data

    // a slow turn, about 4° a second, so the rings and bonds read in depth; it unwinds to face the
    // camera as the molecule becomes a graph (wrapping by a full turn is invisible while m = 0)
    if (spin.current) {
      const turn = THREE.MathUtils.euclideanModulo(time * TURN + Math.PI, Math.PI * 2) - Math.PI;
      spin.current.rotation.y = (1 - m) * turn;
      spin.current.rotation.x = (1 - m) * Math.sin(time * 0.17) * 0.22;
    }

    const { o, a, b, up, cur } = tmp;
    atoms.forEach((at, i) => {
      const g = graph.pos[i];
      cur[i].set(
        THREE.MathUtils.lerp(at[0], g[0], m),
        THREE.MathUtils.lerp(at[1], g[1], m),
        THREE.MathUtils.lerp(at[2], g[2], m)
      );
      o.position.copy(cur[i]);
      const r = (at[3] === 'C' ? 0.34 : 0.4) * (1 - 0.35 * m) * (1 - f);
      o.scale.setScalar(Math.max(r, 0.0001));
      o.rotation.set(0, 0, 0);
      o.updateMatrix();
      atomsRef.current.setMatrixAt(i, o.matrix);
      // halos calm down as it becomes a graph, so the network reads cleanly
      o.scale.setScalar(Math.max(0.0001, (at[3] === 'C' ? 0.95 : 1.1) * (1 - 0.55 * m) * (1 - f)));
      o.updateMatrix();
      haloRef.current.setMatrixAt(i, o.matrix);
      // one shell per heteroatom (N, O, F: the atoms a chemist reads first); carbons get none
      o.scale.setScalar(at[3] === 'C' ? 0.0001 : Math.max(0.0001, 0.85 * (1 - m) * (1 - f)));
      o.updateMatrix();
      shellRef.current.setMatrixAt(i, o.matrix);
    });
    atomsRef.current.instanceMatrix.needsUpdate = true;
    haloRef.current.instanceMatrix.needsUpdate = true;
    shellRef.current.instanceMatrix.needsUpdate = true;

    bonds.forEach(([i, j], k) => {
      a.copy(cur[i]);
      b.copy(cur[j]);
      const len = a.distanceTo(b);
      o.position.copy(a).add(b).multiplyScalar(0.5);
      o.quaternion.setFromUnitVectors(up, b.clone().sub(a).normalize());
      o.scale.set(1 - 0.5 * m, len * (1 - f), 1 - 0.5 * m);
      o.updateMatrix();
      bondsRef.current.setMatrixAt(k, o.matrix);
    });
    bondsRef.current.instanceMatrix.needsUpdate = true;

    atomMat.opacity = lvl * (1 - f);
    haloMat.opacity = lvl * 0.065 * (1 - 0.6 * m) * (1 - f) * (0.85 + 0.15 * Math.sin(time * 1.3));
    shellMat.opacity = lvl * 0.06 * (1 - m);
    bondMat.opacity = lvl * (1 - f) * 0.95;
    netMat.opacity = lvl * m * (1 - f) * 0.35;
    if (netRef.current) netRef.current.visible = netMat.opacity > 0.002;
    // the shrunken atoms and bonds are gone once the data has taken over
    atomsRef.current.visible = bondsRef.current.visible = f < 0.999;
  });

  return (
    <group ref={groupRef}>
      <group ref={spin}>
        <instancedMesh ref={atomsRef} args={[null, null, atoms.length]} material={atomMat}>
          <sphereGeometry args={[1, 32, 24]} />
        </instancedMesh>
        <instancedMesh ref={bondsRef} args={[null, null, bonds.length]} material={bondMat}>
          {/* thin capsules, one unit long, stretched to each bond's length */}
          <capsuleGeometry args={[0.055, 0.89, 4, 12]} />
        </instancedMesh>
        <lineSegments ref={netRef} geometry={netGeo} material={netMat} />
        <instancedMesh ref={haloRef} args={[null, null, atoms.length]} material={haloMat}>
          <sphereGeometry args={[1, 20, 14]} />
        </instancedMesh>
        <instancedMesh ref={shellRef} args={[null, null, atoms.length]} material={shellMat}>
          <icosahedronGeometry args={[1, 1]} />
        </instancedMesh>
      </group>
      <DataField anchors={graph.pos} lite={lite} />
    </group>
  );
}
