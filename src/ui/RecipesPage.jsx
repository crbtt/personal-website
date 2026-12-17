import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { recipes } from '../recipes.js';
import { recipesCopy as copy } from '../content.js';
import {
  byPeople, byWeight, gramsAt, formatGrams, formatCount, formatPeople, parseText, parsePeople, parseWeight,
  formatClock, formatDuration, parseTime, moreTime, lessTime, MIN_PEOPLE, MAX_PEOPLE,
} from '../recipeMath.js';
import { recipePanelLeft, recipePanelWidth } from '../scene/keyframes.js';
import { scrollState } from '../scene/store.js';
import { useTimers, timerActions, timeLeft } from './timers.js';

// John's family recipes: the menu that opens as the camera lands on the burner in the fume hood (App →
// openRecipes). A non-modal <dialog> like the other pages, but it fills only its own panel, so the scene
// stays in view: on the left on desktop, a bottom sheet on phones (`sheet`). Either can be dragged larger
// (Handle). A recipe has two tabs and one scale, which drives the list, the steps, the notes and the
// labels on the spice bottles (scrollState.labels → SpiceShelf). The timers live in timers.js.

// Flashes amber and fades back to its own colour whenever `text` changes.
function useFade(text, still) {
  const ref = useRef();
  const last = useRef(text);
  useEffect(() => {
    if (last.current === text) return;
    last.current = text;
    if (!still) ref.current?.animate?.([{ color: 'var(--amber)', offset: 0 }], { duration: 400, easing: 'ease-out' });
  }, [text, still]);
  return ref;
}

function Amount({ text, still }) {
  return (
    <strong ref={useFade(text, still)} className="rec__amount">
      {text}
    </strong>
  );
}

const Text = ({ text, recipe, scale, still }) =>
  parseText(text, recipe.ingredients).map((p, i) => (typeof p === 'string' ? p : <Amount key={i} text={`${formatGrams(p, scale)}${p.name ? ` ${p.name}` : ''}`} still={still} />));

// A text field that applies on Enter or when you leave it. `onCommit` gets the text; anything it can't use
// it ignores, and the field goes back to showing `value`. Escape drops what was typed.
function Field({ value, onCommit, inputRef, onKeyDown, ...props }) {
  const [draft, setDraft] = useState(null); // what's being typed, or null when the field shows `value`
  const commit = (el) => {
    if (draft !== null && draft.trim() !== value) onCommit(draft);
    setDraft(null);
    return el;
  };
  return (
    <input
      ref={inputRef}
      type="text"
      autoComplete="off"
      value={draft ?? value}
      onFocus={(e) => e.target.select()}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={(e) => commit(e.target)}
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          // touch: leave the field, so the keyboard closes. Otherwise stay, ready to type again
          if (window.matchMedia('(pointer: coarse)').matches) e.currentTarget.blur();
          else {
            const el = commit(e.currentTarget);
            requestAnimationFrame(() => document.activeElement === el && el.select());
          }
        } else if (e.key === 'Escape' && draft !== null) {
          e.stopPropagation(); // the first Escape undoes the typing; the next closes the menu
          setDraft(null);
        } else onKeyDown?.(e);
      }}
      {...props}
    />
  );
}

const Step = ({ label, onClick, off, children }) => (
  // aria-disabled, not disabled: a disabled button would drop keyboard focus at the limit
  <button type="button" className="rec__step" onClick={() => !off && onClick()} aria-label={label} aria-disabled={off}>
    <span aria-hidden="true">{children}</span>
  </button>
);

// "Feeds − 6 +": whole numbers from 1 to 50. Scaled by a weight it can show 4.2; + and − then go to the
// next whole number.
function Feeds({ people, onChange }) {
  const down = Math.ceil(people - 1e-6) - 1, up = Math.floor(people + 1e-6) + 1;
  const less = () => onChange(Math.max(MIN_PEOPLE, down)), more = () => onChange(Math.min(MAX_PEOPLE, up));
  const shown = formatPeople(people);
  return (
    <div className="rec__feeds" role="group" aria-labelledby="rec-feeds">
      <label id="rec-feeds" htmlFor="rec-people">
        {copy.feeds}
      </label>
      <Step label={copy.fewer} onClick={less} off={people <= MIN_PEOPLE}>
        −
      </Step>
      <Field
        id="rec-people"
        className="rec__field rec__people"
        inputMode="numeric"
        maxLength={4}
        value={shown}
        onCommit={(t) => parsePeople(t) && onChange(parsePeople(t))}
        onKeyDown={(e) => {
          if (e.key === 'ArrowUp') (e.preventDefault(), more());
          if (e.key === 'ArrowDown') (e.preventDefault(), less());
        }}
      />
      <Step label={copy.more} onClick={more} off={people >= MAX_PEOPLE}>
        +
      </Step>
      <span className="sr-only" aria-live="polite">
        {copy.scaled(shown)}
      </span>
    </div>
  );
}

function Weight({ it, scale, recipe, onScale, still }) {
  const value = String(gramsAt(it, scale));
  const ref = useFade(value, still);
  return (
    <span className="rec__weight">
      <Field
        inputRef={ref}
        className={`rec__grams${scale.by?.id === it.id ? ' is-typed' : ''}`}
        inputMode="decimal"
        maxLength={8}
        aria-label={copy.gramsOf(it.short || it.name)}
        value={value}
        onCommit={(t) => {
          const g = parseWeight(t);
          if (g && String(g) !== value) onScale(byWeight(it, g, recipe.servings));
        }}
      />
      <span>g</span>
    </span>
  );
}

const keyOf = (recipe, i) => `${recipe.id}/${i}`;
const seedOf = (recipe, i) => ({ recipe, step: i, set: recipe.steps[i].timer ?? null, doneText: copy.timer.said(recipe.steps[i].title) });

// One step's timer. The main button is the same element in every state (Start, Pause, Resume, Add), so
// keyboard focus stays put as the timer changes under it.
function Timer({ recipe, i, timer }) {
  const step = recipe.steps[i];
  const T = copy.timer;
  const key = keyOf(recipe, i), seed = seedOf(recipe, i);
  const mode = timer?.mode ?? 'idle';
  const set = timer ? timer.set : seed.set;
  const main = useRef();
  const change = (s) => s !== set && timerActions.set(key, seed, s);
  const left = timer ? timeLeft(timer) : 0;
  const extra = set < 60 ? 10 : 60;
  const act = { idle: [T.start, () => timerActions.start(key, seed)], run: [T.pause, () => timerActions.toggle(key)], pause: [T.resume, () => timerActions.toggle(key)], done: [T.add(formatDuration(extra)), () => timerActions.add(key, extra)] }[mode];
  // for buttons that vanish when pressed
  const then = (f) => () => (f(), main.current?.focus({ preventScroll: true }));
  return (
    <div className={`rec__timer is-${mode}`} role="group" aria-label={T.group(step.title)}>
      {mode === 'idle' ? (
        <div key="set" className="rec__set">
          <Step label={T.less} onClick={() => change(lessTime(set))} off={!set || set <= 5}>
            −
          </Step>
          <Field
            className="rec__field rec__length"
            aria-label={T.field(step.title)}
            maxLength={8}
            placeholder="0:00"
            value={set ? formatClock(set) : ''}
            onCommit={(t) => {
              const s = parseTime(t);
              if (s) change(s);
              else if (!t.trim() && !step.timer) change(null);
            }}
          />
          <Step label={T.more} onClick={() => change(moreTime(set))} off={set >= 86400}>
            +
          </Step>
        </div>
      ) : mode === 'done' ? (
        <span key="up" className="rec__up">{T.up}</span>
      ) : (
        <span key="clock" className="rec__clock" role="timer">{formatClock(left)}</span>
      )}
      <button key="main" ref={main} type="button" className={`rec__act rec__main${mode === 'idle' ? ' rec__main--start' : ''}`} onClick={() => (mode !== 'idle' || set) && act[1]()} aria-disabled={mode === 'idle' && !set}>
        {act[0]}
      </button>
      {mode !== 'idle' ? (
        <button key="reset" type="button" className="rec__act" onClick={then(() => timerActions.reset(key))}>
          {T.reset}
        </button>
      ) : !step.timer ? (
        !set && <span key="none" className="rec__hint">{T.none}</span>
      ) : set === step.timer ? (
        <span key="rec" className="rec__hint">
          {T.recommended}
          {step.timerLabel && ` · ${step.timerLabel}`}
        </span>
      ) : (
        <button key="use" type="button" className="rec__act rec__use" onClick={then(() => change(step.timer))}>
          {T.useRecommended(formatDuration(step.timer))}
        </button>
      )}
      {(mode === 'run' || mode === 'pause') && (
        <span key="bar" className="rec__progress" aria-hidden="true">
          <span style={{ transform: `scaleX(${Math.min(1, Math.max(0, 1 - left / timer.total))})` }} />
        </span>
      )}
    </div>
  );
}

// The timers in use, by step name, on every view of the menu. A click goes to the step; one from another
// recipe names it and opens it.
function Strip({ active, recipe, onGo }) {
  const T = copy.timer;
  return (
    <div className="rec__strip" role="group" aria-label={T.strip}>
      {active.map((t) => (
        <button key={t.key} type="button" onClick={() => onGo(t)}>
          <span>
            {t.recipe.steps[t.step].title}
            {t.recipe !== recipe && <span className="rec__from"> · {t.recipe.short || t.recipe.title}</span>}
          </span>
          <b>{t.mode === 'done' ? T.up : `${formatClock(timeLeft(t))}${t.mode === 'pause' ? ` ${T.paused}` : ''}`}</b>
        </button>
      ))}
    </div>
  );
}

// Dragging the panel larger: its right edge on desktop, its top edge on phones. The size goes straight to
// CSS variables and scrollState (the camera makes room: Stage → CameraRig), so a drag re-renders nothing.
const MIN_W = 480;
const NUDGE = 40; // px per arrow key
const TEXT = [16, 26, 0.023]; // px: at normal width, at most, and per extra px of width
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

function usePanelSize(ref, sheet) {
  const size = useRef({ w: null, h: null }); // px, or null at the normal size
  const api = useRef({}).current;
  api.apply = () => {
    const d = ref.current;
    if (!d) return;
    const vw = window.innerWidth;
    const centred = !!d.closest('.is-static');
    const normal = centred ? Math.min(640, vw - 40) : recipePanelWidth(vw);
    const max = Math.max(normal, vw - 2 * (centred ? 20 : recipePanelLeft(vw)));
    const { w, h } = size.current;
    const width = w === null ? normal : clamp(w, Math.min(MIN_W, normal), max);
    if (w === null) d.style.removeProperty('--rec-w');
    else d.style.setProperty('--rec-w', `${width}px`);
    d.style.setProperty('--rec-size', `${sheet ? TEXT[0] : clamp(TEXT[0] + (width - normal) * TEXT[2], TEXT[0], TEXT[1]).toFixed(2)}px`);
    // app.css → .rec--sheet keeps it between 58% of the screen and the top bar
    if (h === null) d.style.removeProperty('--rec-h');
    else d.style.setProperty('--rec-h', `${h}px`);
    scrollState.recipeRight = sheet || !d.open ? 0 : d.offsetLeft + d.offsetWidth;
    scrollState.recipeTop = sheet && d.open ? window.innerHeight - d.offsetHeight : 0;
  };
  // current size in px along the drag, and setting it
  api.get = () => (sheet ? ref.current.offsetHeight : ref.current.offsetWidth);
  api.set = (px) => {
    if (sheet) size.current.h = px;
    else {
      const vw = window.innerWidth;
      size.current.w = clamp(px, Math.min(MIN_W, recipePanelWidth(vw)), Math.max(MIN_W, vw - 40));
    }
    api.apply();
  };
  api.reset = () => ((size.current = { w: null, h: null }), api.apply());
  useLayoutEffect(() => {
    api.apply();
    const on = () => api.apply();
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, [api, sheet]);
  return api;
}

function Handle({ size, sheet }) {
  const from = useRef(null);
  const at = (e) => (sheet ? -e.clientY : e.clientX);
  const drop = (e) => {
    from.current = null;
    delete e.currentTarget.dataset.dragging;
  };
  return (
    <button
      type="button"
      className="rec__handle"
      aria-label={copy.resize}
      title={copy.resizeTip}
      onPointerDown={(e) => {
        if (e.button) return;
        // centred (the static page), the panel grows on both sides: the edge follows the pointer at twice the width
        from.current = { at: at(e), px: size.get(), k: !sheet && e.currentTarget.closest('.is-static') ? 2 : 1 };
        e.currentTarget.setPointerCapture(e.pointerId);
        e.currentTarget.dataset.dragging = '';
      }}
      onPointerMove={(e) => from.current && size.set(from.current.px + (at(e) - from.current.at) * from.current.k)}
      onPointerUp={drop}
      onPointerCancel={drop}
      onDoubleClick={() => size.reset()}
      onKeyDown={(e) => {
        const by = (sheet ? { ArrowUp: 1, ArrowDown: -1 } : { ArrowRight: 1, ArrowLeft: -1 })[e.key];
        if (by) (e.preventDefault(), size.set(size.get() + by * NUDGE));
      }}
    >
      <span aria-hidden="true">
        <svg width="14" height="16" viewBox="0 0 14 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4.5 4 L1 8 L4.5 12 M9.5 4 L13 8 L9.5 12" />
        </svg>
      </span>
    </button>
  );
}

const TABS = ['ingredients', 'steps'];
const only = recipes.length === 1 ? recipes[0] : null;

export default function RecipesPage({ open, onClose, sheet, still }) {
  const ref = useRef();
  const scroller = useRef();
  const heading = useRef();
  const [recipe, setRecipe] = useState(only); // null: the list
  const [tab, setTab] = useState('steps');
  const [scales, setScales] = useState({}); // by recipe id, kept for the visit
  const { timers } = useTimers();
  const size = usePanelSize(ref, sheet);

  const scale = recipe && (scales[recipe.id] || byPeople(recipe.servings, recipe.servings));
  const setScale = useCallback((s) => setScales((all) => ({ ...all, [recipe.id]: s })), [recipe]);
  const people = recipe && scale.f * recipe.servings;
  const toPeople = (n) => setScale(byPeople(n, recipe.servings));

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) {
      d.show();
      size.apply();
      heading.current?.focus({ preventScroll: true });
    }
    if (!open && d.open) {
      d.close();
      size.apply();
      setRecipe(only);
    }
  }, [open, size]);

  // the bottles by the burner show this recipe's weights, if they are its spices
  useEffect(() => {
    scrollState.labels = open && recipe?.shelf ? Object.fromEntries(recipe.shelf.map((id) => [id, formatGrams(recipe.ingredients.find((it) => it.id === id), scale)])) : null;
  }, [open, recipe, scale]);

  // a new view starts from the top, with focus on its heading; a timer in the strip goes to its step
  const goTo = useRef(null);
  const shown = useRef(recipe);
  const [jump, setJump] = useState(0);
  useLayoutEffect(() => {
    const box = scroller.current;
    const i = goTo.current;
    goTo.current = null;
    const li = i !== null && box?.querySelector(`[data-step="${i}"]`);
    if (box) box.scrollTop = li ? li.offsetTop - 14 : 0;
    if (li) li.querySelector('.rec__main')?.focus({ preventScroll: true });
    else if (shown.current !== recipe && ref.current?.open) heading.current?.focus({ preventScroll: true });
    shown.current = recipe;
  }, [recipe, tab, jump]);
  const pick = (r) => {
    setRecipe(r);
    setTab('steps');
  };
  const goStep = (t) => {
    goTo.current = t.step;
    pick(t.recipe);
    setJump((n) => n + 1);
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const active = timers.filter((t) => t.mode !== 'idle');
  const text = { recipe, scale, still };

  return (
    <dialog ref={ref} className={`rec${sheet ? ' rec--sheet' : ''}`} data-lenis-prevent aria-labelledby="rec-title">
      <div className="rec__bar">
        {recipe && !only && (
          <button type="button" className="rec__act rec__back" onClick={() => pick(null)}>
            <span aria-hidden="true">←</span> {copy.back}
          </button>
        )}
        <button type="button" className="rec__act rec__close" onClick={() => onClose()}>
          {copy.close}
        </button>
      </div>
      <h2 id="rec-title" ref={heading} tabIndex={-1} className="rec__title">
        {recipe ? recipe.title : copy.name}
      </h2>
      {recipe && (
        <div className="rec__row rec__tools">
          <Feeds key={recipe.id} people={people} onChange={toPeople} />
          <div
            className="rec__tabs"
            role="tablist"
            aria-label={copy.view}
            onKeyDown={(e) => {
              if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
              e.preventDefault();
              const next = TABS[1 - TABS.indexOf(tab)];
              setTab(next);
              document.getElementById(`rec-tab-${next}`)?.focus();
            }}
          >
            {TABS.map((id) => (
              <button key={id} id={`rec-tab-${id}`} type="button" role="tab" aria-selected={tab === id} aria-controls="rec-view" tabIndex={tab === id ? 0 : -1} onClick={() => setTab(id)}>
                {copy[id]}
              </button>
            ))}
          </div>
        </div>
      )}
      {recipe && scale.by && (
        <div className="rec__row rec__basis">
          <span>{copy.scaledTo(scale.by.g, recipe.ingredients.find((it) => it.id === scale.by.id).short || recipe.ingredients.find((it) => it.id === scale.by.id).name)}</span>
          <button type="button" className="rec__act" onClick={() => (toPeople(recipe.servings), document.getElementById('rec-people')?.focus({ preventScroll: true }))}>
            {copy.backTo(recipe.servings)}
          </button>
        </div>
      )}
      {active.length > 0 && <Strip active={active} recipe={recipe} onGo={goStep} />}

      {recipe ? (
        <div ref={scroller} id="rec-view" className="rec__scroll" role="tabpanel" aria-labelledby={`rec-tab-${tab}`}>
          {tab === 'ingredients' ? (
            <>
              <p className="rec__desc">{recipe.description}</p>
              <p className="rec__tip">{copy.changeAny}</p>
              <ul className="rec__weights">
                {recipe.ingredients.map((it) => (
                  <li key={`${recipe.id}/${it.id}`}>
                    <Weight it={it} scale={scale} recipe={recipe} onScale={setScale} still={still} />
                    <span>
                      {it.name}
                      {it.count && <span className="rec__count"> · {formatCount(it.count * scale.f, it.unit)}</span>}
                    </span>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <>
              <ol className="rec__steps">
                {recipe.steps.map((s, i) => (
                  <li key={keyOf(recipe, i)} data-step={i}>
                    <span className="rec__n" aria-hidden="true">
                      {i + 1}
                    </span>
                    <div>
                      <h3>
                        {s.title}
                        {s.time && !s.timer && <span className="rec__time">{s.time}</span>}
                      </h3>
                      <p>
                        <Text text={s.text} {...text} />
                      </p>
                      {(s.timer || !s.time) && <Timer recipe={recipe} i={i} timer={timers.find((t) => t.key === keyOf(recipe, i))} />}
                    </div>
                  </li>
                ))}
              </ol>
              <h3 className="rec__h">{copy.notes}</h3>
              <ul className="rec__notes">
                {recipe.notes.map((n) => (
                  <li key={n}>
                    <Text text={n} {...text} />
                  </li>
                ))}
              </ul>
              {copy.footnotes.map((f) => (
                <p key={f} className="rec__foot">
                  {f}
                </p>
              ))}
            </>
          )}
        </div>
      ) : (
        <ul ref={scroller} className="rec__scroll rec__list">
          {recipes.map((r) => (
            <li key={r.id}>
              <button type="button" onClick={() => pick(r)}>
                <span>{r.title}</span>
                <span className="rec__count">{copy.serves(r.servings)}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <Handle size={size} sheet={sheet} />
    </dialog>
  );
}

// Says when a timer ends, whether or not the menu is open (App renders it once, outside the dialog).
export function TimerVoice() {
  const { said } = useTimers();
  return (
    <div className="sr-only" role="status">
      {said}
    </div>
  );
}
