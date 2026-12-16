import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { recipes } from '../recipes.js';
import { recipesCopy as copy } from '../content.js';
import { scale, formatGrams, formatCount, parseText, parsePeople, MIN_PEOPLE, MAX_PEOPLE } from '../recipeMath.js';

// John's family recipes: the menu that opens as the camera lands on the burner in the fume hood (App →
// openRecipes), laid out like a weigh sheet. A non-modal <dialog> like the other pages, but it fills
// only its own panel, so the flame stays in view: on the left on desktop, a bottom sheet on phones
// (`sheet`). Two or more recipes open on a list; one opens straight on it.

// A weight that fades from amber back to its own colour whenever it changes.
function Grams({ g, still }) {
  const ref = useRef();
  const text = formatGrams(g);
  const last = useRef(text);
  useEffect(() => {
    if (last.current === text) return;
    last.current = text;
    if (!still) ref.current?.animate?.([{ color: 'var(--amber)', offset: 0 }], { duration: 400, easing: 'ease-out' });
  }, [text, still]);
  return (
    <span ref={ref} className="rec__g">
      {text}
    </span>
  );
}

const Text = ({ text, recipe, people, still }) =>
  parseText(text, recipe.ingredients).map((p, i) =>
    typeof p === 'string' ? (
      p
    ) : (
      <span key={i}>
        <Grams g={scale(p.g, people, recipe.servings)} still={still} />
        {p.name && ` ${p.name}`}
      </span>
    )
  );

// "Feeds − 6 +". The field takes whole numbers from 1 to 50; anything else goes back to the last good
// number when you leave it.
function Feeds({ people, onChange }) {
  const [draft, setDraft] = useState(null); // what's being typed, or null when the field shows `people`
  const before = useRef(people); // the number when typing began: where a bad entry goes back to
  const step = (by) => {
    setDraft(null);
    onChange(Math.min(MAX_PEOPLE, Math.max(MIN_PEOPLE, people + by)));
  };
  return (
    <div className="rec__feeds" role="group" aria-labelledby="rec-feeds">
      <label id="rec-feeds" className="label" htmlFor="rec-people">
        {copy.feeds}
      </label>
      {/* aria-disabled, not disabled: a disabled button would drop keyboard focus at 1 or 50 */}
      <button type="button" className="rec__step" onClick={() => step(-1)} aria-label={copy.fewer} aria-disabled={people <= MIN_PEOPLE}>
        <span aria-hidden="true">−</span>
      </button>
      <input
        id="rec-people"
        className="rec__people"
        type="text"
        inputMode="numeric"
        autoComplete="off"
        maxLength={4}
        value={draft ?? people}
        onFocus={(e) => {
          before.current = people;
          e.target.select();
        }}
        onChange={(e) => {
          setDraft(e.target.value);
          const n = parsePeople(e.target.value);
          if (n) onChange(n);
        }}
        onBlur={() => {
          if (draft !== null && !parsePeople(draft)) onChange(before.current);
          setDraft(null);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') e.currentTarget.blur();
          if (e.key === 'ArrowUp' || e.key === 'ArrowDown') (e.preventDefault(), step(e.key === 'ArrowUp' ? 1 : -1));
        }}
      />
      <button type="button" className="rec__step" onClick={() => step(1)} aria-label={copy.more} aria-disabled={people >= MAX_PEOPLE}>
        <span aria-hidden="true">+</span>
      </button>
      <span className="sr-only" aria-live="polite">
        {copy.scaled(people)}
      </span>
    </div>
  );
}

const only = recipes.length === 1 ? recipes[0] : null;

export default function RecipesPage({ open, onClose, sheet, still }) {
  const ref = useRef();
  const heading = useRef();
  const [recipe, setRecipe] = useState(only); // null: the list
  const [people, setPeople] = useState(only?.servings ?? 1);

  // a new view, or the page opening: from the top, focus on its heading
  const toTop = () => {
    if (ref.current) ref.current.scrollTop = 0;
    heading.current?.focus({ preventScroll: true });
  };
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) {
      d.show();
      toTop();
    }
    if (!open && d.open) {
      d.close();
      setRecipe(only);
      setPeople(only?.servings ?? 1);
    }
  }, [open]);
  const pick = (r) => {
    setRecipe(r);
    if (r) setPeople(r.servings);
  };
  const shown = useRef(recipe);
  useLayoutEffect(() => {
    if (shown.current === recipe) return;
    shown.current = recipe;
    if (open) toTop();
  }, [recipe, open]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const close = (
    <button type="button" className="btn btn--ghost rec__close" onClick={() => onClose()}>
      {copy.close}
    </button>
  );
  const back = recipe && !only && (
    <button type="button" className="rec__back" onClick={() => pick(null)}>
      <span aria-hidden="true">←</span> {copy.back}
    </button>
  );
  const title = (
    <h2 id="rec-title" ref={heading} tabIndex={-1} className="rec__title">
      {recipe ? recipe.title : copy.name}
    </h2>
  );
  const feeds = recipe && <Feeds key={recipe.id} people={people} onChange={setPeople} />;

  return (
    <dialog ref={ref} className={`rec${sheet ? ' rec--sheet' : ''}`} data-lenis-prevent aria-labelledby="rec-title">
      {/* phones pin the title, Feeds and Close at the top of the sheet; elsewhere the title scrolls away
          and Close and Feeds stay */}
      {sheet ? (
        <div className="rec__head">
          {title}
          {close}
          {recipe && (
            <div className="rec__row">
              {feeds}
              {back}
            </div>
          )}
        </div>
      ) : (
        <>
          <div className={`rec__bar${back ? '' : ' rec__bar--bare'}`}>
            {back}
            {close}
          </div>
          <div className="rec__intro">
            {title}
            {recipe && <p className="rec__desc">{recipe.description}</p>}
          </div>
          {feeds && <div className="rec__pin">{feeds}</div>}
        </>
      )}

      {recipe ? (
        <div className="rec__body">
          {sheet && <p className="rec__desc">{recipe.description}</p>}
          <h3 className="label rec__h">{copy.ingredients}</h3>
          <ul className="rec__weights">
            {recipe.ingredients.map((it) => (
              <li key={it.id}>
                <Grams g={scale(it.g, people, recipe.servings)} still={still} />
                <span>
                  {it.name}
                  {it.count && <span className="rec__count"> · {formatCount(scale(it.count, people, recipe.servings), it.unit)}</span>}
                </span>
              </li>
            ))}
          </ul>
          <h3 className="label rec__h">{copy.steps}</h3>
          <ol className="rec__steps">
            {recipe.steps.map((s) => (
              <li key={s.title}>
                <h4>
                  {s.title}
                  {s.time && <span className="rec__time">{s.time}</span>}
                </h4>
                <p>
                  <Text text={s.text} recipe={recipe} people={people} still={still} />
                </p>
              </li>
            ))}
          </ol>
          <h3 className="label rec__h">{copy.notes}</h3>
          <ul className="rec__notes">
            {recipe.notes.map((n) => (
              <li key={n}>
                <Text text={n} recipe={recipe} people={people} still={still} />
              </li>
            ))}
          </ul>
          {copy.footnotes.map((f) => (
            <p key={f} className="rec__foot">
              {f}
            </p>
          ))}
        </div>
      ) : (
        <ul className="rec__list">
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
    </dialog>
  );
}
