import { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { ROOM, stations } from './layout.js';
import { boxGeo } from '../geo.js';
import { keyframes } from '../keyframes.js';
import { contactTex } from '../levels/benchTextures.js';
import {
  photoTexture, diplomaTexture, resumeTexture, awardTexture, coverTexture, clippingTexture, dftTexture,
  czechMapTexture, datathonTexture, corkTexture, woodTexture, ribbonTexture, scrollTextTexture,
  glassSheenTexture, poolTexture, magazineTexture, MAGAZINE_ASPECT, DIPLOMA_ASPECT, CLIP_ASPECT, DFT_ASPECT, MAP_ASPECT, DATATHON_ASPECT,
} from './deskTextures.js';

// John's desk: the QC workstation at the right end of the back bench, where the run ends (the
// contact beat). After design/desk/desk-reference.jpg:
// - the wall under the right upper cabinet: a cork pinboard (press clippings, a DFT printout, a map
//   of the Czech Republic, the Stanford Datathon card) and his three Westmont diplomas in a column;
// - along the back of the desk, right of the monitor: Čeština on Español, the glass Fulbright
//   award, his Eagle Scout medal on a stand, a ball-and-stick molecule;
// - in front: his framed photo, turned to the camera, the Westmont Magazine he was on the cover of
//   (Fall 2021), and the printed résumé ("View résumé" dives
//   onto it).
// Lit by the under-cabinet strip above it (layout.js → practicals.cabinetR, a shadow-casting spot).
// Prints take light (standard materials) with a little emission so they stay readable at night.
// Materials use hexes no colour role claims, so LookApplier leaves them as they are.

// The résumé sheet on the bench (lab frame): centre, rotation about y, size (US letter).
export const RESUME_SHEET = { pos: [1.96, 0.0015, -2.47], rotY: -0.08, w: 0.216, h: 0.279 };

const WALL = ROOM.minZ;
const TOP = 0; // bench top
const QC_X = stations.qc.pos[0];

const DIPLOMAS = [
  { degree: 'Bachelor of Science', field: 'Chemistry', honors: 'with Major Honors' },
  { degree: 'Bachelor of Arts', field: 'Biology' },
  { degree: 'Bachelor of Arts', field: 'Religious Studies' },
];

// Where the camera rests in the contact beat (keyframes.js), so the photo can face it.
const CAM = (() => {
  const k = keyframes.find((f) => f.beat === 'contact');
  const yaw = THREE.MathUtils.degToRad(k.yaw), pitch = THREE.MathUtils.degToRad(k.pitch);
  return [k.target[0] + Math.sin(yaw) * Math.cos(pitch) * k.dist, k.target[2] + Math.cos(yaw) * Math.cos(pitch) * k.dist];
})();
const faceCamera = (x, z) => Math.atan2(CAM[0] - x, CAM[1] - z);

const Box = ({ s, p, r, m }) => <mesh position={p} rotation={r} material={m} geometry={boxGeo(s[0], s[1], s[2], 1)} />;

function useDeskMats() {
  return useMemo(() => {
    const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.5, metalness: 0, ...o });
    // Paper that takes the strip light and shadows; the emissive keeps type readable in the dark.
    const print = (map, k = 0.9, glow = 0.22) =>
      new THREE.MeshStandardMaterial({ map, color: new THREE.Color(k, k, k), roughness: 0.88, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: glow });
    const wood = (base, dark, o = {}) => {
      const h = woodTexture(base, dark), v = woodTexture(base, dark, true);
      return {
        h: std('#ffffff', { map: h, roughness: 0.42, ...o }),
        v: std('#ffffff', { map: v, roughness: 0.42, ...o }),
      };
    };
    const cork = corkTexture();
    cork.repeat.set(2.2, 1.3);
    const decal = (map, color, opacity) => new THREE.MeshBasicMaterial({ map, color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending });
    const m = {
      oak: wood('#a07a4c', '#5b3f22'),
      cherry: wood('#3c0a0b', '#120202', { roughness: 0.36 }),
      walnut: wood('#4a3221', '#24160c', { roughness: 0.4 }),
      cork: std('#f0e4d8', { map: cork, roughness: 0.95 }),
      board: std('#2a2018', { roughness: 0.8 }),
      blackLip: std('#0d0c0b', { roughness: 0.3, metalness: 0.2 }),
      brass: std('#c9a45a', { roughness: 0.22, metalness: 1, envMapIntensity: 2.5 }),
      silver: std('#e4e7ea', { roughness: 0.3, metalness: 0.72, envMapIntensity: 3 }),
      silverText: new THREE.MeshStandardMaterial({ color: '#2a2d30', roughness: 0.5, metalness: 0.5, transparent: true, depthWrite: false }),
      ribbon: std('#ffffff', { map: ribbonTexture(), roughness: 0.78, side: THREE.DoubleSide }),
      photo: print(photoTexture(), 0.85, 0.3),
      diplomas: DIPLOMAS.map((d) => print(diplomaTexture(d), 0.66, 0.05)),
      clips: [0, 1, 2].map((i) => print(clippingTexture(i))),
      dft: print(dftTexture()),
      map: print(czechMapTexture()),
      datathon: print(datathonTexture()),
      // glossy magazine stock
      magazine: Object.assign(print(magazineTexture(), 0.9, 0.16), { roughness: 0.34 }),
      matBoard: std('#ece3d0', { roughness: 0.85, emissive: '#ece3d0', emissiveIntensity: 0.08 }),
      resume: new THREE.MeshBasicMaterial({ map: resumeTexture(), color: new THREE.Color(0.78, 0.78, 0.78) }),
      glass: new THREE.MeshStandardMaterial({ color: '#e4f6f7', roughness: 0.04, metalness: 0.1, transparent: true, opacity: 0.1, depthWrite: false, envMapIntensity: 1.6 }),
      sheen: decal(glassSheenTexture(), '#fff6e6', 0.2),
      awardGlass: new THREE.MeshStandardMaterial({ color: '#cfeff2', emissive: '#3a5a5c', emissiveIntensity: 0.3, roughness: 0.02, metalness: 0.15, transparent: true, opacity: 0.3, depthWrite: false, envMapIntensity: 3.5 }),
      glassEdge: new THREE.MeshBasicMaterial({ color: '#d6fbff', transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending }),
      engraving: new THREE.MeshBasicMaterial({ map: awardTexture(), transparent: true, opacity: 0.95, depthWrite: false, color: new THREE.Color(0.86, 0.94, 0.94) }),
      plinth: std('#0e0d0c', { roughness: 0.2, metalness: 0.4 }),
      czechCover: print(coverTexture('#a3262a', '#f4ead6', 'Čeština', 'for beginners'), 0.8, 0.12),
      czechSpine: print(coverTexture('#a3262a', '#f4ead6', 'Čeština', '', { spine: true }), 0.85, 0.16),
      spanishSpine: print(coverTexture('#c48f2c', '#3b2a0e', 'Español', '', { spine: true, italic: true }), 0.85, 0.16),
      redCloth: std('#8e1f22', { roughness: 0.82 }),
      ochreCloth: std('#b07d24', { roughness: 0.82 }),
      pages: std('#e6dfcf', { roughness: 0.9 }),
      atoms: new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.14, clearcoat: 1, clearcoatRoughness: 0.06 }),
      bonds: std('#c6cacb', { roughness: 0.3, metalness: 0.3 }),
      post: std('#b9bec0', { roughness: 0.25, metalness: 1, envMapIntensity: 2 }),
      pins: std('#ffffff', { roughness: 0.25 }),
      spill: decal(poolTexture(), '#b6ff3b', 0.1),
      caustic: decal(poolTexture(), '#cdeff0', 0.16),
    };
    m.silverText.userData.lookDone = true;
    return m;
  }, []);
}

// ---- Contact shadows and fake drop shadows ------------------------------------------------------
// One instanced, blurred dark square per footprint: under every object on the desk (phones too,
// where there is no shadow map) and, offset downward, behind everything pinned or hung on the wall.
const flat = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
const upright = new THREE.PlaneGeometry(1, 1);
let shadowMat;
function Shadows({ items, wall = false, opacity = 0.6 }) {
  const ref = useRef();
  const mat = useMemo(() => {
    shadowMat ??= new THREE.MeshBasicMaterial({ color: '#000000', map: contactTex(), transparent: true, opacity: 1, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
    shadowMat.userData.lookDone = true;
    const m = shadowMat.clone();
    m.opacity = opacity;
    m.userData.lookDone = true;
    return m;
  }, [opacity]);
  useLayoutEffect(() => {
    const mtx = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    items.forEach(([x, y, z, w, d, rot = 0], i) => {
      q.setFromEuler(e.set(0, 0, wall ? rot : 0));
      if (!wall) q.setFromEuler(e.set(0, rot, 0));
      mtx.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(w, wall ? d : 1, wall ? 1 : d));
      ref.current.setMatrixAt(i, mtx);
    });
    ref.current.instanceMatrix.needsUpdate = true;
  }, [items, wall]);
  return <instancedMesh ref={ref} args={[wall ? upright : flat, mat, items.length]} frustumCulled={false} renderOrder={1} />;
}

// ---- The pinboard -----------------------------------------------------------------------------

const BOARD = { x: 2.05, y: 0.735, w: 1.1, h: 0.65, rail: 0.034, depth: 0.028 };
const CORK_Z = WALL + 0.014;
// Items on the cork (board-local centre x, y; width; tilt; pins at item-local x, y; pin colour).
// Clippings are pinned in a top corner of the paper margin, so the pin stays off the photo.
const ITEMS = [
  { mat: 'clips', i: 0, x: -0.385, y: 0.12, w: 0.2, a: CLIP_ASPECT, rot: 0.035, pins: [[-0.086, 0.111]], pin: 0 },
  { mat: 'clips', i: 1, x: -0.16, y: 0.128, w: 0.2, a: CLIP_ASPECT, rot: -0.028, pins: [[0.086, 0.111]], pin: 0 },
  { mat: 'clips', i: 2, x: 0.068, y: 0.115, w: 0.2, a: CLIP_ASPECT, rot: 0.018, pins: [[-0.086, 0.111]], pin: 0 },
  { mat: 'map', x: 0.305, y: 0.168, w: 0.205, a: MAP_ASPECT, rot: -0.035, pins: [[0.07, 0.062]], pin: 0 },
  { mat: 'datathon', x: 0.31, y: -0.095, w: 0.19, a: DATATHON_ASPECT, rot: 0.025, pins: [[0.075, 0.088]], pin: 2 },
  { mat: 'dft', x: -0.3, y: -0.178, w: 0.33, a: DFT_ASPECT, rot: 0.022, pins: [[0.14, 0.046], [0.035, 0.05]], pin: 1 },
];
const PIN_COLOURS = ['#c92a26', '#2f55c9', '#e2b62f'];
// The pinboard items in world space (lab frame, contact beat), keyed 'clip-0'…'clip-2' (press[]
// order), 'map', 'datathon' and 'dft': the stage projects them to place their click targets, and the
// camera flies onto them for the Publications and Press and Presentations pages.
export const PIN_TARGETS = Object.fromEntries(
  ITEMS.map((it) => [
    it.mat === 'clips' ? `clip-${it.i}` : it.mat,
    { pos: [BOARD.x + it.x, BOARD.y + it.y, CORK_Z + 0.002], w: it.w, h: it.w / it.a, rot: it.rot },
  ])
);

// Push pin: a domed plastic head on a collar, axis along +z (out of the cork). Steel point hidden.
const pinGeo = (() => {
  const pts = [[0, 0.0105], [0.0032, 0.0101], [0.0052, 0.0088], [0.006, 0.007], [0.0055, 0.0058], [0.0036, 0.0052], [0.0034, 0.0022], [0.0045, 0.0012], [0.0045, 0], [0, 0]];
  return new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 20).rotateX(Math.PI / 2);
})();

function Pinboard({ m }) {
  const { x, y, w, h, rail, depth } = BOARD;
  const pins = useRef();
  const { placed, pinList, wallShadows } = useMemo(() => {
    const placed = ITEMS.map((it, k) => {
      const ih = it.w / it.a;
      return { ...it, h: ih, z: CORK_Z + 0.0016 + k * 0.0004 };
    });
    const pinList = [];
    const wallShadows = [];
    placed.forEach((it) => {
      const c = Math.cos(it.rot), s = Math.sin(it.rot);
      it.pins.forEach(([px, py]) => {
        pinList.push({ p: [x + it.x + px * c - py * s, y + it.y + px * s + py * c, it.z], col: PIN_COLOURS[it.pin] });
        wallShadows.push([x + it.x + px * c - py * s + 0.002, y + it.y + px * s + py * c - 0.009, CORK_Z + 0.0009, 0.022, 0.03, 0]);
      });
      // paper: lifted slightly off the cork, so a soft shadow shows below and right
      wallShadows.push([x + it.x + 0.004, y + it.y - 0.011, CORK_Z + 0.0008, it.w + 0.035, it.h + 0.035, it.rot]);
    });
    // the board itself on the wall
    wallShadows.push([x + 0.01, y - 0.03, WALL + 0.0008, w + 0.12, h + 0.12, 0]);
    return { placed, pinList, wallShadows };
  }, [x, y, w, h]);
  useLayoutEffect(() => {
    const mtx = new THREE.Matrix4(), col = new THREE.Color();
    pinList.forEach(({ p, col: c }, i) => {
      pins.current.setMatrixAt(i, mtx.makeTranslation(p[0], p[1], p[2]));
      pins.current.setColorAt(i, col.set(c));
    });
    pins.current.instanceMatrix.needsUpdate = true;
    pins.current.instanceColor.needsUpdate = true;
  }, [pinList]);
  const cw = w - 2 * rail, ch = h - 2 * rail;
  return (
    <group>
      <Shadows items={wallShadows} wall opacity={0.5} />
      <group position={[x, y, WALL]}>
        <Box s={[w - 0.01, h - 0.01, 0.012]} p={[0, 0, 0.006]} m={m.board} />
        <mesh position={[0, 0, CORK_Z - WALL]} material={m.cork}><planeGeometry args={[cw + 0.004, ch + 0.004]} /></mesh>
        {/* oak frame: rails grain along x, stiles along y */}
        <Box s={[w, rail, depth]} p={[0, h / 2 - rail / 2, depth / 2]} m={m.oak.h} />
        <Box s={[w, rail, depth]} p={[0, -h / 2 + rail / 2, depth / 2]} m={m.oak.h} />
        <Box s={[rail, h - 2 * rail + 0.002, depth]} p={[-w / 2 + rail / 2, 0, depth / 2]} m={m.oak.v} />
        <Box s={[rail, h - 2 * rail + 0.002, depth]} p={[w / 2 - rail / 2, 0, depth / 2]} m={m.oak.v} />
      </group>
      {placed.map((it, k) => (
        <mesh key={k} position={[x + it.x, y + it.y, it.z]} rotation={[0, 0, it.rot]} material={it.i !== undefined ? m[it.mat][it.i] : m[it.mat]}>
          <planeGeometry args={[it.w, it.h]} />
        </mesh>
      ))}
      <instancedMesh ref={pins} args={[pinGeo, m.pins, pinList.length]} castShadow frustumCulled={false} />
    </group>
  );
}

// ---- Diplomas ---------------------------------------------------------------------------------
// Cherry frames with bevelled rails and a thin black inner lip, a brass medallion on the top rail,
// cream certificates (no mat), glass with a faint diagonal reflection.
const DIP = (() => {
  const W = 0.28, b = 0.022, lip = 0.003, D = 0.024;
  const iw = W - 2 * b - 2 * lip, ih = iw / DIPLOMA_ASPECT;
  return { x: 2.84, ys: [0.945, 0.685, 0.425], W, H: ih + 2 * b + 2 * lip, b, lip, D, iw, ih };
})();

function Diplomas({ m }) {
  const { W, H, b, lip, D, iw, ih } = DIP;
  const shadows = useMemo(() => DIP.ys.map((y) => [DIP.x + 0.004, y - 0.016, WALL + 0.0009, W + 0.05, H + 0.05, 0]), [W, H]);
  return (
    <group>
      <Shadows items={shadows} wall opacity={0.55} />
      {DIP.ys.map((y, i) => (
        <group key={i} position={[DIP.x, y, WALL + D / 2]}>
          <Box s={[W, b, D]} p={[0, H / 2 - b / 2, 0]} m={m.cherry.h} />
          <Box s={[W, b, D]} p={[0, -H / 2 + b / 2, 0]} m={m.cherry.h} />
          <Box s={[b, H - 2 * b + 0.002, D]} p={[-W / 2 + b / 2, 0, 0]} m={m.cherry.v} />
          <Box s={[b, H - 2 * b + 0.002, D]} p={[W / 2 - b / 2, 0, 0]} m={m.cherry.v} />
          {/* black inner lip */}
          <Box s={[iw + 2 * lip, lip, D - 0.006]} p={[0, ih / 2 + lip / 2, -0.003]} m={m.blackLip} />
          <Box s={[iw + 2 * lip, lip, D - 0.006]} p={[0, -ih / 2 - lip / 2, -0.003]} m={m.blackLip} />
          <Box s={[lip, ih, D - 0.006]} p={[-iw / 2 - lip / 2, 0, -0.003]} m={m.blackLip} />
          <Box s={[lip, ih, D - 0.006]} p={[iw / 2 + lip / 2, 0, -0.003]} m={m.blackLip} />
          <mesh position={[0, 0, -D / 2 + 0.004]} material={m.diplomas[i]}><planeGeometry args={[iw, ih]} /></mesh>
          <mesh position={[0, 0, D / 2 - 0.004]} material={m.glass}><planeGeometry args={[iw + 2 * lip, ih + 2 * lip]} /></mesh>
          <mesh position={[0, 0, D / 2 - 0.0035]} material={m.sheen}><planeGeometry args={[iw + 2 * lip, ih + 2 * lip]} /></mesh>
          {/* brass medallion centred on the top rail */}
          <mesh position={[0, H / 2 - b / 2, D / 2 + 0.0015]} rotation={[Math.PI / 2, 0, 0]} material={m.brass}>
            <cylinderGeometry args={[0.0075, 0.0082, 0.004, 28]} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

// ---- On the desk ------------------------------------------------------------------------------

function ResumeSheet({ m }) {
  const { pos, rotY, w, h } = RESUME_SHEET;
  return (
    <mesh position={pos} rotation={[-Math.PI / 2, 0, rotY]} material={m.resume}>
      <planeGeometry args={[w, h]} />
    </mesh>
  );
}

// Two books lying flat, spines to the camera: Čeština (red cloth) on Español (ochre cloth).
const BOOKS = { x: 2.655, z: -3.0 };
function Books({ m }) {
  const book = ({ L, Dz, T, cloth, spine, cover }, y, rot, dx, key) => (
    <group key={key} position={[dx, y, 0]} rotation={[0, rot, 0]}>
      <Box s={[L - 0.008, T - 0.005, Dz - 0.006]} p={[0, T / 2, -0.002]} m={m.pages} />
      <Box s={[L, 0.0028, Dz]} p={[0, T - 0.0014, 0]} m={cloth} />
      <Box s={[L, 0.0028, Dz]} p={[0, 0.0014, 0]} m={cloth} />
      <Box s={[L, T, 0.004]} p={[0, T / 2, Dz / 2 - 0.002]} m={cloth} />
      <mesh position={[0, T / 2, Dz / 2 + 0.0002]} material={spine}><planeGeometry args={[L - 0.004, T - 0.002]} /></mesh>
      {cover && (
        <mesh position={[0, T + 0.0002, 0]} rotation={[-Math.PI / 2, 0, Math.PI / 2]} material={cover}>
          <planeGeometry args={[Dz - 0.004, L - 0.004]} />
        </mesh>
      )}
    </group>
  );
  const es = { L: 0.235, Dz: 0.165, T: 0.04, cloth: m.ochreCloth, spine: m.spanishSpine };
  const cz = { L: 0.205, Dz: 0.148, T: 0.032, cloth: m.redCloth, spine: m.czechSpine, cover: m.czechCover };
  return (
    <group position={[BOOKS.x, TOP, BOOKS.z]} rotation={[0, -0.02, 0]}>
      {book(es, 0, 0, 0, 'es')}
      {book(cz, es.T, -0.035, 0.004, 'cz')}
    </group>
  );
}

// Glass award on a black plinth, engraved "Fulbright Grantee"; bright edges and a light patch on the
// desk in front of it.
const AWARD = { x: 2.9, z: -3.06 };
function Award({ m }) {
  const W = 0.085, H = 0.15, D = 0.028, P = 0.022;
  const edges = [[-1, -1], [1, -1], [-1, 1], [1, 1]];
  return (
    <group position={[AWARD.x, TOP, AWARD.z]} rotation={[0, faceCamera(AWARD.x, AWARD.z) * 0.6, 0]}>
      <Box s={[W + 0.02, P, D + 0.02]} p={[0, P / 2, 0]} m={m.plinth} />
      <Box s={[W, H, D]} p={[0, P + H / 2, 0]} m={m.awardGlass} />
      <mesh position={[0, P + H / 2, 0]} material={m.engraving}><planeGeometry args={[W * 0.86, H * 0.86]} /></mesh>
      {edges.map(([sx, sz], i) => (
        <mesh key={i} position={[(sx * W) / 2, P + H / 2, (sz * D) / 2]} material={m.glassEdge}>
          <boxGeometry args={[0.0016, H, 0.0016]} />
        </mesh>
      ))}
      <mesh position={[0, P + H, 0]} material={m.glassEdge}><boxGeometry args={[W, 0.0016, D]} /></mesh>
      <mesh position={[0, 0.0013, 0.07]} rotation={[-Math.PI / 2, 0, 0]} material={m.caustic}><planeGeometry args={[0.15, 0.1]} /></mesh>
    </group>
  );
}

// ---- Eagle Scout medal ------------------------------------------------------------------------
// A silver scroll (curved like a smile, "BE PREPARED"), the red-white-blue ribbon tapering to a
// point with a knot pendant on the white stripe, and below it on a jump ring a silver eagle with
// spread, feathered wings, head turned, talons on a bar. No lettering beyond the motto, no logo.

const SCROLL_S = 0.021;
const scrollCurve = (t, edge) => {
  // edge 0: top (ends 0.32, dips to -0.18 control), 1: bottom
  const [e, c, xs] = edge ? [0.02, -0.5, 0.93] : [0.32, -0.18, 1];
  const x = xs * (2 * t - 1);
  const y = (1 - t) ** 2 * e + 2 * t * (1 - t) * c + t * t * e;
  return [x, y];
};
const SCROLL_BOX = { minX: -1, maxX: 1, minY: -0.24, maxY: 0.32 };
function scrollShape() {
  const s = new THREE.Shape();
  s.moveTo(-1, 0.32);
  s.quadraticCurveTo(0, -0.18, 1, 0.32);
  s.lineTo(0.93, 0.02);
  s.quadraticCurveTo(0, -0.5, -0.93, 0.02);
  s.closePath();
  return s;
}
// UVs 0..1 over the shape's bounds (ShapeGeometry and extrude caps use raw x, y)
function normaliseUV(geo, box) {
  const p = geo.attributes.position, uv = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) - box.minX) / (box.maxX - box.minX), (p.getY(i) - box.minY) / (box.maxY - box.minY));
  uv.needsUpdate = true;
  return geo;
}

// Eagle outline in units (head top at y 0.68), spread wings with feather tips, head turned left.
const EAGLE = [
  [-0.12, 0.62], [-0.2, 0.6], [-0.31, 0.55], [-0.22, 0.5], [-0.1, 0.42], [-0.22, 0.37],
  [-0.5, 0.52], [-0.78, 0.76], [-1.0, 0.74], [-0.9, 0.6], [-0.99, 0.5], [-0.86, 0.43], [-0.95, 0.3],
  [-0.79, 0.25], [-0.85, 0.12], [-0.67, 0.09], [-0.66, -0.04], [-0.48, -0.02], [-0.32, -0.16],
  [-0.24, -0.36], [-0.3, -0.6], [-0.17, -0.7], [-0.07, -0.62], [0, -0.75], [0.07, -0.62], [0.17, -0.7], [0.3, -0.6],
  [0.24, -0.36], [0.32, -0.16], [0.48, -0.02], [0.66, -0.04], [0.67, 0.09], [0.85, 0.12], [0.79, 0.25],
  [0.95, 0.3], [0.86, 0.43], [0.99, 0.5], [0.9, 0.6], [1.0, 0.74], [0.78, 0.76], [0.5, 0.52], [0.22, 0.37],
  [0.08, 0.42], [0.07, 0.57], [-0.03, 0.68],
];
const EAGLE_S = 0.018;

function useMedalGeo() {
  return useMemo(() => {
    const scroll = new THREE.ExtrudeGeometry(scrollShape(), { depth: 0.06, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 2, curveSegments: 24 });
    scroll.scale(SCROLL_S, SCROLL_S, SCROLL_S).translate(0, 0, -0.03 * SCROLL_S);
    const scrollFace = normaliseUV(new THREE.ShapeGeometry(scrollShape(), 24), SCROLL_BOX);
    scrollFace.scale(SCROLL_S, SCROLL_S, 1);
    const rs = new THREE.Shape();
    [[-0.012, 0], [0.012, 0], [0.0095, -0.042], [0, -0.054], [-0.0095, -0.042]].forEach(([x, y], i) => (i ? rs.lineTo(x, y) : rs.moveTo(x, y)));
    const ribbon = normaliseUV(new THREE.ShapeGeometry(rs), { minX: -0.012, maxX: 0.012, minY: -0.054, maxY: 0 });
    const es = new THREE.Shape(EAGLE.map(([x, y]) => new THREE.Vector2(x * EAGLE_S, y * EAGLE_S)));
    const eagle = new THREE.ExtrudeGeometry(es, { depth: 0.0011, bevelEnabled: true, bevelThickness: 0.0005, bevelSize: 0.00045, bevelSegments: 2 });
    eagle.translate(0, 0, -0.00055);
    const text = scrollTextTexture((u) => {
      const [x, y] = scrollCurve(u, 0), [x2, y2] = scrollCurve(u, 1);
      const [xa, ya] = scrollCurve(Math.max(0, u - 0.01), 0), [xb, yb] = scrollCurve(Math.min(1, u + 0.01), 0);
      const mx = (x + x2) / 2, my = (y + y2) / 2 + 0.01;
      return [(mx + 1) / 2, (my - SCROLL_BOX.minY) / (SCROLL_BOX.maxY - SCROLL_BOX.minY), Math.atan2(yb - ya, xb - xa)];
    }, (SCROLL_BOX.maxX - SCROLL_BOX.minX) / (SCROLL_BOX.maxY - SCROLL_BOX.minY));
    return { scroll, scrollFace, ribbon, eagle, text };
  }, []);
}

const MEDAL = { x: 3.0, z: -3.065 };
function EagleMedal({ m }) {
  const g = useMedalGeo();
  const textMat = useMemo(() => {
    const t = m.silverText.clone();
    t.map = g.text;
    t.alphaMap = null;
    t.userData.lookDone = true;
    return t;
  }, [m, g]);
  const postH = 0.165, base = 0.012, hang = base + postH - 0.008;
  return (
    <group position={[MEDAL.x, TOP, MEDAL.z]} rotation={[0, faceCamera(MEDAL.x, MEDAL.z) * 0.6, 0]}>
      {/* walnut display stand: base, two posts, cross bar, hook */}
      <Box s={[0.082, base, 0.046]} p={[0, base / 2, 0]} m={m.walnut.h} />
      <Box s={[0.007, postH, 0.007]} p={[-0.034, base + postH / 2, 0]} m={m.walnut.v} />
      <Box s={[0.007, postH, 0.007]} p={[0.034, base + postH / 2, 0]} m={m.walnut.v} />
      <Box s={[0.084, 0.008, 0.01]} p={[0, base + postH + 0.004, 0]} m={m.walnut.h} />
      <mesh position={[0, hang + 0.004, 0]} rotation={[0, Math.PI / 2, 0]} material={m.silver}><torusGeometry args={[0.0025, 0.0006, 6, 16]} /></mesh>
      <group position={[0, hang, 0.002]}>
        <mesh position={[0, -0.0032, -0.0012]} geometry={g.ribbon} material={m.ribbon} />
        <mesh position={[0, 0.0005, 0]} geometry={g.scroll} material={m.silver} />
        <mesh position={[0, 0.0005, 0.0018]} geometry={g.scrollFace} material={textMat} />
        {/* knot pendant on the white stripe */}
        <mesh position={[0, -0.03, 0.0004]} material={m.silver}><torusKnotGeometry args={[0.0021, 0.0006, 48, 6, 2, 3]} /></mesh>
        {/* jump ring, then the eagle */}
        <mesh position={[0, -0.0585, -0.0012]} rotation={[0, Math.PI / 2, 0]} material={m.silver}><torusGeometry args={[0.0026, 0.0005, 6, 16]} /></mesh>
        <group position={[0, -0.0612 - 0.68 * EAGLE_S, -0.0012]}>
          <mesh geometry={g.eagle} material={m.silver} />
          <mesh position={[0, -0.47 * EAGLE_S, 0.0012]} material={m.silver}><boxGeometry args={[0.012, 0.0016, 0.0016]} /></mesh>
        </group>
      </group>
    </group>
  );
}

// ---- Ball-and-stick molecule ------------------------------------------------------------------
// A six-membered ring with substituents on a thin metal post: CPK colours, glossy atoms and grey
// bonds, each set one instanced draw.
const MOL = { x: 3.12, z: -3.05, cy: 0.106 };
const CPK = { C: '#1c1e20', O: '#d0281f', N: '#2c52d0', H: '#f1f1ee' };
const MOLECULE = (() => {
  const R = 0.026;
  const ring = [90, 150, 210, 270, 330, 30].map((d) => {
    const a = THREE.MathUtils.degToRad(d);
    return { el: 'C', p: [Math.cos(a) * R, Math.sin(a) * R, 0], a };
  });
  const atoms = [...ring];
  const bonds = ring.map((_, i) => [i, (i + 1) % 6]);
  [[0, 'H'], [1, 'N'], [4, 'O'], [3, 'H']].forEach(([ci, el]) => {
    const { a } = ring[ci];
    const L = el === 'H' ? 0.019 : 0.024;
    atoms.push({ el, p: [Math.cos(a) * (R + L), Math.sin(a) * (R + L), 0] });
    bonds.push([ci, atoms.length - 1]);
  });
  return { atoms, bonds, bottom: -(R + 0.019) };
})();
const sphere = new THREE.SphereGeometry(1, 20, 14);
const rod = new THREE.CylinderGeometry(1, 1, 1, 10);

function Molecule({ m }) {
  const atoms = useRef();
  const bonds = useRef();
  useLayoutEffect(() => {
    const mtx = new THREE.Matrix4(), col = new THREE.Color(), q = new THREE.Quaternion();
    const up = new THREE.Vector3(0, 1, 0);
    MOLECULE.atoms.forEach(({ el, p }, i) => {
      const r = el === 'H' ? 0.0058 : 0.0078;
      atoms.current.setMatrixAt(i, mtx.compose(new THREE.Vector3(...p), q.identity(), new THREE.Vector3(r, r, r)));
      atoms.current.setColorAt(i, col.set(CPK[el]));
    });
    MOLECULE.bonds.forEach(([a, b], i) => {
      const pa = new THREE.Vector3(...MOLECULE.atoms[a].p), pb = new THREE.Vector3(...MOLECULE.atoms[b].p);
      const d = pb.clone().sub(pa);
      q.setFromUnitVectors(up, d.clone().normalize());
      bonds.current.setMatrixAt(i, mtx.compose(pa.clone().add(pb).multiplyScalar(0.5), q, new THREE.Vector3(0.0019, d.length(), 0.0019)));
    });
    atoms.current.instanceMatrix.needsUpdate = true;
    atoms.current.instanceColor.needsUpdate = true;
    bonds.current.instanceMatrix.needsUpdate = true;
  }, []);
  const postTop = MOL.cy + MOLECULE.bottom;
  return (
    <group position={[MOL.x, TOP, MOL.z]} rotation={[0, faceCamera(MOL.x, MOL.z) - 0.25, 0]}>
      <Box s={[0.086, 0.01, 0.046]} p={[0, 0.005, 0]} m={m.plinth} />
      <mesh position={[0, 0.01 + (postTop - 0.01) / 2, 0]} material={m.post}><cylinderGeometry args={[0.0017, 0.0017, postTop - 0.01, 10]} /></mesh>
      <group position={[0, MOL.cy, 0]} rotation={[0.12, 0, 0]}>
        <instancedMesh ref={atoms} args={[sphere, m.atoms, MOLECULE.atoms.length]} castShadow frustumCulled={false} />
        <instancedMesh ref={bonds} args={[rod, m.bonds, MOLECULE.bonds.length]} castShadow frustumCulled={false} />
      </group>
    </group>
  );
}

// 5×7 walnut frame, cream mat and glass, on its strut, turned to face the camera.
const PHOTO = { x: 2.93, z: -2.6 };
function PhotoFrame({ m }) {
  const W = 0.165, H = 0.215, D = 0.016, b = 0.017, lean = 0.14;
  const pw = 0.106, ph = pw * 1.25;
  return (
    <group position={[PHOTO.x, TOP, PHOTO.z]} rotation={[0, faceCamera(PHOTO.x, PHOTO.z), 0]}>
      <group position={[0, (H / 2) * Math.cos(lean), 0]} rotation={[-lean, 0, 0]}>
        <Box s={[W, b, D]} p={[0, H / 2 - b / 2, 0]} m={m.walnut.h} />
        <Box s={[W, b, D]} p={[0, -H / 2 + b / 2, 0]} m={m.walnut.h} />
        <Box s={[b, H - 2 * b + 0.002, D]} p={[-W / 2 + b / 2, 0, 0]} m={m.walnut.v} />
        <Box s={[b, H - 2 * b + 0.002, D]} p={[W / 2 - b / 2, 0, 0]} m={m.walnut.v} />
        <Box s={[W - 0.004, H - 0.004, 0.004]} p={[0, 0, -D / 2 + 0.002]} m={m.walnut.v} />
        <mesh position={[0, 0, -D / 2 + 0.0045]} material={m.matBoard}><planeGeometry args={[W - 2 * b + 0.002, H - 2 * b + 0.002]} /></mesh>
        <mesh position={[0, 0.006, -D / 2 + 0.005]} material={m.photo}><planeGeometry args={[pw, ph]} /></mesh>
        <mesh position={[0, 0, D / 2 - 0.003]} material={m.glass}><planeGeometry args={[W - 2 * b, H - 2 * b]} /></mesh>
        <mesh position={[0, 0, D / 2 - 0.0025]} material={m.sheen}><planeGeometry args={[W - 2 * b, H - 2 * b]} /></mesh>
      </group>
      {/* strut */}
      <Box s={[0.032, 0.2, 0.005]} p={[0, 0.092, -0.06]} r={[0.4, 0, 0]} m={m.walnut.v} />
    </group>
  );
}

// Westmont Magazine, Fall 2021 (John on the cover), lying on the desk in front of the books.
const MAGAZINE = { x: 2.665, z: -2.79, w: 0.2, rot: 0.14 };
function Magazine({ m }) {
  const { w, rot } = MAGAZINE;
  const h = w / MAGAZINE_ASPECT, T = 0.004;
  return (
    <group position={[MAGAZINE.x, TOP, MAGAZINE.z]} rotation={[0, faceCamera(MAGAZINE.x, MAGAZINE.z) + rot, 0]}>
      <Box s={[w - 0.002, T, h - 0.002]} p={[0, T / 2, 0]} m={m.pages} />
      <mesh position={[0, T + 0.0003, 0]} rotation={[-Math.PI / 2, 0, 0]} material={m.magazine}><planeGeometry args={[w, h]} /></mesh>
    </group>
  );
}

// The monitor's green spill on the bench and keyboard (additive decals: no extra light).
function MonitorSpill({ m }) {
  return (
    <group>
      <mesh position={[QC_X, 0.0011, -2.64]} rotation={[-Math.PI / 2, 0, 0]} material={m.spill}><planeGeometry args={[1.0, 0.5]} /></mesh>
      <mesh position={[QC_X + 0.12, 0.0392, -2.52]} rotation={[-Math.PI / 2, 0, 0]} material={m.spill}><planeGeometry args={[0.6, 0.22]} /></mesh>
    </group>
  );
}

const DESK_SHADOWS = [
  [BOOKS.x, TOP + 0.0016, BOOKS.z + 0.004, 0.3, 0.22],
  [AWARD.x, TOP + 0.0016, AWARD.z, 0.15, 0.09],
  [MEDAL.x, TOP + 0.0016, MEDAL.z, 0.12, 0.075],
  [MOL.x, TOP + 0.0016, MOL.z, 0.125, 0.075],
  [PHOTO.x, TOP + 0.0016, PHOTO.z - 0.03, 0.22, 0.13, faceCamera(PHOTO.x, PHOTO.z)],
  [MAGAZINE.x, TOP + 0.0016, MAGAZINE.z, 0.25, 0.3, faceCamera(MAGAZINE.x, MAGAZINE.z) + MAGAZINE.rot],
];

export default function Desk() {
  const m = useDeskMats();
  return (
    <group>
      <Pinboard m={m} />
      <Diplomas m={m} />
      <Books m={m} />
      <Award m={m} />
      <EagleMedal m={m} />
      <Molecule m={m} />
      <PhotoFrame m={m} />
      <Magazine m={m} />
      <ResumeSheet m={m} />
      <MonitorSpill m={m} />
      <Shadows items={DESK_SHADOWS} opacity={0.62} />
    </group>
  );
}
