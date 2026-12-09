import * as THREE from 'three';

// Procedural surface textures for the look directions: generated once on a canvas, cached.
// Small and tileable, so they add the irregularity that separates a lab from a mockup
// without shipping image files.

const cache = new Map();
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

function make(key, size, draw, { repeat = [1, 1], color = true } = {}) {
  const k = `${key}-${repeat.join('x')}`;
  if (cache.has(k)) return cache.get(k);
  const c = document.createElement('canvas');
  c.width = c.height = size;
  seed = 7;
  draw(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c);
  if (color) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(...repeat);
  t.anisotropy = 8;
  cache.set(k, t);
  return t;
}

function speckle(g, s, n, alpha, light = true) {
  for (let i = 0; i < n; i++) {
    const v = light ? 255 : 0;
    g.fillStyle = `rgba(${v},${v},${v},${alpha * rnd()})`;
    const r = rnd() * 1.6 + 0.3;
    g.fillRect(rnd() * s, rnd() * s, r, r);
  }
}

// 60 cm vinyl tiles with seams and faint mottling. Tinted by the material colour (drawn near white).
export function tilesTex(repeat) {
  return make('tiles', 512, (g, s) => {
    const n = 4;
    const ts = s / n;
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) {
        const v = 236 + Math.floor(rnd() * 14);
        g.fillStyle = `rgb(${v},${v},${v})`;
        g.fillRect(i * ts, j * ts, ts, ts);
      }
    speckle(g, s, 9000, 0.08, false);
    speckle(g, s, 4000, 0.12, true);
    g.strokeStyle = 'rgba(0,0,0,0.28)';
    g.lineWidth = 1.5;
    for (let i = 0; i <= n; i++) {
      g.beginPath(); g.moveTo(i * ts, 0); g.lineTo(i * ts, s); g.stroke();
      g.beginPath(); g.moveTo(0, i * ts); g.lineTo(s, i * ts); g.stroke();
    }
  }, { repeat });
}

// Sealed concrete: low-frequency clouds plus pores.
export function concreteTex(repeat) {
  return make('concrete', 512, (g, s) => {
    g.fillStyle = 'rgb(225,225,225)';
    g.fillRect(0, 0, s, s);
    for (let i = 0; i < 260; i++) {
      const x = rnd() * s, y = rnd() * s, r = 20 + rnd() * 90;
      const grad = g.createRadialGradient(x, y, 0, x, y, r);
      const v = rnd() > 0.5 ? 255 : 150;
      grad.addColorStop(0, `rgba(${v},${v},${v},0.08)`);
      grad.addColorStop(1, `rgba(${v},${v},${v},0)`);
      g.fillStyle = grad;
      g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    speckle(g, s, 6000, 0.25, false);
    g.strokeStyle = 'rgba(0,0,0,0.35)';
    g.lineWidth = 2;
    g.beginPath(); g.moveTo(0, s / 2); g.lineTo(s, s / 2); g.stroke(); // saw-cut joint
  }, { repeat });
}

// Black epoxy resin bench top: dense fine speckle.
export function epoxyTex(repeat) {
  return make('epoxy', 256, (g, s) => {
    g.fillStyle = 'rgb(240,240,240)';
    g.fillRect(0, 0, s, s);
    speckle(g, s, 5000, 0.18, false);
    speckle(g, s, 900, 0.6, true);
  }, { repeat });
}

// Very faint grain for powder-coated instrument shells (breaks the CG-perfect flat colour).
export function grainTex(repeat) {
  return make('grain', 256, (g, s) => {
    g.fillStyle = 'rgb(248,248,248)';
    g.fillRect(0, 0, s, s);
    speckle(g, s, 7000, 0.05, false);
  }, { repeat });
}

export const surfaceTex = { tiles: tilesTex, concrete: concreteTex, epoxy: epoxyTex, grain: grainTex };

// Whiteboard with a hand-drawn chromatogram and notes (illegible on purpose: scribble, not text).
export function whiteboardTex() {
  return make('whiteboard', 512, (g, s) => {
    g.fillStyle = '#f7f8f6';
    g.fillRect(0, 0, s, s * 0.6);
    g.lineCap = 'round';
    g.strokeStyle = '#2b5fa8';
    g.lineWidth = 3;
    g.beginPath();
    for (let i = 0; i <= 120; i++) {
      const k = i / 120;
      const y = 250 - 150 * (Math.exp(-(((k - 0.3) / 0.03) ** 2)) + 0.6 * Math.exp(-(((k - 0.62) / 0.025) ** 2)));
      const x = 40 + k * 300;
      i ? g.lineTo(x, y) : g.moveTo(x, y);
    }
    g.stroke();
    g.beginPath(); g.moveTo(40, 255); g.lineTo(345, 255); g.moveTo(40, 255); g.lineTo(40, 80); g.stroke();
    g.strokeStyle = '#2b2b2b';
    g.lineWidth = 2.5;
    for (let r = 0; r < 6; r++) {
      g.beginPath();
      let x = 370;
      g.moveTo(x, 70 + r * 32);
      while (x < 480 - rnd() * 40) {
        x += 6 + rnd() * 6;
        g.lineTo(x, 70 + r * 32 + (rnd() - 0.5) * 8);
      }
      g.stroke();
    }
    g.strokeStyle = '#c0392b';
    g.beginPath(); g.arc(112, 95, 22, 0, Math.PI * 2); g.stroke();
  }, { repeat: [1, 1] });
}

// Tip box top plate: 8 × 12 tips seen from above, the first `used` columns already taken.
// Drawn for a 1.5 : 1 plane, so ellipses on the square canvas land as circles.
export function tipBoxTex(tint = '#cfe0f2', used = 0) {
  return make(`tipbox-${tint}-${used}`, 256, (g, s) => {
    g.fillStyle = '#1c2124';
    g.fillRect(0, 0, s, s);
    const cols = 12, rows = 8, pw = s / cols, ph = s / rows;
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < cols; c++) {
        const x = (c + 0.5) * pw, y = (r + 0.5) * ph;
        g.beginPath();
        if (c < used) {
          g.fillStyle = '#060707';
          g.ellipse(x, y, pw * 0.24, pw * 0.36, 0, 0, Math.PI * 2);
          g.fill();
        } else {
          g.fillStyle = tint;
          g.ellipse(x, y, pw * 0.36, pw * 0.54, 0, 0, Math.PI * 2);
          g.fill();
          g.beginPath();
          g.fillStyle = 'rgba(0,0,0,0.45)';
          g.ellipse(x, y, pw * 0.17, pw * 0.25, 0, 0, Math.PI * 2);
          g.fill();
        }
      }
  }, { repeat: [1, 1] });
}

// Lab notebook page: ruled, margin line, illegible handwriting and a small sketched table.
export function notebookTex() {
  return make('notebook', 256, (g, s) => {
    g.fillStyle = '#eeede4';
    g.fillRect(0, 0, s, s);
    g.strokeStyle = 'rgba(70,110,170,0.35)';
    g.lineWidth = 1;
    for (let y = 22; y < s; y += 12) {
      g.beginPath(); g.moveTo(0, y); g.lineTo(s, y); g.stroke();
    }
    g.strokeStyle = 'rgba(190,60,60,0.45)';
    g.beginPath(); g.moveTo(30, 0); g.lineTo(30, s); g.stroke();
    g.strokeStyle = '#1f2a44';
    g.lineWidth = 1.4;
    g.lineCap = 'round';
    for (let r = 0; r < 9; r++) {
      const y = 32 + r * 12;
      let x = 36 + (r % 3 === 0 ? 0 : 8);
      const end = 120 + rnd() * 110;
      g.beginPath();
      g.moveTo(x, y);
      while (x < end) {
        x += 3 + rnd() * 4;
        g.lineTo(x, y - 1 - rnd() * 6);
        x += 2 + rnd() * 3;
        g.lineTo(x, y);
        if (rnd() > 0.82) { x += 6; g.moveTo(x, y); }
      }
      g.stroke();
    }
    g.strokeRect(40, 150, 170, 72);
    for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(40, 150 + i * 18); g.lineTo(210, 150 + i * 18); g.stroke(); }
    g.beginPath(); g.moveTo(100, 150); g.lineTo(100, 222); g.stroke();
  }, { repeat: [1, 1] });
}

// Keyboard top: rows of keys.
export function keyboardTex() {
  return make('keyboard', 256, (g, s) => {
    g.fillStyle = '#1b1e20';
    g.fillRect(0, 0, s, s);
    g.fillStyle = '#34393c';
    const rows = 5, cols = 14;
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < cols; c++) {
        if (r === 4 && c > 3 && c < 10) continue;
        g.fillRect(6 + c * 17.5, 10 + r * 48, 14, 40);
      }
    g.fillRect(6 + 4 * 17.5, 10 + 4 * 48, 6 * 17.5 - 3, 40);
  }, { repeat: [1, 1] });
}
