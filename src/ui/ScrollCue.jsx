import { useEffect, useRef, useState } from 'react';
import { beats, scrollCue } from '../content.js';
import { scrollState } from '../scene/store.js';

// The scroll cue: a large label at the foot of the screen (the hero headline's size, in the signal
// colour) with a moving track, shown once the scene has loaded ("Scroll for my work"), gone the moment the
// visitor scrolls. After that it comes back only when someone rests on a beat, and then it names the next
// stop, because a pinned panel and a still camera can look like the end of the page. At the last stop
// (the desk) there is nothing below, so it says "Click for detail" and points to the desk's hotspots.
// Clicking it moves on one beat (at the desk, it focuses the first hotspot). 3D run only: the static page scrolls like any document.

const INTRO_DELAY = 700; // ms after the loading screen clears
const IDLE_MS = 3200; // rest on a beat this long before the cue returns
const AT_REST = 0.04; // |t − beat| below this counts as resting on that beat
const QUIET = new Set(['bench', 'vial', 'ms', 'molecule', 'data', 'system', 'door']); // beats where the cue is one small line, clear of the subject

export default function ScrollCue({ ready, blocked, mobile, onNext }) {
  const [cue, setCue] = useState(null); // { kind: 'intro' | 'next', i } — kept through the fade-out
  const [shown, setShown] = useState(false);
  const el = useRef(null);
  const touch = useRef(typeof window !== 'undefined' && window.matchMedia('(hover: none) and (pointer: coarse)').matches);

  useEffect(() => {
    if (!ready || blocked) {
      setShown(false);
      return;
    }
    const start = performance.now();
    let raf = 0;
    let lastT = scrollState.tScroll;
    let still = start;
    let key = '';
    const tick = (now) => {
      raf = requestAnimationFrame(tick);
      const t = scrollState.tScroll;
      if (Math.abs(t - lastT) > 0.001) {
        lastT = t;
        still = now;
      }
      const i = Math.round(t);
      const resting = Math.abs(t - i) < AT_REST;
      const last = i >= beats.length - 1;
      let next = null;
      if (t < AT_REST) next = now - start > INTRO_DELAY ? { kind: 'intro', i: 0 } : null;
      else if (resting && now - still > IDLE_MS) next = { kind: last ? 'desk' : 'next', i };
      // at the desk, the footer can scroll up under the cue: step aside for it
      if (next?.kind === 'desk' && (document.querySelector('.footer')?.getBoundingClientRect().top ?? Infinity) < window.innerHeight) next = null;
      const k = next ? `${next.kind}${next.i}` : '';
      if (k !== key) {
        key = k;
        if (next) setCue(next);
        setShown(!!next);
      }
      // Phones: the panel docks at the foot of the screen, so the cue sits just above it.
      if (mobile && next && el.current) {
        const panel = document.querySelectorAll('.beat__panel')[i];
        const top = panel ? panel.getBoundingClientRect().top : window.innerHeight;
        // never closer to the foot than 12 px plus the home indicator (app.css → --safe-bottom)
        el.current.style.bottom = `max(calc(12px + var(--safe-bottom)), ${Math.round(window.innerHeight - top + 14)}px)`;
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [ready, blocked, mobile]);

  useEffect(() => {
    if (!mobile && el.current) el.current.style.bottom = '';
  }, [mobile]);

  const desk = cue?.kind === 'desk';
  const target = cue && !desk ? beats[cue.i + 1] : null;
  const intro = cue?.kind === 'intro';
  const quiet = !intro && !desk && !!cue && QUIET.has(beats[cue.i].id);
  const title = intro
    ? touch.current ? scrollCue.startTouch : scrollCue.start
    : desk ? (touch.current ? scrollCue.deskTouch : scrollCue.desk) : scrollCue.resume;
  const sub = intro ? scrollCue.range : target ? `${scrollCue.next} · ${target.kicker}` : '';

  return (
    <button
      ref={el}
      type="button"
      className={`scroll-cue${shown ? ' is-shown' : ''}${target?.warm || desk ? ' is-warm' : ''}${desk ? ' is-desk' : ''}${quiet ? ' is-quiet' : ''}`}
      inert={!shown}
      aria-hidden={!shown}
      aria-label={target ? `${title}. ${scrollCue.next}: ${target.kicker}` : title}
      onClick={() => (target ? onNext(target.id) : desk && document.querySelector('.press-hotspot[data-on="1"]')?.focus())}
    >
      <span className="scroll-cue__title">{title}</span>
      {sub && <span className="scroll-cue__sub">{sub}</span>}
      {!desk && (
        <span className="scroll-cue__track" aria-hidden="true">
          <span />
        </span>
      )}
    </button>
  );
}
