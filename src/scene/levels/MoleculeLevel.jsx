import { useMemo, useRef, useLayoutEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { C } from '../palette.js';
import { scrollState, smooth } from '../store.js';
import { levelOpacityOf } from '../levelOpacity.js';

// ~1 nm: a small molecule as a ball-and-stick model. Leaving this beat it morphs into a
// graph / neural-net view, then dissolves into data that streams up and out.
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

const ELEMENT_COLOR = { C: C.ink, N: C.signal, O: C.flag, F: '#3fe0c5' };

export default function MoleculeLevel({ lite }) {
  const groupRef = useRef();
  const spin = useRef();
  const atomsRef = useRef();
  const bondsRef = useRef();
  const { atoms, bonds } = useMemo(buildMolecule, []);
  const graph = useMemo(() => graphLayout(atoms.length), [atoms.length]);

  const atomMat = useMemo(() => {
    const m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.35, metalness: 0.1, emissive: '#0c1a10', transparent: true });
    m.userData.dynamic = true;
    return m;
  }, []);
  // electron-density halos: soft additive clouds around every atom (look B blended into A)
  const haloRef = useRef();
  const haloMat = useMemo(() => {
    const m = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.1, depthWrite: false, blending: THREE.AdditiveBlending });
    m.userData.dynamic = true;
    return m;
  }, []);
  const shellMat = useMemo(() => {
    const m = new THREE.MeshBasicMaterial({ color: C.signal, transparent: true, opacity: 0.12, wireframe: true });
    m.userData.dynamic = true;
    return m;
  }, []);
  const shellRef = useRef();
  const bondMat = useMemo(() => {
    const m = new THREE.MeshStandardMaterial({ color: '#9fb4ad', roughness: 0.5, transparent: true });
    m.userData.dynamic = true;
    return m;
  }, []);
  const netGeo = useMemo(() => {
    const pts = [];
    for (let li = 0; li < graph.layers.length - 1; li++)
      for (const a of graph.layers[li]) for (const b of graph.layers[li + 1]) pts.push(...graph.pos[a], ...graph.pos[b]);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    return g;
  }, [graph]);
  const netMat = useMemo(() => {
    const m = new THREE.LineBasicMaterial({ color: C.signal, transparent: true, opacity: 0 });
    m.userData.dynamic = true;
    return m;
  }, []);

  // data stream particles
  const N = lite ? 260 : 700;
  const dataGeo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const p = new Float32Array(N * 3);
    g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    return g;
  }, [N]);
  const dataSeeds = useMemo(() => Array.from({ length: N }, () => [Math.random(), Math.random(), Math.random()]), [N]);
  const dataMat = useMemo(() => {
    const m = new THREE.PointsMaterial({ color: C.signal, size: 0.09, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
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

    if (spin.current) {
      spin.current.rotation.y = (1 - m) * Math.sin(time * 0.25) * 0.9;
      spin.current.rotation.x = (1 - m) * Math.sin(time * 0.17) * 0.3;
    }

    const { o, a, b, up, cur } = tmp;
    atoms.forEach((at, i) => {
      const g = graph.pos[i];
      const rise = f * (2.5 + ((i * 7) % 5));
      cur[i].set(
        THREE.MathUtils.lerp(at[0], g[0], m),
        THREE.MathUtils.lerp(at[1], g[1], m) + rise,
        THREE.MathUtils.lerp(at[2], g[2], m)
      );
      o.position.copy(cur[i]);
      const r = (at[3] === 'C' ? 0.34 : 0.4) * (1 - 0.35 * m) * (1 - f);
      o.scale.setScalar(Math.max(r, 0.0001));
      o.rotation.set(0, 0, 0);
      o.updateMatrix();
      atomsRef.current.setMatrixAt(i, o.matrix);
      o.scale.setScalar(Math.max(0.0001, (at[3] === 'C' ? 0.95 : 1.1) * (1 - 0.4 * m) * (1 - f)));
      o.updateMatrix();
      haloRef.current.setMatrixAt(i, o.matrix);
      o.scale.setScalar(Math.max(0.0001, (at[3] === 'C' ? 0.75 : 0.85) * (1 - m) * (1 - f)));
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
    haloMat.opacity = lvl * 0.13 * (1 - f) * (0.85 + 0.15 * Math.sin(time * 1.3));
    shellMat.opacity = lvl * 0.1 * (1 - m);
    bondMat.opacity = lvl * (1 - f) * 0.95;
    netMat.opacity = lvl * m * (1 - f) * 0.35;

    // data rising: emitted from the graph nodes, looping upward
    const pos = dataGeo.attributes.position.array;
    for (let i = 0; i < N; i++) {
      const s = dataSeeds[i];
      const src = graph.pos[i % graph.pos.length];
      const y = ((time * (0.6 + s[0] * 0.9) + s[1] * 9) % 9);
      pos[i * 3] = src[0] * (1 - y / 12) + (s[2] - 0.5) * 0.5;
      pos[i * 3 + 1] = src[1] * 0.4 + y;
      pos[i * 3 + 2] = (s[0] - 0.5) * 0.8;
    }
    dataGeo.attributes.position.needsUpdate = true;
    dataMat.opacity = lvl * smooth((t - 4.45) / 0.5) * 0.9;
  });

  return (
    <group ref={groupRef}>
      <group ref={spin}>
        <instancedMesh ref={atomsRef} args={[null, null, atoms.length]} material={atomMat}>
          <sphereGeometry args={[1, 24, 16]} />
        </instancedMesh>
        <instancedMesh ref={bondsRef} args={[null, null, bonds.length]} material={bondMat}>
          <cylinderGeometry args={[0.07, 0.07, 1, 8]} />
        </instancedMesh>
        <lineSegments geometry={netGeo} material={netMat} />
        <instancedMesh ref={haloRef} args={[null, null, atoms.length]} material={haloMat}>
          <sphereGeometry args={[1, 20, 14]} />
        </instancedMesh>
        <instancedMesh ref={shellRef} args={[null, null, atoms.length]} material={shellMat}>
          <icosahedronGeometry args={[1, 1]} />
        </instancedMesh>
      </group>
      <points geometry={dataGeo} material={dataMat} frustumCulled={false} />
    </group>
  );
}
