import { useCallback, useEffect, useRef, useState } from 'react';
import { press } from '../content.js';

const BASE = import.meta.env.BASE_URL || '/';
const N = press.length;
const wrapIndex = (i) => ((i % N) + N) % N;

// Publications and Press: a page under the top bar (a non-modal <dialog>, like the résumé view; App
// makes the rest of the page inert), arriving as the camera lands on the clipping that was clicked.
// A carousel of the press write-ups, opened on that one: photo, source, title, a link to the
// article and a short abstract. The track is native horizontal scroll-snap, so it swipes on touch;
// arrows, dots and the ← → keys turn it too, and it wraps round. Only the current slide is
// focusable. Each turn tells the App (onIndex), which glides the camera to that clipping.
export default function PressView({ start, onClose, onIndex, reduced }) {
  const open = start !== null;
  const ref = useRef();
  const track = useRef();
  const closeBtn = useRef();
  const [index, setIndex] = useState(0);
  const cur = useRef(0);

  const show = useCallback(
    (i, smooth) => {
      const t = track.current;
      if (!t) return;
      t.scrollTo({ left: i * t.clientWidth, behavior: smooth && !reduced ? 'smooth' : 'instant' });
    },
    [reduced]
  );
  const go = useCallback((i) => show(wrapIndex(i), true), [show]);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) {
      d.show();
      d.scrollTop = 0;
      cur.current = start;
      setIndex(start);
      show(start, false);
      closeBtn.current?.focus({ preventScroll: true });
    }
    if (!open && d.open) d.close();
  }, [open, start, show]);

  // which slide is in view: from the track's scroll position
  const onScroll = useCallback(() => {
    const t = track.current;
    if (!t || !t.clientWidth) return;
    const i = Math.round(t.scrollLeft / t.clientWidth);
    if (i !== cur.current && i >= 0 && i < N) {
      cur.current = i;
      setIndex(i);
      onIndex?.(i);
    }
  }, [onIndex]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowRight') (e.preventDefault(), go(cur.current + 1));
      else if (e.key === 'ArrowLeft') (e.preventDefault(), go(cur.current - 1));
    };
    // keep the current slide aligned when the window changes size
    const onResize = () => show(cur.current, false);
    window.addEventListener('keydown', onKey);
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', onResize);
    };
  }, [open, onClose, go, show]);

  return (
    <dialog ref={ref} className="press" data-lenis-prevent aria-labelledby="press-title">
      <div className="press__sheet">
        <div className="press__bar">
          <h2 id="press-title" className="press__heading">
            Publications and Press
          </h2>
          <span className="label press__count" aria-hidden="true">
            {String(index + 1).padStart(2, '0')} / {String(N).padStart(2, '0')}
          </span>
          <button ref={closeBtn} type="button" className="btn btn--ghost press__close" onClick={() => onClose()}>
            Close
          </button>
        </div>

        <section className="press__carousel" aria-roledescription="carousel" aria-label="Press write-ups">
          <div className="press__track" ref={track} onScroll={onScroll}>
            {press.map((p, i) => (
              <article
                key={p.href}
                className="press__slide"
                aria-roledescription="slide"
                aria-label={`${i + 1} of ${N}`}
                inert={i !== index}
              >
                {p.image && (
                  <figure className="press__photo">
                    <img src={BASE + p.image.src} alt={p.image.alt} width={p.image.w} height={p.image.h} loading={i === start ? 'eager' : 'lazy'} />
                  </figure>
                )}
                <div className="press__text">
                  <p className="label press__source">{p.source}</p>
                  <h3 className="press__title">{p.title}</h3>
                  <a className="press__link" href={p.href} target="_blank" rel="noreferrer">
                    Read the article <span aria-hidden="true">↗</span>
                    <span className="sr-only"> (opens in a new tab)</span>
                  </a>
                  {p.abstract && <p className="press__abstract">{p.abstract}</p>}
                </div>
              </article>
            ))}
          </div>

          <div className="press__controls">
            <button type="button" className="press__arrow" onClick={() => go(index - 1)} aria-label="Previous article">
              <span aria-hidden="true">←</span>
            </button>
            <div className="press__dots">
              {press.map((p, i) => (
                <button
                  key={p.href}
                  type="button"
                  className="press__dot"
                  aria-current={i === index ? 'true' : undefined}
                  aria-label={`Article ${i + 1}: ${p.title}`}
                  onClick={() => go(i)}
                />
              ))}
            </div>
            <button type="button" className="press__arrow" onClick={() => go(index + 1)} aria-label="Next article">
              <span aria-hidden="true">→</span>
            </button>
          </div>
          <p className="sr-only" aria-live="polite">
            {open ? `Article ${index + 1} of ${N}: ${press[index].title}` : ''}
          </p>
        </section>
      </div>
    </dialog>
  );
}
