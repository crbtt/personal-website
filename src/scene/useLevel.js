import { useRef, useLayoutEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import { cameraAt } from './keyframes.js';
import { scrollState, smooth } from './store.js';

// One zoom level of the powers-of-ten chain. The group is scaled by 10^(depth - d) and faded
// out when it is far too small (zoomed out past it) or far too big (zoomed in past it).
export function levelOpacity(depth, d) {
  const lg = depth - d; // log10 of the display scale
  const small = smooth((lg + 1.7) / 0.7); // 0 at 10^-1.7, 1 at 10^-1
  const big = 1 - smooth((lg - 0.3) / 0.6); // 1 up to 10^0.3, 0 at 10^0.9
  return Math.min(small, big);
}

export function useLevel(depth, { minOpacity = 0, gate } = {}) {
  const group = useRef();
  const mats = useRef([]);

  useLayoutEffect(() => {
    const list = [];
    group.current?.traverse((o) => {
      const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
      ms.forEach((m) => {
        if (m.userData.dynamic) return; // drives its own opacity (reads group.userData.opacity)
        if (m.userData.baseOpacity === undefined) m.userData.baseOpacity = m.opacity ?? 1;
        m.transparent = true;
        list.push(m);
      });
    });
    mats.current = list;
  });

  useFrame(() => {
    const g = group.current;
    if (!g) return;
    const { d } = cameraAt(scrollState.t);
    const s = Math.pow(10, depth - d);
    const o = Math.max(minOpacity, levelOpacity(depth, d)) * (gate ? gate(scrollState.t) : 1);
    g.scale.setScalar(s);
    g.visible = o > 0.01;
    g.userData.opacity = o;
    for (const m of mats.current) m.opacity = m.userData.baseOpacity * o;
  });

  return group;
}
