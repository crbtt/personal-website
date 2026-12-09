import { useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { look, roleOf } from './looks.js';
import { surfaceTex } from './lookTextures.js';

// Re-skins every material in the scene for the active look, once, after the levels mount.
// Materials are matched by their original colour role (looks.js → ROLES); anything unmatched keeps
// its own palette, except in looks with `clayAll`, which turn plain surfaces to clay.
// Also turns on shadow casting / receiving for solid meshes.

const FLOOR_REPEAT = [10 / 2.4, 7 / 2.4];

function texFor(name, mesh) {
  const make = surfaceTex[name];
  if (!make) return null;
  if (name === 'tiles' || name === 'concrete') return make(FLOOR_REPEAT);
  if (name === 'epoxy') return make([3, 3]);
  return make([2, 2]);
}

function apply(mat, mesh) {
  if (mat.userData.lookDone) return;
  mat.userData.lookDone = true;
  const hex = mat.color ? mat.color.getHexString() : null;
  let role = hex ? roleOf(hex) : null;
  // line roles (edges, floor grid) only ever apply to line materials: white atoms are not edges
  if (['edge', 'glassEdge', 'grid'].includes(role) && !mat.isLineBasicMaterial) role = null;
  const spec = role && look.remap?.[role];
  if (spec) {
    if (spec.hide) {
      mat.visible = false;
      return;
    }
    if (spec.color) mat.color.set(spec.color);
    if (spec.roughness !== undefined && 'roughness' in mat) mat.roughness = spec.roughness;
    if (spec.metalness !== undefined && 'metalness' in mat) mat.metalness = spec.metalness;
    if (spec.opacity !== undefined) {
      mat.opacity = spec.opacity;
      mat.userData.baseOpacity = spec.opacity;
    }
    if (spec.map && 'map' in mat) {
      mat.map = texFor(spec.map, mesh);
      mat.needsUpdate = true;
    }
    return;
  }
  if (look.clayAll && mat.isMeshStandardMaterial && !mat.map) {
    const base = mat.userData.baseOpacity ?? mat.opacity;
    const emissive = mat.emissive && mat.emissiveIntensity > 0 && mat.emissive.getHex() !== 0;
    if (base > 0.9 && !emissive) {
      mat.color.set(look.clayAll);
      mat.metalness = 0;
      mat.roughness = 0.95;
    }
  }
}

export default function LookApplier() {
  const { scene } = useThree();
  const frames = useRef(0);
  useFrame(() => {
    frames.current++;
    if (frames.current !== 2 && frames.current !== 40) return;
    scene.traverse((o) => {
      if (!o.material) return;
      const ms = Array.isArray(o.material) ? o.material : [o.material];
      ms.forEach((m) => apply(m, o));
      if (look.shadows && o.isMesh && !o.isInstancedMesh) {
        const m = ms[0];
        const base = m.userData.baseOpacity ?? m.opacity;
        const solid = base > 0.6 && m.blending !== THREE.AdditiveBlending && m.side !== THREE.BackSide;
        o.castShadow = solid && !m.isMeshBasicMaterial;
        o.receiveShadow = !m.isMeshBasicMaterial;
      }
    });
  });
  return null;
}
