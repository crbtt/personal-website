import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { C } from '../palette.js';
import { scrollState, smooth } from '../store.js';
import { levelOpacityOf } from '../levelOpacity.js';
import { labelTex, cardTex } from '../textures.js';

// ~10 cm: one sample vial at AI intake. 1 unit = 1 cm.
// A scanner head reads the label; field cards lift off and settle, two land flagged for review.
// Leaving this beat, the camera turns to the QTOF's inlet: the whole level slides so the inlet
// comes to the origin, and the zoom continues into the instrument from there.
export const INLET = new THREE.Vector3(-6, 0.6, 6); // where the QTOF inlet sits in this level

const CARDS = 12;
const FLAGGED = new Set([3, 8]);

export default function VialLevel({ lite }) {
  const slide = useRef();
  const qtof = useRef();
  const fan = useRef();
  const scanLine = useRef();
  const cards = useRef([]);

  const m = useMemo(() => {
    const glass = lite
      ? new THREE.MeshStandardMaterial({ color: '#dff1ec', transparent: true, opacity: 0.22, roughness: 0.05 })
      : new THREE.MeshPhysicalMaterial({ color: '#e6f4f0', transparent: true, opacity: 0.24, roughness: 0.04, clearcoat: 1, clearcoatRoughness: 0.05, reflectivity: 0.6, depthWrite: false });
    return {
      glass,
      liquid: new THREE.MeshStandardMaterial({ color: '#d6f59a', emissive: '#a8d94a', emissiveIntensity: 0.18, transparent: true, opacity: 0.6, roughness: 0.15 }),
      meniscus: new THREE.MeshStandardMaterial({ color: '#f2ffd9', transparent: true, opacity: 0.8 }),
      cap: new THREE.MeshStandardMaterial({ color: '#25363a', roughness: 0.55 }),
      septum: new THREE.MeshStandardMaterial({ color: '#c9d2d3', roughness: 0.6 }),
      label: new THREE.MeshStandardMaterial({ map: labelTex('S-0414'), roughness: 0.7 }),
      fixture: new THREE.MeshStandardMaterial({ color: '#6f9a35', roughness: 0.8 }),
      shell: new THREE.MeshStandardMaterial({ color: '#dfe6e7', roughness: 0.4 }),
      dark: new THREE.MeshStandardMaterial({ color: '#141f22', roughness: 0.5 }),
      lens: new THREE.MeshStandardMaterial({ color: '#0b1214', roughness: 0.1, metalness: 0.6 }),
      metal: new THREE.MeshStandardMaterial({ color: '#cfd6d8', roughness: 0.22, metalness: 0.9 }),
      fanMat: (() => {
        const f = new THREE.MeshBasicMaterial({ color: C.signal, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending });
        return f;
      })(),
      line: new THREE.MeshBasicMaterial({ color: C.signal }),
      edge: new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.3 }),
      spray: (() => {
        const s = new THREE.MeshBasicMaterial({ color: C.signal, transparent: true, opacity: 0.15, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
        s.userData.dynamic = true;
        return s;
      })(),
      cardMats: Array.from({ length: CARDS }, (_, i) => new THREE.MeshBasicMaterial({ map: cardTex(i, FLAGGED.has(i)), transparent: true })),
    };
  }, [lite]);

  const ridges = useMemo(() => Array.from({ length: 28 }, (_, i) => (i / 28) * Math.PI * 2), []);
  const fanGeo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    // a thin fan from the lens (origin) to a vertical line at distance 3.2
    g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 3.2, 0.9, 0, 3.2, -0.9, 0], 3));
    return g;
  }, []);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const st = scrollState.t;
    const lvl = levelOpacityOf(slide.current);
    // slide the inlet to the origin while the camera turns (first half of the vial → ms segment)
    const k = smooth((st - 2) / 0.5);
    if (slide.current) slide.current.position.set(-INLET.x * k, -INLET.y * k, -INLET.z * k);
    // QTOF front: hidden until the turn starts
    const qa = smooth((st - 2.02) / 0.18);
    if (qtof.current) qtof.current.visible = qa > 0.01;
    m.spray.opacity = 0.18 * qa * lvl;
    // scanner sweep
    const sweep = Math.sin(t * 1.1) * 0.75;
    if (fan.current) fan.current.rotation.z = sweep * 0.25;
    if (scanLine.current) scanLine.current.position.y = 0.55 + sweep * 0.8;
    // cards: lift from the label, settle into two columns to the right
    cards.current.forEach((c, i) => {
      if (!c) return;
      const loop = (t * 0.1 + i / CARDS) % 1;
      const e = 1 - Math.pow(1 - Math.min(1, loop * 1.8), 3);
      const col = i % 2, row = Math.floor(i / 2);
      const tx = 2.1 + col * 1.75, ty = 1.6 - row * 0.48;
      c.position.set(THREE.MathUtils.lerp(0.7, tx, e), THREE.MathUtils.lerp(0.55, ty, e), THREE.MathUtils.lerp(0.4, 0.2, e));
      const s = loop > 0.94 ? (1 - loop) / 0.06 : 1;
      c.scale.set(1.55 * s, 0.44 * s, 1);
    });
  });

  return (
    <group ref={slide}>
      {/* vial: 4 cm tall, base at y = -2 (stands on the liquid-handler deck) */}
      <mesh material={m.glass} renderOrder={2}><cylinderGeometry args={[0.62, 0.62, 4, 48, 1, true]} /></mesh>
      <mesh position={[0, -2, 0]} rotation={[-Math.PI / 2, 0, 0]} material={m.glass}><circleGeometry args={[0.62, 48]} /></mesh>
      <mesh position={[0, -0.75, 0]} material={m.liquid}><cylinderGeometry args={[0.57, 0.57, 2.45, 48]} /></mesh>
      <mesh position={[0, 0.5, 0]} rotation={[Math.PI / 2, 0, 0]} material={m.meniscus}><torusGeometry args={[0.55, 0.03, 8, 48]} /></mesh>
      <mesh position={[0, 0.5, 0]} material={m.label}><cylinderGeometry args={[0.632, 0.632, 1.25, 48, 1, true, -1.15, 2.3]} /></mesh>
      <mesh position={[0, 2.3, 0]} material={m.cap}><cylinderGeometry args={[0.7, 0.7, 0.62, 48]} /></mesh>
      {ridges.map((a) => (
        <mesh key={a} position={[Math.sin(a) * 0.7, 2.3, Math.cos(a) * 0.7]} rotation={[0, a, 0]} material={m.cap}><boxGeometry args={[0.05, 0.6, 0.05]} /></mesh>
      ))}
      <mesh position={[0, 2.62, 0]} material={m.septum}><cylinderGeometry args={[0.4, 0.4, 0.03, 32]} /></mesh>
      <mesh position={[0, -2.2, 0]} material={m.fixture}><boxGeometry args={[1.6, 0.3, 1.2]} /></mesh>
      {/* scan line on the label */}
      <mesh ref={scanLine} position={[0, 0.55, 0]} material={m.line}><cylinderGeometry args={[0.64, 0.64, 0.025, 48, 1, true, -1.1, 2.2]} /></mesh>
      {/* scanner head with a laser fan */}
      <group position={[-3.6, 0.55, 1.9]} rotation={[0, -0.48, 0]}>
        <mesh material={m.shell}><boxGeometry args={[1.6, 1.1, 1.0]} /></mesh>
        <lineSegments material={m.edge}><edgesGeometry args={[new THREE.BoxGeometry(1.6, 1.1, 1.0)]} /></lineSegments>
        <mesh position={[0.81, 0, 0]} rotation={[0, Math.PI / 2, 0]} material={m.lens}><circleGeometry args={[0.28, 24]} /></mesh>
        <mesh position={[0.4, 0.45, 0.51]} material={m.line}><boxGeometry args={[0.5, 0.05, 0.01]} /></mesh>
        <mesh ref={fan} position={[0.82, 0, 0]} geometry={fanGeo} material={m.fanMat} />
      </group>
      {/* extracted fields */}
      {m.cardMats.map((cm, i) => (
        <mesh key={i} ref={(el) => (cards.current[i] = el)} material={cm}><planeGeometry args={[1, 1]} /></mesh>
      ))}
      {/* the QTOF's front, where the sample is ionised: face, curtain plate, orifice, spray probe */}
      <group ref={qtof} position={INLET.toArray()}>
        <mesh position={[-1.4, 0, 0]} material={m.shell}><boxGeometry args={[0.4, 26, 34]} /></mesh>
        <mesh position={[-1.15, 0, 0]} material={m.dark}><boxGeometry args={[0.2, 7, 7]} /></mesh>
        <mesh position={[-0.6, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={m.metal}><cylinderGeometry args={[1.7, 1.7, 0.12, 48]} /></mesh>
        <mesh position={[-0.25, 0, 0]} rotation={[0, 0, -Math.PI / 2]} material={m.metal}><coneGeometry args={[0.55, 0.7, 40]} /></mesh>
        <mesh position={[0.11, 0, 0]} rotation={[0, Math.PI / 2, 0]} material={m.dark}><circleGeometry args={[0.06, 16]} /></mesh>
        {/* ESI probe from above, angled at the inlet, with a faint spray plume */}
        <group position={[1.4, 2.6, 0]} rotation={[0, 0, -0.62]}>
          <mesh position={[0, 1.6, 0]} material={m.metal}><cylinderGeometry args={[0.06, 0.06, 3.2, 12]} /></mesh>
          <mesh position={[0, 3.4, 0]} material={m.shell}><cylinderGeometry args={[0.35, 0.35, 0.8, 20]} /></mesh>
          <mesh position={[0, -0.9, 0]} material={m.spray}><coneGeometry args={[0.6, 1.8, 24, 1, true]} /></mesh>
        </group>
      </group>
    </group>
  );
}
