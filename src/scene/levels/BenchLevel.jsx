import { useMemo, useRef, useLayoutEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { C } from '../palette.js';
import { boxGeo } from '../geo.js';
import { look } from '../looks.js';
import { labelTex } from '../textures.js';

// ~1 m: the liquid handler, in the 7b look. Modelled on a Hamilton deck with the lab's own
// 3D-printed vial fixture at the centre. 1 unit = 10 cm.
// The deck top sits at y = -0.2 so the vial at the origin (drawn by the next level) stands on it.
const DECK = -0.2;
const PITCH = 0.09; // 9 mm well pitch

function useMats() {
  return useMemo(() => {
    const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.5, metalness: 0.05, ...o });
    return {
      shell: std('#dfe6e7', { roughness: 0.4 }),
      shellMid: std('#b9c5c7'),
      deck: std('#1d2a2d', { roughness: 0.7 }),
      rail: std('#2c3c40', { roughness: 0.6, metalness: 0.3 }),
      carrier: std('#3a4d52', { roughness: 0.55 }),
      plate: std('#eef3f2', { roughness: 0.35 }),
      well: new THREE.MeshBasicMaterial({ color: '#ffffff' }),
      tip: std('#e8eeee', { roughness: 0.3 }),
      tipRack: std('#2b3b3f'),
      trough: std('#d6dfe0', { roughness: 0.3 }),
      liquidA: std(C.signal, { emissive: C.signal, emissiveIntensity: 0.25, transparent: true, opacity: 0.8 }),
      liquidB: std('#9fe7d8', { emissive: '#9fe7d8', emissiveIntensity: 0.2, transparent: true, opacity: 0.8 }),
      fixture: std('#a8e04a', { roughness: 0.65, emissive: '#7fb32a', emissiveIntensity: 0.12 }),
      vial: std('#e9f2ef', { transparent: true, opacity: 0.5, roughness: 0.1 }),
      vialCap: std('#2c3f3a'),
      metal: std('#c9d2d3', { metalness: 0.7, roughness: 0.25 }),
      dark: std('#162225'),
      glass: new THREE.MeshStandardMaterial({ color: '#cfe7e0', transparent: true, opacity: 0.1, roughness: 0.05, metalness: 0.1, depthWrite: false, side: THREE.DoubleSide }),
      edge: new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.3 }),
      glassEdge: new THREE.LineBasicMaterial({ color: '#9fe7d8', transparent: true, opacity: 0.6 }),
      green: new THREE.MeshBasicMaterial({ color: C.signal }),
    };
  }, []);
}

function EBox({ size, pos, mat, edge }) {
  const geo = useMemo(() => boxGeo(size[0], size[1], size[2], 0.1), [size[0], size[1], size[2]]); // eslint-disable-line react-hooks/exhaustive-deps
  const eg = useMemo(() => (edge ? new THREE.EdgesGeometry(new THREE.BoxGeometry(...size)) : null), [size[0], size[1], size[2], edge]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <group position={pos}>
      <mesh geometry={geo} material={mat} />
      {eg && <lineSegments geometry={eg} material={edge} />}
    </group>
  );
}

// All the wells of every plate in one draw call.
function Wells({ plates, mats }) {
  const ref = useRef();
  const count = plates.length * 96;
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    const col = new THREE.Color();
    let i = 0;
    plates.forEach(([px, pz, fill]) => {
      for (let r = 0; r < 8; r++)
        for (let c = 0; c < 12; c++) {
          m.makeTranslation(px + (c - 5.5) * PITCH, DECK + 0.33, pz + (r - 3.5) * PITCH);
          ref.current.setMatrixAt(i, m);
          ref.current.setColorAt(i, col.set(fill(r, c) ? C.signal : '#30474c'));
          i++;
        }
    });
    ref.current.instanceMatrix.needsUpdate = true;
    ref.current.instanceColor.needsUpdate = true;
  }, [plates]);
  return (
    <instancedMesh ref={ref} args={[null, null, count]} material={mats.well}>
      <cylinderGeometry args={[0.033, 0.033, 0.012, 10]} />
    </instancedMesh>
  );
}

function Tips({ racks, mats }) {
  const ref = useRef();
  const count = racks.length * 96;
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    let i = 0;
    racks.forEach(([px, pz, used]) => {
      for (let r = 0; r < 8; r++)
        for (let c = 0; c < 12; c++) {
          const present = c >= used;
          m.makeTranslation(px + (c - 5.5) * PITCH, DECK + 0.42, pz + (r - 3.5) * PITCH);
          if (!present) m.scale(new THREE.Vector3(0.0001, 0.0001, 0.0001));
          ref.current.setMatrixAt(i++, m);
        }
    });
    ref.current.instanceMatrix.needsUpdate = true;
  }, [racks]);
  return (
    <instancedMesh ref={ref} args={[null, null, count]} material={mats.tip}>
      <cylinderGeometry args={[0.03, 0.012, 0.32, 8]} />
    </instancedMesh>
  );
}


// Deck track numbers along the front edge (a printed strip, as on a real deck).
let trackTex;
function trackStrip() {
  if (trackTex) return trackTex;
  const c = document.createElement('canvas');
  c.width = 1024; c.height = 48;
  const g = c.getContext('2d');
  g.fillStyle = '#e9ecea'; g.fillRect(0, 0, 1024, 48);
  g.fillStyle = '#20282b'; g.font = '600 20px IBM Plex Mono, monospace';
  for (let i = 1; i <= 30; i++) {
    const x = (i - 0.5) * (1024 / 30);
    g.fillRect(x - 1, 0, 2, 12);
    if (i % 5 === 0 || i === 1) g.fillText(String(i), x - (i < 10 ? 6 : 12), 38);
  }
  trackTex = new THREE.CanvasTexture(c);
  trackTex.colorSpace = THREE.SRGBColorSpace;
  return trackTex;
}

function BenchDetails({ plates, mats, W, D }) {
  const strip = useMemo(() => new THREE.MeshStandardMaterial({ map: trackStrip(), roughness: 0.6 }), []);
  const barcode = useMemo(() => new THREE.MeshStandardMaterial({ map: labelTex('P-2207'), roughness: 0.7 }), []);
  return (
    <group>
      <mesh position={[0, DECK - 0.04, (D - 0.6) / 2 + 0.002]} material={strip}><planeGeometry args={[W - 1.2, 0.07]} /></mesh>
      {plates.map(([x, z], i) => (
        <mesh key={i} position={[x + 0.645, DECK + 0.24, z]} rotation={[0, Math.PI / 2, 0]} material={barcode}><planeGeometry args={[0.5, 0.13]} /></mesh>
      ))}
      {/* cable drag chain riding on the top beam */}
      {Array.from({ length: 28 }).map((_, i) => (
        <mesh key={i} position={[-4.05 + i * 0.3, DECK + 6.15, D / 2 - 0.5]} material={mats.dark} geometry={boxGeo(0.26, 0.2, 0.32, 0.1)} />
      ))}
      {/* mounting screws on the side towers */}
      {[-W / 2 + 0.3, W / 2 - 0.3].flatMap((x) => [1, 3, 5].map((y) => (
        <mesh key={`${x}-${y}`} position={[x, DECK + y, D / 2 + 0.002]} material={mats.metal}><circleGeometry args={[0.05, 12]} /></mesh>
      )))}
    </group>
  );
}

export default function BenchLevel({ lite }) {
  const mats = useMats();
  const bridge = useRef();
  const head = useRef();
  const channels = useRef([]);

  const plates = useMemo(
    () => [
      [-3.3, -1.5, (r, c) => c < 9],
      [-3.3, 0, (r, c) => c < 5],
      [-3.3, 1.5, () => false],
      [3.3, -0.8, (r, c) => (r + c) % 4 === 0],
      ...(lite ? [] : [[3.3, 0.8, (r, c) => c < 3]]),
    ],
    [lite]
  );
  const racks = useMemo(() => [[-1.6, -1.1, 4], [-1.6, 0.4, 0]], []);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (bridge.current) bridge.current.position.z = -0.8 + ((Math.sin(t * 0.35) + 1) / 2) * 1.6;
    const step = Math.floor((t * 0.7) % 12);
    if (head.current) head.current.position.x = THREE.MathUtils.lerp(head.current.position.x, 1.0 + step * 0.11, 0.06);
    channels.current.forEach((ch, i) => {
      if (!ch) return;
      const dip = Math.max(0, Math.sin(t * 0.7 * Math.PI * 2 - i * 0.12));
      ch.position.y = -dip * 1.4;
    });
  });

  const W = 10.6, D = 6.6;
  return (
    <group>
      {/* base and deck */}
      <EBox size={[W, 1.2, D]} pos={[0, DECK - 0.6, 0]} mat={mats.shell} edge={mats.edge} />
      <mesh position={[0, DECK - 0.04, 0]} material={mats.deck}><boxGeometry args={[W - 1.2, 0.08, D - 0.6]} /></mesh>
      {Array.from({ length: 15 }).map((_, i) => (
        <mesh key={i} position={[-4.2 + i * 0.6, DECK + 0.005, 0]} material={mats.rail}><boxGeometry args={[0.04, 0.02, D - 1]} /></mesh>
      ))}
      {/* carriers */}
      {[-3.3, -1.6, 1.6, 3.3].map((x) => (
        <EBox key={x} size={[1.45, 0.16, D - 1.2]} pos={[x, DECK + 0.08, 0]} mat={mats.carrier} edge={mats.edge} />
      ))}
      {/* plates */}
      {plates.map(([x, z], i) => (
        <EBox key={i} size={[1.28, 0.16, 0.86]} pos={[x, DECK + 0.24, z]} mat={mats.plate} edge={mats.edge} />
      ))}
      <Wells plates={plates} mats={mats} />
      {/* tip racks */}
      {racks.map(([x, z], i) => (
        <EBox key={i} size={[1.28, 0.2, 0.86]} pos={[x, DECK + 0.26, z]} mat={mats.tipRack} edge={mats.edge} />
      ))}
      <Tips racks={racks} mats={mats} />
      {/* reagent troughs */}
      {[-1.2, 0, 1.2].map((z, i) => (
        <group key={z} position={[1.6, DECK + 0.3, z + 0.2]}>
          <EBox size={[1.2, 0.28, 0.9]} pos={[0, 0, 0]} mat={mats.trough} edge={mats.edge} />
          <mesh position={[0, 0.1, 0]} material={i === 1 ? mats.liquidB : mats.liquidA}><boxGeometry args={[1.05, 0.06, 0.76]} /></mesh>
        </group>
      ))}
      {/* the lab's 3D-printed vial fixture (centre vial is drawn by the vial level) */}
      <EBox size={[1.2, 0.2, 0.62]} pos={[0, DECK + 0.1, 0]} mat={mats.fixture} edge={mats.edge} />
      {[-0.42, -0.21, 0.21, 0.42].map((x) => (
        <group key={x} position={[x, DECK + 0.4, 0]}>
          <mesh material={mats.vial}><cylinderGeometry args={[0.062, 0.062, 0.4, 16]} /></mesh>
          <mesh position={[0, 0.22, 0]} material={mats.vialCap}><cylinderGeometry args={[0.066, 0.066, 0.06, 16]} /></mesh>
        </group>
      ))}
      {/* frame: side towers, back panel, top beam */}
      {[-W / 2 + 0.3, W / 2 - 0.3].map((x) => (
        <EBox key={x} size={[0.6, 6.4, D]} pos={[x, DECK + 3.2, 0]} mat={mats.shell} edge={mats.edge} />
      ))}
      <mesh position={[0, DECK + 3.2, -D / 2 + 0.05]} material={mats.dark}><boxGeometry args={[W - 1.2, 6.4, 0.1]} /></mesh>
      <EBox size={[W, 0.6, D]} pos={[0, DECK + 6.7, 0]} mat={mats.shell} edge={mats.edge} />
      <mesh position={[0, DECK + 6.42, D / 2 + 0.01]} material={mats.green}><boxGeometry args={[W - 1.6, 0.06, 0.02]} /></mesh>
      {/* bridge (moves in depth), head (steps across columns), 8 independent channels */}
      <group ref={bridge}>
        <EBox size={[W - 1.2, 0.36, 0.5]} pos={[0, DECK + 5.2, 0]} mat={mats.shellMid} edge={mats.edge} />
        <group ref={head} position={[1.0, 0, 0]}>
          <EBox size={[1.1, 1.3, 0.9]} pos={[0, DECK + 4.4, 0]} mat={mats.shell} edge={mats.edge} />
          {Array.from({ length: 8 }).map((_, i) => (
            <group key={i} position={[0, 0, (i - 3.5) * PITCH * 1.0]} ref={(el) => (channels.current[i] = el)}>
              <mesh position={[0, DECK + 3.35, 0]} material={mats.metal}><cylinderGeometry args={[0.035, 0.035, 0.9, 8]} /></mesh>
              <mesh position={[0, DECK + 2.7, 0]} material={mats.tip}><cylinderGeometry args={[0.032, 0.012, 0.42, 8]} /></mesh>
            </group>
          ))}
        </group>
      </group>
      {/* front glass shield */}
      <mesh position={[0, DECK + 3.6, D / 2 + 0.02]} material={mats.glass}><planeGeometry args={[W - 1.2, 5.0]} /></mesh>
      <lineSegments position={[0, DECK + 3.6, D / 2 + 0.02]} material={mats.glassEdge}>
        <edgesGeometry args={[new THREE.PlaneGeometry(W - 1.2, 5.0)]} />
      </lineSegments>
      {look.detail && <BenchDetails plates={plates} mats={mats} W={W} D={D} />}
    </group>
  );
}
