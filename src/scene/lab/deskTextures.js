import * as THREE from 'three';
import { person, contact, resume } from '../../content.js';

// Canvas textures for John's desk (Desk.jsx). Every word drawn here comes from content.js or from
// facts John supplied for the desk (three Westmont degrees, Fulbright, the Czech Republic).

const SERIF = '"Iowan Old Style", "Palatino Linotype", Palatino, Georgia, "Times New Roman", serif';
const SANS = '"IBM Plex Sans", "Helvetica Neue", Arial, sans-serif';
const MONO = '"IBM Plex Mono", ui-monospace, monospace';

function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}
function tex(c, { srgb = true, aniso = 4 } = {}) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = aniso;
  return t;
}
// Redraw once the web fonts are in, so captions don't stay in the fallback face.
function whenFonts(draw, t) {
  draw();
  if (!document.fonts) return;
  Promise.all([
    document.fonts.load(`600 40px ${SANS}`),
    document.fonts.load(`400 20px ${SANS}`),
    document.fonts.load(`500 20px ${MONO}`),
  ])
    .then(() => {
      draw();
      t.needsUpdate = true;
    })
    .catch(() => {});
}
// Canvases that grain() reads back: tells the browser to keep them on the CPU (and stops the
// "getImageData ... willReadFrequently" console warning).
const READ = { willReadFrequently: true };
function grain(g, w, h, amt) {
  const d = g.getImageData(0, 0, w, h);
  for (let i = 0; i < d.data.length; i += 4) {
    const v = (Math.random() - 0.5) * amt;
    d.data[i] += v;
    d.data[i + 1] += v;
    d.data[i + 2] += v;
  }
  g.putImageData(d, 0, 0);
}
function wrap(g, text, x, y, maxW, lh) {
  const words = text.split(' ');
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (g.measureText(test).width > maxW && line) {
      g.fillText(line, x, y);
      y += lh;
      line = w;
    } else line = test;
  }
  if (line) g.fillText(line, x, y);
  return y + lh;
}

// The portrait, 4:5, with a thin white border as printed.
export function photoTexture() {
  const W = 400, H = 500;
  const c = canvas(W, H);
  const g = c.getContext('2d');
  g.fillStyle = '#efeae0';
  g.fillRect(0, 0, W, H);
  const t = tex(c);
  const img = new Image();
  img.decoding = 'async';
  img.onload = () => {
    g.drawImage(img, 14, 14, W - 28, H - 28);
    t.needsUpdate = true;
  };
  img.src = (import.meta.env.BASE_URL || '/') + person.portrait.jpg;
  return t;
}

// A diploma: cream stock, a ruled border, the college, John's name, the degree and a gold seal.
// Not a copy of the real document's design: a generic diploma layout.
export function diplomaTexture({ degree, field, honors }) {
  const W = 900, H = 700;
  const c = canvas(W, H);
  const g = c.getContext('2d', READ);
  const t = tex(c);
  const draw = () => {
    g.fillStyle = '#efe6d2';
    g.fillRect(0, 0, W, H);
    const v = g.createRadialGradient(W / 2, H / 2, 100, W / 2, H / 2, W * 0.7);
    v.addColorStop(0, 'rgba(255,255,255,0)');
    v.addColorStop(1, 'rgba(120,90,40,0.18)');
    g.fillStyle = v;
    g.fillRect(0, 0, W, H);
    g.strokeStyle = '#6b5532';
    g.lineWidth = 6;
    g.strokeRect(34, 34, W - 68, H - 68);
    g.lineWidth = 1.5;
    g.strokeRect(48, 48, W - 96, H - 96);
    g.textAlign = 'center';
    g.fillStyle = '#2a2116';
    g.font = `600 64px ${SERIF}`;
    g.fillText('Westmont College', W / 2, 150);
    g.font = `italic 26px ${SERIF}`;
    g.fillStyle = '#4a3c28';
    g.fillText('has conferred upon', W / 2, 212);
    g.fillStyle = '#1d170f';
    g.font = `600 58px ${SERIF}`;
    g.fillText(person.name, W / 2, 290);
    g.font = `italic 26px ${SERIF}`;
    g.fillStyle = '#4a3c28';
    g.fillText('the degree of', W / 2, 345);
    g.fillStyle = '#2a2116';
    g.font = `600 40px ${SERIF}`;
    g.fillText(degree, W / 2, 405);
    g.font = `34px ${SERIF}`;
    g.fillText(field, W / 2, 455);
    if (honors) {
      g.font = `italic 26px ${SERIF}`;
      g.fillText(honors, W / 2, 500);
    }
    g.font = `24px ${SERIF}`;
    g.fillStyle = '#4a3c28';
    g.fillText('May 2022', W / 2, 560);
    // signature lines
    g.strokeStyle = '#5a4a32';
    g.lineWidth = 1.5;
    [[110, 300], [600, 790]].forEach(([a, b]) => {
      g.beginPath();
      g.moveTo(a, 610);
      g.lineTo(b, 610);
      g.stroke();
    });
    // gold seal with a ribbon
    const sx = W / 2, sy = 610;
    g.fillStyle = '#8e2b2b';
    g.beginPath();
    g.moveTo(sx - 30, sy + 10);
    g.lineTo(sx - 46, sy + 76);
    g.lineTo(sx - 22, sy + 62);
    g.lineTo(sx - 8, sy + 84);
    g.lineTo(sx + 4, sy + 14);
    g.fill();
    g.beginPath();
    g.moveTo(sx + 30, sy + 10);
    g.lineTo(sx + 46, sy + 76);
    g.lineTo(sx + 22, sy + 62);
    g.lineTo(sx + 8, sy + 84);
    g.lineTo(sx - 4, sy + 14);
    g.fill();
    const sg = g.createRadialGradient(sx - 12, sy - 14, 4, sx, sy, 46);
    sg.addColorStop(0, '#f6dd8a');
    sg.addColorStop(0.6, '#c99a3a');
    sg.addColorStop(1, '#8a6420');
    g.fillStyle = sg;
    g.beginPath();
    for (let i = 0; i < 48; i++) {
      const a = (i / 48) * Math.PI * 2;
      const r = i % 2 ? 40 : 46;
      g.lineTo(sx + Math.cos(a) * r, sy + Math.sin(a) * r);
    }
    g.fill();
    g.strokeStyle = 'rgba(90,60,10,0.6)';
    g.beginPath();
    g.arc(sx, sy, 30, 0, Math.PI * 2);
    g.stroke();
    grain(g, W, H, 10);
  };
  whenFonts(draw, t);
  return t;
}

// John's résumé, as printed on letter paper, typeset from content.js. Legible at the end of the
// camera's dive onto it, where the HTML résumé page takes over.
export const RESUME_PAPER = '#f3f0e8';
export function resumeTexture() {
  const W = 1020, H = 1320;
  const c = canvas(W, H);
  const g = c.getContext('2d', READ);
  const t = tex(c, { aniso: 8 });
  const draw = () => {
    g.fillStyle = RESUME_PAPER;
    g.fillRect(0, 0, W, H);
    const L = 84, R = W - 84, mw = R - L;
    g.fillStyle = '#121614';
    g.textAlign = 'left';
    g.font = `600 52px ${SANS}`;
    g.fillText(person.name, L, 120);
    g.font = `400 21px ${SANS}`;
    g.fillStyle = '#2b322f';
    let y = wrap(g, person.headline, L, 160, mw, 28);
    g.font = `500 15px ${MONO}`;
    g.fillStyle = '#4a5450';
    g.fillText(`${person.location.toUpperCase()}  ·  ${contact.email.value}  ·  LINKEDIN  ·  GITHUB`, L, y + 4);
    y += 30;
    const rule = (yy) => {
      g.fillStyle = '#121614';
      g.fillRect(L, yy, mw, 2.5);
    };
    const head = (label) => {
      y += 18;
      g.font = `600 22px ${SANS}`;
      g.fillStyle = '#121614';
      g.fillText(label, L, y);
      rule(y + 9);
      y += 40;
    };
    head('Experience');
    for (const e of resume.experience) {
      if (y > H - 260) break;
      g.font = `600 18px ${SANS}`;
      g.fillStyle = '#121614';
      g.fillText(e.org, L, y);
      y += 26;
      for (const r of e.roles) {
        g.font = `500 16px ${SANS}`;
        g.fillStyle = '#26302c';
        g.fillText(r.title, L, y);
        g.font = `500 14px ${MONO}`;
        g.fillStyle = '#5a6460';
        g.textAlign = 'right';
        g.fillText(r.dates, R, y);
        g.textAlign = 'left';
        y += 22;
        g.font = `400 15px ${SANS}`;
        g.fillStyle = '#353d39';
        for (const h of r.highlights.slice(0, 2)) {
          g.fillText('•', L + 4, y);
          y = wrap(g, h, L + 22, y, mw - 22, 20);
        }
        y += 6;
      }
      y += 6;
    }
    head('Education');
    g.font = `400 15px ${SANS}`;
    g.fillStyle = '#353d39';
    for (const e of resume.education) y = wrap(g, e, L, y, mw, 21) + 2;
    grain(g, W, H, 6);
  };
  whenFonts(draw, t);
  return t;
}

// Engraving inside the glass award: white, frosted, on transparent.
export function awardTexture() {
  const W = 300, H = 520;
  const c = canvas(W, H);
  const g = c.getContext('2d');
  const t = tex(c);
  const draw = () => {
    g.clearRect(0, 0, W, H);
    g.fillStyle = 'rgba(255,255,255,0.95)';
    g.textAlign = 'center';
    // a simple star mark (not the Fulbright logo)
    g.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const r = i % 2 ? 16 : 38;
      g.lineTo(W / 2 + Math.cos(a) * r, 120 + Math.sin(a) * r);
    }
    g.fill();
    g.font = `600 40px ${SANS}`;
    g.fillText('FULBRIGHT', W / 2, 225);
    g.fillText('GRANTEE', W / 2, 272);
    g.fillRect(W / 2 - 50, 300, 100, 2);
    g.font = `500 21px ${MONO}`;
    g.fillText('CZECH REPUBLIC', W / 2, 345);
    g.fillText('2022 – 2023', W / 2, 378);
    g.font = `400 20px ${SANS}`;
    g.fillText(person.name, W / 2, 440);
  };
  whenFonts(draw, t);
  return t;
}

// Coarse continents (lon, lat) for the desk globe: recognisable at 15 cm, no more.
const LAND = [
  [[-168, 65], [-140, 70], [-95, 72], [-80, 63], [-60, 55], [-55, 48], [-70, 43], [-76, 35], [-81, 25], [-97, 26], [-97, 18], [-87, 15], [-83, 9], [-79, 8], [-92, 15], [-105, 20], [-112, 30], [-118, 34], [-124, 40], [-124, 48], [-135, 58], [-150, 60], [-165, 60]],
  [[-50, 60], [-42, 60], [-20, 70], [-20, 80], [-60, 82], [-70, 77], [-55, 68]],
  [[-79, 8], [-72, 12], [-60, 10], [-50, 0], [-35, -5], [-38, -13], [-48, -25], [-58, -35], [-65, -42], [-68, -54], [-74, -50], [-72, -35], [-71, -18], [-77, -10], [-81, -3]],
  [[-10, 36], [-9, 43], [-2, 44], [-4, 48], [2, 51], [8, 54], [10, 58], [5, 62], [15, 69], [28, 71], [40, 67], [30, 60], [28, 56], [40, 55], [45, 45], [38, 44], [28, 41], [25, 37], [22, 40], [18, 40], [16, 38], [12, 44], [8, 44], [3, 43], [0, 38], [-5, 36]],
  [[-5, 50], [1, 51], [2, 53], [-2, 57], [-5, 58], [-6, 55], [-3, 54]],
  [[40, 67], [60, 70], [80, 73], [105, 78], [140, 72], [170, 70], [180, 66], [160, 60], [140, 55], [135, 45], [128, 38], [122, 30], [120, 22], [108, 20], [105, 10], [100, 13], [98, 8], [94, 16], [88, 22], [80, 15], [77, 8], [72, 20], [66, 25], [57, 25], [52, 30], [48, 30], [56, 24], [58, 20], [52, 16], [44, 12], [38, 20], [34, 28], [35, 36], [28, 41], [38, 44], [45, 45], [40, 55], [28, 56], [30, 60]],
  [[-17, 15], [-17, 21], [-10, 30], [-6, 36], [10, 37], [20, 32], [32, 31], [35, 28], [43, 12], [51, 12], [42, -2], [40, -15], [35, -25], [20, -35], [17, -29], [12, -17], [13, -5], [9, 4], [-8, 4], [-15, 10]],
  [[114, -22], [122, -18], [131, -12], [137, -12], [142, -11], [146, -19], [153, -28], [150, -37], [140, -38], [132, -32], [115, -34]],
  [[130, 31], [135, 34], [141, 37], [142, 42], [140, 41], [136, 36], [131, 34]],
  [[95, 5], [105, -6], [115, -8], [120, -9], [110, -3], [100, 2]],
  [[-180, -70], [180, -70], [180, -90], [-180, -90]],
];
export function globeTexture() {
  const W = 1024, H = 512;
  const c = canvas(W, H);
  const g = c.getContext('2d', READ);
  const px = (lon, lat) => [((lon + 180) / 360) * W, ((90 - lat) / 180) * H];
  const sea = g.createLinearGradient(0, 0, 0, H);
  sea.addColorStop(0, '#2c5566');
  sea.addColorStop(0.5, '#3b6f80');
  sea.addColorStop(1, '#2c5566');
  g.fillStyle = sea;
  g.fillRect(0, 0, W, H);
  g.fillStyle = '#d9c99a';
  g.strokeStyle = '#7d6a42';
  g.lineWidth = 1.5;
  for (const poly of LAND) {
    g.beginPath();
    poly.forEach(([lo, la], i) => {
      const [x, y] = px(lo, la);
      if (i) g.lineTo(x, y);
      else g.moveTo(x, y);
    });
    g.closePath();
    g.fill();
    g.stroke();
  }
  // graticule
  g.strokeStyle = 'rgba(240,230,200,0.28)';
  g.lineWidth = 1;
  for (let lo = -180; lo <= 180; lo += 30) {
    const [x] = px(lo, 0);
    g.beginPath();
    g.moveTo(x, 0);
    g.lineTo(x, H);
    g.stroke();
  }
  for (let la = -60; la <= 60; la += 30) {
    const [, y] = px(0, la);
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(W, y);
    g.stroke();
  }
  grain(g, W, H, 14);
  return tex(c);
}
// Czech Republic, for the pin.
export const CZECH = { lon: 15.5, lat: 49.8 };

// A book cover: coloured cloth, a title, a rule.
export function coverTexture(bg, ink, title, sub) {
  const W = 360, H = 500;
  const c = canvas(W, H);
  const g = c.getContext('2d', READ);
  const t = tex(c);
  const draw = () => {
    g.fillStyle = bg;
    g.fillRect(0, 0, W, H);
    g.fillStyle = 'rgba(0,0,0,0.18)';
    g.fillRect(0, 0, 22, H);
    g.fillStyle = ink;
    g.textAlign = 'center';
    g.font = `600 44px ${SANS}`;
    g.fillText(title, W / 2 + 10, 150);
    g.fillRect(W / 2 - 50, 178, 120, 3);
    g.font = `400 22px ${SANS}`;
    g.fillText(sub, W / 2 + 10, 222);
    grain(g, W, H, 16);
  };
  whenFonts(draw, t);
  return t;
}
