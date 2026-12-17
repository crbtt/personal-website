import * as THREE from 'three';

// Canvas textures for the fume hood close-up (Burner.jsx, SpiceShelf.jsx). Drawn once; the bottle labels
// are redrawn when their text changes.

let seed = 5;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

function canvas(w, h, draw, { color = true, repeat } = {}) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (color) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(...repeat);
  }
  return t;
}

// Fine grain for the powders: colour mottling, also used as their bump map.
export const powderTex = () =>
  canvas(256, 256, (g, w, h) => {
    g.fillStyle = '#d2d2d2';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 9000; i++) {
      const v = rnd() < 0.5 ? 255 : 90;
      g.fillStyle = `rgba(${v},${v},${v},${0.1 + 0.3 * rnd()})`;
      const r = 1 + rnd() * 2.4;
      g.fillRect(rnd() * w, rnd() * h, r, r);
    }
  }, { repeat: [5, 2] });

// Wire gauze, seen nearly edge-on.
export const gauzeTex = () =>
  canvas(256, 256, (g, w, h) => {
    g.fillStyle = '#8e8b84';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < w; i += 8) {
      g.fillStyle = i % 16 ? '#b9b5ab' : '#aaa69c';
      g.fillRect(i, 0, 4, h);
      g.fillRect(0, i, w, 4);
    }
  });

// The sauce: a deep paprika red with very soft clouds in it.
export const sauceTex = () =>
  canvas(256, 128, (g, w, h) => {
    g.fillStyle = '#a0a0a0';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 26; i++) {
      const x = rnd() * w, y = rnd() * h, r = 20 + rnd() * 44, v = rnd() < 0.5 ? 255 : 60;
      // three copies, so the seam at the back of the beaker matches
      for (const dx of [-w, 0, w]) {
        const k = g.createRadialGradient(x + dx, y, 0, x + dx, y, r);
        k.addColorStop(0, `rgba(${v},${v},${v},0.16)`);
        k.addColorStop(1, `rgba(${v},${v},${v},0)`);
        g.fillStyle = k;
        g.fillRect(0, 0, w, h);
      }
    }
  });

// The beaker's print: 50 to 200 with half marks, and "250 mL" near the top. `levels`: height fractions.
export const graduationTex = (levels, top) =>
  canvas(384, 768, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.fillStyle = g.strokeStyle = '#ffffff';
    g.font = '600 46px "IBM Plex Sans", "Helvetica Neue", sans-serif';
    g.textBaseline = 'middle';
    const y = (k) => h * (1 - k);
    levels.forEach((k, i) => {
      g.fillRect(96, y(k) - 5, 112, 10);
      g.fillText(String((i + 1) * 50), 222, y(k) + 2);
      if (i) g.fillRect(96, y((k + levels[i - 1]) / 2) - 4, 62, 8);
    });
    g.textAlign = 'center';
    g.fillText('250 mL', 188, y(top));
  });

// A bottle's paper label: the ingredient above a rule, its scaled weight below (blank when there is none).
export const LABEL_W = 704;
export const LABEL_H = 460;
const RULE = 0.65;
const SANS = '"IBM Plex Sans", "Helvetica Neue", sans-serif';
const MONO = '"IBM Plex Mono", ui-monospace, monospace';
// draw only after these are in, or the label keeps a fallback face
export const labelFonts = () => Promise.all([document.fonts?.load(`600 112px ${SANS}`), document.fonts?.load(`500 112px ${MONO}`)]).catch(() => {});

export function drawLabel(g, name, weight) {
  const w = LABEL_W, h = LABEL_H, x = 46;
  g.fillStyle = '#f1ece0';
  g.fillRect(0, 0, w, h);
  g.strokeStyle = '#4d4a42';
  g.lineWidth = 6;
  g.strokeRect(13, 13, w - 26, h - 26);
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(16, h * RULE);
  g.lineTo(w - 16, h * RULE);
  g.stroke();
  g.textBaseline = 'middle';
  g.fillStyle = '#10160f';
  let lines = [name], size = 122;
  g.font = `600 ${size}px ${SANS}`;
  if (g.measureText(name).width > w - x * 2) {
    lines = name.split(' ');
    size = 118;
  }
  g.font = `600 ${size}px ${SANS}`;
  const mid = (h * RULE) / 2 + 8, gap = 122;
  lines.forEach((t, i) => g.fillText(t, x, mid + (i - (lines.length - 1) / 2) * gap));
  if (!weight) return;
  g.fillStyle = '#7d1602';
  g.font = `500 112px ${MONO}`;
  g.fillText(weight, x, h * (RULE + 1) * 0.5 - 2);
}
export function labelTex(name) {
  return canvas(LABEL_W, LABEL_H, (g) => drawLabel(g, name, ''));
}
