import { useSyncExternalStore } from 'react';

// Kitchen timers for the recipe steps. They live here, outside the recipe view, so switching recipe or
// closing the menu doesn't stop them (a page reload does). One entry per step that has been touched,
// keyed "recipe/step index":
//   set    the length shown when idle, and what Reset goes back to (seconds, or null: none entered yet)
//   total  the length of the current run (`set`, or the added minute)
//   mode   'idle' | 'run' | 'pause' | 'done'
//   end    when a running timer ends (Date.now() ms): time left is always worked out from this, never
//          by counting ticks, so it can't drift in a background tab
//   left   seconds left while paused
// The beeps are booked on the audio clock at Start: browsers slow a hidden tab's timers down to as little
// as once a minute, but not its audio.

const timers = new Map();
const listeners = new Set();
let snapshot = { timers: [], said: '' };
let said = '';
let ticker = 0;

const emit = () => {
  snapshot = { timers: [...timers.values()], said };
  listeners.forEach((f) => f());
};
const subscribe = (f) => {
  listeners.add(f);
  return () => listeners.delete(f);
};
export const useTimers = () => useSyncExternalStore(subscribe, () => snapshot);

export const timeLeft = (t) => (t.mode === 'run' ? Math.max(0, (t.end - Date.now()) / 1000) : t.mode === 'pause' ? t.left : 0);

// ---- sound: three short beeps
let ctx = null;
const BEEPS = [0, 0.35, 0.7];
function book(inSeconds) {
  if (!ctx) return null;
  const at = ctx.currentTime + inSeconds;
  const nodes = BEEPS.map((d) => {
    const o = ctx.createOscillator(), g = ctx.createGain(), t = at + d;
    o.frequency.value = 880;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.2, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
    o.connect(g).connect(ctx.destination);
    o.start(t);
    o.stop(t + 0.32);
    return o;
  });
  return { at, nodes };
}
const unbook = (t) => {
  t.sound?.nodes.forEach((o) => {
    try {
      o.stop();
      o.disconnect();
    } catch {
      // already finished
    }
  });
  t.sound = null;
};
// must run inside the click that starts a timer, or browsers keep the sound blocked
function wake() {
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    ctx.resume?.();
  } catch {
    ctx = null; // no sound: the timer still runs and says so on screen
  }
}

// ---- ticking, only while something runs
function tick() {
  const now = Date.now();
  let running = false;
  for (const t of timers.values()) {
    if (t.mode !== 'run') continue;
    if (t.end > now) {
      running = true;
      continue;
    }
    t.mode = 'done';
    said = t.doneText;
    // the audio clock stops while a laptop sleeps or a phone is locked: if its beeps are still to come, play them now
    if (ctx && t.sound && t.sound.at - ctx.currentTime > 0.5) {
      unbook(t);
      ctx.resume?.();
      t.sound = book(0.05);
    }
  }
  if (!running) {
    clearInterval(ticker);
    ticker = 0;
    // let the beeps finish, then let the audio hardware rest
    setTimeout(() => !ticker && ctx?.suspend?.(), 2500);
  }
  emit();
}
if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => ticker && !document.hidden && tick());

const entry = (key, seed) => {
  if (!timers.has(key)) timers.set(key, { key, mode: 'idle', left: 0, end: 0, total: 0, sound: null, ...seed });
  return timers.get(key);
};
function run(t, seconds) {
  wake();
  unbook(t);
  t.mode = 'run';
  t.end = Date.now() + seconds * 1000;
  t.sound = book(seconds);
  if (said === t.doneText) said = ''; // so the same words are announced again next time
  if (!ticker) ticker = setInterval(tick, 250);
  emit();
}

// `seed`: what a new entry starts from, { recipe, step, set, doneText }
export const timerActions = {
  set(key, seed, seconds) {
    entry(key, seed).set = seconds;
    emit();
  },
  start(key, seed) {
    const t = entry(key, seed);
    if (!t.set) return;
    t.total = t.set;
    run(t, t.set);
  },
  toggle(key) {
    const t = timers.get(key);
    if (t?.mode === 'pause') return run(t, t.left);
    if (t?.mode !== 'run') return;
    t.left = timeLeft(t);
    t.mode = 'pause';
    unbook(t);
    emit();
  },
  add(key, seconds) {
    const t = timers.get(key);
    t.total = seconds;
    run(t, seconds);
  },
  reset(key) {
    const t = timers.get(key);
    unbook(t);
    t.mode = 'idle';
    emit();
  },
};
