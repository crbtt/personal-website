import * as THREE from 'three';

// Canvas textures for the liquid-handler level (Night shift). Generated once, cached, no image files.

const cache = new Map();
let seed = 11;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

function make(key, w, h, draw, { color = true, repeat } = {}) {
  if (cache.has(key)) return cache.get(key);
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  seed = 11;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (color) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(...repeat);
  }
  cache.set(key, t);
  return t;
}

// Top of a 96-well SBS plate: wells with a shaded bore and a lit rim, A–H / 1–12 moulded in.
// Drawn for a plane of pw × pd units; wells at (c − 5.5, r − 3.5) × pitch from the centre, A1 at back left.
export function plateTopTex(pw, pd, pitch) {
  return make(`plate-${pw}-${pd}`, 768, 512, (g, w, h) => {
    const sx = w / pw, sz = h / pd;
    g.fillStyle = '#eef0ec';
    g.fillRect(0, 0, w, h);
    const sheen = g.createLinearGradient(0, 0, w, h);
    sheen.addColorStop(0, 'rgba(255,255,255,0.0)');
    sheen.addColorStop(0.55, 'rgba(0,0,0,0.05)');
    sheen.addColorStop(1, 'rgba(255,255,255,0.0)');
    g.fillStyle = sheen;
    g.fillRect(0, 0, w, h);
    // raised wall around the well field
    const fx0 = (pw / 2 - 6 * pitch) * sx, fz0 = (pd / 2 - 4 * pitch) * sz;
    g.strokeStyle = 'rgba(0,0,0,0.14)';
    g.lineWidth = 3;
    g.strokeRect(fx0 - 5, fz0 - 5, 12 * pitch * sx + 10, 8 * pitch * sz + 10);
    const r = 0.034 * sx;
    for (let row = 0; row < 8; row++)
      for (let col = 0; col < 12; col++) {
        const x = (pw / 2 + (col - 5.5) * pitch) * sx;
        const y = (pd / 2 + (row - 3.5) * pitch) * sz;
        const gr = g.createRadialGradient(x + r * 0.2, y + r * 0.25, r * 0.1, x, y, r);
        gr.addColorStop(0, '#59615f');
        gr.addColorStop(0.65, '#7b8582');
        gr.addColorStop(0.9, '#353b3a');
        gr.addColorStop(1, '#c3c9c6');
        g.fillStyle = gr;
        g.beginPath();
        g.arc(x, y, r, 0, Math.PI * 2);
        g.fill();
        g.strokeStyle = 'rgba(255,255,255,0.75)';
        g.lineWidth = 1.6;
        g.beginPath();
        g.arc(x, y, r * 0.97, Math.PI * 1.05, Math.PI * 1.65);
        g.stroke();
      }
    g.fillStyle = 'rgba(70,80,78,0.6)';
    g.font = '600 15px IBM Plex Mono, monospace';
    g.textAlign = 'center';
    for (let col = 0; col < 12; col++) g.fillText(String(col + 1), (pw / 2 + (col - 5.5) * pitch) * sx, fz0 - 11);
    for (let row = 0; row < 8; row++) g.fillText('ABCDEFGH'[row], fx0 - 17, (pd / 2 + (row - 3.5) * pitch) * sz + 5);
  });
}

// Anodised aluminium deck: brushed grain, scuffs where carriers slide in, positioning-pin holes
// along each track, and two dried solvent rings (every deck has them).
export function deckTex() {
  return make('deck', 1024, 640, (g, w, h) => {
    g.fillStyle = '#d6dadb';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) {
      const y = rnd() * h, x = rnd() * w, len = 40 + rnd() * 260;
      const v = rnd() > 0.5 ? 255 : 120;
      g.strokeStyle = `rgba(${v},${v},${v},${0.05 + rnd() * 0.07})`;
      g.lineWidth = 0.6 + rnd();
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + len, y + (rnd() - 0.5) * 2);
      g.stroke();
    }
    // carrier scuffs: long streaks front to back on each track
    for (let i = 0; i < 15; i++) {
      const x = ((i * 0.6 + 0.5) / 9.4) * w;
      for (let k = 0; k < 6; k++) {
        g.strokeStyle = `rgba(40,40,40,${0.04 + rnd() * 0.05})`;
        g.lineWidth = 1 + rnd() * 3;
        const xx = x + (rnd() - 0.5) * 30;
        g.beginPath();
        g.moveTo(xx, h * 0.08);
        g.lineTo(xx + (rnd() - 0.5) * 6, h * (0.6 + rnd() * 0.35));
        g.stroke();
      }
    }
    // positioning pins
    for (let i = 0; i < 15; i++) {
      const x = ((i * 0.6 + 0.5) / 9.4) * w;
      for (const y of [h * 0.06, h * 0.94]) {
        g.fillStyle = '#2a2f31';
        g.beginPath();
        g.arc(x, y, 4.5, 0, Math.PI * 2);
        g.fill();
        g.strokeStyle = 'rgba(255,255,255,0.5)';
        g.lineWidth = 1;
        g.beginPath();
        g.arc(x, y, 6, Math.PI, Math.PI * 1.8);
        g.stroke();
      }
    }
    // dried rings near the reservoirs
    for (const [x, y, r] of [[0.61, 0.66, 18], [0.63, 0.7, 9], [0.34, 0.3, 13]]) {
      g.strokeStyle = 'rgba(255,255,240,0.22)';
      g.lineWidth = 2.5;
      g.beginPath();
      g.ellipse(x * w, y * h, r, r * 0.85, rnd(), 0, Math.PI * 2);
      g.stroke();
      g.fillStyle = 'rgba(255,255,240,0.05)';
      g.fill();
    }
  });
}

// Reflections and wear on the front shield, drawn white on black for additive blending:
// the LED bar mirrored as a soft band, two diagonal sheen streaks and fingerprints by the handle.
export function shieldTex() {
  return make('shield', 512, 512, (g, w, h) => {
    g.fillStyle = '#000';
    g.fillRect(0, 0, w, h);
    const band = g.createLinearGradient(0, 0, 0, 70);
    band.addColorStop(0, 'rgba(255,255,255,0)');
    band.addColorStop(0.5, 'rgba(255,255,255,0.55)');
    band.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = band;
    g.fillRect(0, 8, w, 62);
    g.save();
    g.translate(w * 0.5, h * 0.5);
    g.rotate(-0.55);
    for (const [x, ww, a] of [[-150, 70, 0.22], [-40, 26, 0.16], [140, 110, 0.1]]) {
      const s = g.createLinearGradient(x - ww, 0, x + ww, 0);
      s.addColorStop(0, 'rgba(255,255,255,0)');
      s.addColorStop(0.5, `rgba(255,255,255,${a})`);
      s.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = s;
      g.fillRect(x - ww, -h, ww * 2, h * 2);
    }
    g.restore();
    // fingerprints around the handle (bottom centre)
    for (let f = 0; f < 7; f++) {
      const cx = w * (0.4 + rnd() * 0.2), cy = h * (0.8 + rnd() * 0.12), rr = 7 + rnd() * 5, a = rnd() * Math.PI;
      for (let k = 1; k < 6; k++) {
        g.strokeStyle = 'rgba(255,255,255,0.12)';
        g.lineWidth = 0.8;
        g.beginPath();
        g.ellipse(cx, cy, rr * k * 0.2, rr * k * 0.27, a, 0, Math.PI * 2);
        g.stroke();
      }
    }
    // a wiped smear
    g.strokeStyle = 'rgba(255,255,255,0.05)';
    g.lineWidth = 26;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(w * 0.15, h * 0.62);
    g.quadraticCurveTo(w * 0.3, h * 0.5, w * 0.48, h * 0.58);
    g.stroke();
  });
}

// 3D-print layer lines (bump map): 0.2 mm layers with a little extrusion wobble.
export function layerTex() {
  return make('layers', 64, 256, (g, w, h) => {
    for (let y = 0; y < h; y++) {
      const v = 128 + Math.sin(y * Math.PI * 0.5) * 70 + (rnd() - 0.5) * 30;
      g.fillStyle = `rgb(${v},${v},${v})`;
      g.fillRect(0, y, w, 1);
    }
  }, { color: false, repeat: [4, 6] });
}

// Reservoir liquid surface: flat in the middle, brighter where the meniscus climbs the walls.
export function meniscusTex() {
  return make('meniscus', 256, 192, (g, w, h) => {
    g.fillStyle = '#6d7674';
    g.fillRect(0, 0, w, h);
    const e = 18;
    const edge = (x0, y0, x1, y1) => {
      const gr = g.createLinearGradient(x0, y0, x1, y1);
      gr.addColorStop(0, 'rgba(255,255,255,0.95)');
      gr.addColorStop(1, 'rgba(255,255,255,0)');
      return gr;
    };
    g.fillStyle = edge(0, 0, 0, e); g.fillRect(0, 0, w, e);
    g.fillStyle = edge(0, h, 0, h - e); g.fillRect(0, h - e, w, e);
    g.fillStyle = edge(0, 0, e, 0); g.fillRect(0, 0, e, h);
    g.fillStyle = edge(w, 0, w - e, 0); g.fillRect(w - e, 0, e, h);
    // ripples from the last aspiration
    g.strokeStyle = 'rgba(255,255,255,0.12)';
    g.lineWidth = 1.5;
    for (let k = 1; k < 5; k++) {
      g.beginPath();
      g.ellipse(w * 0.55, h * 0.5, k * 16, k * 11, 0, 0, Math.PI * 2);
      g.stroke();
    }
  });
}

// Louvred vent panel for the inside faces of the side towers.
export function ventTex() {
  return make('vent', 512, 192, (g, w, h) => {
    g.fillStyle = '#b4bab9';
    g.fillRect(0, 0, w, h);
    for (let r = 0; r < 4; r++)
      for (let c = 0; c < 14; c++) {
        const x = 20 + c * 34, y = 22 + r * 40;
        g.fillStyle = '#121617';
        g.beginPath();
        g.roundRect(x, y, 24, 28, 6);
        g.fill();
        g.strokeStyle = 'rgba(255,255,255,0.45)';
        g.lineWidth = 1.2;
        g.beginPath();
        g.moveTo(x + 4, y + 28.5);
        g.lineTo(x + 20, y + 28.5);
        g.stroke();
      }
  });
}

// Soft contact shadow (black, alpha falls off from the footprint), for decals under labware.
export function contactTex() {
  return make('contact', 128, 128, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.filter = 'blur(9px)';
    g.fillStyle = 'rgba(0,0,0,1)';
    g.fillRect(22, 22, w - 44, h - 44);
    g.filter = 'none';
  });
}

// Lab tape on a reservoir: off-white tape, torn ends, a marker scribble (illegible on purpose).
export function tapeTex(i = 0) {
  return make(`tape-${i}`, 256, 64, (g, w, h) => {
    seed = 31 + i * 7;
    g.clearRect(0, 0, w, h);
    g.fillStyle = '#ece6d2';
    g.beginPath();
    g.moveTo(6, 6);
    for (let y = 6; y <= h - 6; y += 6) g.lineTo(4 + rnd() * 6, y);
    g.lineTo(w - 6, h - 6);
    for (let y = h - 6; y >= 6; y -= 6) g.lineTo(w - 4 - rnd() * 6, y);
    g.closePath();
    g.fill();
    g.strokeStyle = ['#1f3f8a', '#1b1b1b', '#1f3f8a'][i % 3];
    g.lineWidth = 3;
    g.lineCap = 'round';
    g.beginPath();
    let x = 22;
    g.moveTo(x, 36);
    while (x < 150 + rnd() * 60) {
      x += 4 + rnd() * 5;
      g.lineTo(x, 26 + rnd() * 18);
      if (rnd() > 0.85) { x += 10; g.moveTo(x, 36); }
    }
    g.stroke();
  });
}

// Printed label on a tip rack: volume, a barcode, a lot line.
export function rackLabelTex() {
  return make('rack-label', 256, 64, (g, w, h) => {
    g.fillStyle = '#f1f3f1';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#16201e';
    g.font = '700 22px IBM Plex Mono, monospace';
    g.fillText('300 µL', 12, 30);
    g.font = '500 12px IBM Plex Mono, monospace';
    g.fillStyle = '#56625f';
    g.fillText('FILTER · STERILE', 12, 50);
    let x = 150;
    for (let i = 0; i < 34; i++) {
      const bw = 1 + ((i * 5 + 1) % 3);
      if (i % 2 === 0) { g.fillStyle = '#16201e'; g.fillRect(x, 10, bw, 44); }
      x += bw + 1;
    }
  });
}
