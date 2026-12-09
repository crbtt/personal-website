import { useMemo } from 'react';
import * as THREE from 'three';
import { FLOOR_Y, ROOM, stations } from './layout.js';
import { boxGeo } from '../geo.js';
import { look } from '../looks.js';
import { whiteboardTex, keyboardTex } from '../lookTextures.js';

// The detail pass for the look directions: the things that make a room read as a working lab
// rather than a layout diagram. Furniture uses the same colour roles as LabModel, so each look
// re-skins it; small accents (gloves, tubing, bins) keep fixed real-world colours.
// All positions are metres in the lab frame (layout.js).

const F = FLOOR_Y;

function useMats() {
  return useMemo(() => {
    const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.05, ...o });
    return {
      shell: std('#dfe6e7', { roughness: 0.42 }),
      shellMid: std('#b9c5c7', { roughness: 0.5 }),
      cabinet: std('#111a1c', { roughness: 0.8 }),
      dark: std('#1b282b', { roughness: 0.6 }),
      top: std('#22313a', { roughness: 0.6 }),
      paper: std('#d4dcda'),
      vent: std('#7f8d8f', { roughness: 0.7 }),
      metal: std('#c3cbcc', { metalness: 0.85, roughness: 0.28 }),
      glass: new THREE.MeshStandardMaterial({ color: '#d8ecf0', transparent: true, opacity: 0.16, roughness: 0.05, metalness: 0.1, depthWrite: false, side: THREE.DoubleSide }),
      amberGlass: std('#7a4a1e', { transparent: true, opacity: 0.8, roughness: 0.12 }),
      carboy: std('#e9eeee', { transparent: true, opacity: 0.7, roughness: 0.3 }),
      gloveBlue: std('#4f78d1', { roughness: 0.7 }),
      gloveViolet: std('#7c63c9', { roughness: 0.7 }),
      rackBlue: std('#2f6fd6', { roughness: 0.5 }),
      peek: std('#c79a5b', { roughness: 0.4 }),
      cable: std('#0f1214', { roughness: 0.7 }),
      red: std('#b8322a', { roughness: 0.5 }),
      yellow: std('#e3b23c', { roughness: 0.5 }),
      white: std('#f4f5f2', { roughness: 0.5 }),
      board: new THREE.MeshStandardMaterial({ map: whiteboardTex(), roughness: 0.35 }),
      keys: new THREE.MeshStandardMaterial({ map: keyboardTex(), roughness: 0.6 }),
      taskLight: new THREE.MeshBasicMaterial({ color: '#fff1d6' }),
      hoodLight: new THREE.MeshBasicMaterial({ color: '#eaf6ff' }),
      led: new THREE.MeshBasicMaterial({ color: '#b6ff3b' }),
      caps: ['#d64545', '#2f6fd6', '#e3b23c', '#2fae6a', '#7c63c9'].map((c) => std(c, { roughness: 0.5 })),
    };
  }, []);
}

const B = ({ s, p, m, r }) => <mesh position={p} rotation={r} material={m} geometry={boxGeo(s[0], s[1], s[2], 1)} />;
const Cyl = ({ rt, rb = rt, h, p, m, seg = 20, r }) => (
  <mesh position={p} rotation={r} material={m}>
    <cylinderGeometry args={[rt, rb, h, seg]} />
  </mesh>
);
function Tube({ pts, r = 0.006, m }) {
  const geo = useMemo(() => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), 40, r, 8, false), [pts, r]);
  return <mesh geometry={geo} material={m} />;
}

function Baseboards({ m }) {
  const dx = stations.door.pos[0];
  const l = dx - 0.55 - ROOM.minX;
  return (
    <group>
      <B s={[l, 0.1, 0.02]} p={[ROOM.minX + l / 2, F + 0.05, ROOM.minZ + 0.01]} m={m.dark} />
      <B s={[ROOM.maxX - dx - 0.55, 0.1, 0.02]} p={[(dx + 0.55 + ROOM.maxX) / 2, F + 0.05, ROOM.minZ + 0.01]} m={m.dark} />
      <B s={[0.02, 0.1, ROOM.maxZ - ROOM.minZ]} p={[ROOM.minX + 0.01, F + 0.05, 0]} m={m.dark} />
      {/* outlet strip above the back bench */}
      <B s={[7.4, 0.06, 0.03]} p={[-0.6, 0.32, ROOM.minZ + 0.02]} m={m.shellMid} />
      {Array.from({ length: 12 }).map((_, i) => (
        <B key={i} s={[0.05, 0.035, 0.01]} p={[-4.1 + i * 0.62, 0.32, ROOM.minZ + 0.038]} m={m.dark} />
      ))}
    </group>
  );
}

function UpperCabinet({ x, w, m }) {
  const y = 1.6, z = ROOM.minZ + 0.18, n = Math.round(w / 0.55);
  const dw = w / n;
  return (
    <group position={[x, y, z]}>
      <B s={[w, 0.7, 0.36]} p={[0, 0, 0]} m={m.cabinet} />
      {Array.from({ length: n }).map((_, i) => {
        const cx = -w / 2 + dw * (i + 0.5);
        return (
          <group key={i} position={[cx, 0, 0.185]}>
            <B s={[dw - 0.012, 0.68, 0.02]} p={[0, 0, 0]} m={m.shellMid} />
            <mesh position={[0, 0.03, 0.012]} material={m.glass}><planeGeometry args={[dw - 0.12, 0.48]} /></mesh>
            {/* shelf contents seen through the glass */}
            {[0, 1, 2].map((k) => (
              <B key={k} s={[0.06, 0.12 + k * 0.02, 0.06]} p={[-dw / 4 + k * 0.09, -0.12, -0.08]} m={k === 1 ? m.amberGlass : m.white} />
            ))}
            <B s={[0.012, 0.12, 0.02]} p={[i % 2 ? -dw / 2 + 0.05 : dw / 2 - 0.05, -0.2, 0.02]} m={m.metal} />
          </group>
        );
      })}
      {/* under-cabinet task light */}
      <mesh position={[0, -0.36, 0.1]} material={m.taskLight}><boxGeometry args={[w - 0.2, 0.012, 0.04]} /></mesh>
      {look.practicals && <pointLight position={[0, -0.5, 0.25]} color="#ffd9a3" intensity={1.6} distance={2.2} decay={2} />}
    </group>
  );
}

function FumeHood({ m }) {
  const x = ROOM.minX + 0.45, z = -0.5, zw = 1.6;
  return (
    <group position={[x, 0, z]}>
      <B s={[0.9, -F - 0.02, zw]} p={[0, F / 2 - 0.01, 0]} m={m.cabinet} />
      {[-0.4, 0, 0.4].map((dz) => (
        <B key={dz} s={[0.01, 0.6, 0.38]} p={[0.455, F / 2, dz]} m={m.shellMid} />
      ))}
      <B s={[0.92, 0.04, zw + 0.02]} p={[0, 0.02, 0]} m={m.top} />
      <B s={[0.9, 1.5, 0.06]} p={[0, 0.79, -zw / 2 + 0.03]} m={m.shell} />
      <B s={[0.9, 1.5, 0.06]} p={[0, 0.79, zw / 2 - 0.03]} m={m.shell} />
      <B s={[0.9, 0.45, zw]} p={[0, 1.765, 0]} m={m.shell} />
      <B s={[0.04, 1.5, zw - 0.1]} p={[-0.42, 0.79, 0]} m={m.dark} />
      <mesh position={[0, 1.5, 0]} rotation={[Math.PI / 2, 0, 0]} material={m.hoodLight}><planeGeometry args={[0.6, zw - 0.2]} /></mesh>
      {/* sash, raised to working height */}
      <mesh position={[0.43, 1.0, 0]} rotation={[0, Math.PI / 2, 0]} material={m.glass}><planeGeometry args={[zw - 0.12, 0.9]} /></mesh>
      <B s={[0.04, 0.05, zw - 0.1]} p={[0.44, 0.55, 0]} m={m.metal} />
      <B s={[0.03, 0.04, zw - 0.1]} p={[0.44, 1.45, 0]} m={m.shellMid} />
      {/* airflow monitor */}
      <B s={[0.02, 0.1, 0.07]} p={[0.455, 1.2, zw / 2 - 0.03]} m={m.dark} />
      <mesh position={[0.467, 1.22, zw / 2 - 0.03]} rotation={[0, Math.PI / 2, 0]} material={m.led}><planeGeometry args={[0.04, 0.015]} /></mesh>
      {/* bottles inside */}
      <Cyl rt={0.05} h={0.22} p={[-0.15, 0.15, -0.3]} m={m.amberGlass} />
      <Cyl rt={0.04} h={0.18} p={[-0.05, 0.13, 0.25]} m={m.white} />
      {look.practicals && <pointLight position={[0.1, 1.3, 0]} color="#e6f3ff" intensity={1.4} distance={2} decay={2} />}
    </group>
  );
}

function SampleFridge({ m }) {
  const x = ROOM.minX + 0.36, z = 2.95;
  return (
    <group position={[x, F, z]}>
      <B s={[0.7, 1.9, 0.72]} p={[0, 0.95, 0]} m={m.shell} />
      <B s={[0.02, 1.55, 0.6]} p={[0.355, 1.05, 0]} m={m.dark} />
      <mesh position={[0.367, 1.05, 0]} rotation={[0, Math.PI / 2, 0]} material={m.glass}><planeGeometry args={[0.56, 1.5]} /></mesh>
      {[0.5, 0.85, 1.2, 1.55].map((y, i) => (
        <group key={y}>
          <B s={[0.5, 0.012, 0.56]} p={[0.05, y, 0]} m={m.metal} />
          {[-0.18, 0, 0.18].map((dz, j) => (
            <B key={dz} s={[0.24, 0.12, 0.14]} p={[0.08, y + 0.07, dz]} m={(i + j) % 3 === 0 ? m.rackBlue : m.white} />
          ))}
        </group>
      ))}
      <B s={[0.03, 0.5, 0.03]} p={[0.38, 1.1, 0.24]} m={m.metal} />
      <mesh position={[0.367, 1.86, -0.2]} rotation={[0, Math.PI / 2, 0]} material={m.led}><planeGeometry args={[0.08, 0.025]} /></mesh>
      {look.practicals && <pointLight position={[0.2, 1.1, 0]} color="#d8f0ff" intensity={0.8} distance={1.4} decay={2} />}
    </group>
  );
}

function Whiteboard({ m }) {
  return (
    <group position={[ROOM.minX + 0.012, 1.35, 1.45]} rotation={[0, Math.PI / 2, 0]}>
      <B s={[1.46, 0.9, 0.02]} p={[0, 0, -0.005]} m={m.shellMid} />
      <mesh position={[0, 0, 0.007]} material={m.board}><planeGeometry args={[1.4, 0.84]} /></mesh>
      <B s={[1.2, 0.03, 0.06]} p={[0, -0.46, 0.03]} m={m.shellMid} />
    </group>
  );
}

function Stool({ p, m }) {
  return (
    <group position={[p[0], F, p[1]]}>
      <Cyl rt={0.18} h={0.06} p={[0, 0.64, 0]} m={m.dark} seg={28} />
      <Cyl rt={0.025} h={0.6} p={[0, 0.33, 0]} m={m.metal} />
      <mesh position={[0, 0.28, 0]} rotation={[Math.PI / 2, 0, 0]} material={m.metal}><torusGeometry args={[0.16, 0.01, 8, 28]} /></mesh>
      {Array.from({ length: 5 }).map((_, i) => {
        const a = (i / 5) * Math.PI * 2;
        return <B key={i} s={[0.26, 0.025, 0.04]} p={[Math.cos(a) * 0.13, 0.03, Math.sin(a) * 0.13]} r={[0, -a, 0]} m={m.dark} />;
      })}
    </group>
  );
}

function Keyboard({ p, rot = 0, m }) {
  return (
    <group position={p} rotation={[0, rot, 0]}>
      <B s={[0.44, 0.018, 0.14]} p={[0, 0.009, 0]} m={m.dark} />
      <mesh position={[0, 0.0185, 0]} rotation={[-Math.PI / 2, 0, 0]} material={m.keys}><planeGeometry args={[0.42, 0.12]} /></mesh>
      <B s={[0.06, 0.025, 0.1]} p={[0.32, 0.0125, 0.01]} m={m.dark} />
    </group>
  );
}

function LcTubing({ x, m }) {
  // PEEK line from the top LC module to the MS source, and a drain line down behind the bench.
  return (
    <group>
      <Tube m={m.peek} r={0.005} pts={[[x + 0.45, 0.74, -2.43], [x + 0.36, 0.8, -2.37], [x + 0.2, 0.74, -2.38], [x + 0.18, 0.56, -2.39]]} />
      <Tube m={m.cable} r={0.009} pts={[[x + 0.1, 0.25, -3.11], [x + 0.14, 0.1, -3.25], [x + 0.18, -0.2, -3.4], [x + 0.22, F + 0.02, -3.44]]} />
    </group>
  );
}

function Clutter({ m }) {
  return (
    <group>
      {/* intake bench: gloves, tube rack */}
      <B s={[0.25, 0.12, 0.13]} p={[-4.2, 0.06, 1.95]} m={m.gloveBlue} />
      <B s={[0.25, 0.12, 0.13]} p={[-4.2, 0.18, 1.95]} m={m.gloveViolet} />
      <group position={[-3.95, 0, 1.32]}>
        <B s={[0.32, 0.05, 0.12]} p={[0, 0.025, 0]} m={m.rackBlue} />
        {Array.from({ length: 8 }).map((_, i) => (
          <group key={i} position={[-0.13 + i * 0.037, 0.08, 0]}>
            <Cyl rt={0.012} h={0.1} p={[0, 0, 0]} m={m.carboy} seg={10} />
            <Cyl rt={0.013} h={0.022} p={[0, 0.06, 0]} m={m.caps[i % 5]} seg={10} />
          </group>
        ))}
      </group>
      {/* island: notebook, pipette stand, tip boxes */}
      <B s={[0.22, 0.016, 0.3]} p={[-1.0, 0.008, 0.22]} r={[0, 0.25, 0]} m={m.paper} />
      <B s={[0.2, 0.004, 0.012]} p={[-0.96, 0.02, 0.12]} r={[0, 0.9, 0]} m={m.dark} />
      <group position={[1.12, 0, 0.18]}>
        <Cyl rt={0.09} h={0.02} p={[0, 0.01, 0]} m={m.dark} />
        <Cyl rt={0.01} h={0.4} p={[0, 0.2, 0]} m={m.metal} />
        {[0, 1, 2, 3].map((i) => {
          const a = (i / 4) * Math.PI * 2;
          return (
            <group key={i} position={[Math.cos(a) * 0.06, 0.2, Math.sin(a) * 0.06]} rotation={[Math.sin(a) * 0.12, 0, -Math.cos(a) * 0.12]}>
              <Cyl rt={0.014} rb={0.009} h={0.24} p={[0, 0, 0]} m={m.white} seg={12} />
              <Cyl rt={0.011} h={0.03} p={[0, 0.135, 0]} m={m.caps[i]} seg={12} />
            </group>
          );
        })}
      </group>
      <B s={[0.13, 0.08, 0.09]} p={[-0.95, 0.04, -0.2]} m={m.rackBlue} />
      <B s={[0.13, 0.08, 0.09]} p={[-0.8, 0.04, -0.2]} m={m.gloveViolet} />
      {/* back bench: solvent bottles next to the QTOF */}
      <Cyl rt={0.055} h={0.24} p={[-2.15, 0.12, -2.52]} m={m.amberGlass} />
      <Cyl rt={0.02} h={0.04} p={[-2.15, 0.26, -2.52]} m={m.dark} />
      <Cyl rt={0.055} h={0.24} p={[-2.0, 0.12, -2.6]} m={m.amberGlass} />
      {/* floor: waste carboy under the LC, bins, extinguisher */}
      <group position={[-0.85, F, -2.12]}>
        <Cyl rt={0.11} h={0.34} p={[0, 0.17, 0]} m={m.carboy} />
        <Cyl rt={0.035} h={0.05} p={[0, 0.36, 0]} m={m.yellow} />
      </group>
      <Tube m={m.peek} r={0.004} pts={[[-0.85, F + 0.38, -2.12], [-0.85, F + 0.6, -2.2], [-0.82, -0.05, -2.32], [-0.8, 0.05, -2.4]]} />
      <Cyl rt={0.16} rb={0.14} h={0.45} p={[1.75, F + 0.225, 0.75]} m={m.dark} seg={24} />
      <B s={[0.3, 0.42, 0.3]} p={[-2.55, F + 0.21, 1.95]} m={m.red} />
      <B s={[0.31, 0.04, 0.31]} p={[-2.55, F + 0.44, 1.95]} m={m.yellow} />
      <group position={[4.75, F, ROOM.minZ + 0.14]}>
        <Cyl rt={0.07} h={0.5} p={[0, 0.45, 0]} m={m.red} />
        <Cyl rt={0.025} h={0.08} p={[0, 0.74, 0]} m={m.dark} />
        <B s={[0.12, 0.03, 0.08]} p={[0, 0.2, -0.04]} m={m.dark} />
      </group>
      {/* clock over the door */}
      <group position={[stations.door.pos[0], 1.72, ROOM.minZ + 0.02]}>
        <Cyl rt={0.15} h={0.03} r={[Math.PI / 2, 0, 0]} p={[0, 0, 0]} m={m.dark} seg={32} />
        <Cyl rt={0.13} h={0.032} r={[Math.PI / 2, 0, 0]} p={[0, 0, 0.002]} m={m.white} seg={32} />
        <B s={[0.008, 0.09, 0.004]} p={[0.02, 0.03, 0.02]} r={[0, 0, -0.5]} m={m.dark} />
        <B s={[0.008, 0.06, 0.004]} p={[-0.02, 0.02, 0.02]} r={[0, 0, 0.9]} m={m.dark} />
      </group>
    </group>
  );
}

export default function LabDetails() {
  const m = useMats();
  const { lcms, lcms2, qc } = stations;
  return (
    <group>
      <Baseboards m={m} />
      <UpperCabinet x={-3.2} w={2.2} m={m} />
      <UpperCabinet x={1.6} w={2.8} m={m} />
      <FumeHood m={m} />
      <SampleFridge m={m} />
      <Whiteboard m={m} />
      <Stool p={[0.5, 0.98]} m={m} />
      <Stool p={[-0.55, 0.98]} m={m} />
      <Stool p={[qc.pos[0], -1.85]} m={m} />
      <Stool p={[-3.25, 2.45]} m={m} />
      <Keyboard p={[qc.pos[0], 0.02, -2.5]} m={m} />
      <Keyboard p={[-3.1, 0, 1.78]} rot={-0.15} m={m} />
      <LcTubing x={lcms.pos[0]} m={m} />
      <LcTubing x={lcms2.pos[0]} m={m} />
      <Clutter m={m} />
      {look.practicals && <pointLight position={[0, 2.4, 0.2]} color="#ffe2b8" intensity={2.2} distance={4} decay={2} />}
    </group>
  );
}
