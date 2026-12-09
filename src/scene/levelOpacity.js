// Opacity of the nearest zoom level above this object (1 when used outside the zoom chain,
// e.g. in the Phase 2 free-roam lab).
export function levelOpacityOf(obj) {
  let o = obj;
  while (o) {
    if (o.userData && o.userData.opacity !== undefined) return o.userData.opacity;
    o = o.parent;
  }
  return 1;
}
