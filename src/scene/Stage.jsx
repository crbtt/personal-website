import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { cameraAt, keyframes, deskAt, deskPhone, towardPose, hoodPose, hoodFit, recipePanelRight } from './keyframes.js';
import { scrollState, smooth, moleculeAt, systemAt, doorAt } from './store.js';
import { useLevel, levelOpacity } from './useLevel.js';
import { C } from './palette.js';
import LabModel from './lab/LabModel.jsx';
import { RESUME_SHEET, PIN_TARGETS } from './lab/Desk.jsx';
import { flicker } from './lab/Burner.jsx';
import { tagAnchors, practicals, hoodOpening } from './lab/layout.js';
import BenchLevel, { BenchLights, benchAt } from './levels/BenchLevel.jsx';
import VialLevel, { VialRig } from './levels/VialLevel.jsx';
import MassSpecLevel, { MassSpecRig, MS_ZOOM, msAt } from './levels/MassSpecLevel.jsx';
import MoleculeLevel from './levels/MoleculeLevel.jsx';
import { DataBeacon } from './levels/DataField.jsx';
import { pullbackAt } from './pullback.js';
import { look, lookId } from './looks.js';
import LookApplier from './LookApplier.jsx';
import Post from './Post.jsx';

// Beat indices (keyframes.js): 0 lab · 1 bench · 2 vial · 3 ms · 4 molecule · 5 data · 6 system · 7 door · 8 contact
// LIMS traces: visible in the 7b opening, quiet in between, a lit circuit board in the system beat.
const glowAt = (t) => Math.max(0, 0.5 - 0.3 * smooth(t / 0.6) + 0.8 * smooth((t - 5.35) / 0.6) - 0.75 * smooth((t - 6.2) / 0.6));
const amberAt = (t) => smooth((t - 6.3) / 0.7);
const tripAt = (t) => smooth((t - 2.6) / 0.6) * (1 - smooth((t - 5.0) / 0.8));
// The bench beat has its own light rig (BenchLights); the room lights dim while it is on (benchAt).
// Status tags float over the 7b opening; LIMS labels over the system beat.
export const tagsAt = (t) => 1 - smooth(t / 0.3);
export const limsLabelsAt = (t) => smooth((t - 5.65) / 0.3) * (1 - smooth((t - 6.35) / 0.3));
// the LIMS server label on the data core: in as the data beat settles, until the system labels take over
const coreLabelAt = (t) => smooth((t - 4.72) / 0.2) * (1 - smooth((t - 6.35) / 0.3));
const CORE_LABEL_LIFT = 34; // px above the core's centre
// The QTOF interior appears only once the camera has turned to the inlet, and stays around the
// molecule (which sits in its quadrupole) until the molecule turns into data.
const msGate = (t) => smooth((t - 2.3) / 0.25) * (1 - smooth((t - 4.2) / 0.45));
// The molecule shows only once the camera is heading down the quadrupole towards it.
const moleculeGate = (t) => smooth((t - 3.08) / 0.3);
// The pull-back from the data (t 5 → 6) passes through dark: the bench and vial levels, which would
// otherwise sweep past at giant scale, stay off until the lab has assembled around the server.
const pullGate = (t) => 1 - smooth((t - 5.0) / 0.04) * (1 - smooth((t - 5.85) / 0.15));
const labOffset = (t) => pullbackAt(t).lab;
const coreOffset = (t) => pullbackAt(t).core;

// Phones: the panel docks as a compact sheet (about 30% of the screen) under the topbar and scale
// strip, so the subject is raised to the middle of the window left between them (~40% down).
const MOBILE_SHIFT = 0.1;
// Phones: the top bar's height and the share of the screen the recipe sheet takes (app.css → .rec).
const PHONE_BAR = 56;
const PHONE_SHEET = 0.58;

const BG_BASE = new THREE.Color(look.bg?.base ?? '#05090a');
const BG_TRIP = new THREE.Color(look.bg?.trip ?? '#0a0710');
const BG_WARM = new THREE.Color(look.bg?.warm ?? '#0e0a05');

function Level({ depth, gate, zoom, offset, children }) {
  const ref = useLevel(depth, { gate, offset, ...zoom });
  return <group ref={ref}>{children}</group>;
}

function Environment() {
  const { gl, scene } = useThree();
  useMemo(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = look.env ?? 0.45;
    pmrem.dispose();
  }, [gl, scene]);
  return null;
}

// Scene time: a critically damped spring from the scroll position (scrollState.tScroll) to the
// scene's t, so stopping the wheel mid-move gives a short settle (about 250 ms to 95%, no overshoot)
// instead of a dead stop. Runs before every other frame callback, so the whole scene reads the same
// t. Snaps instead of springing on the first frame, after a long gap (hidden tab) and during the
// résumé dive (which has its own easing). cameraAt() is untouched.
const SPRING_W = 16; // rad/s; critically damped (damping 2ω)
function SceneClock() {
  const st = useRef({ v: 0, first: true });
  useFrame((_, dt) => {
    const s = st.current;
    const goal = scrollState.tScroll;
    if (s.first || dt > 0.25 || scrollState.dive > 0 || scrollState.press > 0 || scrollState.hood > 0) {
      s.first = false;
      s.v = 0;
      scrollState.t = goal;
      return;
    }
    // exact step of a critically damped spring (stable and overshoot-free at any frame rate):
    // e(t) = (e0 + (v0 + ω·e0)·t)·e^(−ωt)
    const w = SPRING_W;
    const e0 = scrollState.t - goal;
    const c = s.v + w * e0;
    const ex = Math.exp(-w * dt);
    scrollState.t = goal + (e0 + c * dt) * ex;
    s.v = (s.v - w * c * dt) * ex;
    if (Math.abs(goal - scrollState.t) < 1e-4 && Math.abs(s.v) < 1e-3) {
      scrollState.t = goal;
      s.v = 0;
    }
  }, -1);
  return null;
}

// Rest drift: two octaves of smooth 1D value noise (about 0.05 and 0.13 Hz), in [-1, 1], so the
// camera breathes at rest without a loop you can spot.
const hash1 = (n) => {
  const x = Math.sin(n * 127.1) * 43758.5453;
  return x - Math.floor(x);
};
const noise1 = (x) => {
  const i = Math.floor(x), f = x - i;
  const u = f * f * (3 - 2 * f);
  return (hash1(i) * (1 - u) + hash1(i + 1) * u) * 2 - 1;
};
const drift = (time, seed) => 0.7 * noise1(time * 0.05 + seed) + 0.3 * noise1(time * 0.13 + seed * 3.1);
const DRIFT_DEG = 0.25;

function CameraRig({ lite }) {
  const { camera, size, scene } = useThree();
  const target = useMemo(() => new THREE.Vector3(), []);
  const dive = useMemo(() => new THREE.Vector3(), []);
  // press page: where the camera aims, gliding from clipping to clipping as the carousel turns
  const aim = useMemo(() => ({ v: new THREE.Vector3(), goal: new THREE.Vector3(), h: 0, w: 0, live: false }), []);
  const bg = useMemo(() => new THREE.Color(), []);
  const panel = useMemo(() => ({ v: 0, desk: true }), []); // the recipe menu's edge, eased
  // Damped pointer: the raw value jumps per pointermove event; easing it keeps the whole frame
  // (scene and DOM tags, which share this camera) moving together as one smooth camera drift.
  const ptr = useMemo(() => ({ x: 0, y: 0 }), []);
  useMemo(() => {
    scene.background = bg;
    scene.fog = new THREE.Fog('#05090a', look.fog?.near ?? 60, look.fog?.far ?? 160);
  }, [scene, bg]);

  useFrame(({ clock }, dt) => {
    const t = scrollState.t;
    // phones: ease into the desk-as-menu framing over the last stretch (keyframes → deskPhone)
    const phonePose = lite ? deskPhone[size.width / size.height < 1.2 ? 'portrait' : 'landscape'] : null;
    const k = phonePose ? towardPose(cameraAt(t), phonePose, deskAt(t)) : cameraAt(t);
    const time = clock.elapsedTime;
    const ease = 1 - Math.exp(-Math.min(dt, 0.1) * 5);
    ptr.x += (scrollState.pointerX - ptr.x) * ease;
    ptr.y += (scrollState.pointerY - ptr.y) * ease;
    const px = ptr.x, py = ptr.y;
    const trip = tripAt(t);
    // "View résumé": the App eases scrollState.dive 0 → 1 and the camera drops onto the printed
    // résumé on John's desk; drift and pointer parallax fade out on the way down.
    const dv = scrollState.dive || 0;
    const pv = scrollState.press || 0;
    const still = 1 - Math.max(dv, pv);
    const hv = scrollState.hood || 0;
    const steer = still * (1 - 0.75 * hv); // pointer parallax: barely there at the burner
    // drift: full at rest, faded mid-move; the mass-spec trip keeps its bigger, slower sway
    const rest = 1 - smooth((Math.abs(t - Math.round(t)) - 0.1) / 0.25);
    const dYaw = DRIFT_DEG * 1.4 * drift(time, 1.7) * rest + Math.sin(time * 0.13) * trip * 2.5;
    const dPitch = DRIFT_DEG * drift(time, 9.3) * rest;
    let yaw = THREE.MathUtils.degToRad(k.yaw + px * 3 * steer + dYaw * still);
    let pitch = THREE.MathUtils.degToRad(k.pitch + -py * 2 * steer + dPitch * still);
    target.set(k.target[0], k.target[1], k.target[2]);
    // narrow screens: pull the long-lens overview shots back so the whole lab fits the width
    const aspect = size.width / size.height;
    const narrow = aspect < 1.2 ? Math.min(2.4, 1.3 / aspect) : 1;
    const longLens = 1 - Math.min(1, Math.max(0, (k.fov - 16) / 14));
    let dist = k.dist * (1 + (narrow - 1) * longLens) * (aspect < 1.2 ? 1.08 : 1);
    if (dv > 0) {
      const { pos, rotY, w: pw, h: ph } = RESUME_SHEET;
      // end pose: straight down, paper as wide as the résumé page's column, its top under the nav
      const tanH = Math.tan(THREE.MathUtils.degToRad(k.fov / 2));
      const colFrac = Math.min(920, size.width - 24) / size.width;
      const dEnd = pw / (colFrac * 2 * tanH * aspect);
      const visH = 2 * dEnd * tanH;
      const topFrac = 88 / size.height;
      const up = ph / 2 - (visH / 2 - topFrac * visH); // shift toward the paper's top edge
      dive.set(pos[0] - Math.sin(rotY) * up, pos[1], pos[2] - Math.cos(rotY) * up);
      target.lerp(dive, dv);
      yaw += (rotY - yaw) * dv;
      pitch += (THREE.MathUtils.degToRad(89) - pitch) * dv;
      dist += (dEnd - dist) * dv;
    }
    // Pinboard pages (press, presentations): the App eases scrollState.press 0 → 1 and the camera
    // comes square onto the clicked item, which fills most of the frame behind the page; turning
    // the carousel (scrollState.pinTarget) glides it along the board to the next one.
    if (pv > 0) {
      const c = PIN_TARGETS[scrollState.pinTarget] || PIN_TARGETS['clip-0'];
      aim.goal.set(c.pos[0], c.pos[1], c.pos[2]);
      const g = aim.live ? 1 - Math.exp(-Math.min(dt, 0.1) * 4.5) : 1;
      aim.v.lerp(aim.goal, g);
      aim.h += (c.h - aim.h) * g;
      aim.w += (c.w - aim.w) * g;
      aim.live = true;
      const tanH = Math.tan(THREE.MathUtils.degToRad(k.fov / 2));
      const dEnd = Math.max(aim.h / (0.86 * 2 * tanH), aim.w / (0.86 * 2 * tanH * aspect));
      target.lerp(aim.v, pv);
      yaw += (0 - yaw) * pv;
      pitch += (0 - pitch) * pv;
      dist += (dEnd - dist) * pv;
    } else aim.live = false;
    // The recipes: from the opening view (56 m out) to the burner in the fume hood (about 2 m). Distance
    // shrinks by equal ratios, so the zoom is even all the way in, and the target moves in step with it.
    // The pitch comes down late, to pass over the liquid handler.
    let fov = k.fov;
    // the menu's live edge (it can be dragged wider), eased a little so key presses glide too
    const desk = scrollState.layout === 'desktop';
    const edge = desk ? scrollState.recipeRight || recipePanelRight(size.width) : scrollState.recipeTop || window.innerHeight * (1 - PHONE_SHEET);
    if (hv <= 0 || !panel.v || panel.desk !== desk) panel.v = edge;
    else panel.v += (edge - panel.v) * (1 - Math.exp(-Math.min(dt, 0.1) * 20));
    panel.desk = desk;
    const fit = hv > 0 && desk ? hoodFit(size.width, size.height, panel.v) : null;
    if (hv > 0) {
      const q = hoodPose[scrollState.layout === 'mobile' ? 'portrait' : 'desktop'];
      const d0 = dist;
      const d1 = fit ? fit.dist : q.dist;
      dist = d0 * Math.pow(d1 / d0, hv);
      target.lerp(dive.set(...q.target), (d0 - dist) / (d0 - d1));
      yaw += (THREE.MathUtils.degToRad(q.yaw) - THREE.MathUtils.degToRad(k.yaw)) * hv;
      pitch += (THREE.MathUtils.degToRad(q.pitch) - THREE.MathUtils.degToRad(k.pitch)) * hv * hv * hv;
      fov += (q.fov - fov) * hv;
    }
    camera.position.set(
      target.x + Math.sin(yaw) * Math.cos(pitch) * dist,
      target.y + Math.sin(pitch) * dist,
      target.z + Math.cos(yaw) * Math.cos(pitch) * dist
    );
    camera.lookAt(target);
    // Fog follows the narrow-screen pull-back, so phones (camera up to ~2.6x farther out) don't
    // fog the whole lab to black. On desktop fogK is 1.
    // At the burner it goes back to 1: scaled down with the distance, it would haze the close-up.
    const fogK = dist / k.dist + (1 - dist / k.dist) * hv;
    scene.fog.near = (look.fog?.near ?? 60) * fogK;
    scene.fog.far = (look.fog?.far ?? 160) * fogK;
    // less of the room's reflection at the burner, so the warm lamp and the flame light the shot
    scene.environmentIntensity = (look.env ?? 0.45) * (1 - 0.55 * hv);
    if (Math.abs(camera.fov - fov) > 0.001) camera.fov = fov;
    // Near plane follows the camera distance. A fixed 0.01 near at 56 m left ~2 cm of depth
    // precision, so screens, LEDs, labels and floor traces (1–8 mm proud) z-fought and shimmered.
    camera.near = THREE.MathUtils.clamp(dist * 0.012, 0.01, 1);
    const w = size.width, h = size.height;
    // the burner and shelf sit in the space the recipe menu leaves: right of the panel (hoodFit), or on
    // phones between the top bar and the sheet
    if (scrollState.layout === 'desktop') {
      const ox = -w * 0.17 * still;
      camera.setViewOffset(w, h, ox + ((fit ? fit.x : 0) - ox) * hv, (fit ? fit.y : 0) * hv, w, h);
    } else {
      const oy = h * MOBILE_SHIFT * still;
      const gap = (PHONE_BAR + panel.v) / 2;
      camera.setViewOffset(w, h, 0, oy + (h / 2 - gap - oy) * hv, w, h);
    }
    camera.updateProjectionMatrix();
    bg.copy(BG_BASE).lerp(BG_TRIP, trip).lerp(BG_WARM, amberAt(t) * 0.8);
    scene.fog.color.copy(bg);
  });
  return null;
}

// Projects lab anchors to the screen and moves the DOM tags (status tags and LIMS labels).
// Projects the status tags (opening shot) and LIMS labels (system beat) onto their anchors, then
// lays them out so none collide. Box sizes, the panels' resting rects and the scale rail are read
// once (after fonts load, and on resize); per frame there are only projections and writes.
// Tags: sorted by screen x, each takes the lowest leader (34 px, then 8 px steps up to +200 px) where its box, hanging right of the leader or else left, clears the tags before it, the
// active panel, the scale rail and the topbar. Labels do the same by sliding up. A tag whose anchor
// or leader is under the panel or rail, or that finds no clear spot, fades out. Lifts and fades are
// eased so nothing jumps.
const TAG_GAP = 6;
const TAG_MIN_LIFT = 34; // every leader starts this short and grows only as far as it must
const TAG_MAX_RISE = 200;
const hit = (a, b, g = 0) => a && b && a.l < b.r + g && a.r + g > b.l && a.t < b.b + g && a.b + g > b.t;

function TagProjector({ tagEls, labelEls }) {
  const { camera, size } = useThree();
  const v = useMemo(() => new THREE.Vector3(), []);
  const lay = useRef({ sizes: new Map(), base: new Map(), off: new Map(), vis: new Map(), panels: [], rail: null, ceil: 0 });

  useEffect(() => {
    const L = lay.current;
    const measure = () => {
      for (const els of [tagEls, labelEls]) {
        for (const k of Object.keys(tagAnchors)) {
          const el = els.current?.[k];
          if (!el) continue;
          const box = el.querySelector('.status-tag__box') || el;
          L.sizes.set(el, { w: box.offsetWidth, h: box.offsetHeight });
          if (!L.base.has(el)) L.base.set(el, el.classList.contains('status-tag') ? TAG_MIN_LIFT : 0);
        }
      }
      // each panel's rect when pinned at rest (its sticky top), so it doesn't matter where the page is now
      L.panels = [...document.querySelectorAll('.beat__panel')].map((wrap) => {
        const r = (wrap.firstElementChild || wrap).getBoundingClientRect();
        const top = parseFloat(getComputedStyle(wrap).top);
        const t = Number.isFinite(top) ? top : r.top;
        return { l: r.left, r: r.right, t, b: t + r.height };
      });
      const rail = document.querySelector('.scalebar')?.getBoundingClientRect();
      L.rail = rail ? { l: rail.left, r: rail.right, t: rail.top, b: rail.bottom } : null;
      L.ceil = document.querySelector('.topbar')?.getBoundingClientRect().bottom ?? 0;
    };
    measure();
    document.fonts?.ready.then(measure);
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [tagEls, labelEls]);

  useFrame(() => {
    // flying to the fume hood: the tags are fading out (app.css → .is-diving); leave them where they are
    if (scrollState.hood > 0) return;
    const L = lay.current;
    const t = scrollState.t;
    const { d } = cameraAt(t);
    const s = Math.pow(10, 1 - d);
    const panel = L.panels[Math.round(Math.max(0, Math.min(L.panels.length - 1, t)))];
    const sets = [
      [tagEls, tagsAt(t), true],
      [labelEls, limsLabelsAt(t), false],
    ];
    // The LIMS server's label first names the data core: it rides the core through the pull-back
    // (the core *is* the server, pullback.js) and settles onto the server's anchor.
    const core = coreLabelAt(t);
    for (const [els, setShow, isTag] of sets) {
      const items = [];
      for (const key of Object.keys(tagAnchors)) {
        const el = els.current?.[key];
        if (!el) continue;
        const onCore = !isTag && key === 'rack' && core > 0.01;
        const show = onCore ? Math.max(setShow, core) : setShow;
        if (show < 0.01) {
          el.style.opacity = '0';
          L.vis.delete(el);
          continue;
        }
        v.set(...tagAnchors[key]).multiplyScalar(s).add(pullbackAt(t).lab);
        v.project(camera);
        let x = (v.x * 0.5 + 0.5) * size.width;
        let y = (-v.y * 0.5 + 0.5) * size.height;
        if (onCore) {
          // the core (the data level's origin; pullbackAt(t).core from t = 5), with the label
          // lifted clear of its glow, handing over to the server's anchor as the lab arrives
          v.copy(pullbackAt(t).core).project(camera);
          const k = smooth((t - 5.55) / 0.3);
          x += ((v.x * 0.5 + 0.5) * size.width - x) * (1 - k);
          y += ((-v.y * 0.5 + 0.5) * size.height - CORE_LABEL_LIFT - y) * (1 - k);
        }
        el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
        if (v.z >= 1) {
          el.style.opacity = '0';
          continue;
        }
        items.push({ el, x, y, show });
      }
      // Each tag hangs its box right or left of its leader. With at most seven, every assignment
      // is tried (128 greedy layouts, left to right, lowest clear leader each); the best hides
      // fewest, then rises least, and last frame's wins ties so boxes don't flip back and forth.
      // Solved again only when an anchor moves more than 4 px, so at rest it costs nothing.
      items.sort((a, b) => a.x - b.x);
      const solve = (mask) => {
        const placed = [];
        const out = new Map();
        let score = 0;
        items.forEach((it, i) => {
          const flip = isTag && !!(mask & (1 << i));
          const { w = 0, h = 0 } = L.sizes.get(it.el) || {};
          const base = L.base.get(it.el) || 0;
          // tag: box 12 px past the leader, bottom at the leader's top; label: centred, 30% of its height up
          const rect = (o) =>
            isTag
              ? { l: flip ? it.x + 12 - w : it.x - 12, r: flip ? it.x + 12 : it.x - 12 + w, b: it.y - base - o, t: it.y - base - o - h }
              : { l: it.x - w / 2, r: it.x + w / 2, b: it.y - 0.3 * h - o, t: it.y - 1.3 * h - o };
          const stem = (o) => ({ l: it.x - 1, r: it.x + 1, t: it.y - base - o, b: it.y });
          let res = { o: 0, flip, blocked: true };
          for (let k = 0; k <= TAG_MAX_RISE; k += 8) {
            if (isTag && (hit(stem(k), panel) || hit(stem(k), L.rail))) break;
            const r = rect(k);
            if (r.t > L.ceil + TAG_GAP && !hit(r, panel, TAG_GAP) && !hit(r, L.rail, TAG_GAP) && !placed.some((p) => hit(p, r, TAG_GAP))) {
              placed.push(r);
              res = { o: k, flip, blocked: false };
              break;
            }
          }
          score += res.blocked ? 1e4 : res.o;
          out.set(it.el, res);
        });
        return { out, score, mask };
      };
      const key = isTag ? 'tagSolve' : 'labelSolve';
      const prev = L[key];
      const moved = !prev || prev.items.length !== items.length || items.some((it) => {
        const p = prev.pos.get(it.el);
        return !p || Math.abs(p[0] - it.x) > 4 || Math.abs(p[1] - it.y) > 4;
      });
      if (moved || prev.panel !== panel) {
        let best = prev ? solve(prev.best.mask) : null;
        const n = isTag ? 1 << items.length : 1;
        for (let m = 0; m < n; m++) {
          const r = solve(m);
          if (!best || r.score < best.score) best = r;
        }
        L[key] = { best, items, panel, pos: new Map(items.map((it) => [it.el, [it.x, it.y]])) };
      }
      const chosen = L[key].best.out;
      for (const it of items) {
        const { o, flip, blocked } = chosen.get(it.el) || { o: 0, flip: false, blocked: true };
        const base = L.base.get(it.el) || 0;
        if (isTag && it.el.dataset.flip !== String(flip)) it.el.dataset.flip = String(flip);
        const cur = L.off.get(it.el) ?? o;
        const next = cur + (o - cur) * 0.2;
        L.off.set(it.el, next);
        if (isTag) it.el.style.setProperty('--lift', `${(base + next).toFixed(1)}px`);
        else it.el.style.setProperty('--dy', `${next.toFixed(1)}px`);
        const want = blocked ? 0 : 1;
        const prev = L.vis.get(it.el) ?? want;
        const vis = prev + (want - prev) * 0.2;
        L.vis.set(it.el, vis);
        it.el.style.opacity = (it.show * vis).toFixed(3);
      }
    }
  });
  return null;
}

// The lab's practical lights live at stage level, outside the lab's zoom group: a group going
// invisible removes its lights, which changes the light count and recompiles every shader (the
// hitch between the lab and bench beats). Here the count never changes; position, range and
// intensity follow the lab level's scale and fade.
// A practical with `spot` is a spot light aimed at its target (the desk strip); with `shadow` it
// casts shadows (not on phones), and its shadow map only re-renders while the lab is near rest scale.
function PracticalLights({ lite }) {
  const refs = useRef([]);
  const near = useMemo(() => new THREE.Vector3(), []);
  const tint = useMemo(() => new THREE.Color(), []);
  const list = useMemo(() => practicals.filter((p) => p.door || look.practicals), []);
  const targets = useMemo(() => list.map((p) => (p.spot ? new THREE.Object3D() : null)), [list]);
  useFrame(({ clock }) => {
    const t = scrollState.t;
    const { d } = cameraAt(t);
    const s = Math.pow(10, 1 - d);
    const o = levelOpacity(1, d);
    const a = amberAt(t);
    const desk = deskAt(t);
    const off = pullbackAt(t).lab;
    list.forEach((p, i) => {
      const l = refs.current[i];
      if (!l) return;
      const hv = scrollState.hood;
      l.position.set(p.pos[0] * s, p.pos[1] * s, p.pos[2] * s);
      if (p.near) {
        l.position.lerp(near.set(...p.near.pos).multiplyScalar(s), hv);
        l.color.set(p.color).lerp(tint.set(p.near.color), hv);
      }
      l.position.add(off);
      l.distance = p.distance * s;
      const base = p.hood ? (p.intensity + (p.hood - p.intensity) * scrollState.hood) * (p.flame ? 1 + 0.08 * flicker(clock.elapsedTime, 3) : 1) : p.door ? (0.3 + 8 * a) * (look.ui === 'light' ? 0.3 : 1) : p.desk ? p.intensity + (p.desk - p.intensity) * desk : p.intensity;
      const dim = (p.id === 'overhead' || p.door) && look.benchRig ? (1 - 0.9 * systemAt(t)) * (p.door ? 1 - 0.45 * doorAt(t) : 1) : 1; // their reflections on the floor sit among the traces
      l.intensity = base * dim * o * Math.pow(s, p.decay); // keep the same pools as the room scales
      const tg = targets[i];
      if (tg) {
        tg.position.set(p.spot.target[0] * s, p.spot.target[1] * s, p.spot.target[2] * s).add(off);
        tg.updateMatrixWorld();
      }
      if (l.castShadow) {
        const live = o > 0.01 && s < 1.6;
        l.shadow.autoUpdate = live;
        const near = 0.04 * s;
        if (live && Math.abs(l.shadow.camera.near - near) > near * 1e-3) {
          l.shadow.camera.near = near;
          l.shadow.camera.updateProjectionMatrix();
        }
      }
    });
  });
  return list.map((p, i) =>
    p.spot ? (
      <group key={p.id}>
        <primitive object={targets[i]} />
        <spotLight
          ref={(el) => (refs.current[i] = el)}
          target={targets[i]}
          color={p.color}
          decay={p.decay}
          distance={p.distance}
          angle={p.spot.angle}
          penumbra={p.spot.penumbra}
          intensity={0}
          castShadow={!!(p.shadow && look.shadows && !lite)}
          shadow-mapSize={[1024, 1024]}
          shadow-bias={-0.0006}
          shadow-normalBias={0.01}
          shadow-radius={4}
        />
      </group>
    ) : (
      <pointLight key={p.id} ref={(el) => (refs.current[i] = el)} color={p.color} decay={p.decay} distance={p.distance} intensity={0} />
    )
  );
}

// Shadows only re-render when the scene moves: every frame while scrolling, otherwise every
// third frame (enough for the liquid handler's moving head at this scale).
function ShadowThrottle() {
  const gl = useThree((s) => s.gl);
  const st = useRef({ t: -1, n: 0 });
  useEffect(() => {
    if (!look.shadows) return;
    gl.shadowMap.autoUpdate = false;
    gl.shadowMap.needsUpdate = true;
    return () => {
      gl.shadowMap.autoUpdate = true;
    };
  }, [gl]);
  useFrame(() => {
    if (!look.shadows) return;
    const s = st.current;
    s.n++;
    if (scrollState.t !== s.t || s.n % 3 === 0) {
      s.t = scrollState.t;
      gl.shadowMap.needsUpdate = true;
    }
  });
  return null;
}

// Drops the pixel ratio in 0.25 steps when frames run slow, and creeps it back up when there is
// headroom. Skips the first two seconds (shader compiles).
// Quality ladder. Every 40 frames (after a 120-frame grace) it averages the frame time: slower than
// 50 fps steps down, faster than 58 fps for long enough steps back up. Down goes DPR first, 0.25 at a
// time to 1, then scrollState.quality (Post.jsx reads it): 1 drops zoom blur and depth of field,
// 2 also drops AO. Up is the reverse, slower for quality (8 good windows, about 5 s) than for DPR
// (4), so it doesn't flap between rungs. No rebuilds: effects are skipped, not removed.
const QUALITY_MAX = 2;
function AdaptiveDpr({ max }) {
  const setDpr = useThree((s) => s.setDpr);
  const st = useRef({ acc: 0, n: 0, frames: 0, dpr: max, good: 0 });
  useFrame((_, dt) => {
    const s = st.current;
    if (++s.frames < 120) return;
    s.acc += Math.min(dt, 0.1);
    if (++s.n < 40) return;
    const avg = s.acc / s.n;
    s.acc = 0;
    s.n = 0;
    let next = s.dpr;
    const q = scrollState.quality;
    if (avg > 1 / 50) {
      if (s.dpr > 1) next = Math.max(1, s.dpr - 0.25);
      else if (q < QUALITY_MAX) scrollState.quality = q + 1;
      s.good = 0;
    } else if (avg < 1 / 58) {
      s.good++;
      if (q > 0 && s.good >= 8) {
        scrollState.quality = q - 1;
        s.good = 0;
      } else if (q === 0 && s.good >= 4 && s.dpr < max) {
        next = Math.min(max, s.dpr + 0.125);
        s.good = 0;
      }
    }
    if (next !== s.dpr) {
      s.dpr = next;
      setDpr(next);
    }
  });
  return null;
}

// ?debug: a small corner readout of frame rate, DPR, quality rung and scene t. (No draw-call count:
// with the composer, renderer.info only sees its last pass.)
const DEBUG = typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('debug');
function DebugHud() {
  const gl = useThree((s) => s.gl);
  const st = useRef({ el: null, acc: 0, n: 0 });
  useEffect(() => {
    const el = document.createElement('div');
    el.setAttribute('aria-hidden', 'true');
    el.style.cssText =
      'position:fixed;left:8px;bottom:8px;z-index:9999;padding:4px 8px;font:11px/1.4 ui-monospace,monospace;' +
      'color:#cfe;background:rgba(0,0,0,.7);border-radius:4px;pointer-events:none;white-space:pre';
    document.body.appendChild(el);
    st.current.el = el;
    return () => el.remove();
  }, []);
  useFrame((_, dt) => {
    const s = st.current;
    s.acc += dt;
    if (++s.n < 20 || !s.el) return;
    const fps = s.n / s.acc;
    s.acc = 0;
    s.n = 0;
    s.el.textContent =
      `${fps.toFixed(0)} fps · dpr ${gl.getPixelRatio().toFixed(2)} · q${scrollState.quality}` +
      ` · t ${scrollState.t.toFixed(2)}`;
  });
  return null;
}

// Compiles every shader up front, behind the loading screen. Levels, the autosampler and the QTOF
// front are hidden until the scroll reaches them, and useLevel flips materials to transparent while
// a level fades (a second shader variant), so without this the first visit stalls for a few hundred
// ms mid-zoom. Runs once, after LookApplier has re-skinned materials (frames 2 and 40), then the
// shadow map once, then reports ready.
const WARM_FRAMES = 44;
function Warmup({ onDone, onProgress }) {
  const { gl, scene, camera } = useThree();
  const st = useRef({ n: 0, done: false });
  useFrame(() => {
    const s = st.current;
    if (s.done) return;
    // the loader's "Warming up" bar: frames before the compile count for 80%, the compile the rest
    if (++s.n < WARM_FRAMES) {
      onProgress?.((s.n / WARM_FRAMES) * 0.8);
      return;
    }
    s.done = true;
    const shown = [];
    scene.traverse((o) => {
      if (!o.visible) {
        o.visible = true;
        shown.push(o);
      }
    });
    const flipped = [];
    // The composer draws the scene into a linear half-float target, and three.js builds a different
    // program for that than for the screen, so warm up against the same kind of target.
    const prevTarget = gl.getRenderTarget();
    const rt = look.post ? new THREE.WebGLRenderTarget(64, 64, { type: THREE.HalfFloatType, samples: 4 }) : null;
    try {
      if (rt) gl.setRenderTarget(rt);
      gl.compile(scene, camera);
      // one real render with everything shown: builds the shadow-pass shaders as well (hidden
      // behind the loading screen)
      if (look.shadows) gl.shadowMap.needsUpdate = true;
      gl.render(scene, camera);
      // upload every texture now too (canvas labels, screens, surface maps); compile doesn't
      const seen = new Set();
      scene.traverse((o) => {
        const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
        for (const m of ms) {
          for (const k of ['map', 'roughnessMap', 'normalMap', 'emissiveMap', 'alphaMap', 'bumpMap']) {
            const tex = m[k];
            if (tex && tex.isTexture && !seen.has(tex)) {
              seen.add(tex);
              gl.initTexture(tex);
            }
          }
        }
      });
      scene.traverse((o) => {
        const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
        for (const m of ms) {
          if (!m.visible || flipped.includes(m)) continue;
          const u = m.userData;
          const always = u.baseTransparent || u.tr0 || (u.baseOpacity ?? 1) < 1 || m.blending === THREE.AdditiveBlending || m.isShaderMaterial;
          if (always) continue;
          m.transparent = !m.transparent;
          m.needsUpdate = true;
          flipped.push(m);
        }
      });
      gl.compile(scene, camera);
      // draw the flipped variants once too: some drivers (ANGLE on Metal) finish a pipeline only
      // on its first draw with a given blend state
      gl.render(scene, camera);
    } finally {
      gl.setRenderTarget(prevTarget);
      rt?.dispose();
      for (const m of flipped) {
        m.transparent = !m.transparent;
        m.needsUpdate = true;
      }
      for (const o of shown) o.visible = false;
      if (look.shadows) gl.shadowMap.needsUpdate = true;
    }
    // one more frame so the restored state has rendered before the loading screen lifts
    onProgress?.(1);
    requestAnimationFrame(() => onDone && onDone());
  });
  return null;
}

// Dev only: reads the finished frame (after Post, which renders at priority 1) under a screen rect,
// so panel text contrast can be measured against the real scene. Call window.__probeCanvas(rect)
// at rest; it resolves with { w, h, data } (RGBA rows, bottom-up) on the next frame.
function ContrastProbe() {
  const gl = useThree((s) => s.gl);
  const req = useRef(null);
  useEffect(() => {
    window.__probeCanvas = (rect) => new Promise((res) => (req.current = { rect, res }));
    return () => delete window.__probeCanvas;
  }, []);
  useFrame(() => {
    const r = req.current;
    if (!r) return;
    req.current = null;
    const c = gl.domElement;
    const k = c.width / c.clientWidth;
    const x = Math.max(0, Math.round(r.rect.x * k));
    const w = Math.min(c.width - x, Math.round(r.rect.width * k));
    const h = Math.round(r.rect.height * k);
    const y = Math.max(0, c.height - Math.round((r.rect.y + r.rect.height) * k));
    const ctx = gl.getContext();
    const data = new Uint8Array(w * h * 4);
    ctx.readPixels(x, y, w, h, ctx.RGBA, ctx.UNSIGNED_BYTE, data);
    r.res({ w, h, k, data });
  }, 2);
  return null;
}

const FILL_POS = new THREE.Vector3(0, 2.2, 1.5);
const FILL_COLOR = new THREE.Color(C.signal);
const SERVER_LAMP = new THREE.Vector3(3.5, 2.1, 1.6);
const SERVER_COLOR = new THREE.Color(C.gold);
function Lights() {
  const fill = useRef();
  const key = useRef();
  const hemi = useRef();
  const scene = useThree((s) => s.scene);
  const L = look.lights;
  useFrame(() => {
    const t = scrollState.t;
    const b = look.benchRig ? benchAt(t) : 0;
    if (fill.current) fill.current.intensity = (1.0 + tripAt(t) * 1.5) * (1 - 0.85 * b) * (look.benchRig ? 1 - 0.8 * Math.max(msAt(t), moleculeAt(t)) : 1);
    if (!L || !look.benchRig) return;
    // the system beat: the green fill becomes a gold lamp over the LIMS server, and the room dims around it
    const sys = systemAt(t);
    if (fill.current) {
      fill.current.position.copy(FILL_POS).lerp(SERVER_LAMP, sys);
      fill.current.color.copy(FILL_COLOR).lerp(SERVER_COLOR, sys);
      fill.current.intensity *= 1 + 3 * sys;
    }
    if (key.current) key.current.intensity = L.key.intensity * (1 - 0.9 * b) * (1 - 0.3 * sys);
    if (hemi.current) hemi.current.intensity = L.hemi[2] * (1 - 0.6 * b);
    scene.environmentIntensity = (look.env ?? 0.45) * (1 - 0.7 * b);
  });
  if (L) {
    return (
      <>
        <ambientLight intensity={L.ambient} />
        <hemisphereLight ref={hemi} args={L.hemi} />
        <directionalLight
          ref={key}
          position={L.key.pos}
          intensity={L.key.intensity}
          color={L.key.color}
          castShadow={!!look.shadows}
          shadow-mapSize={[2048, 2048]}
          shadow-bias={-0.0004}
          shadow-normalBias={0.02}
          shadow-radius={6}
          shadow-camera-left={-9}
          shadow-camera-right={9}
          shadow-camera-top={9}
          shadow-camera-bottom={-9}
          shadow-camera-near={0.5}
          shadow-camera-far={40}
        />
        <directionalLight position={L.rim.pos} intensity={L.rim.intensity} color={L.rim.color} />
        <pointLight ref={fill} position={[0, 2.2, 1.5]} color={C.signal} intensity={1} distance={14} decay={1.5} />
      </>
    );
  }
  return (
    <>
      <ambientLight intensity={0.25} />
      <hemisphereLight args={['#cfe7e0', '#0a1412', 0.45]} />
      <directionalLight position={[6, 10, 6]} intensity={1.4} />
      <directionalLight position={[-6, 4, -2]} intensity={0.35} color="#9fe7d8" />
      <pointLight ref={fill} position={[0, 2.2, 1.5]} color={C.signal} intensity={1} distance={14} decay={1.5} />
    </>
  );
}

// Click targets for items on John's pinboard (contact beat): the press clippings, the Czech map and
// the DAMS card; and the fume hood's opening in the opening view (layout.js → hoodOpening). The App renders one button per item (els, keyed by PIN_TARGETS key); each frame
// this projects the item's corners and lays its button over them, so the paper itself is what you
// click (and tab to). Shown only at rest on the target's beat
// (contact unless it says otherwise), with nothing else in motion, and never under that beat's panel or the top bar.
const HOT_MIN = 44; // px, smallest tap target
function PressHotspots({ els }) {
  const { camera, size } = useThree();
  const v = useMemo(() => new THREE.Vector3(), []);
  const box = useRef({ panels: [], ceil: 0, rail: null });
  const shown = useRef({});
  useEffect(() => {
    const measure = () => {
      box.current.panels = [...document.querySelectorAll('.beat__panel')].map((wrap) => {
        const r = (wrap.firstElementChild || wrap).getBoundingClientRect();
        const top = parseFloat(getComputedStyle(wrap).top);
        const t = Number.isFinite(top) ? top : r.top;
        return { l: r.left, r: r.right, t, b: t + r.height };
      });
      const rail = document.querySelector('.scalebar')?.getBoundingClientRect();
      box.current.rail = rail ? { l: rail.left, r: rail.right, t: rail.top, b: rail.bottom } : null;
      box.current.ceil = document.querySelector('.topbar')?.getBoundingClientRect().bottom ?? 0;
    };
    measure();
    document.fonts?.ready.then(measure);
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, []);
  const LAST = keyframes.length - 1;
  useFrame(() => {
    const t = scrollState.t;
    const free = scrollState.dive === 0 && scrollState.press === 0 && scrollState.hood === 0;
    const { d } = cameraAt(t);
    const s = Math.pow(10, 1 - d);
    const lab = pullbackAt(t).lab;
    for (const [key, el] of Object.entries(els.current || {})) {
      const c = key === 'hood' ? hoodOpening : PIN_TARGETS[key];
      if (!el || !c) continue;
      const beat = c.beat ?? LAST;
      let on = free && Math.abs(t - beat) < 0.06;
      if (on) {
        let l = Infinity, r = -Infinity, tp = Infinity, b = -Infinity;
        const cs = Math.cos(c.rot), sn = Math.sin(c.rot);
        for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
          const px = (sx * c.w) / 2, py = (sy * c.h) / 2;
          // upright boxes turn by rot about z; a flat one (the résumé sheet) lies in the desk plane,
          // turned like its mesh (rotation [-π/2, 0, rot]: local y runs toward -z)
          // a side one (the fume hood) faces +x: its width runs along z
          if (c.side) v.set(c.pos[0], c.pos[1] + py, c.pos[2] + px);
          else if (c.flat) v.set(c.pos[0] + px * cs - py * sn, c.pos[1], c.pos[2] - (px * sn + py * cs));
          else v.set(c.pos[0] + px * cs - py * sn, c.pos[1] + px * sn + py * cs, c.pos[2]);
          v.multiplyScalar(s).add(lab).project(camera);
          const x = (v.x * 0.5 + 0.5) * size.width, y = (-v.y * 0.5 + 0.5) * size.height;
          l = Math.min(l, x); r = Math.max(r, x); tp = Math.min(tp, y); b = Math.max(b, y);
        }
        // part off screen (the first clipping on a phone): keep the part that shows, unless the
        // screen edge leaves too little of it. An item that is whole but small (the clippings on a
        // phone held sideways) stays: its hotspot is HOT_MIN wide anyway.
        const whole = r - l;
        l = Math.max(l, 2);
        r = Math.min(r, size.width - 2);
        if (r - l < whole - 0.5 && r - l < 28) l = r = NaN;
        // never over the contact panel: keep only the part of the clipping clear of it (the side
        // with more paper left), or hide it if too little shows
        const { panels, rail, ceil } = box.current;
        const panel = panels[beat];
        const G = 6;
        if (hit({ l, r, t: tp, b }, panel, G)) {
          const above = panel.t - G - tp, right = r - (panel.r + G);
          const aboveArea = above * (r - l), rightArea = right * (b - tp);
          if (above >= 28 && aboveArea >= rightArea) b = panel.t - G;
          else if (right >= 28) l = panel.r + G;
          else l = r = tp = b = NaN;
        }
        const cx = (l + r) / 2, cy = (tp + b) / 2;
        const w = Math.max(HOT_MIN, r - l), h = Math.max(HOT_MIN, b - tp);
        const hb = { l: cx - w / 2, r: cx + w / 2, t: cy - h / 2, b: cy + h / 2 };
        on = Number.isFinite(cx) && hb.t > ceil + 2 && !hit(hb, panel, 2) && !hit(hb, rail, 4) && hb.l > 0 && hb.r < size.width;
        if (on) el.style.transform = `translate(${(cx - w / 2).toFixed(1)}px, ${(cy - h / 2).toFixed(1)}px)`, el.style.width = `${w.toFixed(1)}px`, el.style.height = `${h.toFixed(1)}px`;
      }
      if (shown.current[key] !== on) {
        shown.current[key] = on;
        el.dataset.on = on ? '1' : '0';
      }
    }
  });
  return null;
}

// The WebGL context can be taken away (iOS does it under memory pressure, or after a while in the
// background). preventDefault() lets the browser offer it back; the App decides what then (App →
// onContextLost / onContextRestored: rebuild the scene, or finish the visit on the stills).
function ContextWatch({ onLost, onRestored }) {
  const gl = useThree((s) => s.gl);
  useEffect(() => {
    const c = gl.domElement;
    const lost = (e) => {
      e.preventDefault();
      onLost?.();
    };
    const restored = () => onRestored?.();
    c.addEventListener('webglcontextlost', lost);
    c.addEventListener('webglcontextrestored', restored);
    return () => {
      c.removeEventListener('webglcontextlost', lost);
      c.removeEventListener('webglcontextrestored', restored);
    };
  }, [gl, onLost, onRestored]);
  return null;
}

// Phones: is the scene keeping up? While `watch` is on (App: a phone, the scene ready, no page over it),
// averages the frame time over 3 s windows, after a 1 s settle. Under 20 fps, onSlow (App switches the
// visit to the stills). A window restarts whenever watching stops, so a hitch from opening a page or
// rotating doesn't count. Reports once.
const SLOW_FPS = 20;
function SlowWatch({ watch, onSlow }) {
  const st = useRef({ t: 0, n: 0, settle: 0, done: false });
  useEffect(() => {
    Object.assign(st.current, { t: 0, n: 0, settle: 0 });
  }, [watch]);
  useFrame((_, dt) => {
    const s = st.current;
    if (!watch || s.done) return;
    if (s.settle < 1) return void (s.settle += dt);
    s.t += dt;
    s.n++;
    if (s.t < 3) return;
    if (s.n / s.t < SLOW_FPS) {
      s.done = true;
      onSlow?.();
    }
    s.t = 0;
    s.n = 0;
  });
  return null;
}

export default function Stage({ lite = false, paused = false, watchSlow = false, onSlow, onContextLost, onContextRestored, tagEls, labelEls, pressEls, onWarm, onWarmProgress }) {
  const maxDpr = lite ? 1 : Math.min(1.75, typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1);
  return (
    <Canvas
      className="stage-canvas"
      dpr={lite ? 1 : [1, 1.75]}
      // a page covers the scene (App → covered): draw only when something asks (a resize)
      frameloop={paused ? 'demand' : 'always'}
      gl={{ antialias: !lite, powerPreference: 'high-performance', alpha: false }}
      camera={{ fov: 13, near: 0.01, far: 260, position: [30, 25, 30] }}
      // PCF: three r187 filters it by each light's shadow.radius ('soft' no longer exists and warned)
      shadows={look.shadows ? 'percentage' : false}
      aria-hidden="true"
      tabIndex={-1}
      data-look={lookId}
    >
      <SceneClock />
      <ContextWatch onLost={onContextLost} onRestored={onContextRestored} />
      <SlowWatch watch={watchSlow} onSlow={onSlow} />
      <Environment />
      <CameraRig lite={lite} />
      <Lights />
      <PracticalLights lite={lite} />
      {look.benchRig && <BenchLights lite={lite} gate={benchAt} />}
      <VialRig lite={lite} />
      <MassSpecRig lite={lite} gate={msGate} />
      <ShadowThrottle />
      <Warmup onDone={onWarm} onProgress={onWarmProgress} />
      {!lite && <AdaptiveDpr max={maxDpr} />}
      {DEBUG && <DebugHud />}
      <Level depth={1} offset={labOffset}>
        <LabModel glow={() => glowAt(scrollState.t)} amber={() => amberAt(scrollState.t)} lights={false} lite={lite} />
      </Level>
      <Level depth={0} gate={pullGate} offset={labOffset}>
        <BenchLevel lite={lite} />
      </Level>
      <Level depth={-1} gate={pullGate} offset={labOffset}>
        <VialLevel lite={lite} />
      </Level>
      <Level depth={-2} gate={msGate} zoom={MS_ZOOM}>
        <MassSpecLevel lite={lite} />
      </Level>
      <Level depth={-3.5} gate={moleculeGate} offset={coreOffset}>
        <MoleculeLevel lite={lite} />
      </Level>
      <DataBeacon />
      <TagProjector tagEls={tagEls} labelEls={labelEls} />
      {pressEls && <PressHotspots els={pressEls} />}
      {import.meta.env.DEV && <ContrastProbe />}
      {lookId !== 'current' && <LookApplier />}
      {lookId !== 'current' && <Post lite={lite} />}
    </Canvas>
  );
}
