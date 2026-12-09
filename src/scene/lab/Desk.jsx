import { useMemo } from 'react';
import * as THREE from 'three';
import { ROOM } from './layout.js';
import { boxGeo } from '../geo.js';
import { photoTexture, diplomaTexture, resumeTexture, awardTexture, globeTexture, coverTexture, CZECH } from './deskTextures.js';

// John's desk: the QC workstation on the back bench, where the run ends (the contact beat).
// A framed photo standing by the monitor, his three Westmont diplomas on the wall under the
// cabinets, a printed résumé on the bench (the camera dives into it for "View résumé"), a glass
// Fulbright award, a desk globe pinned on the Czech Republic, a Czech textbook, a mug.
// Lit by the under-cabinet strip above it (layout.js → practicals.cabinetR).
// Materials use hexes no colour role claims, so LookApplier leaves them as they are.

// The résumé sheet on the bench (lab frame): centre, rotation about y, size (US letter).
export const RESUME_SHEET = { pos: [1.96, 0.0015, -2.47], rotY: -0.08, w: 0.216, h: 0.279 };
const BOOKS_H = 0.056; // the globe sits on the book stack

const DIPLOMAS = [
  { degree: 'Bachelor of Science', field: 'Chemistry', honors: 'Major Honors in Chemistry' },
  { degree: 'Bachelor of Arts', field: 'Biology' },
  { degree: 'Bachelor of Arts', field: 'Religious Studies' },
];

const Box = ({ s, p, r, m }) => <mesh position={p} rotation={r} material={m} geometry={boxGeo(s[0], s[1], s[2], 1)} />;

function useDeskMats() {
  return useMemo(() => {
    const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.5, metalness: 0, ...o });
    // Prints: unlit so faces, paper and type keep their colour under the night grade.
    const print = (map, k = 0.8) => new THREE.MeshBasicMaterial({ map, color: new THREE.Color(k, k, k) });
    return {
      walnut: std('#3d2a1b', { roughness: 0.45 }),
      blackFrame: std('#151311', { roughness: 0.35, metalness: 0.3 }),
      brass: std('#b08a4f', { roughness: 0.28, metalness: 0.9 }),
      steelPin: std('#c9cfd1', { roughness: 0.2, metalness: 0.95 }),
      pinHead: std('#d1302b', { roughness: 0.3 }),
      globeBase: std('#20170f', { roughness: 0.35, metalness: 0.2 }),
      globe: std('#ffffff', { map: globeTexture(), roughness: 0.32 }),
      photo: print(photoTexture(), 0.82),
      diplomas: DIPLOMAS.map((d) => print(diplomaTexture(d), 0.6)),
      mat: std('#e9e3d6', { roughness: 0.8 }),
      resume: print(resumeTexture(), 0.78),
      glass: new THREE.MeshStandardMaterial({ color: '#e4f6f7', roughness: 0.04, metalness: 0.1, transparent: true, opacity: 0.16, depthWrite: false }),
      awardGlass: new THREE.MeshStandardMaterial({ color: '#cfeff2', emissive: '#3a5a5c', emissiveIntensity: 0.35, roughness: 0.03, metalness: 0.1, transparent: true, opacity: 0.32, depthWrite: false }),
      glassEdge: new THREE.MeshStandardMaterial({ color: '#bfe6e8', roughness: 0.05, metalness: 0.3, transparent: true, opacity: 0.45, depthWrite: false }),
      engraving: new THREE.MeshBasicMaterial({ map: awardTexture(), transparent: true, opacity: 0.95, depthWrite: false, color: new THREE.Color(0.86, 0.94, 0.94) }),
      plinth: std('#0e0d0c', { roughness: 0.25, metalness: 0.4 }),
      czech: print(coverTexture('#a3262a', '#f4ead6', 'Čeština', 'for beginners'), 0.7),
      book2: print(coverTexture('#23415e', '#e9e4d6', 'Mass Spec', 'principles & practice'), 0.62),
      pages: std('#e6dfcf', { roughness: 0.9 }),
      cloth: std('#7d1d20', { roughness: 0.8 }),
      cloth2: std('#1c3249', { roughness: 0.8 }),
      mug: std('#ece9e2', { roughness: 0.35, side: THREE.DoubleSide }),
      coffee: std('#24150b', { roughness: 0.15 }),
    };
  }, []);
}

// 5×7 frame standing on its strut, leaning back a little.
function PhotoFrame({ m }) {
  const W = 0.21, H = 0.26, D = 0.016, b = 0.02;
  return (
    <group position={[1.73, 0, -2.62]} rotation={[0, 0.22, 0]}>
      <group position={[0, H / 2 * Math.cos(0.16), 0]} rotation={[-0.16, 0, 0]}>
        <Box s={[W, b, D]} p={[0, H / 2 - b / 2, 0]} m={m.walnut} />
        <Box s={[W, b, D]} p={[0, -H / 2 + b / 2, 0]} m={m.walnut} />
        <Box s={[b, H - 2 * b, D]} p={[-W / 2 + b / 2, 0, 0]} m={m.walnut} />
        <Box s={[b, H - 2 * b, D]} p={[W / 2 - b / 2, 0, 0]} m={m.walnut} />
        <Box s={[W - 0.004, H - 0.004, 0.004]} p={[0, 0, -D / 2 + 0.002]} m={m.walnut} />
        <mesh position={[0, 0, 0.002]} material={m.photo}>
          <planeGeometry args={[W - 2 * b + 0.002, H - 2 * b + 0.002]} />
        </mesh>
        <mesh position={[0, 0, D / 2 - 0.002]} material={m.glass}>
          <planeGeometry args={[W - 2 * b, H - 2 * b]} />
        </mesh>
      </group>
      {/* strut */}
      <Box s={[0.035, 0.22, 0.005]} p={[0, 0.1, -0.07]} r={[0.42, 0, 0]} m={m.walnut} />
    </group>
  );
}

// Three framed diplomas in a row on the wall under the upper cabinets.
function Diplomas({ m }) {
  const W = 0.3, H = 0.24, b = 0.016, D = 0.02;
  return DIPLOMAS.map((_, i) => (
    <group key={i} position={[1.86 + i * 0.35, 0.76, ROOM.minZ + D / 2 + 0.002]}>
      <Box s={[W, b, D]} p={[0, H / 2 - b / 2, 0]} m={m.blackFrame} />
      <Box s={[W, b, D]} p={[0, -H / 2 + b / 2, 0]} m={m.blackFrame} />
      <Box s={[b, H - 2 * b, D]} p={[-W / 2 + b / 2, 0, 0]} m={m.blackFrame} />
      <Box s={[b, H - 2 * b, D]} p={[W / 2 - b / 2, 0, 0]} m={m.blackFrame} />
      <mesh position={[0, 0, -0.002]} material={m.mat}>
        <planeGeometry args={[W - 2 * b, H - 2 * b]} />
      </mesh>
      <mesh position={[0, 0, -0.001]} material={m.diplomas[i]}>
        <planeGeometry args={[W - 2 * b - 0.024, (W - 2 * b - 0.024) / 1.2857]} />
      </mesh>
      <mesh position={[0, 0, D / 2 - 0.003]} material={m.glass}>
        <planeGeometry args={[W - 2 * b, H - 2 * b]} />
      </mesh>
    </group>
  ));
}

function ResumeSheet({ m }) {
  const { pos, rotY, w, h } = RESUME_SHEET;
  return (
    <mesh position={pos} rotation={[-Math.PI / 2, 0, rotY]} material={m.resume}>
      <planeGeometry args={[w, h]} />
    </mesh>
  );
}

// Glass award on a black plinth, engraved "Fulbright Grantee".
function Award({ m }) {
  const W = 0.085, H = 0.15, D = 0.028;
  return (
    <group position={[1.92, 0, -3.02]} rotation={[0, 0.3, 0]}>
      <Box s={[W + 0.02, 0.022, D + 0.02]} p={[0, 0.011, 0]} m={m.plinth} />
      <Box s={[W, H, D]} p={[0, 0.022 + H / 2, 0]} m={m.awardGlass} />
      <mesh position={[0, 0.022 + H / 2, 0]} material={m.engraving}>
        <planeGeometry args={[W * 0.86, H * 0.86]} />
      </mesh>
      {/* bright bevel along the top edge catches the strip light */}
      <Box s={[W, 0.003, D]} p={[0, 0.022 + H - 0.0015, 0]} m={m.glassEdge} />
    </group>
  );
}

// Desk globe on a brass meridian, turned so the pin in the Czech Republic faces the room.
function Globe({ m }) {
  const R = 0.07;
  const pin = useMemo(() => {
    // SphereGeometry: longitude L sits at phi = L + 180°, x = -cos(phi), z = sin(phi)
    const phi = THREE.MathUtils.degToRad(CZECH.lon + 180);
    const lat = THREE.MathUtils.degToRad(CZECH.lat);
    const n = new THREE.Vector3(-Math.cos(phi) * Math.cos(lat), Math.sin(lat), Math.sin(phi) * Math.cos(lat));
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), n);
    return { n, q };
  }, []);
  const cy = 0.045 + R + 0.02;
  return (
    <group position={[1.72, BOOKS_H, -3.0]}>
      <mesh position={[0, 0.008, 0]} material={m.globeBase}>
        <cylinderGeometry args={[0.05, 0.056, 0.016, 28]} />
      </mesh>
      <mesh position={[0, 0.03, 0]} material={m.brass}>
        <cylinderGeometry args={[0.006, 0.009, 0.03, 12]} />
      </mesh>
      <group position={[0, cy, 0]} rotation={[0, 0, 0.41]}>
        {/* meridian ring */}
        <mesh rotation={[0, 0.6, 0]} material={m.brass}>
          <torusGeometry args={[R + 0.008, 0.0028, 6, 48, Math.PI * 1.25]} />
        </mesh>
        <group rotation={[0, -1.1, 0]}>
          <mesh material={m.globe}>
            <sphereGeometry args={[R, 48, 32]} />
          </mesh>
          <group position={pin.n.clone().multiplyScalar(R)} quaternion={pin.q}>
            <mesh position={[0, 0.009, 0]} material={m.steelPin}>
              <cylinderGeometry args={[0.0008, 0.0008, 0.018, 6]} />
            </mesh>
            <mesh position={[0, 0.02, 0]} material={m.pinHead}>
              <sphereGeometry args={[0.0065, 14, 10]} />
            </mesh>
          </group>
        </group>
      </group>
      {/* stand arm from the base up to the meridian */}
      <mesh position={[0.04, cy * 0.55, 0]} rotation={[0, 0, 0.3]} material={m.brass}>
        <cylinderGeometry args={[0.003, 0.003, cy * 0.9, 8]} />
      </mesh>
    </group>
  );
}

// Two books lying flat, the Czech textbook on top.
function Books({ m }) {
  const book = (w, d, t, cover, cloth, y, rot, key) => (
    <group key={key} position={[0, y, 0]} rotation={[0, rot, 0]}>
      <Box s={[w, t, d]} p={[0, t / 2, 0]} m={m.pages} />
      <Box s={[w + 0.004, 0.003, d + 0.004]} p={[0, t - 0.0015, 0]} m={cloth} />
      <Box s={[w + 0.004, 0.003, d + 0.004]} p={[0, 0.0015, 0]} m={cloth} />
      <Box s={[0.004, t, d + 0.004]} p={[-w / 2 - 0.002, t / 2, 0]} m={cloth} />
      <mesh position={[0, t + 0.0002, 0]} rotation={[-Math.PI / 2, 0, 0]} material={cover}>
        <planeGeometry args={[w, d]} />
      </mesh>
    </group>
  );
  return (
    <group position={[1.72, 0, -3.0]} rotation={[0, 0.25, 0]}>
      {book(0.17, 0.235, 0.034, m.book2, m.cloth2, 0, 0.0, 'a')}
      {book(0.15, 0.21, 0.022, m.czech, m.cloth, 0.034, -0.12, 'b')}
    </group>
  );
}

function Mug({ m }) {
  return (
    <group position={[2.7, 0, -2.74]} rotation={[0, 2.4, 0]}>
      <mesh position={[0, 0.047, 0]} material={m.mug}>
        <cylinderGeometry args={[0.04, 0.037, 0.094, 28, 1, true]} />
      </mesh>
      <mesh position={[0, 0.004, 0]} material={m.mug}>
        <cylinderGeometry args={[0.037, 0.037, 0.008, 28]} />
      </mesh>
      <mesh position={[0, 0.082, 0]} rotation={[-Math.PI / 2, 0, 0]} material={m.coffee}>
        <circleGeometry args={[0.038, 28]} />
      </mesh>
      <mesh position={[0.04, 0.05, 0]} rotation={[0, 0, -Math.PI / 2]} material={m.mug}>
        <torusGeometry args={[0.022, 0.006, 8, 20, Math.PI]} />
      </mesh>
    </group>
  );
}

export default function Desk() {
  const m = useDeskMats();
  return (
    <group>
      <PhotoFrame m={m} />
      <Diplomas m={m} />
      <ResumeSheet m={m} />
      <Award m={m} />
      <Globe m={m} />
      <Books m={m} />
      <Mug m={m} />
    </group>
  );
}
