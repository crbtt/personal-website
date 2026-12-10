import * as THREE from 'three';
import { person, contact, resume, press } from '../../content.js';

// Canvas textures for John's desk (Desk.jsx). Every word drawn here comes from content.js or from
// facts John supplied for the desk (three Westmont degrees, Fulbright, the Czech Republic, the
// Stanford Datathon). Photos for the pinboard come only from public/desk/, if John adds them.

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
// Diploma faces (Google Fonts, index.html): blackletter for the college, name and degree, a
// copperplate script for the small lines.
const BLACK = '"UnifrakturMaguntia", "Old English Text MT", "Goudy Text MT", serif';
const SCRIPT = '"Pinyon Script", "Snell Roundhand", "Apple Chancery", cursive';

// Redraw once the web fonts are in, so captions don't stay in the fallback face. The sample text
// pulls in the latin-ext subsets too (Čeština, Español, ČESKÁ REPUBLIKA).
const EXT = 'AaČčŠšÁáÉéñ’';
let fontsReady;
function whenFonts(draw, t) {
  draw();
  if (!document.fonts) return;
  fontsReady ??= Promise.all(
    [`600 40px ${SANS}`, `400 20px ${SANS}`, `500 20px ${MONO}`, `400 40px ${BLACK}`, `400 30px ${SCRIPT}`].map((f) =>
      document.fonts.load(f, EXT).catch(() => {})
    )
  );
  fontsReady.then(() => {
    draw();
    t.needsUpdate = true;
  });
}

// An optional photo from public/desk/: drawn when the file exists, otherwise the placeholder stays.
// Never fetched from anywhere else.
function optionalImage(file, onload) {
  const img = new Image();
  img.decoding = 'async';
  img.onload = () => img.naturalWidth > 0 && onload(img);
  img.onerror = () => {};
  img.src = `${import.meta.env.BASE_URL || '/'}desk/${file}`;
}
// Draw an image to fill a rect, cropped to cover.
function cover(g, img, x, y, w, h) {
  const s = Math.max(w / img.naturalWidth, h / img.naturalHeight);
  const sw = w / s, sh = h / s;
  g.drawImage(img, (img.naturalWidth - sw) / 2, (img.naturalHeight - sh) / 2, sw, sh, x, y, w, h);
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

// A Westmont diploma (layout after design/desk/diploma-detail.png): cream stock with no mat, the
// college arched across the top in blackletter, small script lines, the name, degree and major in
// blackletter, a script date line, a blind-embossed seal lower left and two unsigned squiggles.
export const DIPLOMA_ASPECT = 1024 / 820;
export function diplomaTexture({ degree, field, honors }) {
  const W = 1024, H = 820;
  const c = canvas(W, H);
  const g = c.getContext('2d', READ);
  const t = tex(c, { aniso: 8 });
  const ink = '#0e0b07', soft = '#2a2219';
  const centred = (text, y, font, color = ink, maxW = W - 150) => {
    g.font = font;
    const w = g.measureText(text).width;
    if (w > maxW) {
      // shrink the size in the font string to fit
      const px = parseFloat(font.match(/(\d+(?:\.\d+)?)px/)[1]);
      g.font = font.replace(/\d+(?:\.\d+)?px/, `${Math.floor((px * maxW) / w)}px`);
    }
    g.fillStyle = color;
    g.fillText(text, W / 2, y);
    if (font.includes('Unifraktur')) {
      g.strokeStyle = color;
      g.lineWidth = 1.6;
      g.strokeText(text, W / 2, y);
    }
  };
  const draw = () => {
    g.textAlign = 'center';
    g.textBaseline = 'alphabetic';
    g.fillStyle = '#f0e8d4';
    g.fillRect(0, 0, W, H);
    // paper: warm toward the edges, faint fibres
    const v = g.createRadialGradient(W / 2, H * 0.45, 120, W / 2, H / 2, W * 0.72);
    v.addColorStop(0, 'rgba(255,252,240,0.35)');
    v.addColorStop(1, 'rgba(150,115,60,0.20)');
    g.fillStyle = v;
    g.fillRect(0, 0, W, H);
    g.strokeStyle = 'rgba(120,95,55,0.06)';
    g.lineWidth = 1;
    for (let i = 0; i < 140; i++) {
      const x = (i * 211.7) % W, y = (i * 97.3) % H, a = (i * 1.37) % Math.PI;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + Math.cos(a) * 18, y + Math.sin(a) * 18);
      g.stroke();
    }
    // the college, arched (letters set along a wide circle)
    g.font = `400 88px ${BLACK}`;
    g.fillStyle = ink;
    const title = 'Westmont College';
    const R = 1500, base = 138;
    const total = g.measureText(title).width;
    let off = -total / 2;
    for (const ch of title) {
      const cw = g.measureText(ch).width;
      const a = (off + cw / 2) / R;
      g.save();
      g.translate(W / 2 + R * Math.sin(a), base + R - R * Math.cos(a));
      g.rotate(a);
      g.fillText(ch, 0, 0);
      g.lineWidth = 1.8;
      g.strokeStyle = ink;
      g.strokeText(ch, 0, 0);
      g.restore();
      off += cw;
    }
    // TODO confirm diploma wording: the two script lines and the date line are placeholder wording,
    // not copied from John's diploma.
    centred('The Board of Trustees, upon the recommendation of the Faculty,', 196, `400 27px ${SCRIPT}`, soft);
    centred('has conferred upon', 230, `400 27px ${SCRIPT}`, soft);
    centred(person.name, 300, `400 64px ${BLACK}`);
    centred('the degree of', 342, `400 28px ${SCRIPT}`, soft);
    centred(degree, 404, `400 52px ${BLACK}`);
    centred('in', 446, `400 28px ${SCRIPT}`, soft);
    centred(field, 532, `400 82px ${BLACK}`, ink, W - 190);
    if (honors) centred(honors, 584, `400 34px ${SCRIPT}`, soft);
    centred('Given at Santa Barbara, California, in May of 2022', honors ? 630 : 606, `400 25px ${SCRIPT}`, soft); // TODO confirm diploma wording
    // blind-embossed seal, lower left: raised rings and lettering, no ink
    const sx = 190, sy = 706, sr = 74;
    const emboss = (dx, dy, color) => {
      g.save();
      g.translate(sx + dx, sy + dy);
      g.strokeStyle = color;
      g.fillStyle = color;
      g.lineWidth = 2.2;
      [sr, sr - 6, sr - 30].forEach((r) => {
        g.beginPath();
        g.arc(0, 0, r, 0, Math.PI * 2);
        g.stroke();
      });
      for (let i = 0; i < 60; i++) {
        const a = (i / 60) * Math.PI * 2;
        g.beginPath();
        g.moveTo(Math.cos(a) * (sr - 6), Math.sin(a) * (sr - 6));
        g.lineTo(Math.cos(a) * (sr - 2), Math.sin(a) * (sr - 2));
        g.stroke();
      }
      g.font = `600 15px ${SERIF}`;
      const word = 'WESTMONT COLLEGE · ';
      const step = (Math.PI * 2) / word.length;
      [...word].forEach((ch, i) => {
        g.save();
        g.rotate(-Math.PI / 2 + i * step);
        g.translate(0, -(sr - 20));
        g.fillText(ch, 0, 5);
        g.restore();
      });
      g.restore();
    };
    g.textAlign = 'center';
    emboss(-1.5, -1.5, 'rgba(255,255,248,0.75)');
    emboss(1.5, 1.5, 'rgba(110,86,50,0.38)');
    emboss(0, 0, 'rgba(200,180,140,0.25)');
    // two signatures: pen squiggles, no names
    g.strokeStyle = '#1e1a2c';
    g.lineWidth = 2.4;
    g.lineCap = 'round';
    [[560, 0.7], [790, 1.9]].forEach(([x0, ph]) => {
      g.beginPath();
      for (let i = 0; i <= 90; i++) {
        const k = i / 90;
        const x = x0 + k * 150;
        const y = 712 - Math.sin(k * 15 + ph) * 13 * (1 - k * 0.5) - Math.sin(k * 41 + ph) * 4 + k * 6;
        i ? g.lineTo(x, y) : g.moveTo(x, y);
      }
      g.stroke();
    });
    grain(g, W, H, 9);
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

// A book in cloth: `spine: false` draws the front board (title, a rule, a subtitle), `spine: true`
// the spine seen end-on, title set along it between head and tail bands.
export function coverTexture(bg, ink, title, sub, { spine = false, italic = false } = {}) {
  const W = spine ? 512 : 360, H = spine ? 72 : 500;
  const c = canvas(W, H);
  const g = c.getContext('2d', READ);
  const t = tex(c, { aniso: 8 });
  const draw = () => {
    g.fillStyle = bg;
    g.fillRect(0, 0, W, H);
    g.fillStyle = ink;
    g.textAlign = 'center';
    if (spine) {
      // rounded spine: lighter in the middle, darker toward both edges
      const sh = g.createLinearGradient(0, 0, 0, H);
      sh.addColorStop(0, 'rgba(0,0,0,0.35)');
      sh.addColorStop(0.45, 'rgba(255,255,255,0.10)');
      sh.addColorStop(1, 'rgba(0,0,0,0.4)');
      g.fillStyle = sh;
      g.fillRect(0, 0, W, H);
      g.fillStyle = ink;
      g.globalAlpha = 0.85;
      [30, 40, W - 44, W - 34].forEach((x) => g.fillRect(x, 10, 3, H - 20));
      g.globalAlpha = 1;
      g.textBaseline = 'middle';
      g.font = `${italic ? 'italic 500' : '700'} 38px ${SERIF}`;
      g.fillText(title, W / 2, H / 2 + 2);
    } else {
      g.fillStyle = 'rgba(0,0,0,0.18)';
      g.fillRect(0, 0, 22, H);
      g.fillStyle = ink;
      g.font = `600 44px ${SANS}`;
      g.fillText(title, W / 2 + 10, 150);
      g.fillRect(W / 2 - 50, 178, 120, 3);
      g.font = `400 22px ${SANS}`;
      g.fillText(sub, W / 2 + 10, 222);
    }
    grain(g, W, H, 16);
  };
  whenFonts(draw, t);
  return t;
}

// ---- The pinboard ------------------------------------------------------------------------------

const PAPER = '#ece6d6';
const PHOTO_BLOCK = '#a59d8b'; // neutral grey-beige where a photo will go
function paper(g, W, H, tone = PAPER) {
  g.fillStyle = tone;
  g.fillRect(0, 0, W, H);
  const v = g.createLinearGradient(0, 0, W, H);
  v.addColorStop(0, 'rgba(255,255,255,0.10)');
  v.addColorStop(1, 'rgba(120,100,60,0.12)');
  g.fillStyle = v;
  g.fillRect(0, 0, W, H);
}

// A press clipping for press[i] (content.js): photo area, headline, grey body lines, source line.
// The photo is public/desk/press-<i+1>.jpg if John has added it.
export const CLIP_ASPECT = 400 / 500;
export function clippingTexture(i) {
  const p = press[i];
  const W = 400, H = 500;
  const c = canvas(W, H);
  const g = c.getContext('2d', READ);
  const t = tex(c);
  let photo = null;
  const draw = () => {
    paper(g, W, H);
    const px = 22, py = 22, pw = W - 44, ph = 178;
    g.fillStyle = PHOTO_BLOCK;
    g.fillRect(px, py, pw, ph);
    if (photo) cover(g, photo, px, py, pw, ph);
    g.fillStyle = '#16120d';
    g.textAlign = 'left';
    g.font = `700 31px ${SERIF}`;
    let y = wrap(g, p.title, px, py + ph + 44, pw, 35);
    g.fillStyle = 'rgba(70,64,54,0.55)';
    for (let k = 0; k < 4 && y < H - 70; k++) {
      g.fillRect(px, y - 8, pw * (k === 3 ? 0.62 : 0.96 - (k % 2) * 0.05), 5);
      y += 16;
    }
    g.fillStyle = '#4a4438';
    g.font = `500 17px ${MONO}`;
    wrap(g, p.source.replace(', ', ' · '), px, H - 46, pw, 22);
    grain(g, W, H, 8);
  };
  whenFonts(draw, t);
  optionalImage(`press-${i + 1}.jpg`, (img) => {
    photo = img;
    draw();
    t.needsUpdate = true;
  });
  return t;
}

// A printout from a DFT run: axes, ticks and a blue trace with three peaks.
export const DFT_ASPECT = 640 / 260;
export function dftTexture() {
  const W = 640, H = 260;
  const c = canvas(W, H);
  const g = c.getContext('2d', READ);
  const t = tex(c);
  const draw = () => {
    paper(g, W, H, '#efece3');
    g.fillStyle = '#26231d';
    g.textAlign = 'left';
    g.font = `500 21px ${MONO}`;
    g.fillText('DFT · orbital energies', 24, 38);
    const x0 = 44, y0 = H - 34, x1 = W - 24, y1 = 64;
    g.strokeStyle = '#2b2a26';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(x0, y1);
    g.lineTo(x0, y0);
    g.lineTo(x1, y0);
    g.stroke();
    g.lineWidth = 1.5;
    for (let k = 0; k <= 10; k++) {
      const x = x0 + ((x1 - x0) * k) / 10;
      g.beginPath();
      g.moveTo(x, y0);
      g.lineTo(x, y0 + (k % 5 ? 5 : 9));
      g.stroke();
    }
    for (let k = 0; k <= 4; k++) {
      const y = y0 - ((y0 - y1) * k) / 4;
      g.beginPath();
      g.moveTo(x0 - 6, y);
      g.lineTo(x0, y);
      g.stroke();
    }
    const peaks = [[0.62, 0.24, 0.025], [1.0, 0.46, 0.03], [0.35, 0.74, 0.022]];
    g.strokeStyle = '#2348a6';
    g.lineWidth = 2.6;
    g.beginPath();
    for (let k = 0; k <= 320; k++) {
      const u = k / 320;
      const v = peaks.reduce((s, [a, m, w]) => s + a * Math.exp(-(((u - m) / w) ** 2)), 0) + 0.03 * Math.sin(u * 90) * Math.sin(u * 13) ** 2;
      const x = x0 + u * (x1 - x0), y = y0 - 6 - v * (y0 - y1 - 14);
      k ? g.lineTo(x, y) : g.moveTo(x, y);
    }
    g.stroke();
    grain(g, W, H, 7);
  };
  whenFonts(draw, t);
  return t;
}

// The Czech Republic, simplified by hand (lon, lat): no map data is fetched.
const CZ = [
  [12.09, 50.25], [12.5, 50.4], [13.0, 50.45], [13.5, 50.65], [14.3, 50.88], [14.6, 51.02], [14.83, 50.87],
  [15.0, 51.02], [15.3, 50.95], [15.8, 50.75], [16.05, 50.62], [16.3, 50.66], [16.45, 50.55], [16.2, 50.42],
  [16.65, 50.2], [16.9, 50.45], [17.2, 50.35], [17.7, 50.32], [17.6, 50.15], [18.0, 50.05], [18.55, 49.92],
  [18.85, 49.52], [18.55, 49.47], [18.2, 49.3], [17.9, 49.0], [17.6, 48.85], [17.2, 48.86], [16.95, 48.62],
  [16.55, 48.8], [16.1, 48.75], [15.5, 48.95], [15.0, 49.0], [14.95, 48.75], [14.7, 48.58], [14.3, 48.56],
  [13.85, 48.77], [13.4, 48.95], [12.9, 49.35], [12.55, 49.6], [12.4, 49.9], [12.1, 50.1],
];
const VLTAVA = [[14.0, 48.75], [14.35, 48.95], [14.45, 49.35], [14.38, 49.75], [14.42, 50.08], [14.47, 50.35]];
export const MAP_ASPECT = 512 / 400;
export function czechMapTexture() {
  const W = 512, H = 400;
  const c = canvas(W, H);
  const g = c.getContext('2d', READ);
  const t = tex(c);
  const k = 0.645; // cos(49.8°): longitude shrink at this latitude
  const sc = (W - 70) / ((18.85 - 12.09) * k);
  const px = ([lo, la]) => [35 + (lo - 12.09) * k * sc, 40 + (51.06 - la) * sc];
  const draw = () => {
    paper(g, W, H, '#eeeadf');
    g.beginPath();
    CZ.forEach((p, i) => (i ? g.lineTo(...px(p)) : g.moveTo(...px(p))));
    g.closePath();
    g.fillStyle = '#cfdde6';
    g.fill();
    g.strokeStyle = '#3c5a7a';
    g.lineWidth = 2.5;
    g.lineJoin = 'round';
    g.stroke();
    g.beginPath();
    VLTAVA.forEach((p, i) => (i ? g.lineTo(...px(p)) : g.moveTo(...px(p))));
    g.strokeStyle = 'rgba(60,100,150,0.55)';
    g.lineWidth = 1.5;
    g.stroke();
    const city = (lonlat, r, color, name, dx) => {
      const [x, y] = px(lonlat);
      g.fillStyle = color;
      g.beginPath();
      g.arc(x, y, r, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#223042';
      g.font = `500 19px ${SERIF}`;
      g.textAlign = 'left';
      g.fillText(name, x + dx, y - 6);
    };
    city([14.42, 50.08], 8, '#c8282a', 'Praha', 12);
    city([16.61, 49.19], 4.5, '#223042', 'Brno', 8);
    g.fillStyle = '#26231d';
    g.textAlign = 'center';
    g.font = `600 24px ${SERIF}`;
    if ('letterSpacing' in g) g.letterSpacing = '4px';
    g.fillText('ČESKÁ REPUBLIKA', W / 2, H - 26);
    if ('letterSpacing' in g) g.letterSpacing = '0px';
    grain(g, W, H, 7);
  };
  whenFonts(draw, t);
  return t;
}

// The Stanford Datathon for Social Good card: John's slide (public/desk/datathon-card.jpg) if he
// has added it, else a placeholder block, with the caption.
export const DATATHON_ASPECT = 400 / 430;
export function datathonTexture() {
  const W = 400, H = 430;
  const c = canvas(W, H);
  const g = c.getContext('2d', READ);
  const t = tex(c);
  let photo = null;
  const draw = () => {
    paper(g, W, H, '#eceeea');
    const px = 20, py = 20, pw = W - 40, ph = 210;
    g.fillStyle = '#b7c0bf';
    g.fillRect(px, py, pw, ph);
    if (photo) cover(g, photo, px, py, pw, ph);
    g.fillStyle = '#141816';
    g.textAlign = 'left';
    g.font = `600 29px ${SANS}`;
    const y = wrap(g, 'Stanford Datathon for Social Good', px, py + ph + 44, pw, 34);
    g.fillStyle = '#4a514e';
    g.font = `500 18px ${MONO}`;
    g.fillText('Hope’s Corner data · 2026', px, y + 10);
    grain(g, W, H, 7);
  };
  whenFonts(draw, t);
  optionalImage('datathon-card.jpg', (img) => {
    photo = img;
    draw();
    t.needsUpdate = true;
  });
  return t;
}

// Westmont Magazine, Fall 2021: the cover John is on (public/desk/westmont-magazine-fall-2021.webp,
// supplied by John). Until it loads, a plain maroon cover.
export const MAGAZINE_ASPECT = 800 / 940;
export function magazineTexture() {
  const W = 800, H = 940;
  const c = canvas(W, H);
  const g = c.getContext('2d');
  g.fillStyle = '#6e1a2a';
  g.fillRect(0, 0, W, H);
  const t = tex(c, { aniso: 8 });
  optionalImage('westmont-magazine-fall-2021.webp', (img) => {
    g.drawImage(img, 0, 0, W, H);
    t.needsUpdate = true;
  });
  return t;
}

// ---- Surfaces ----------------------------------------------------------------------------------

// Cork: warm brown with dark and light granules. Tiles.
export function corkTexture() {
  const W = 512;
  const c = canvas(W, W);
  const g = c.getContext('2d', READ);
  g.fillStyle = '#8f6a47';
  g.fillRect(0, 0, W, W);
  for (let i = 0; i < 9000; i++) {
    const x = Math.random() * W, y = Math.random() * W, r = 0.6 + Math.random() * 2.2;
    const l = Math.random();
    g.fillStyle = l < 0.45 ? `rgba(60,38,20,${0.25 + Math.random() * 0.35})` : l < 0.8 ? `rgba(190,150,105,${0.2 + Math.random() * 0.3})` : `rgba(120,85,50,0.5)`;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  }
  grain(g, W, W, 18);
  const t = tex(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

// Wood grain running along u. `rot` turns it for vertical stiles (shares the canvas).
const woodCache = new Map();
export function woodTexture(base, dark, rot = false) {
  const key = base + dark;
  let c = woodCache.get(key);
  if (!c) {
    c = canvas(512, 128);
    const g = c.getContext('2d', READ);
    g.fillStyle = base;
    g.fillRect(0, 0, 512, 128);
    for (let i = 0; i < 70; i++) {
      const y0 = Math.random() * 128, amp = 1 + Math.random() * 4, f = 0.004 + Math.random() * 0.01, ph = Math.random() * 6;
      g.strokeStyle = dark;
      g.globalAlpha = 0.12 + Math.random() * 0.28;
      g.lineWidth = 0.6 + Math.random() * 1.8;
      g.beginPath();
      for (let x = 0; x <= 512; x += 8) {
        const y = y0 + Math.sin(x * f + ph) * amp + Math.sin(x * f * 3.1 + ph) * amp * 0.3;
        x ? g.lineTo(x, y) : g.moveTo(x, y);
      }
      g.stroke();
    }
    g.globalAlpha = 1;
    grain(g, 512, 128, 10);
    woodCache.set(key, c);
  }
  const t = tex(c);
  if (rot) {
    t.center.set(0.5, 0.5);
    t.rotation = Math.PI / 2;
  }
  return t;
}

// Eagle Scout ribbon: red, white and blue vertical stripes with a fine horizontal rib.
export function ribbonTexture() {
  const W = 96, H = 256;
  const c = canvas(W, H);
  const g = c.getContext('2d', READ);
  ['#b3242c', '#efeee8', '#24418f'].forEach((col, i) => {
    g.fillStyle = col;
    g.fillRect((i * W) / 3, 0, W / 3 + 1, H);
  });
  for (let y = 0; y < H; y += 3) {
    g.fillStyle = 'rgba(0,0,0,0.16)';
    g.fillRect(0, y, W, 1);
    g.fillStyle = 'rgba(255,255,255,0.08)';
    g.fillRect(0, y + 1, W, 1);
  }
  grain(g, W, H, 10);
  return tex(c);
}

// "BE PREPARED" set along the smile of the medal's scroll (alpha only: dark engraved letters).
export function scrollTextTexture(curve, aspect) {
  const W = 512, H = Math.round(W / aspect);
  const c = canvas(W, H);
  const g = c.getContext('2d');
  const t = tex(c);
  const draw = () => {
    g.clearRect(0, 0, W, H);
    g.fillStyle = '#202326';
    g.font = `700 ${Math.round(H * 0.3)}px ${SANS}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    const text = 'BE PREPARED';
    const total = g.measureText(text).width * 1.06;
    let off = -total / 2;
    for (const ch of text) {
      const cw = g.measureText(ch).width * 1.06;
      const u = (off + cw / 2) / W + 0.5; // 0..1 across the scroll
      const [x, y, a] = curve(u);
      g.save();
      g.translate(x * W, (1 - y) * H);
      g.rotate(-a);
      g.fillText(ch, 0, 0);
      g.restore();
      off += cw;
    }
  };
  whenFonts(draw, t);
  return t;
}

// A soft diagonal reflection band for picture glass (alpha).
export function glassSheenTexture() {
  const W = 256;
  const c = canvas(W, W);
  const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, W, W);
  gr.addColorStop(0, 'rgba(255,255,255,0)');
  gr.addColorStop(0.28, 'rgba(255,255,255,0)');
  gr.addColorStop(0.36, 'rgba(255,255,255,0.55)');
  gr.addColorStop(0.46, 'rgba(255,255,255,0.08)');
  gr.addColorStop(0.54, 'rgba(255,255,255,0)');
  gr.addColorStop(0.6, 'rgba(255,255,255,0.22)');
  gr.addColorStop(0.64, 'rgba(255,255,255,0)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, W, W);
  return tex(c);
}

// A soft round pool (alpha), for light spill decals.
export function poolTexture() {
  const W = 128;
  const c = canvas(W, W);
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(W / 2, W / 2, 0, W / 2, W / 2, W / 2);
  gr.addColorStop(0, 'rgba(255,255,255,1)');
  gr.addColorStop(0.4, 'rgba(255,255,255,0.45)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, W, W);
  return tex(c);
}
