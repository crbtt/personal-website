// Readout count-up (the 3D run only). Panel.jsx renders a counting readout with the real value
// (read by screen readers, transparent while counting) and an aria-hidden copy that starts at zero.
// App calls runCountUp(panelEl) once per visit, when the panel's reveal first crosses 0.9.
// All DOM, no React state, so nothing re-renders while it runs.

const DURATION = 900; // ms
const STRIKE = 320; // ms: the before value is struck through first, then the after value counts

// Plain numbers only: an optional "~", digits with optional commas, then any suffix (" min", "+").
// Years (2024) aren't quantities and don't count; neither does 0.
export function countable(text) {
  const m = /^(~?)(\d[\d,]*)(.*)$/.exec(String(text ?? ''));
  if (!m) return null;
  const digits = m[2].replace(/,/g, '');
  const n = Number(digits);
  if (!n || (/^(19|20)\d\d$/.test(m[2]) && !m[3].trim())) return null;
  return { prefix: m[1], n, commas: m[2].includes(','), suffix: m[3] };
}

export function formatCount(c, v) {
  const s = c.commas ? Math.round(v).toLocaleString('en-US') : String(Math.round(v));
  return c.prefix + s + c.suffix;
}

const easeOut = (x) => 1 - Math.pow(1 - x, 3);

export function runCountUp(panelEl) {
  const fig = panelEl?.querySelector('.readout--count');
  if (!fig || fig.dataset.state) return;
  const out = fig.querySelector('.readout__count');
  const c = countable(fig.dataset.value);
  if (!out || !c) return;
  fig.dataset.state = 'running';
  const delay = fig.querySelector('.readout__before') ? STRIKE : 0;
  if (delay) fig.dataset.struck = '';
  const t0 = performance.now() + delay;
  const step = (now) => {
    const k = Math.min(1, Math.max(0, (now - t0) / DURATION));
    out.textContent = formatCount(c, c.n * easeOut(k));
    if (k < 1) requestAnimationFrame(step);
    else fig.dataset.state = 'done';
  };
  requestAnimationFrame(step);
}
