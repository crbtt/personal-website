import { useRef, useLayoutEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import { cameraAt } from './keyframes.js';
import { scrollState, smooth } from './store.js';

// One zoom level of the powers-of-ten chain. The group is scaled by 10^(depth - d) and faded
// out when it is far too small (zoomed out past it) or far too big (zoomed in past it).
//
// Options for a level the camera flies *into* rather than past (the mass spec):
//   rate:  once zoomed in past the level (scale > 1), it grows at `rate` decades per decade, so
//          the next level grows faster than its surroundings, like a near object in a real fly-in
//   reach: extra decades it stays visible when zoomed in past it
// And for any level:
//   offset: (t) => Vector3, a world translation for the group (the data → system pull-back)
export const levelLog = (depth, d, rate = 1) => {
  const lg = depth - d; // log10 of the display scale
  return lg > 0 ? lg * rate : lg;
};
export function levelOpacity(depth, d, { rate = 1, reach = 0 } = {}) {
  const lg = levelLog(depth, d, rate);
  const small = smooth((lg + 1.7) / 0.7); // 0 at 10^-1.7, 1 at 10^-1
  const big = 1 - smooth((lg - 0.3 - reach) / 0.6); // 1 up to 10^0.3, 0 at 10^0.9 (plus reach)
  return Math.min(small, big);
}

// Materials are only switched to transparent while the level is actually fading. At rest they
// render in the opaque pass: no back-to-front sorting pops as the camera drifts, and early-z
// instead of full overdraw. Materials that were transparent to begin with (glass, halos) stay so.
// The switch changes the shader variant, so each material compiles twice, once.
export function useLevel(depth, { minOpacity = 0, gate, rate = 1, reach = 0, offset } = {}) {
  const group = useRef();
  const mats = useRef([]);
  const fading = useRef(null);

  useLayoutEffect(() => {
    const list = [];
    group.current?.traverse((o) => {
      const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
      ms.forEach((m) => {
        if (m.userData.dynamic) return; // drives its own opacity (reads group.userData.opacity)
        if (m.userData.baseOpacity === undefined) m.userData.baseOpacity = m.opacity ?? 1;
        if (m.userData.baseTransparent === undefined) m.userData.baseTransparent = m.transparent;
        list.push(m);
      });
    });
    mats.current = list;
    fading.current = null; // re-apply the blend mode to the fresh list
  });

  useFrame(() => {
    const g = group.current;
    if (!g) return;
    const { d } = cameraAt(scrollState.t);
    const s = Math.pow(10, levelLog(depth, d, rate));
    const o = Math.max(minOpacity, levelOpacity(depth, d, { rate, reach })) * (gate ? gate(scrollState.t) : 1);
    g.scale.setScalar(s);
    if (offset) g.position.copy(offset(scrollState.t));
    g.visible = o > 0.01;
    g.userData.opacity = o;
    const f = o < 0.995;
    if (f !== fading.current) {
      fading.current = f;
      for (const m of mats.current) {
        const tr = f || m.userData.baseTransparent || m.userData.baseOpacity < 1;
        if (m.transparent !== tr) {
          m.transparent = tr;
          m.needsUpdate = true;
        }
      }
    }
    const k = f ? o : 1;
    for (const m of mats.current) m.opacity = m.userData.baseOpacity * k;
  });

  return group;
}
