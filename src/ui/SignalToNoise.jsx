import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { signalToNoise as T } from '../content.js';
import { track } from '../analytics.js';
import { nationalities } from '../signal-to-noise/artworks.js';
import {
  BLUR, ATTEMPTS, matches, nationalityOk, pickGame, choicesFor, scoreField, scoreTimeline,
  rightSlot, shuffleNotSorted,
} from '../signal-to-noise/game.js';

// Signal to Noise: the art history game on John's desk monitor. It opens as a page under the top
// bar (a non-modal <dialog>, like ResumeView), arriving as the camera lands on the monitor.
// Round 1 (name it): five paintings, blurred, named by title, artist and nationality.
// Round 2 (order it): the same five, sharp, put in the order they were painted.

const BASE = import.meta.env.BASE_URL || '/';
const src = (a) => BASE + a.image;
// Each painting also has a WebP beside its JPEG at about 60% of the size (images area); browsers that
// can't show WebP fall back to the JPEG.
const webp = (a) => src(a).replace(/\.jpg$/, '.webp');
const Painting = ({ art, ...img }) => (
  <picture>
    <source srcSet={webp(art)} type="image/webp" />
    <img src={src(art)} {...img} />
  </picture>
);
const CHOICES_KEY = 'signal-to-noise.choices';
const BEST_KEY = 'signal-to-noise.best';
const FIELDS = ['title', 'artist', 'nationality'];

const store = {
  get(s, k) {
    try { return window[s].getItem(k); } catch { return null; }
  },
  set(s, k, v) {
    try { window[s].setItem(k, v); } catch { /* storage off: fine */ }
  },
};
const yearText = (a) => `${a.circa ? T.circa + ' ' : ''}${a.year}`;

export default function SignalToNoise({ open, onClose }) {
  const ref = useRef();
  const heading = useRef();
  const [choices, setChoices] = useState(() => store.get('sessionStorage', CHOICES_KEY) === '1');
  const [game, setGame] = useState(() => newGame([]));
  const [live, setLive] = useState('');

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) {
      d.show();
      d.scrollTop = 0;
      heading.current?.focus({ preventScroll: true });
    }
    if (!open && d.open) d.close();
  }, [open]);
  // Phones: the on-screen keyboard shrinks only the visible part of the screen, not this fixed page,
  // so an answer field low on the page could sit under it. While the keyboard is up, the page gets
  // that much room at its foot (--kb, app.css) and the focused field is brought above the keyboard.
  useEffect(() => {
    const vv = window.visualViewport;
    const d = ref.current;
    if (!open || !vv || !d) return;
    let timer = 0;
    const fit = () => {
      const covered = Math.max(0, Math.round(window.innerHeight - (vv.height + vv.offsetTop)));
      d.style.setProperty('--kb', `${covered}px`);
      const el = document.activeElement;
      if (!covered || !el || el.tagName !== 'INPUT' || !d.contains(el)) return;
      const r = el.getBoundingClientRect();
      const visibleBottom = vv.offsetTop + vv.height - 16;
      if (r.bottom > visibleBottom) d.scrollBy({ top: r.bottom - visibleBottom, behavior: 'smooth' });
    };
    // the keyboard animates in after focus; measure once it has settled as well
    const onFocus = () => {
      clearTimeout(timer);
      timer = setTimeout(fit, 350);
    };
    vv.addEventListener('resize', fit);
    d.addEventListener('focusin', onFocus);
    return () => {
      clearTimeout(timer);
      vv.removeEventListener('resize', fit);
      d.removeEventListener('focusin', onFocus);
      d.style.removeProperty('--kb');
    };
  }, [open]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const goChoices = useCallback(() => {
    setChoices(true);
    store.set('sessionStorage', CHOICES_KEY, '1');
  }, []);

  const { arts, idx, phase, pts, timeline } = game;
  const art = arts[idx];
  const score = pts.reduce((s, p) => s + (p?.total || 0), 0) + (timeline?.points || 0);

  // a new screen in the same dialog: scroll back to the top and put focus on the header
  const toTop = () => {
    if (ref.current) ref.current.scrollTop = 0;
    heading.current?.focus({ preventScroll: true });
  };
  const onPoints = useCallback((p) => setGame((g) => ({ ...g, pts: g.pts.map((x, i) => (i === g.idx ? p : x)) })), []);
  const onNext = () => {
    setGame((g) => (g.idx < g.arts.length - 1 ? { ...g, idx: g.idx + 1 } : { ...g, phase: 'order' }));
    toTop();
  };
  const onTimeline = useCallback((t) => setGame((g) => ({ ...g, timeline: t })), []);
  const onResults = () => {
    setGame((g) => ({ ...g, phase: 'done' }));
    toTop();
  };
  const playAgain = () => {
    setGame((g) => newGame(g.arts.map((a) => a.id)));
    setLive('');
    toTop();
  };

  // preload the next painting while this one is played
  useEffect(() => {
    const next = arts[idx + 1];
    if (next) new Image().src = webp(next); // every browser the site supports (iOS 16+) shows WebP
  }, [arts, idx]);

  return (
    <dialog ref={ref} className="stn" data-lenis-prevent aria-labelledby="stn-title">
      <div className="stn__sheet">
        <div className="stn__bar">
          <h2 id="stn-title" ref={heading} tabIndex={-1} className="stn__title">
            {T.name} <span aria-hidden="true">·</span> <span className="stn__mode">{T.headers[phase]}</span>
          </h2>
          <span className="stn__status">
            {choices && <span className="stn__tag">{T.easier}</span>}
            {phase === 'name' && <span className="stn__count">{T.painting(idx + 1, arts.length)}</span>}
            <span className="stn__score">
              <span className="sr-only">{T.score} </span>
              {score}
            </span>
            <button type="button" className="btn btn--ghost stn__close" onClick={() => onClose()}>
              {T.close}
            </button>
          </span>
        </div>

        {phase === 'name' && (
          <NameRound
            key={`${game.id}-${idx}`}
            art={art}
            first={idx === 0}
            last={idx === arts.length - 1}
            choices={choices}
            onChoices={goChoices}
            onPoints={onPoints}
            onNext={onNext}
            say={setLive}
          />
        )}
        {phase === 'order' && <OrderRound key={game.id} arts={arts} onTimeline={onTimeline} onResults={onResults} say={setLive} />}
        {phase === 'done' && <Results arts={arts} pts={pts} timeline={timeline} total={score} onAgain={playAgain} />}

        <p className="sr-only" aria-live="polite">
          {live}
        </p>
      </div>
    </dialog>
  );
}

const reduceMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

let gameId = 0;
function newGame(avoid) {
  const arts = pickGame(avoid);
  return { id: ++gameId, arts, idx: 0, phase: 'name', pts: arts.map(() => null), timeline: null };
}

// ---- Round 1: name it ---------------------------------------------------------------------------

function NameRound({ art, first, last, choices, onChoices, onPoints, onNext, say }) {
  const [look, setLook] = useState(0);
  const [revealed, setRevealed] = useState(false);
  // per field: null while open, else { look, mode } once right
  const [locked, setLocked] = useState({ title: null, artist: null, nationality: null });
  const [input, setInput] = useState({ title: '', artist: '' });
  const [pick, setPick] = useState({ title: null, artist: null, nationality: null });
  const [wrong, setWrong] = useState({ title: [], artist: [], nationality: [] });
  const [shake, setShake] = useState({});
  const nextBtn = useRef();
  const form = useRef();
  // after each guess or sharpen, keyboard focus goes to the first field still open
  const [refocus, setRefocus] = useState(0);
  useEffect(() => {
    if (!refocus || revealed) return;
    const el = form.current?.querySelector('input:not(:disabled), .stn__opt:not(:disabled), .stn__chip:not(:disabled)');
    el?.focus({ preventScroll: true });
  }, [refocus, revealed]);
  const opts = useMemo(() => ({ title: choicesFor(art, 'title'), artist: choicesFor(art, 'artist') }), [art]);

  const points = useMemo(() => {
    const p = { total: 0 };
    for (const f of FIELDS) {
      p[f] = locked[f] ? scoreField(f, locked[f].look, locked[f].mode) : 0;
      p.total += p[f];
    }
    return p;
  }, [locked]);
  useEffect(() => onPoints(points), [points, onPoints]);
  useEffect(() => {
    if (revealed) nextBtn.current?.focus({ preventScroll: false });
  }, [revealed]);

  const reveal = () => {
    setRevealed(true);
    say(T.live.reveal(art.title, art.artist));
  };
  const advance = (msgs) => {
    if (look + 1 >= ATTEMPTS) return reveal();
    setLook(look + 1);
    say([msgs, T.live.sharpened(ATTEMPTS - look - 1)].filter(Boolean).join(' '));
    setRefocus((n) => n + 1);
  };

  const filled = (f) => (f === 'nationality' || choices ? pick[f] : input[f].trim());
  const canGuess = !revealed && FIELDS.some((f) => !locked[f] && filled(f));

  const guess = (e) => {
    e?.preventDefault();
    if (!canGuess) return;
    const nextLocked = { ...locked };
    const nextWrong = { ...wrong };
    const nextInput = { ...input };
    const nextPick = { ...pick };
    const shook = {};
    const msgs = [];
    for (const f of FIELDS) {
      if (locked[f] || !filled(f)) continue;
      const byChoice = f === 'nationality' || choices;
      const val = byChoice ? pick[f] : input[f];
      const ok = f === 'nationality' ? nationalityOk(art, val) : byChoice ? val === art[f] : matches(art, f, val);
      if (ok) {
        nextLocked[f] = { look, value: val, mode: f !== 'nationality' && choices ? 'choices' : 'typed' };
        msgs.push(T.live.correct(T.fields[f], art[f]));
      } else {
        msgs.push(T.live.wrong(T.fields[f]));
        if (byChoice) nextWrong[f] = [...wrong[f], val];
        else (shook[f] = true), (nextInput[f] = '');
        nextPick[f] = null;
      }
    }
    setLocked(nextLocked);
    setWrong(nextWrong);
    setInput(nextInput);
    setPick(nextPick);
    if (Object.keys(shook).length) {
      setShake(shook);
      setTimeout(() => setShake({}), 420);
    }
    if (FIELDS.every((f) => nextLocked[f])) {
      setRevealed(true);
      say([...msgs, T.live.reveal(art.title, art.artist)].join(' '));
    } else advance(msgs.join(' '));
  };
  const sharpen = () => advance('');

  const blur = revealed ? 0 : BLUR[look];
  const nextBlur = revealed ? null : look + 1 < ATTEMPTS ? BLUR[look + 1] : 0;

  return (
    <div className="stn__body">
      {first && <p className="stn__intro">{T.intro}</p>}
      <div className="stn__stage">
        <figure className={`stn__frame${revealed ? " is-clear" : ""}`} style={{ '--blur': `${blur}px` }}>
          <Painting art={art} alt={revealed ? `${art.title}, ${art.artist}` : 'A blurred painting to identify'} draggable="false" />
        </figure>
        <div className="stn__meter">
          <span className="stn__pips" aria-hidden="true">
            {BLUR.map((b, i) => (
              <i key={b} data-s={revealed || i < look ? 'used' : i === look ? 'now' : 'left'} />
            ))}
          </span>
          <span className="stn__noise">
            {T.noise} {blur}
            {nextBlur !== null && <> → {nextBlur}</>}
          </span>
        </div>
      </div>

      <div className="stn__panel">
        {revealed ? (
          <div className="stn__reveal">
            {art.tier === 'deep' && <span className="stn__tag stn__tag--deep">{T.deepCut}</span>}
            <p className="stn__art-title">{art.title}</p>
            <p className="stn__art-meta">
              {art.artist} · {art.nationality} · {yearText(art)}
            </p>
            <p className="stn__credit">{art.credit}</p>
            <ul className="stn__got">
              {FIELDS.map((f) => (
                <li key={f} data-ok={locked[f] ? '1' : '0'}>
                  <span aria-hidden="true">{locked[f] ? '✓' : '×'}</span> {T.fields[f]}
                  {locked[f] && <b> +{points[f]}</b>}
                </li>
              ))}
            </ul>
            <p className="stn__earned">{T.points(points.total)}</p>
            <button ref={nextBtn} type="button" className="btn btn--primary" onClick={onNext}>
              {last ? T.toBonus : T.next} <span aria-hidden="true">→</span>
            </button>
          </div>
        ) : (
          <form ref={form} className="stn__form" onSubmit={guess}>
            {['title', 'artist'].map((f) => (
              <div key={f} className={`stn__field${locked[f] ? ' is-ok' : ''}${shake[f] ? ' is-shake' : ''}`}>
                {choices && !locked[f] ? (
                  <fieldset>
                    <legend className="label">{T.fields[f]}</legend>
                    <div className="stn__opts">
                      {opts[f].map((o) => (
                        <button
                          key={o}
                          type="button"
                          className="stn__opt"
                          aria-pressed={pick[f] === o}
                          disabled={wrong[f].includes(o)}
                          onClick={() => setPick((p) => ({ ...p, [f]: p[f] === o ? null : o }))}
                        >
                          {o}
                        </button>
                      ))}
                    </div>
                  </fieldset>
                ) : (
                  <>
                    <label className="label" htmlFor={`stn-in-${f}`}>
                      {T.fields[f]}
                    </label>
                    <span className="stn__input">
                      <input
                        id={`stn-in-${f}`}
                        type="text"
                        autoComplete="off"
                        autoCorrect="off"
                        autoCapitalize="off"
                        spellCheck="false"
                        placeholder={T.placeholders[f]}
                        value={locked[f] ? art[f] : input[f]}
                        disabled={!!locked[f]}
                        onChange={(e) => setInput((v) => ({ ...v, [f]: e.target.value }))}
                      />
                      {locked[f] && <span className="stn__check" aria-hidden="true">✓</span>}
                    </span>
                  </>
                )}
              </div>
            ))}
            <fieldset className={`stn__field${locked.nationality ? ' is-ok' : ''}`}>
              <legend className="label">{T.fields.nationality}</legend>
              <div className="stn__chips">
                {nationalities.map((n) => {
                  const ok = locked.nationality?.value === n;
                  return (
                    <button
                      key={n}
                      type="button"
                      className={`stn__chip${ok ? ' is-ok' : ''}`}
                      aria-pressed={ok || pick.nationality === n}
                      disabled={!!locked.nationality || wrong.nationality.includes(n)}
                      onClick={() => setPick((p) => ({ ...p, nationality: p.nationality === n ? null : n }))}
                    >
                      {ok && <span aria-hidden="true">✓ </span>}
                      {n}
                    </button>
                  );
                })}
              </div>
            </fieldset>
            <div className="stn__actions">
              <button type="submit" className="btn btn--primary" disabled={!canGuess}>
                {T.guess}
              </button>
              <button type="button" className="btn btn--ghost" onClick={sharpen}>
                {T.sharpen}
              </button>
              {!choices && (
                <button type="button" className="stn__easier" onClick={onChoices} title={T.choicesNote}>
                  {T.showChoices}
                </button>
              )}
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

// ---- Round 2: order it --------------------------------------------------------------------------

function OrderRound({ arts, onTimeline, onResults, say }) {
  const start = useMemo(() => shuffleNotSorted(arts), [arts]);
  const [order, setOrder] = useState(start);
  const [sel, setSel] = useState(null);
  const [result, setResult] = useState(null);
  const resultsBtn = useRef();
  const list = useRef();
  const drag = useRef(null);
  const [dragId, setDragId] = useState(null);
  const justDragged = useRef(false);
  const cards = useRef(new Map()); // id → <li>
  const lastPos = useRef(new Map()); // id → { x, y } layout position, for the slide animation

  const swap = (a, b) => {
    setOrder((o) => {
      const n = o.slice();
      [n[a], n[b]] = [n[b], n[a]];
      return n;
    });
  };
  const tap = (i) => {
    if (result || justDragged.current) return;
    if (sel === null) return setSel(i);
    if (sel !== i) swap(sel, i);
    setSel(null);
  };
  const move = (i, d) => {
    const j = i + d;
    if (j < 0 || j >= order.length) return;
    swap(i, j);
    setSel(null);
    say(`${order[i].title}: position ${j + 1}`);
  };
  const check = () => {
    const r = scoreTimeline(order);
    track('game/finished', 'Finished Signal to Noise');
    setResult(r);
    setSel(null);
    onTimeline(r);
    say(T.live.ordered(r.n, order.length, r.points));
  };
  useEffect(() => {
    if (result) resultsBtn.current?.focus();
  }, [result]);

  // ---- drag to reorder ----
  // Mouse and pen drag once moved a few px; touch needs a short press and hold first, so a swipe
  // over the cards still scrolls the page. A quick tap stays a tap (swap), and the arrows still work.
  // While dragging, the card follows the pointer and the others make room as it passes their middle.
  const place = useCallback(() => {
    const d = drag.current;
    const ol = list.current;
    if (!d?.active || !ol) return;
    const el = cards.current.get(d.id);
    const box = ol.getBoundingClientRect();
    const left = d.px - box.left - d.grabX;
    const top = d.py - box.top - d.grabY;
    const cx = left + el.offsetWidth / 2;
    const cy = top + el.offsetHeight / 2;
    const kids = [...ol.children];
    let to = 0;
    let best = Infinity;
    kids.forEach((k, i) => {
      const dist = Math.hypot(k.offsetLeft + k.offsetWidth / 2 - cx, k.offsetTop + k.offsetHeight / 2 - cy);
      if (dist < best) (best = dist), (to = i);
    });
    const from = kids.indexOf(el);
    if (to !== from) {
      setOrder((o) => {
        const n = o.slice();
        const [a] = n.splice(n.findIndex((x) => x.id === d.id), 1);
        n.splice(to, 0, a);
        return n;
      });
    }
    el.style.transform = `translate(${left - el.offsetLeft}px, ${top - el.offsetTop}px)`;
  }, []);

  const endDrag = useCallback(() => {
    const d = drag.current;
    if (!d) return;
    drag.current = null;
    clearTimeout(d.timer);
    cancelAnimationFrame(d.raf);
    d.off();
    if (!d.active) return;
    const el = cards.current.get(d.id);
    if (el) {
      const t = el.style.transform;
      el.style.transform = '';
      if (t && !reduceMotion()) el.animate([{ transform: t }, { transform: 'none' }], { duration: 140, easing: 'ease-out' });
      if (list.current) say(`${d.title}: position ${[...list.current.children].indexOf(el) + 1}`);
    }
    setDragId(null);
    justDragged.current = true;
    setTimeout(() => (justDragged.current = false), 0);
  }, [say]);

  const startDrag = (e, a) => {
    if (result || drag.current || e.button !== 0 || e.target.closest('.stn__move')) return;
    const el = cards.current.get(a.id);
    const r = el.getBoundingClientRect();
    const d = {
      id: a.id,
      title: a.title,
      pointerId: e.pointerId,
      touch: e.pointerType === 'touch',
      x0: e.clientX,
      y0: e.clientY,
      px: e.clientX,
      py: e.clientY,
      grabX: e.clientX - r.left,
      grabY: e.clientY - r.top,
      active: false,
      timer: 0,
      raf: 0,
    };
    const begin = () => {
      d.active = true;
      setSel(null);
      setDragId(a.id);
      place();
      // scroll the page while the card is held near its top or bottom edge
      const page = list.current.closest('dialog');
      const tick = () => {
        if (!d.active || drag.current !== d) return;
        const pr = page.getBoundingClientRect();
        const edge = 80;
        const v = d.py < pr.top + edge + 50 ? -1 : d.py > pr.bottom - edge ? 1 : 0;
        if (v) {
          page.scrollTop += v * 12;
          place();
        }
        d.raf = requestAnimationFrame(tick);
      };
      d.raf = requestAnimationFrame(tick);
    };
    const move = (ev) => {
      if (ev.pointerId !== d.pointerId) return;
      d.px = ev.clientX;
      d.py = ev.clientY;
      if (!d.active) {
        const dist = Math.hypot(d.px - d.x0, d.py - d.y0);
        if (d.touch) {
          if (dist > 8) endDrag(); // a scroll, not a press and hold
          return;
        }
        if (dist < 6) return;
        begin();
      }
      place();
    };
    const up = (ev) => ev.pointerId === d.pointerId && endDrag();
    // once a touch drag is on, the finger must move the card, not the page
    const noScroll = (ev) => d.active && ev.cancelable && ev.preventDefault();
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    window.addEventListener('touchmove', noScroll, { passive: false });
    d.off = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      window.removeEventListener('touchmove', noScroll);
    };
    if (d.touch) d.timer = setTimeout(begin, 220);
    drag.current = d;
  };
  useEffect(() => endDrag, [endDrag]);

  // After any reorder (drag, swap, arrows, reset), cards slide from where they were. The card being
  // dragged is re-pinned under the pointer instead.
  useLayoutEffect(() => {
    const motion = !reduceMotion();
    for (const [id, el] of cards.current) {
      const x = el.offsetLeft;
      const y = el.offsetTop;
      const was = lastPos.current.get(id);
      lastPos.current.set(id, { x, y });
      if (id === drag.current?.id && drag.current.active) continue;
      if (motion && was && (was.x !== x || was.y !== y)) {
        el.animate([{ transform: `translate(${was.x - x}px, ${was.y - y}px)` }, { transform: 'none' }], { duration: 160, easing: 'ease-out' });
      }
    }
    place();
  }, [order, place]);

  return (
    <div className="stn__body stn__body--order">
      <p className="stn__prompt">{T.orderPrompt}</p>
      {!result && <p className="stn__hint">{T.orderHint}</p>}
      <ol ref={list} className={`stn__cards${dragId ? ' is-dragging' : ''}`} onContextMenu={(e) => drag.current && e.preventDefault()}>
        {order.map((a, i) => {
          const ok = result?.right[i];
          return (
            <li
              key={a.id}
              ref={(el) => (el ? cards.current.set(a.id, el) : cards.current.delete(a.id))}
              className={`stn__card${sel === i ? ' is-sel' : ''}${dragId === a.id ? ' is-drag' : ''}${result ? (ok ? ' is-ok' : ' is-wrong') : ''}`}
              onPointerDown={(e) => startDrag(e, a)}
            >
              <button
                type="button"
                className="stn__card-pick"
                onClick={() => tap(i)}
                disabled={!!result}
                aria-pressed={sel === i}
                aria-label={`${i + 1}: ${a.title}${sel === i ? ', selected' : ''}`}
              >
                <span className="stn__badge" aria-hidden="true">{i + 1}</span>
                <span className="stn__thumb">
                  <Painting art={a} alt="" draggable="false" />
                </span>
                <span className="stn__card-title">{a.title}</span>
                <span className="stn__card-year">
                  {result ? yearText(a) : T.yearHidden}
                  {result && !ok && <em> · {T.shouldBe(rightSlot(order, a))}</em>}
                </span>
              </button>
              {!result && (
                <span className="stn__moves">
                  <button type="button" className="stn__move" onClick={() => move(i, -1)} disabled={i === 0} aria-label={T.earlier(a.title)}>
                    <span aria-hidden="true"><span className="stn__h">←</span><span className="stn__v">↑</span></span>
                  </button>
                  <button type="button" className="stn__move" onClick={() => move(i, 1)} disabled={i === order.length - 1} aria-label={T.later(a.title)}>
                    <span aria-hidden="true"><span className="stn__h">→</span><span className="stn__v">↓</span></span>
                  </button>
                </span>
              )}
            </li>
          );
        })}
      </ol>
      <div className="stn__actions">
        {result ? (
          <>
            <p className="stn__earned">
              {T.points(result.points)}
              {result.all && ` · ${T.allRight}`}
            </p>
            <button ref={resultsBtn} type="button" className="btn btn--primary" onClick={onResults}>
              {T.seeResults} <span aria-hidden="true">→</span>
            </button>
          </>
        ) : (
          <>
            <button type="button" className="btn btn--primary" onClick={check}>
              {T.check}
            </button>
            <button type="button" className="btn btn--ghost" onClick={() => (setOrder(start), setSel(null))}>
              {T.reset}
            </button>
          </>
        )}
      </div>
    </div>
  );
}

// ---- Results ------------------------------------------------------------------------------------

function Results({ arts, pts, timeline, total, onAgain }) {
  const [best, setBest] = useState(null);
  useEffect(() => {
    const prev = Number(store.get('localStorage', BEST_KEY)) || 0;
    const b = Math.max(prev, total);
    if (total > prev) store.set('localStorage', BEST_KEY, String(total));
    setBest(b);
  }, [total]);
  const verdict = T.verdicts.reduce((v, [min, line]) => (total >= min ? line : v), T.verdicts[0][1]);

  return (
    <div className="stn__body stn__body--done">
      <p className="stn__verdict">{verdict}</p>
      <table className="stn__table">
        <caption className="label">{T.breakdown}</caption>
        <thead>
          <tr>
            <th scope="col">Painting</th>
            <th scope="col">{T.fields.title}</th>
            <th scope="col">{T.fields.artist}</th>
            <th scope="col">{T.fields.nationality}</th>
            <th scope="col">Points</th>
          </tr>
        </thead>
        <tbody>
          {arts.map((a, i) => (
            <tr key={a.id}>
              <th scope="row">
                {a.title}
                <span className="stn__table-sub">{a.artist}, {yearText(a)}</span>
              </th>
              {FIELDS.map((f) => (
                <td key={f}>{pts[i]?.[f] || '·'}</td>
              ))}
              <td>{pts[i]?.total || 0}</td>
            </tr>
          ))}
          <tr>
            <th scope="row">
              {T.timeline}
              <span className="stn__table-sub">
                {timeline ? (timeline.all ? T.allRight : T.inOrder(timeline.n, arts.length)) : '·'}
              </span>
            </th>
            <td colSpan={3} />
            <td>{timeline?.points || 0}</td>
          </tr>
        </tbody>
        <tfoot>
          <tr>
            <th scope="row">{T.total}</th>
            <td colSpan={3} />
            <td className="stn__total">{total}</td>
          </tr>
        </tfoot>
      </table>
      {best !== null && (
        <p className="stn__best">
          <span className="label">{T.best}</span> <b>{best}</b>
        </p>
      )}
      <div className="stn__actions">
        <button type="button" className="btn btn--primary" onClick={onAgain}>
          {T.playAgain}
        </button>
      </div>
    </div>
  );
}

