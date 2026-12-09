import * as THREE from 'three';

// Small canvas textures for instrument screens, labels and value cards. Generated once, cached.
const cache = new Map();
function make(key, w, h, draw) {
  if (cache.has(key)) return cache.get(key);
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  cache.set(key, t);
  return t;
}

const peak = (k, peaks) => peaks.reduce((s, [a, c, w]) => s + a * Math.exp(-(((k - c) / w) ** 2)), 0);

// A chromatogram / spectrum on a dark screen.
export function screenTex(variant = 'trace', color = '#b6ff3b') {
  return make(`screen-${variant}-${color}`, 256, 160, (g, w, h) => {
    g.fillStyle = '#07100f';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#16302b';
    g.lineWidth = 1;
    for (let y = 20; y < h; y += 28) {
      g.beginPath();
      g.moveTo(10, y);
      g.lineTo(w - 10, y);
      g.stroke();
    }
    if (variant === 'idle') {
      g.fillStyle = '#2e4a44';
      g.fillRect(18, h / 2 - 3, w - 36, 6);
      return;
    }
    if (variant === 'code') {
      const cols = ['#b6ff3b', '#cfdcd7', '#6f8580', '#cfdcd7', '#b6ff3b', '#cfdcd7', '#cfdcd7', '#6f8580'];
      cols.forEach((c, i) => {
        g.fillStyle = c;
        g.fillRect(16 + (i % 3) * 10, 16 + i * 17, 60 + ((i * 53) % 140), 7);
      });
      return;
    }
    const peaks = variant === 'spectrum' ? [[0.9, 0.2, 0.006], [0.5, 0.35, 0.006], [1, 0.52, 0.007], [0.35, 0.68, 0.006], [0.6, 0.82, 0.006]] : [[1, 0.28, 0.03], [0.55, 0.5, 0.025], [0.85, 0.72, 0.03]];
    g.strokeStyle = color;
    g.lineWidth = 2.2;
    g.beginPath();
    for (let i = 0; i <= 200; i++) {
      const k = i / 200;
      const x = 12 + k * (w - 24);
      const y = h - 18 - (h - 40) * Math.min(1, peak(k, peaks));
      i ? g.lineTo(x, y) : g.moveTo(x, y);
    }
    g.stroke();
  });
}

// Vial label: fictional sample ID with a barcode.
export function labelTex(id = 'S-0414') {
  return make(`label-${id}`, 256, 128, (g, w, h) => {
    g.fillStyle = '#f2f5f4';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#0b1412';
    let x = 20;
    for (let i = 0; i < 46; i++) {
      const bw = 1 + ((i * 7 + 3) % 4);
      if (i % 2 === 0) g.fillRect(x, 16, bw, 62);
      x += bw + 1;
    }
    g.font = '600 22px IBM Plex Mono, monospace';
    g.fillText(id, 20, 108);
    g.font = '500 14px IBM Plex Mono, monospace';
    g.fillStyle = '#4b5955';
    g.fillText('LIMS', 196, 108);
  });
}

// Value cards that lift off the vial during intake. Field names only, no values: nothing to mistake for data.
const FIELDS = ['Client', 'Sample ID', 'Matrix', 'Analyte', 'Method', 'Due date', 'Volume', 'Storage', 'Requested by', 'Project', 'Container', 'Notes'];
export function cardTex(i, flagged) {
  return make(`card-${i}-${flagged}`, 256, 72, (g, w, h) => {
    g.fillStyle = flagged ? '#2a1210' : '#0e1a1c';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = flagged ? '#ff6f5e' : '#3d5a60';
    g.lineWidth = 3;
    g.strokeRect(1.5, 1.5, w - 3, h - 3);
    g.fillStyle = flagged ? '#ff6f5e' : '#9db0ab';
    g.font = '500 18px IBM Plex Mono, monospace';
    g.fillText((flagged ? '⚑ ' : '') + FIELDS[i % FIELDS.length].toUpperCase(), 14, 28);
    g.fillStyle = flagged ? '#ff9c90' : '#e4eeea';
    g.fillRect(14, 42, 90 + ((i * 41) % 120), 10);
  });
}

// Autosampler vial label: printed barcode and ID, a handwritten initial and date line, light wear.
// `id` null draws a neighbour's label (barcode and scribble only, no legible ID to repeat).
export function vialLabelTex(id = 'S-0414') {
  return make(`vlabel-${id}`, 512, 256, (g, w, h) => {
    g.fillStyle = '#eceae2';
    g.fillRect(0, 0, w, h);
    // faint print rules
    g.fillStyle = '#c9c6bb';
    for (let y = 150; y < 240; y += 30) g.fillRect(24, y, w - 48, 1.5);
    g.fillStyle = '#121615';
    let x = 28;
    for (let i = 0; i < 58; i++) {
      const bw = 1.5 + ((i * 7 + 3) % 4) * 1.4;
      if (i % 2 === 0) g.fillRect(x, 22, bw, 96);
      x += bw + 1.6;
    }
    if (id) {
      g.font = '600 34px IBM Plex Mono, monospace';
      g.fillText(id, 28, 150);
      g.font = '500 20px IBM Plex Mono, monospace';
      g.fillStyle = '#5a605c';
      g.fillText('LC-MS · INJ 1', 260, 146);
    }
    // handwriting: a quick pen scrawl on the bottom rule
    g.strokeStyle = '#1d2c6b';
    g.lineWidth = 3;
    g.beginPath();
    for (let i = 0; i <= 60; i++) {
      const k = i / 60;
      const px = 40 + k * 190;
      const py = 205 + Math.sin(k * 23) * 7 + Math.sin(k * 7.3) * 4;
      i ? g.lineTo(px, py) : g.moveTo(px, py);
    }
    g.stroke();
    // wear: soft grime and a scuffed edge
    for (let i = 0; i < 260; i++) {
      const px = (i * 97.13) % w, py = (i * 53.71) % h;
      g.fillStyle = `rgba(90,80,60,${0.015 + ((i * 13) % 7) * 0.006})`;
      g.beginPath();
      g.arc(px, py, 2 + ((i * 7) % 9), 0, Math.PI * 2);
      g.fill();
    }
    const gr = g.createLinearGradient(0, 0, 0, 18);
    gr.addColorStop(0, 'rgba(70,60,40,0.25)');
    gr.addColorStop(1, 'rgba(70,60,40,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, w, 18);
  });
}

// Top of a pre-slit silicone septum seen through the cap's opening: cross slit and a needle mark.
export function septumTex() {
  return make('septum', 128, 128, (g, w, h) => {
    const r = g.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w / 2);
    r.addColorStop(0, '#d8d2c6');
    r.addColorStop(1, '#b9b1a3');
    g.fillStyle = r;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(60,50,40,0.55)';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(w / 2 - 26, h / 2);
    g.lineTo(w / 2 + 26, h / 2);
    g.moveTo(w / 2, h / 2 - 26);
    g.lineTo(w / 2, h / 2 + 26);
    g.stroke();
    g.fillStyle = 'rgba(50,40,30,0.5)';
    g.beginPath();
    g.arc(w / 2 + 3, h / 2 - 2, 2.5, 0, Math.PI * 2);
    g.fill();
  });
}

// Moulded position numbers along the front of the autosampler tray.
export function trayFrontTex(cols = 7) {
  return make(`tray-${cols}`, 1024, 64, (g, w, h) => {
    g.fillStyle = '#23282b';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#8b9497';
    g.font = '600 30px IBM Plex Mono, monospace';
    g.textAlign = 'center';
    for (let i = 0; i < cols; i++) g.fillText(String(i + 1), ((i + 0.5) / cols) * w, 44);
  });
}
