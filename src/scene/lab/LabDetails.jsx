import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { FLOOR_Y, ROOM, stations, hoodBurner } from './layout.js';
import { boxGeo } from '../geo.js';
import Burner from './Burner.jsx';
import SpiceShelf from './SpiceShelf.jsx';
import { look } from '../looks.js';
import { scrollState } from '../store.js';
import { whiteboardTex, keyboardTex, tipBoxTex, notebookTex } from '../lookTextures.js';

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
      hoodSide: std('#dfe6e7', { roughness: 0.42 }), // as shell; dims at the recipes (FumeHood)
      shellMid: std('#b9c5c7', { roughness: 0.5 }),
      cabinet: std('#111a1c', { roughness: 0.8 }),
      dark: std('#1b282b', { roughness: 0.6 }),
      top: std('#22313a', { roughness: 0.6 }),
      paper: std('#d4dcda'),
      vent: std('#7f8d8f', { roughness: 0.7 }),
      baffle: std('#2f2a25', { roughness: 0.8 }),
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
      pipette: std('#e4e6e2', { roughness: 0.38 }),
      pipetteGrey: std('#8c9294', { roughness: 0.45 }),
      steel: std('#aeb6b8', { metalness: 0.9, roughness: 0.22 }),
      granite: std('#2a2e30', { roughness: 0.3 }),
      rubber: std('#0c0e0f', { roughness: 0.9 }),
      cylinder: std('#3d4547', { roughness: 0.45, metalness: 0.3 }),
      tipBlue: std('#2f6fd6', { roughness: 0.3, transparent: true, opacity: 0.85 }),
      tipYellow: std('#e3b23c', { roughness: 0.3, transparent: true, opacity: 0.85 }),
      tipsBlue: new THREE.MeshStandardMaterial({ map: tipBoxTex('#c9dcf2', 3), roughness: 0.4 }),
      tipsYellow: new THREE.MeshStandardMaterial({ map: tipBoxTex('#efe3c0', 7), roughness: 0.4 }),
      notebook: new THREE.MeshStandardMaterial({ map: notebookTex(), roughness: 0.85 }),
      lcd: new THREE.MeshBasicMaterial({ color: '#9fe7d8' }),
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
      {/* outlet strip above the back bench (it stops short of John's pinboard and diplomas) */}
      <B s={[5.72, 0.06, 0.03]} p={[-1.44, 0.32, ROOM.minZ + 0.02]} m={m.shellMid} />
      {[...Array.from({ length: 9 }, (_, i) => -4.1 + i * 0.62), 1.3].map((x) => (
        <B key={x} s={[0.05, 0.035, 0.01]} p={[x, 0.32, ROOM.minZ + 0.038]} m={m.dark} />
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
      {m.lit && look.practicals && <pointLight position={[0, -0.5, 0.25]} color="#ffd9a3" intensity={1.6} distance={2.2} decay={2} />}
    </group>
  );
}

const SASH = 0.91, SASH_TOP = 1.45; // m: the sash's handle, and its top rail
function FumeHood({ m, lite }) {
  const x = ROOM.minX + 0.45, z = -0.5, zw = 1.6;
  // the hood's pale front edge would stand out behind the recipe menu: dim it as the camera lands
  const sash = useRef(), pane = useRef();
  const side = useRef({ hv: 0, base: new THREE.Color() });
  useFrame(() => {
    const hv = scrollState.hood, s = side.current;
    if (hv === s.hv) return;
    if (s.hv === 0) s.base.copy(m.hoodSide.color);
    s.hv = hv;
    m.hoodSide.color.copy(s.base).multiplyScalar(1 - 0.95 * hv);
    const y = SASH + (SASH_TOP - 0.05 - SASH) * hv;
    sash.current.position.y = y;
    pane.current.position.y = (y + SASH_TOP) / 2;
    pane.current.scale.y = (SASH_TOP - y) / (SASH_TOP - SASH);
  });
  return (
    <group position={[x, 0, z]}>
      <B s={[0.9, -F - 0.02, zw]} p={[0, F / 2 - 0.01, 0]} m={m.cabinet} />
      {[-0.4, 0, 0.4].map((dz) => (
        <B key={dz} s={[0.01, 0.6, 0.38]} p={[0.455, F / 2, dz]} m={m.shellMid} />
      ))}
      <B s={[0.92, 0.04, zw + 0.02]} p={[0, 0.02, 0]} m={m.top} />
      <B s={[0.9, 1.5, 0.06]} p={[0, 0.79, -zw / 2 + 0.03]} m={m.shell} />
      <B s={[0.9, 1.5, 0.06]} p={[0, 0.79, zw / 2 - 0.03]} m={m.hoodSide} />
      <B s={[0.9, 0.45, zw]} p={[0, 1.765, 0]} m={m.shell} />
      <B s={[0.04, 1.5, zw - 0.1]} p={[-0.42, 0.79, 0]} m={m.dark} />
      {/* a dark liner on the near side wall (its inner face can't be seen from the opening view), so it doesn't glare beside the close-up */}
      <B s={[0.84, 1.4, 0.004]} p={[0.02, 0.75, zw / 2 - 0.062]} m={m.baffle} />
      {/* baffle: one plain plate standing off the back panel, so nothing competes with the bottles in the close-up */}
      <B s={[0.014, 1.45, zw - 0.16]} p={[-0.375, 0.765, 0]} m={m.baffle} />
      <mesh position={[0, 1.5, 0]} rotation={[Math.PI / 2, 0, 0]} material={m.hoodLight}><planeGeometry args={[0.6, zw - 0.2]} /></mesh>
      {/* sash, raised well above the shelf; it slides up out of the close-up as the camera lands (useFrame above) */}
      <mesh ref={pane} position={[0.43, (SASH + SASH_TOP) / 2, 0]} rotation={[0, Math.PI / 2, 0]} material={m.glass}><planeGeometry args={[zw - 0.12, SASH_TOP - SASH]} /></mesh>
      <group ref={sash} position={[0.44, SASH, 0]}><B s={[0.04, 0.05, zw - 0.1]} p={[0, 0, 0]} m={m.shellMid} /></group>
      <B s={[0.03, 0.04, zw - 0.1]} p={[0.44, 1.45, 0]} m={m.shellMid} />
      {/* airflow monitor */}
      <B s={[0.02, 0.1, 0.07]} p={[0.455, 1.2, zw / 2 - 0.03]} m={m.dark} />
      <mesh position={[0.467, 1.22, zw / 2 - 0.03]} rotation={[0, Math.PI / 2, 0]} material={m.led}><planeGeometry args={[0.04, 0.015]} /></mesh>
      {/* what the opening view's hood button opens (App → openRecipes); see layout.js → hoodBurner */}
      <group position={[hoodBurner[0] - x, hoodBurner[1], hoodBurner[2] - z]}>
        <Burner lite={lite} />
        <SpiceShelf />
      </group>
      {m.lit && look.practicals && <pointLight position={[0.1, 1.3, 0]} color="#e6f3ff" intensity={1.4} distance={2} decay={2} />}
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
      {m.lit && look.practicals && <pointLight position={[0.2, 1.1, 0]} color="#d8f0ff" intensity={0.8} distance={1.4} decay={2} />}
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
      {/* island: open notebook, pipette carousel, tip boxes, vortex, microcentrifuge */}
      <Notebook p={[-1.0, 0, 0.22]} rot={0.25} m={m} />
      <PipetteCarousel p={[1.12, 0, 0.18]} m={m} />
      <TipBox p={[-0.95, 0, -0.22]} rot={0.04} tall m={m} base={m.tipBlue} top={m.tipsBlue} />
      <TipBox p={[-0.8, 0, -0.2]} rot={-0.06} m={m} base={m.tipYellow} top={m.tipsYellow} />
      <Vortex p={[-1.22, 0, -0.28]} m={m} />
      <Microcentrifuge p={[0.95, 0, -0.25]} m={m} />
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

// Single-channel air-displacement pipette, ~27 cm, built tip-up from y = 0 (the nose cone).
// Lathe profile: nose cone, shaft, ejector collar, body, grip, top; plus plunger, button,
// finger hook and the tip-ejector arm.
let pipetteGeo;
function pipetteBody() {
  if (pipetteGeo) return pipetteGeo;
  const prof = [
    [0.0001, 0], [0.0013, 0.001], [0.0042, 0.05], [0.0048, 0.056], [0.006, 0.09], [0.0088, 0.094], [0.0088, 0.11],
    [0.0105, 0.118], [0.0125, 0.15], [0.0145, 0.19], [0.0152, 0.205], [0.0152, 0.232], [0.0128, 0.244], [0.006, 0.25], [0.0001, 0.251],
  ].map(([r, y]) => new THREE.Vector2(r, y));
  pipetteGeo = new THREE.LatheGeometry(prof, 18);
  return pipetteGeo;
}
function Pipette({ m, button }) {
  return (
    <group>
      <mesh geometry={pipetteBody()} material={m.pipette} />
      <Cyl rt={0.0028} h={0.03} p={[0, 0.262, 0]} m={m.pipetteGrey} seg={8} />
      <Cyl rt={0.0085} h={0.011} p={[0, 0.279, 0]} m={button} seg={16} />
      {/* finger hook, toward +x */}
      <B s={[0.026, 0.009, 0.013]} p={[0.022, 0.226, 0]} m={m.pipette} />
      {/* tip-ejector arm and button */}
      <B s={[0.004, 0.11, 0.008]} p={[-0.0125, 0.155, 0]} m={m.pipetteGrey} />
      <B s={[0.008, 0.018, 0.011]} p={[-0.016, 0.238, 0]} m={m.pipetteGrey} />
      {/* volume window */}
      <B s={[0.002, 0.016, 0.008]} p={[0.0148, 0.175, 0]} m={m.cable} />
    </group>
  );
}

// Carousel stand: pipettes hang tip-down by their finger hooks from the top ring.
function PipetteCarousel({ p, m }) {
  const ringY = 0.34, R = 0.075;
  const slots = [0, 1, 2, 4, 5]; // one slot empty: that pipette is in use
  const buttons = [m.caps[1], m.caps[2], m.caps[0], m.white, m.caps[2]];
  return (
    <group position={p}>
      <Cyl rt={0.105} rb={0.11} h={0.02} p={[0, 0.01, 0]} m={m.dark} seg={32} />
      <Cyl rt={0.008} h={ringY + 0.02} p={[0, (ringY + 0.02) / 2, 0]} m={m.metal} seg={12} />
      <Cyl rt={0.024} h={0.02} p={[0, ringY + 0.01, 0]} m={m.dark} seg={16} />
      <mesh position={[0, ringY, 0]} rotation={[Math.PI / 2, 0, 0]} material={m.dark}><torusGeometry args={[R, 0.004, 6, 32]} /></mesh>
      {[0, 1, 2].map((i) => (
        <B key={i} s={[R * 2, 0.006, 0.008]} p={[0, ringY, 0]} r={[0, (i / 3) * Math.PI, 0]} m={m.dark} />
      ))}
      {slots.map((k, i) => {
        const a = (k / 6) * Math.PI * 2 + 0.3;
        const r = R + 0.02;
        return (
          <group key={k} position={[Math.cos(a) * r, ringY - 0.229, Math.sin(a) * r]} rotation={[0, Math.PI - a, 0]}>
            <Pipette m={m} button={buttons[i]} />
          </group>
        );
      })}
    </group>
  );
}

// Tip box: translucent base, dark top plate with tips, lid hinged open behind.
function TipBox({ p, rot = 0, tall, m, base, top }) {
  const w = 0.122, d = 0.082, h = tall ? 0.1 : 0.07;
  return (
    <group position={p} rotation={[0, rot, 0]}>
      <B s={[w, h, d]} p={[0, h / 2, 0]} m={base} />
      <B s={[w + 0.004, 0.006, d + 0.004]} p={[0, h + 0.003, 0]} m={m.dark} />
      <mesh position={[0, h + 0.0065, 0]} rotation={[-Math.PI / 2, 0, 0]} material={top}><planeGeometry args={[w - 0.004, d - 0.004]} /></mesh>
      <group position={[0, h + 0.006, -d / 2 - 0.002]} rotation={[1.29, 0, 0]}>
        <B s={[w + 0.006, 0.004, d]} p={[0, 0, -d / 2]} m={base} />
      </group>
    </group>
  );
}

// Open lab notebook with a pen across the right page.
function Notebook({ p, rot, m }) {
  return (
    <group position={p} rotation={[0, rot, 0]}>
      <B s={[0.31, 0.012, 0.225]} p={[0, 0.006, 0]} m={m.dark} />
      {[-1, 1].map((sd) => (
        <mesh key={sd} position={[sd * 0.075, 0.0135, 0]} rotation={[-Math.PI / 2, -sd * 0.035, 0]} material={m.notebook}>
          <planeGeometry args={[0.146, 0.21]} />
        </mesh>
      ))}
      <Cyl rt={0.0045} h={0.14} p={[0.07, 0.021, 0.02]} r={[Math.PI / 2, 0, 0.6]} m={m.cable} seg={10} />
      <Cyl rt={0.0047} h={0.035} p={[0.06, 0.021, 0.035]} r={[Math.PI / 2, 0, 0.6]} m={m.caps[1]} seg={10} />
    </group>
  );
}

function Vortex({ p, m }) {
  return (
    <group position={p}>
      <B s={[0.12, 0.065, 0.15]} p={[0, 0.0325, 0]} m={m.shell} />
      <B s={[0.1, 0.02, 0.02]} p={[0, 0.03, 0.076]} m={m.dark} />
      <Cyl rt={0.03} rb={0.026} h={0.018} p={[0, 0.074, -0.015]} m={m.rubber} seg={20} />
      <Cyl rt={0.009} h={0.012} p={[0.03, 0.034, 0.08]} r={[Math.PI / 2, 0, 0]} m={m.dark} seg={12} />
    </group>
  );
}

function Microcentrifuge({ p, m }) {
  return (
    <group position={p}>
      <B s={[0.22, 0.1, 0.26]} p={[0, 0.05, 0]} m={m.shell} />
      <mesh position={[0, 0.1, -0.01]} scale={[1, 0.38, 1]} material={m.shellMid}>
        <sphereGeometry args={[0.095, 28, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
      </mesh>
      <B s={[0.12, 0.04, 0.006]} p={[0, 0.05, 0.13]} m={m.dark} />
      <mesh position={[-0.02, 0.055, 0.1335]} material={m.lcd}><planeGeometry args={[0.05, 0.016]} /></mesh>
      <B s={[0.014, 0.01, 0.006]} p={[0.04, 0.05, 0.134]} m={m.white} />
    </group>
  );
}

// Analytical balance on its granite anti-vibration slab: draft shield, pan, front display.
function Balance({ p, m }) {
  return (
    <group position={p}>
      <B s={[0.32, 0.03, 0.44]} p={[0, 0.015, 0]} m={m.granite} />
      <B s={[0.22, 0.07, 0.36]} p={[0, 0.065, 0.01]} m={m.shell} />
      <B s={[0.2, 0.035, 0.05]} p={[0, 0.06, 0.205]} r={[-0.5, 0, 0]} m={m.dark} />
      <mesh position={[0, 0.072, 0.226]} rotation={[-0.5, 0, 0]} material={m.lcd}><planeGeometry args={[0.07, 0.012]} /></mesh>
      <B s={[0.21, 0.24, 0.05]} p={[0, 0.22, -0.145]} m={m.shell} />
      {/* draft shield: glass box with a sliding top */}
      <mesh position={[0, 0.215, 0.04]} material={m.glass}><boxGeometry args={[0.2, 0.2, 0.32]} /></mesh>
      {[-0.1, 0.1].flatMap((x) => [-0.12, 0.2].map((z) => <B key={`${x}${z}`} s={[0.008, 0.2, 0.008]} p={[x, 0.215, z]} m={m.shellMid} />))}
      <B s={[0.208, 0.008, 0.33]} p={[0, 0.318, 0.04]} m={m.shellMid} />
      <Cyl rt={0.045} h={0.006} p={[0, 0.108, 0.04]} m={m.steel} seg={24} />
    </group>
  );
}

// Nitrogen supply for the QTOF source: cylinder strapped in the corner, two-gauge regulator,
// line along the wall to the source housing.
function GasCylinder({ m }) {
  const x = ROOM.minX + 0.22, z = ROOM.minZ + 0.22;
  const top = F + 1.35;
  const line = useMemo(() => [[x + 0.06, top + 0.2, z], [x + 0.3, top + 0.16, z - 0.04], [-4.2, 0.48, -3.2], [-4.0, 0.45, -2.95], [-3.93, 0.45, -2.75]], [x, z, top]);
  return (
    <group>
      <Cyl rt={0.115} h={1.35} p={[x, F + 0.675, z]} m={m.cylinder} seg={24} />
      <Cyl rt={0.06} rb={0.115} h={0.1} p={[x, top + 0.05, z]} m={m.cylinder} seg={24} />
      <Cyl rt={0.116} h={0.05} p={[x, top - 0.08, z]} m={m.dark} seg={24} />
      <Cyl rt={0.024} h={0.07} p={[x, top + 0.135, z]} m={m.steel} seg={12} />
      <B s={[0.07, 0.05, 0.05]} p={[x + 0.03, top + 0.2, z]} m={m.steel} />
      {[-0.03, 0.04].map((dz) => (
        <group key={dz} position={[x + 0.035, top + 0.25, z + dz]} rotation={[0, 0, 0]}>
          <Cyl rt={0.026} h={0.018} r={[Math.PI / 2, 0, 0]} p={[0, 0, 0]} m={m.steel} seg={20} />
          <Cyl rt={0.022} h={0.002} r={[Math.PI / 2, 0, 0]} p={[0, 0, 0.0095]} m={m.white} seg={20} />
        </group>
      ))}
      {/* wall strap and bracket */}
      <mesh position={[x, F + 1.05, z]} rotation={[Math.PI / 2, 0, 0]} material={m.dark}><torusGeometry args={[0.12, 0.008, 6, 28]} /></mesh>
      <B s={[0.06, 0.04, 0.12]} p={[x, F + 1.05, z - 0.17]} m={m.dark} />
      <Tube pts={line} r={0.004} m={m.metal} />
    </group>
  );
}

// Power cords from the back-bench instruments, sagging into the gap and up to the outlet strip.
function PowerCords({ m }) {
  const cords = useMemo(
    () =>
      [
        [-2.8, -2.86, 0.12, -3.12], // QTOF
        [-1.45, -1.62, 0.12, -3.12], // LC-MS/MS
        [0.8, 0.86, 0.12, -3.12], // LC-MS/MS (idle)
        [-0.05, -0.38, 0.05, -2.95], // balance
        [2.15, 1.3, 0.1, -2.9], // QC monitor
      ].map(([sx, ox, sy, sz]) => [[sx, sy, sz], [(sx + ox) / 2, -0.06, -3.3], [ox, 0.18, -3.43], [ox, 0.31, -3.46]]),
    []
  );
  return cords.map((pts, i) => <Tube key={i} pts={pts} r={0.0045} m={m.cable} />);
}

export default function LabDetails({ lights = true, lite = false }) {
  const base = useMats();
  const m = useMemo(() => ({ ...base, lit: lights }), [base, lights]);
  const { lcms, lcms2, qc } = stations;
  return (
    <group>
      <Baseboards m={m} />
      <UpperCabinet x={-3.2} w={2.2} m={m} />
      <UpperCabinet x={1.6} w={2.8} m={m} />
      <FumeHood m={m} lite={lite} />
      <SampleFridge m={m} />
      <Whiteboard m={m} />
      <Stool p={[0.5, 0.98]} m={m} />
      <Stool p={[-0.55, 0.98]} m={m} />
      <Stool p={[qc.pos[0], -1.85]} m={m} />
      <Stool p={[-3.25, 2.45]} m={m} />
      <Keyboard p={[qc.pos[0] + 0.15, 0.02, -2.5]} m={m} />
      <Keyboard p={[-3.1, 0, 1.78]} rot={-0.15} m={m} />
      <LcTubing x={lcms.pos[0]} m={m} />
      <LcTubing x={lcms2.pos[0]} m={m} />
      <Clutter m={m} />
      <Balance p={[-0.05, 0, -2.72]} m={m} />
      <GasCylinder m={m} />
      <PowerCords m={m} />
      {lights && look.practicals && <pointLight position={[0, 2.4, 0.2]} color="#ffe2b8" intensity={2.2} distance={4} decay={2} />}
    </group>
  );
}
