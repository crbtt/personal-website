import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { beats, person, scaleSteps, press, presentations, education, deskTips, deskNav, signalToNoise, recipesCopy, stillsNote, analyticsNote } from './content.js';
import { scrollState, smooth, clamp } from './scene/store.js';
import { cameraAt, depthToPower } from './scene/keyframes.js';
import { tagAnchors, stations } from './scene/lab/layout.js';
import Panel, { Pending } from './ui/Panel.jsx';
import ScaleBar from './ui/ScaleBar.jsx';
import { runCountUp } from './ui/countUp.js';
import ResumeView from './ui/ResumeView.jsx';
import PinboardPage from './ui/PinboardPage.jsx';
import RecipesPage, { TimerVoice } from './ui/RecipesPage.jsx';
import SignalToNoise from './ui/SignalToNoise.jsx';
import Still from './ui/Stills.jsx';
import LookSwitcher from './ui/LookSwitcher.jsx';
import ScrollCue from './ui/ScrollCue.jsx';
import { look, lookId } from './scene/looks.js';
import Lenis from 'lenis';
import { track, analyticsOn } from './analytics.js';
import 'lenis/dist/lenis.css';

// Announces when the Stage chunk has arrived, so the loader can move on from "Loading".
const Stage = lazy(() =>
  import('./scene/Stage.jsx').then((m) => {
    window.dispatchEvent(new Event('stage:loaded'));
    return m;
  })
);

// The loader's three honest steps: the Stage chunk downloading, the scene and its canvas textures
// being built (the first frame), then Warmup compiling shaders (Stage → Warmup reports progress).
const LOAD_STEPS = { loading: 'Loading', building: 'Building the lab', warming: 'Warming up' };

// Status tags over the opening view: staggered leader heights so neighbours don't collide.
const STATUS_COLOR = { running: '#b6ff3b', online: '#b6ff3b', scanning: '#b6ff3b', 'batch 3 of 4': '#ffb347', idle: '#9db0ab', review: '#9db0ab' };
// The intake tag is left out: it covered the fume hood. (Its LIMS label in the system beat stays.)
const STATUS_TAGS = Object.keys(tagAnchors).filter((k) => k !== 'intake');

function hasWebGL() {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

function useMedia(query) {
  const [m, setM] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const on = () => setM(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, [query]);
  return m;
}

// A phone on its side: wide but short. It keeps the desktop arrangement (panel on the left, scene and
// camera framing to the right) but takes the phone's compact panel and lite scene. The coarse pointer
// keeps short desktop windows out of it, and iPads are too tall to match.
const PHONE_LANDSCAPE = '(orientation: landscape) and (max-height: 500px) and (pointer: coarse)';

// The pages that open over the run, and the hash each one has in the address bar. Opening one adds a
// history entry, so the phone's Back gesture (or Android's Back button) closes the page rather than
// leaving the site; the same hashes open a page straight from a link.
const PAGE_HASH = { resume: '#resume', press: '#press', talks: '#talks', edu: '#education', game: '#signal-to-noise', recipes: '#recipes' };
const HASH_PAGE = Object.fromEntries(Object.entries(PAGE_HASH).map(([k, v]) => [v, k]));

// The viewport height the scroll maths uses: the *large* viewport (CSS 100lvh, which is what vh means in
// the beat heights). window.innerHeight changes by ~80 px whenever Safari's or Chrome's toolbar
// collapses or comes back, which made the camera jump mid-scroll; 100lvh doesn't. It is re-measured
// after any resize, so a desktop window resized in height still gets the right value (there lvh is the
// window height, the same as innerHeight).
let stableVH = 0;
if (typeof window !== 'undefined') window.addEventListener('resize', () => (stableVH = 0), { capture: true });
function viewportH() {
  if (stableVH) return stableVH;
  const probe = document.createElement('div');
  probe.style.cssText = 'position:fixed;top:0;left:0;width:0;visibility:hidden;pointer-events:none;height:100vh';
  probe.style.height = '100lvh'; // ignored where lvh isn't supported, leaving 100vh
  document.body.appendChild(probe);
  stableVH = probe.offsetHeight || window.innerHeight;
  probe.remove();
  return stableVH;
}

// This visit's choice between the 3D lab and the stills, kept for the session: 'slow' (a phone that
// couldn't keep up; later pages start on the stills) or '3d' (the visitor asked for 3D; never switch
// on its own again). ?3d in the address forces 3D and turns the check off.
const STILLS_KEY = 'jc-stills';
const readStills = () => {
  try {
    if (new URLSearchParams(window.location.search).has('3d')) return '3d';
    return sessionStorage.getItem(STILLS_KEY);
  } catch {
    return null;
  }
};
// Android Chrome reports Data Saver and slow connections (Safari reports neither, so iPhones are
// unaffected; desktops are left alone). On those, start on the stills and let the visitor ask for the 3D download.
const saveData = () => {
  const c = navigator.connection;
  return !!c && window.matchMedia('(pointer: coarse)').matches && (c.saveData === true || ['slow-2g', '2g', '3g'].includes(c.effectiveType));
};
const writeStills = (v) => {
  try {
    sessionStorage.setItem(STILLS_KEY, v);
  } catch {
    /* private mode or storage off: the choice lasts this page only */
  }
};

const SUPERSCRIPT = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
const sup = (n) => String(n).split('').map((c) => SUPERSCRIPT[c] ?? c).join('');

function readoutFor(t) {
  const beat = beats[Math.round(clamp(t, 0, beats.length - 1))];
  if (t >= 5.9) return beat.step === 'system' ? 'the system' : 'outside';
  // the data beat, then the pull-back to the lab: track the real depth on the way out (10⁻⁹ … 10¹ m)
  if (t > 4.5 && t <= 5.1) return 'data';
  const p = Math.round(depthToPower(cameraAt(t).d));
  return `10${sup(p)} m`;
}

// Beat sections: transition while a section's top travels from 95% to 20% of the viewport,
// then hold (camera at rest, panel pinned) for the rest of the section.
// The shade behind the panel column (.stage::after): full on bright beats, lighter elsewhere.
const SCRIM_BASE = 0.5;

const ENTER = 0.95;
const SETTLE = 0.2;
// Seconds a swipe's glide takes to carry a whole transition into the next beat (App → scroll rules).
const GLIDE_S = 1.2;

// Panel i fades in over t ∈ [i − 0.55, i − 0.3] and out over [i + 0.3, i + 0.5], so it is gone
// before panel i + 1 is past ~0.1 opacity. The first panel starts shown; the last never leaves.
function panelFade(t, i, n) {
  const fin = i === 0 ? 1 : smooth((t - (i - 0.55)) / 0.25);
  const fout = i < n - 1 ? 1 - smooth((t - (i + 0.3)) / 0.2) : 1;
  return { fin, fout };
}

// The pages that open from John's pinboard. Each slide names the pinboard item the camera flies to
// (Desk.jsx → PIN_TARGETS). The press clippings open Publications and Press; the Czech map and the
// DAMS card open Presentations (nothing on that page links out).
const PIN_PAGES = {
  press: {
    title: 'Publications and Press',
    label: 'Press write-ups',
    items: press.map((p, i) => ({ key: p.href, target: `clip-${i}`, image: p.image, eyebrow: p.source, title: p.title, link: p.href, body: p.abstract })),
  },
  talks: {
    title: 'Presentations',
    label: 'Talks',
    items: presentations.map((t) => ({ key: t.title, target: t.target, image: t.image, eyebrow: t.date, title: t.title, meta: t.location, body: t.summary, note: t.credit })),
  },
  // the three diplomas on the wall by the desk
  edu: {
    title: 'Education',
    label: 'Degrees',
    items: education.map((e, i) => ({ key: e.degree, target: `dip-${i}`, eyebrow: e.school, title: e.degree, meta: e.meta, metaLabel: 'Honors', body: e.summary })),
  },
};
const PIN_HOTSPOTS = [
  ...press.map((p, i) => ({ target: `clip-${i}`, page: 'press', index: i, label: `Press clipping: ${p.title}. Open Publications and Press`, tip: `Read · ${p.source.split(',')[0]}` })),
  ...education.map((e, i) => ({ target: `dip-${i}`, page: 'edu', index: i, label: `Diploma: ${e.degree}, ${e.school}. Open Education`, tip: `Diploma · ${e.degree}` })),
  ...presentations.flatMap((t, i) =>
    t.clickable ? [{ target: t.target, page: 'talks', index: i, label: `${t.title}, ${t.date}. Open Presentations`, tip: `Talk · ${t.title.split(' ')[0]}` }] : []
  ),
];

// Phones: the desk is the menu, so one item in each group carries a short visible label (there's no
// hover to show the tips). Keys are PIN_TARGETS names.
const DESK_LEADS = { resume: deskNav.resume, 'clip-1': deskNav.press, datathon: deskNav.talks, 'dip-0': deskNav.edu, monitor: deskNav.game, hood: recipesCopy.hotspotTip };
const Lead = ({ k, on }) => (on && DESK_LEADS[k] ? <span className="press-hotspot__lead label" aria-hidden="true">{DESK_LEADS[k]}</span> : null);

export default function App() {
  const reduced = useMedia('(prefers-reduced-motion: reduce)');
  const landscape = useMedia(PHONE_LANDSCAPE);
  // mobile: the docked bottom-sheet layout (phones held upright); phone: either orientation, for
  // the lite scene and compact panels, so turning the phone doesn't rebuild the scene
  const mobile = useMedia('(max-width: 767px)') && !landscape;
  const phone = mobile || landscape;
  const webgl = useMemo(hasWebGL, []);
  // the stills instead of the scene for the rest of the visit: the GPU lost the scene and couldn't get it
  // back (gpu), or a phone couldn't keep up (auto-stills)
  // ...or (data-saver) the connection asked us to go easy, until the visitor asks for the 3D
  const [startReason] = useState(() => {
    const s = readStills();
    if (s === '3d') return null;
    if (s === 'slow' && window.matchMedia('(pointer: coarse)').matches) return 'slow';
    return saveData() ? 'saver' : null;
  });
  const [forceStill, setForceStill] = useState(startReason !== null);
  // why the stills are showing, for the note with "Try 3D": 'slow' | 'lost' | 'saver' | null
  const [stillsReason, setStillsReason] = useState(startReason);
  const immersive = webgl && !reduced && !forceStill;

  // how this visit starts out (analytics.js): 3D or stills, phone or desktop, and why stills
  useEffect(() => {
    track(`mode/${immersive ? '3d' : 'stills'}-${phone ? 'phone' : 'desktop'}`, `Shown as ${immersive ? '3D' : 'stills'} on ${phone ? 'a phone' : 'desktop'}`);
    if (!immersive) track(`stills/${startReason || (!webgl ? 'no-webgl' : 'reduced-motion')}`, 'Started on stills');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const [resumeOpen, setResumeOpen] = useState(false);
  // A pinboard page (PIN_PAGES): null when closed, else { page, start } (the slide it opened on)
  const [pinPage, setPinPage] = useState(null);
  // Signal to Noise, the game on John's desk monitor
  const [gameOpen, setGameOpen] = useState(false);
  // Family recipes, at the burner in the fume hood
  const [recipesOpen, setRecipesOpen] = useState(false);
  // the camera is at the hood or on its way there or back: hold the scroll still, or the lab would
  // move under the flight (unlike the desk, there is more page below)
  const [hoodMove, setHoodMove] = useState(false);
  // what opened the current page (a button, hotspot or link): focus goes back to it on close, so
  // keyboard and VoiceOver users carry on where they were. Kept when one page hands over to another.
  const pageOpener = useRef(null);
  const noteOpener = () => {
    if (!pageOpener.current) pageOpener.current = document.activeElement;
  };
  // returns a function that puts focus back once the scene behind is usable again
  const takeOpener = () => {
    const opener = pageOpener.current;
    pageOpener.current = null;
    return () => setTimeout(() => opener?.isConnected && opener.focus({ preventScroll: true }), 60);
  };
  const pageOpen = resumeOpen || pinPage !== null || gameOpen || recipesOpen;
  // The résumé and the game cover the scene and nothing moves behind them, so once the camera dive has
  // landed the stage only redraws on demand (a resize). Saves the phone's battery and heat. The
  // pinboard pages keep rendering: the camera glides along the board as the carousel turns. So do the
  // recipes: the flame burns beside the menu.
  const [covered, setCovered] = useState(false);
  useEffect(() => {
    if (!resumeOpen && !gameOpen) return setCovered(false);
    const id = setTimeout(() => setCovered(true), 700);
    return () => clearTimeout(id);
  }, [resumeOpen, gameOpen]);
  const pinEls = useRef({});
  // the desk prop whose tooltip a tap has opened (touch screens; hover and focus need no state)
  const [openTip, setOpenTip] = useState(null);
  const [diving, setDiving] = useState(false);
  const diveRaf = useRef(0);
  const diveTimer = useRef(0);
  const [activeStep, setActiveStep] = useState('lab');
  const [readout, setReadout] = useState('10¹ m');
  const [ready, setReady] = useState(false);
  const sectionEls = useRef([]);
  const panelEls = useRef([]);
  const labelEls = useRef({});
  const tagEls = useRef({});
  const lenisRef = useRef(null);

  // Switch the visit to the stills, keeping the visitor on the beat they were on (the static page lays
  // out differently, so the same scroll offset would be somewhere else).
  const keepBeat = useRef(null);
  const beatNow = () => {
    if (immersive) return Math.round(clamp(scrollState.tScroll, 0, beats.length - 1));
    // the static page: the last section whose top has passed the upper third of the screen
    let i = 0;
    sectionEls.current.forEach((el, k) => el && el.getBoundingClientRect().top < window.innerHeight / 3 && (i = k));
    return i;
  };
  const toStills = useCallback(
    (reason) => {
      keepBeat.current = beatNow();
      track(`stills/${reason}`, `Switched to stills: ${reason}`);
      setStillsReason(reason);
      setForceStill(true);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [immersive]
  );
  const onSlow = useCallback(() => {
    writeStills('slow');
    toStills('slow');
  }, [toStills]);
  const try3d = useCallback(() => {
    track('stills/try-3d', 'Tapped Try 3D');
    writeStills('3d');
    keepBeat.current = beatNow();
    setStillsReason(null);
    setForceStill(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [immersive]);
  useLayoutEffect(() => {
    const i = keepBeat.current;
    if (i === null) return;
    keepBeat.current = null;
    const el = sectionEls.current[i];
    if (!el) return;
    const top = window.scrollY + el.getBoundingClientRect().top;
    window.scrollTo(0, i === 0 ? 0 : immersive ? top - viewportH() * SETTLE + 2 : top - 72);
  }, [immersive]);

  // The GPU dropped the WebGL context (iOS does this under memory pressure, or after a while in the
  // background). If it comes back, rebuild the scene on a fresh canvas; if it doesn't within a few
  // seconds, or it happens twice, finish the visit on the stills.
  const [stageKey, setStageKey] = useState(0);
  const losses = useRef({ n: 0, timer: 0 });
  const onContextLost = useCallback(() => {
    const l = losses.current;
    l.n++;
    clearTimeout(l.timer);
    l.timer = setTimeout(() => toStills('lost'), 3000);
  }, [toStills]);
  const onContextRestored = useCallback(() => {
    const l = losses.current;
    clearTimeout(l.timer);
    if (l.n >= 2) toStills('lost');
    else setStageKey((k) => k + 1);
  }, [toStills]);
  useEffect(() => () => clearTimeout(losses.current.timer), []);

  // Smooth scrolling (Lenis) for the 3D run: wheel notches become one eased glide, so the camera,
  // which follows scroll position, moves continuously instead of in steps. Touch keeps native
  // scrolling (already smooth); reduced motion and the static page get none.
  useEffect(() => {
    if (!immersive || reduced) return;
    // lerp 0.12 / ×1.15: trackpads already add momentum, so a slower lerp stacked a second glide on top
    // and felt laggy; a mouse notch now covers a bit more ground.
    const lenis = new Lenis({ lerp: 0.12, wheelMultiplier: 1.15, autoRaf: true });
    lenisRef.current = lenis;
    return () => {
      lenis.destroy();
      lenisRef.current = null;
    };
  }, [immersive, reduced]);
  useEffect(() => {
    const l = lenisRef.current;
    if (!l) return;
    if (pageOpen || hoodMove) l.stop();
    else l.start();
  }, [pageOpen, hoodMove]);

  // Scroll rules, after GSAP ScrollTrigger's snap and CSS scroll-snap-stop: always:
  // 1. Directional snap: if scrolling stops mid-transition, finish it the way the visitor was going (never
  //    pull back against them), after 160 ms of quiet with no finger or mouse button down. Only a nudge
  //    of under ~80 px settles back to the beat it left, so the camera always comes to rest on a beat.
  // 2. Arriving at a beat is an eased glide whose length scales with the distance left: a whole
  //    transition takes GLIDE_S, so the zoom is watchable; a short correction is quick.
  // 3. One beat per swipe: once a swipe has carried ~80 px into a transition, the whole transition plays
  //    as one glide (rule 2) to the next beat and the rest of that swipe, momentum included, is dropped.
  //    A new swipe goes on. So the swipe decides where to go and the glide sets the pace.
  // Any new wheel, key or touch input still interrupts a snap.
  const snapBlocked = useRef(false);
  snapBlocked.current = pageOpen || diving;
  useEffect(() => {
    const lenis = lenisRef.current;
    if (!lenis) return;
    let timer = 0;
    let dir = 1;
    // a deadline, not a flag: another scrollTo (a topbar jump) can replace the snap without completing it
    let snapUntil = 0;
    const snapping = () => performance.now() < snapUntil;
    let mouseDown = false;

    const restRange = (i) => {
      const secs = sectionEls.current;
      const vh = viewportH();
      const y = window.scrollY;
      const start = i === 0 ? 0 : y + secs[i].getBoundingClientRect().top - vh * SETTLE;
      const end = i < secs.length - 1 ? y + secs[i + 1].getBoundingClientRect().top - vh * ENTER : lenis.limit;
      return [start + 2, Math.max(start + 2, end - 2)];
    };
    // Glide to y from wherever the page is now (sine ease-out: picks up the visitor's motion without a
    // lurch and settles gently). Returns the duration in seconds.
    const glideTo = (y, onComplete) => {
      const dist = Math.abs(y - lenis.animatedScroll);
      const duration = clamp((dist / (viewportH() * (ENTER - SETTLE))) * GLIDE_S, 0.35, GLIDE_S);
      lenis.scrollTo(y, { duration, easing: (x) => Math.sin((x * Math.PI) / 2), onComplete });
      return duration;
    };
    const check = () => {
      timer = 0;
      if (snapBlocked.current || snapping() || mouseDown || lenis.isTouching || lenis.isStopped) return;
      if (lenis.isScrolling === 'smooth' && Math.abs(lenis.velocity) >= 0.05) return;
      const t = scrollState.tScroll;
      const i = Math.floor(t);
      const frac = t - i;
      if (frac < 0.002 || frac > 0.998) return;
      // past a small nudge (~80 px) the transition commits the way the visitor was going; a nudge settles back
      const nudge = dir > 0 ? frac < 0.05 : frac > 0.95;
      const to = nudge ? Math.round(t) : dir > 0 ? i + 1 : i;
      const [a, b] = restRange(clamp(to, 0, beats.length - 1));
      const y = clamp(window.scrollY, a, b);
      const duration = glideTo(y, () => (snapUntil = 0));
      snapUntil = performance.now() + duration * 1000 + 100;
    };

    // One beat per swipe. Browsers don't say which wheel events are trackpad momentum, so this uses the
    // usual heuristic (as in lethargy): a gesture is a run of same-direction wheel events with no gap over
    // 200 ms. Once committed, its events are dropped until it looks like new input: speeding up again
    // after fading (a fresh swipe), or eight near-equal mouse-wheel-sized steps in a row (a wheel still spinning).
    let g = null; // { sign, at, line, caught, last, lastAbs, peak, min, steady }
    const NUDGE = 80; // px into a transition before a swipe commits (matches the snap's nudge, rule 1)
    const gesture = (sign, abs, now) => {
      const from = lenis.targetScroll;
      const r = beats.map((_, k) => restRange(k));
      let at = null;
      let edge = from;
      if (sign > 0) {
        const k = r.findIndex(([a]) => a > from + 4);
        if (k >= 0) [at, edge] = [r[k][0], k > 0 ? Math.max(from, r[k - 1][1]) : from];
      } else {
        const k = r.findLastIndex(([, b]) => b < from - 4);
        if (k >= 0) [at, edge] = [r[k][1], k < r.length - 1 ? Math.min(from, r[k + 1][0]) : from];
      }
      return { sign, at, line: edge + sign * NUDGE, caught: false, last: now, lastAbs: abs, peak: abs, min: abs, steady: 0 };
    };
    lenis.options.virtualScroll = ({ deltaY, event }) => {
      if (!event.type.includes('wheel') || event.ctrlKey || !deltaY || snapBlocked.current) return true;
      const now = performance.now();
      const sign = Math.sign(deltaY);
      const abs = Math.abs(deltaY);
      if (!g || now - g.last > 200 || sign !== g.sign) g = gesture(sign, abs, now);
      else if (g.caught) {
        g.peak = Math.max(g.peak, abs);
        g.min = Math.min(g.min, abs);
        const reaccel = g.min < g.peak * 0.6 && abs > g.min * 1.8 + 8;
        g.steady = abs >= 40 && Math.abs(abs - g.lastAbs) <= Math.max(2, g.lastAbs * 0.15) ? g.steady + 1 : 0;
        if (reaccel || g.steady >= 8) g = gesture(sign, abs, now);
      }
      g.last = now;
      g.lastAbs = abs;
      if (!g.caught && g.at !== null && (lenis.targetScroll + deltaY - g.line) * sign >= 0) {
        g.caught = true;
        g.peak = g.min = abs;
        glideTo(g.at);
      }
      if (!g.caught) return true;
      if (event.cancelable) event.preventDefault();
      return false;
    };
    const onScroll = () => {
      if (lenis.direction) dir = lenis.direction;
      clearTimeout(timer);
      timer = setTimeout(check, 160);
    };
    // new input wins: drop the snap where it is (before Lenis sees the wheel, so it doesn't add to the
    // snap's target)
    const cancel = () => {
      if (!snapping()) return;
      snapUntil = 0;
      lenis.reset();
    };
    const onDown = (e) => {
      if (e.pointerType === 'mouse') mouseDown = true;
      cancel();
    };
    const onUp = () => {
      mouseDown = false;
      onScroll();
    };
    const offScroll = lenis.on('scroll', onScroll);
    window.addEventListener('wheel', cancel, { capture: true, passive: true });
    window.addEventListener('touchstart', cancel, { capture: true, passive: true });
    window.addEventListener('keydown', cancel, { capture: true });
    window.addEventListener('pointerdown', onDown, { capture: true });
    window.addEventListener('pointerup', onUp);
    window.addEventListener('touchend', onScroll, { passive: true });
    return () => {
      clearTimeout(timer);
      offScroll();
      lenis.options.virtualScroll = undefined;
      window.removeEventListener('wheel', cancel, { capture: true });
      window.removeEventListener('touchstart', cancel, { capture: true });
      window.removeEventListener('keydown', cancel, { capture: true });
      window.removeEventListener('pointerdown', onDown, { capture: true });
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('touchend', onScroll);
    };
  }, [immersive, reduced]);

  useEffect(() => {
    scrollState.layout = mobile ? 'mobile' : 'desktop';
  }, [mobile]);

  // Open a page from its link (#resume, #press, …). The entry is first rewritten to the plain address,
  // so the history sync below pushes the page on top of it and Back closes the page into the run.
  useEffect(() => {
    const page = HASH_PAGE[window.location.hash];
    if (!page) return;
    // a reload with the page open: this is already our entry, so leave history as it is
    if (history.state?.page !== page) history.replaceState(null, '', window.location.pathname + window.location.search);
    if (page === 'resume') setResumeOpen(true);
    else if (page === 'game') setGameOpen(true);
    else if (page === 'recipes') setRecipesOpen(true);
    else setPinPage({ page, start: 0 });
  }, []);

  // Scroll → continuous beat position. Native scrolling only: we read positions, never steer.
  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const vh = viewportH();
      const secs = sectionEls.current;
      let t = 0;
      const tops = secs.map((el) => (el ? el.getBoundingClientRect().top : 0));
      for (let i = 1; i < secs.length; i++) {
        t += smooth((vh * ENTER - tops[i]) / (vh * (ENTER - SETTLE)));
      }
      // the raw position; the stage springs its own scene time toward it (Stage → SceneClock)
      scrollState.tScroll = t;
      const tagWrap = document.querySelector('.status-tags');
      if (tagWrap) tagWrap.style.setProperty('--tags-o', (1 - smooth(t / 0.3)).toFixed(3));
      // panel visibility from the beat position, so only one panel is ever on screen
      let scrim = 0;
      panelEls.current.forEach((p, i) => {
        if (!p) return;
        const { fin, fout } = panelFade(t, i, secs.length);
        const o = fin * fout;
        p.style.setProperty('--o', o.toFixed(3));
        // rise 12px into place on entry, lift 12px away on exit
        p.style.setProperty('--y', `${((1 - fin) * 12 - (1 - fout) * 12).toFixed(1)}px`);
        // the panel's parts stagger in from --reveal (app.css); its readout counts up once per visit
        p.style.setProperty('--reveal', fin.toFixed(3));
        if (o > 0.9 && !p.dataset.counted) {
          p.dataset.counted = '';
          runCountUp(p);
        }
        p.style.pointerEvents = o < 0.05 ? 'none' : '';
        scrim += o * (beats[i].bright ? 1 : SCRIM_BASE);
      });
      const stage = document.querySelector('.stage');
      if (stage) stage.style.setProperty('--scrim', Math.min(1, scrim).toFixed(3));
      const idx = Math.round(clamp(t, 0, beats.length - 1));
      setActiveStep(beats[idx].step);
      track(`beat/${beats[idx].id}`, `Reached: ${beats[idx].kicker}`);
      setReadout(readoutFor(t));
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      cancelAnimationFrame(raf);
    };
  }, [immersive]);

  // Turning a phone or tablet re-lays the page out in new vh units, so the same scroll offset would
  // land on another beat, and Safari has no scroll anchoring to correct it. Keep the visitor on the
  // beat they were on. Height-only changes (Safari's address bar) are left alone. Touch screens only:
  // a desktop window being resized behaves as before.
  useEffect(() => {
    if (!immersive || !window.matchMedia('(pointer: coarse)').matches) return;
    let w = window.innerWidth;
    let keep = null;
    let raf = 0;
    const onResize = () => {
      if (window.innerWidth === w) return;
      w = window.innerWidth;
      // read before the scroll effect's next frame recomputes t from the new layout
      if (keep === null) keep = Math.round(clamp(scrollState.tScroll, 0, beats.length - 1));
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() =>
        (raf = requestAnimationFrame(() => {
          const i = keep;
          keep = null;
          const el = sectionEls.current[i];
          if (!el) return;
          const y = i === 0 ? 0 : window.scrollY + el.getBoundingClientRect().top - viewportH() * SETTLE + 2;
          const lenis = lenisRef.current;
          if (lenis) {
            lenis.resize(); // its scroll limit updates late; the page may just have grown
            lenis.scrollTo(y, { immediate: true, force: true });
          } else window.scrollTo(0, y);
        }))
      );
    };
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      cancelAnimationFrame(raf);
    };
  }, [immersive]);

  // Back to this page from another site (iOS and Chrome keep it whole in the back-forward cache): the
  // window may have changed size or the toolbar state while it was away, so measure again and redraw
  // the camera where the page actually is. (A lost WebGL context there is handled by onContextLost.)
  useEffect(() => {
    const onShow = (e) => {
      if (!e.persisted) return;
      stableVH = 0;
      lenisRef.current?.resize();
      window.dispatchEvent(new Event('scroll'));
    };
    window.addEventListener('pageshow', onShow);
    return () => window.removeEventListener('pageshow', onShow);
  }, []);

  // Pointer parallax (desktop only; nothing depends on it).
  useEffect(() => {
    if (!immersive || phone) return;
    const on = (e) => {
      scrollState.pointerX = (e.clientX / window.innerWidth) * 2 - 1;
      scrollState.pointerY = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener('pointermove', on, { passive: true });
    return () => window.removeEventListener('pointermove', on);
  }, [immersive, phone]);

  // "View résumé" from the contact beat: the camera dives onto the printed résumé on John's desk
  // (Stage → CameraRig reads scrollState.dive), and the résumé page fades in as it lands.
  // Anywhere else, and with reduced motion or no WebGL, the page simply opens.
  const animateDive = useCallback((to, ms, done, key = 'dive') => {
    cancelAnimationFrame(diveRaf.current);
    const from = scrollState[key];
    const t0 = performance.now();
    const step = (now) => {
      const k = Math.min(1, (now - t0) / ms);
      const e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      scrollState[key] = from + (to - from) * e;
      if (k < 1) diveRaf.current = requestAnimationFrame(step);
      else done?.();
    };
    diveRaf.current = requestAnimationFrame(step);
  }, []);
  const openResume = useCallback(() => {
    clearTimeout(diveTimer.current);
    noteOpener();
    // from another page: drop it and go straight to the résumé
    if (scrollState.press > 0 || scrollState.hood > 0 || pinPage !== null || gameOpen || recipesOpen) {
      cancelAnimationFrame(diveRaf.current);
      scrollState.press = 0;
      setPinPage(null);
      setGameOpen(false);
      scrollState.hood = 0;
      setRecipesOpen(false);
      setHoodMove(false);
      setDiving(false);
      return setResumeOpen(true);
    }
    if (immersive && scrollState.tScroll > 7.5) {
      setDiving(true);
      animateDive(1, 1600);
      diveTimer.current = setTimeout(() => setResumeOpen(true), 1250);
    } else {
      setResumeOpen(true);
    }
  }, [immersive, animateDive, pinPage, gameOpen, recipesOpen]);
  const closeResume = useCallback(
    (instant) => {
      clearTimeout(diveTimer.current);
      setResumeOpen(false);
      const refocus = takeOpener();
      if (instant !== true && scrollState.dive <= 0) refocus();
      if (scrollState.dive <= 0) return setDiving(false);
      if (instant === true) {
        cancelAnimationFrame(diveRaf.current);
        scrollState.dive = 0;
        return setDiving(false);
      }
      animateDive(0, 1300, () => (setDiving(false), refocus()));
    },
    [animateDive]
  );

  // An item on the pinboard (a press clipping, the Czech map, the DAMS card): the camera comes
  // square onto it and its page fades in as it lands, opened on that slide. Elsewhere (reduced
  // motion, no WebGL, #press, #talks, the footer) the page simply opens.
  const openPin = useCallback(
    (page, i) => {
      clearTimeout(diveTimer.current);
      noteOpener();
      scrollState.pinTarget = PIN_PAGES[page].items[i].target;
      if (immersive && scrollState.tScroll > 7.5 && scrollState.dive === 0) {
        setDiving(true);
        animateDive(1, 1500, null, 'press');
        diveTimer.current = setTimeout(() => setPinPage({ page, start: i }), 1050);
      } else {
        setPinPage({ page, start: i });
      }
    },
    [immersive, animateDive]
  );
  const closePin = useCallback(
    (instant) => {
      clearTimeout(diveTimer.current);
      setPinPage(null);
      const refocus = takeOpener();
      if (instant !== true && scrollState.press <= 0) refocus();
      if (scrollState.press <= 0) return setDiving(false);
      if (instant === true) {
        cancelAnimationFrame(diveRaf.current);
        scrollState.press = 0;
        return setDiving(false);
      }
      animateDive(0, 1300, () => (setDiving(false), refocus()), 'press');
    },
    [animateDive]
  );
  // The desk monitor: the camera comes square onto the screen (the pinboard dive, aimed at
  // PIN_TARGETS.monitor) and Signal to Noise fades in as it lands. With reduced motion, no WebGL,
  // on phones, from the footer link or #signal-to-noise, the page simply opens.
  const openGame = useCallback(() => {
    clearTimeout(diveTimer.current);
    noteOpener();
    if (immersive && !phone && scrollState.tScroll > 7.5 && scrollState.dive === 0 && scrollState.press === 0) {
      scrollState.pinTarget = 'monitor';
      setDiving(true);
      animateDive(1, 1500, null, 'press');
      diveTimer.current = setTimeout(() => setGameOpen(true), 1050);
    } else {
      setGameOpen(true);
    }
  }, [immersive, phone, animateDive]);
  const closeGame = useCallback(
    (instant) => {
      clearTimeout(diveTimer.current);
      setGameOpen(false);
      // focus goes back to what opened the game (the monitor hotspot, or the link) once it is usable again
      const refocus = takeOpener();
      if (scrollState.press <= 0) {
        setDiving(false);
        if (instant !== true) refocus();
        return;
      }
      if (instant === true) {
        cancelAnimationFrame(diveRaf.current);
        scrollState.press = 0;
        return setDiving(false);
      }
      animateDive(0, 1300, () => (setDiving(false), refocus()), 'press');
    },
    [animateDive]
  );

  // The fume hood in the opening view: the camera flies in to the burner and the recipes open beside it
  // as it lands (Stage → CameraRig, scrollState.hood). Phones fly too. From anywhere else (the footer,
  // #recipes), and with reduced motion or no WebGL, the menu simply opens.
  const openRecipes = useCallback(() => {
    clearTimeout(diveTimer.current);
    noteOpener();
    if (immersive && scrollState.tScroll < 0.06 && scrollState.dive === 0 && scrollState.press === 0) {
      setHoodMove(true);
      setDiving(true);
      animateDive(1, 1500, null, 'hood');
      diveTimer.current = setTimeout(() => setRecipesOpen(true), 1050);
    } else {
      setRecipesOpen(true);
    }
  }, [immersive, animateDive]);
  const closeRecipes = useCallback(
    (instant) => {
      clearTimeout(diveTimer.current);
      setRecipesOpen(false);
      const refocus = takeOpener();
      const landed = () => (setDiving(false), setHoodMove(false));
      if (scrollState.hood <= 0) {
        landed();
        if (instant !== true) refocus();
        return;
      }
      if (instant === true) {
        cancelAnimationFrame(diveRaf.current);
        scrollState.hood = 0;
        return landed();
      }
      animateDive(0, 1300, () => (landed(), refocus()), 'hood');
    },
    [animateDive]
  );

  // the carousel turned: the camera glides along the board to that slide's item
  const onPinTarget = useCallback((target) => {
    scrollState.pinTarget = target;
  }, []);

  // History: the open page has its own entry. Opening pushes one (switching straight from one page to
  // another replaces it); closing from the page or the site pops it, so no dead entry is left for Back.
  // Back itself (popstate) closes the page the same way its close button does. Pinboard slides don't
  // add entries: Back closes the page, not one slide.
  const openPage = resumeOpen ? 'resume' : pinPage ? pinPage.page : gameOpen ? 'game' : recipesOpen ? 'recipes' : null;
  useEffect(() => {
    const ours = history.state?.page;
    if (openPage) {
      track(`page/${openPage}`, `Opened: ${openPage}`);
      if (ours === openPage) return;
      if (ours) history.replaceState({ page: openPage }, '', PAGE_HASH[openPage]);
      else history.pushState({ page: openPage }, '', PAGE_HASH[openPage]);
    } else if (ours) {
      history.back();
    }
  }, [openPage]);
  const closers = useRef({});
  // a scroll waiting for our page entry to be popped (jumpToBeat from an open page): going back restores
  // the old scroll position, which would cancel a scroll started before it
  const afterPop = useRef(null);
  closers.current = { closeResume, closePin, closeGame, closeRecipes, resumeOpen, pinOpen: pinPage !== null, gameOpen, recipesOpen };
  useEffect(() => {
    const onPop = (e) => {
      const page = e.state?.page;
      const c = closers.current;
      const run = afterPop.current;
      afterPop.current = null;
      if (run) requestAnimationFrame(run);
      if (!page) {
        // back to the entry below ours: close the open page, camera and all
        if (c.resumeOpen) c.closeResume();
        if (c.pinOpen) c.closePin();
        if (c.gameOpen) c.closeGame();
        if (c.recipesOpen) c.closeRecipes();
        return;
      }
      // Forward onto a page entry: open it directly, without the camera dive
      if (page === 'resume') setResumeOpen(true);
      else if (page === 'game') setGameOpen(true);
      else if (page === 'recipes') setRecipesOpen(true);
      else setPinPage({ page, start: 0 });
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const jumpToBeat = useCallback(
    (beatId) => {
      closeResume(true);
      closePin(true);
      closeGame(true);
      closeRecipes(true);
      const i = beats.findIndex((b) => b.id === beatId);
      const el = sectionEls.current[i];
      if (!el) return;
      const go = () => {
        const top = window.scrollY + el.getBoundingClientRect().top;
        const y = i === 0 ? 0 : immersive ? top - viewportH() * SETTLE + 2 : top - 72;
        if (lenisRef.current) lenisRef.current.scrollTo(y, { duration: 1.8, force: true });
        else window.scrollTo({ top: y, behavior: reduced ? 'auto' : 'smooth' });
      };
      // a page was open: its history entry is about to be popped, so scroll once that has landed
      if (history.state?.page) afterPop.current = go;
      else go();
      // move focus to the beat's heading for keyboard and screen-reader users
      const h = el.querySelector('h2, h1');
      if (h) {
        h.setAttribute('tabindex', '-1');
        h.focus({ preventScroll: true });
      }
    },
    [immersive, reduced, closeResume, closePin, closeGame, closeRecipes]
  );
  const jumpTo = useCallback((stepId) => jumpToBeat(beats.find((b) => b.step === stepId).id), [jumpToBeat]);
  const markReady = useCallback(() => setReady(true), []);
  const [loadStep, setLoadStep] = useState('loading');
  const loadBar = useRef(null);
  useEffect(() => {
    const on = () => setLoadStep((p) => (p === 'loading' ? 'building' : p));
    window.addEventListener('stage:loaded', on);
    return () => window.removeEventListener('stage:loaded', on);
  }, []);
  // Warmup progress, 0 → 1: written straight to the bar so it doesn't re-render the page each frame
  const onWarmProgress = useCallback((k) => {
    setLoadStep('warming');
    if (loadBar.current) loadBar.current.style.setProperty('--k', k.toFixed(3));
  }, []);


  return (
    <div className={`app ${immersive ? 'is-immersive' : 'is-static'} ${mobile ? 'is-mobile' : ''}${phone ? ' is-phone' : ''}${landscape ? ' is-phone-landscape' : ''}${diving ? ' is-diving' : ''}${resumeOpen ? ' has-resume' : ''}${pinPage !== null ? ' has-press' : ''}${gameOpen ? ' has-game' : ''}${recipesOpen ? ' has-recipes' : ''}`} data-look={lookId} data-ui={look.ui || 'dark'}>
      <LookSwitcher />
      <a className="skip-link" href="#beat-lab">
        Skip to content
      </a>
      <header className="topbar">
        <h1 className="topbar__name">
          <a href="#top" onClick={(e) => (e.preventDefault(), jumpTo('lab'))}>
            {person.name}
          </a>
        </h1>
        <span className="topbar__spacer" />
        <button type="button" className="topbar__link" onClick={() => jumpToBeat('bench')}>
          Work
        </button>
        <button type="button" className="topbar__link" onClick={() => jumpToBeat('molecule')}>
          Research
        </button>
        <button type="button" className="topbar__link" onClick={() => jumpToBeat('contact')}>
          Contact
        </button>
        <button type="button" className="btn btn--primary topbar__resume" onClick={openResume}>
          Skip to résumé
        </button>
      </header>

      <ScaleBar activeStep={activeStep} readout={readout} onJump={jumpTo} />

      {immersive && (
        <div className="stage" aria-hidden="true">
          <Suspense fallback={null}>
            <StageReady key={stageKey} lite={phone} paused={covered} watchSlow={phone && ready && !pageOpen && !diving && readStills() !== '3d'} onSlow={onSlow} onContextLost={onContextLost} onContextRestored={onContextRestored} labelEls={labelEls} tagEls={tagEls} pressEls={pinEls} onReady={markReady} onProgress={onWarmProgress} />
          </Suspense>
          {/* first paint: the lab drawn as a still, framed like the opening shot, until the scene draws */}
          <div className={`loading-still${ready || loadStep === 'warming' ? ' is-done' : ''}`}>
            <Still step="lab" />
          </div>
          <div className={`loading${ready ? ' is-done' : ''}`} data-step={loadStep}>
            <span className="label">{LOAD_STEPS[loadStep]}</span>
            <span className="loading__bar" ref={loadBar}>
              <span />
            </span>
          </div>
          <div className="lims-labels">
            {Object.keys(tagAnchors).map((k) => (
              <span key={k} ref={(el) => (labelEls.current[k] = el)} className={`lims-label${k === 'rack' ? ' lims-label--gold' : ''}`}>
                {stations[k].label}
              </span>
            ))}
          </div>
          <div className="status-tags">
            {STATUS_TAGS.map((k) => (
              <span key={k} ref={(el) => (tagEls.current[k] = el)} className="status-tag" style={{ '--lift': '34px', '--c': STATUS_COLOR[stations[k].status] || '#9db0ab' }}>
                <span className="status-tag__box">
                  <i />
                  <b>{stations[k].label.replace(' · HRMS', '')}</b> · {stations[k].status}
                </span>
              </span>
            ))}
            <span className="status-tags__note label">Illustrative statuses</span>
          </div>
        </div>
      )}

      {immersive && <ScrollCue ready={ready} blocked={pageOpen || diving} mobile={mobile} onNext={jumpToBeat} />}

      {stillsReason && !immersive && webgl && !reduced && (
        <div className="stills-note" role="status">
          <p>{stillsNote[stillsReason]}</p>
          <button type="button" className="btn btn--ghost" onClick={try3d}>
            {stillsReason === 'saver' ? stillsNote.load3d : stillsNote.try3d}
          </button>
          <button type="button" className="btn btn--ghost" onClick={() => setStillsReason(null)}>
            {stillsNote.dismiss}
          </button>
        </div>
      )}

      <main id="top" className="beats" inert={pageOpen}>
        {beats.map((b, i) => (
          <section
            key={b.id}
            id={`beat-${b.id}`}
            ref={(el) => (sectionEls.current[i] = el)}
            className={`beat beat--${b.id}${b.transition ? ' beat--transition' : ''}${b.warm ? ' beat--warm' : ''}${b.bright ? ' beat--bright' : ''}`}
            aria-labelledby={`beat-${b.id}-h`}
          >
            {!immersive && (
              <div className="beat__still">
                <Still step={b.step} beat={b.id} />
              </div>
            )}
            <div className="beat__panel" ref={(el) => (panelEls.current[i] = el)}>
              <Panel beat={b} onOpenResume={openResume} onOpenGame={openGame} gameLink={!immersive || phone} compact={immersive && phone} animate={immersive} />
            </div>
          </section>
        ))}
      </main>

      {/* the fume hood in the opening view, and the clickable items on John's pinboard (press clippings, Czech map, DAMS card); the stage lays
          each button over its item */}
      {immersive && (
        <div className="press-hotspots" inert={pageOpen || diving || !ready}>
          <button ref={(el) => (pinEls.current.hood = el)} type="button" className="press-hotspot" onClick={openRecipes} aria-label={recipesCopy.hotspotLabel}>
            <span className="press-hotspot__tip label">{recipesCopy.hotspotTip}</span>
            <Lead k="hood" on={phone} />
          </button>
          {PIN_HOTSPOTS.map((h) => (
            <button key={h.target} ref={(el) => (pinEls.current[h.target] = el)} type="button" className="press-hotspot" onClick={() => openPin(h.page, h.index)} aria-label={h.label}>
              <span className="press-hotspot__tip label">{h.tip}</span>
              <Lead k={h.target} on={phone} />
            </button>
          ))}
          <button ref={(el) => (pinEls.current.monitor = el)} type="button" className="press-hotspot" onClick={openGame} aria-label={signalToNoise.hotspotLabel}>
            <span className="press-hotspot__tip label">{signalToNoise.hotspotTip}</span>
            <Lead k="monitor" on={phone} />
          </button>
          {/* phones: the printed résumé on the desk opens the résumé (the strip there has no button) */}
          {phone && (
            <button ref={(el) => (pinEls.current.resume = el)} type="button" className="press-hotspot" onClick={openResume} aria-label={deskNav.resumeLabel}>
              <Lead k="resume" on />
            </button>
          )}
          {deskTips.map((d) => (
            <button
              key={d.target}
              ref={(el) => (pinEls.current[d.target] = el)}
              type="button"
              className="press-hotspot press-hotspot--tip"
              data-open={openTip === d.target ? '1' : undefined}
              aria-expanded={openTip === d.target}
              aria-label={d.text}
              onClick={() => setOpenTip((o) => (o === d.target ? null : d.target))}
              onBlur={() => setOpenTip((o) => (o === d.target ? null : o))}
            >
              <span className="press-hotspot__tip label" aria-hidden="true">
                {d.text}
                {d.confirm && <Pending />}
              </span>
            </button>
          ))}
        </div>
      )}

      <footer className="footer" inert={pageOpen}>
        <p className="label">
          © 2026 {person.name} · built with React and three.js · <a href="#resume" onClick={(e) => (e.preventDefault(), openResume())}>Résumé view</a> · <a href="#press" onClick={(e) => (e.preventDefault(), openPin('press', 0))}>Publications and press</a> · <a href="#talks" onClick={(e) => (e.preventDefault(), openPin('talks', 0))}>Presentations</a> · <a href="#education" onClick={(e) => (e.preventDefault(), openPin('edu', 0))}>Education</a> · <a href="#signal-to-noise" onClick={(e) => (e.preventDefault(), openGame())}>{signalToNoise.link}</a> · <a href="#recipes" onClick={(e) => (e.preventDefault(), openRecipes())}>{recipesCopy.link}</a>
        </p>
        {analyticsOn && <p className="label footer__note">{analyticsNote}</p>}
      </footer>

      <ResumeView open={resumeOpen} onClose={closeResume} />
      <SignalToNoise open={gameOpen} onClose={closeGame} />
      <RecipesPage open={recipesOpen} onClose={closeRecipes} sheet={mobile} still={reduced} />
      <TimerVoice />
      {Object.entries(PIN_PAGES).map(([id, pg]) => (
        <PinboardPage key={id} id={id} title={pg.title} label={pg.label} items={pg.items} start={pinPage?.page === id ? pinPage.start : null} onClose={closePin} onTarget={onPinTarget} reduced={reduced} />
      ))}
    </div>
  );
}

// The loading screen stays up until the stage has compiled every shader (see Stage → Warmup), so the
// one-time compile stalls happen behind it rather than mid-zoom. Fallback after 5 s.
function StageReady({ onReady, onProgress, ...props }) {
  useEffect(() => {
    const id = setTimeout(onReady, 5000);
    return () => clearTimeout(id);
  }, [onReady]);
  return <Stage {...props} onWarm={onReady} onWarmProgress={onProgress} />;
}

export { scaleSteps };
