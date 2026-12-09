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
