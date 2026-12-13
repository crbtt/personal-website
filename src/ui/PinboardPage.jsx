import { useCallback, useEffect, useRef, useState } from 'react';

const BASE = import.meta.env.BASE_URL || '/';

// A page opened from John's pinboard (Publications and Press, Presentations): a page under the top
// bar (a non-modal <dialog>, like the résumé view; App makes the rest of the page inert), arriving
// as the camera lands on the item that was clicked. A carousel of `items`, opened on that one:
// picture, eyebrow (source or date), title, an optional location line (or, with metaLabel, any short
// detail line, without the location pin), an optional link out, a
// short summary and an optional credit. The track is native horizontal scroll-snap, so it swipes on
// touch; arrows, dots and the ← → keys turn it too, and it wraps round. Only the current slide is
// focusable. Each turn reports the slide's pinboard item (onTarget), and the camera glides to it.
export default function PinboardPage({ id, title, label, items, start, onClose, onTarget, reduced }) {
  const open = start !== null;
  const N = items.length;
  const ref = useRef();
  const track = useRef();
  const closeBtn = useRef();
  const [index, setIndex] = useState(0);
  const cur = useRef(0);
  // the slide being turned to: arrows and keys step from here, so quick presses don't stall mid-scroll
  const aim = useRef(0);

  const show = useCallback(
    (i, smooth) => {
      const t = track.current;
      if (!t) return;
      t.scrollTo({ left: i * t.clientWidth, behavior: smooth && !reduced ? 'smooth' : 'instant' });
    },
    [reduced]
  );
  const go = useCallback(
    (i) => {
      aim.current = ((i % N) + N) % N;
      show(aim.current, true);
    },
    [show, N]
  );

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) {
      d.show();
      d.scrollTop = 0;
      cur.current = aim.current = start;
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
    // settled on a slide (a swipe ends here too): that is the new starting point for the arrows
    if (Math.abs(t.scrollLeft - i * t.clientWidth) < 2) aim.current = i;
    if (i !== cur.current && i >= 0 && i < N) {
      cur.current = i;
      setIndex(i);
      onTarget?.(items[i].target);
    }
  }, [onTarget, items, N]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowRight') (e.preventDefault(), go(aim.current + 1));
      else if (e.key === 'ArrowLeft') (e.preventDefault(), go(aim.current - 1));
    };
    // keep the current slide aligned when the window changes size
    const onResize = () => show((aim.current = cur.current), false);
    window.addEventListener('keydown', onKey);
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', onResize);
    };
  }, [open, onClose, go, show]);

  const pad = (n) => String(n).padStart(2, '0');
  return (
    <dialog ref={ref} className="press" data-lenis-prevent aria-labelledby={`${id}-title`}>
      <div className="press__sheet">
        <div className="press__bar">
          <h2 id={`${id}-title`} className="press__heading">
            {title}
          </h2>
          <span className="label press__count" aria-hidden="true">
            {pad(index + 1)} / {pad(N)}
          </span>
          <button ref={closeBtn} type="button" className="btn btn--ghost press__close" onClick={() => onClose()}>
            Close
          </button>
        </div>

        <section className="press__carousel" aria-roledescription="carousel" aria-label={label}>
          <div className="press__track" ref={track} onScroll={onScroll}>
            {items.map((it, i) => (
              <article key={it.key} className="press__slide" aria-roledescription="slide" aria-label={`${i + 1} of ${N}`} inert={i !== index}>
                {it.image && (
                  <figure className="press__photo">
                    <picture>
                      {it.image.webp && <source srcSet={BASE + it.image.webp} type="image/webp" />}
                      <img src={BASE + it.image.src} alt={it.image.alt} width={it.image.w} height={it.image.h} loading={i === start ? 'eager' : 'lazy'} />
                    </picture>
                  </figure>
                )}
                <div className="press__text">
                  <p className="label press__source">{it.eyebrow}</p>
                  <h3 className="press__title">{it.title}</h3>
                  {it.meta && (
                    <p className={`label press__meta${it.metaLabel ? ' press__meta--plain' : ''}`}>
                      <span className="sr-only">{it.metaLabel || 'Location'}: </span>
                      {it.meta}
                    </p>
                  )}
                  {it.link && (
                    <a className="press__link" href={it.link} target="_blank" rel="noreferrer">
                      Read the article <span aria-hidden="true">↗</span>
                      <span className="sr-only"> (opens in a new tab)</span>
                    </a>
                  )}
                  {it.body && <p className="press__abstract">{it.body}</p>}
                  {it.note && <p className="press__note">{it.note}</p>}
                </div>
              </article>
            ))}
          </div>

          <div className="press__controls">
            <button type="button" className="press__arrow" onClick={() => go(aim.current - 1)} aria-label="Previous">
              <span aria-hidden="true">←</span>
            </button>
            <div className="press__dots">
              {items.map((it, i) => (
                <button
                  key={it.key}
                  type="button"
                  className="press__dot"
                  aria-current={i === index ? 'true' : undefined}
                  aria-label={`${i + 1}: ${it.title}`}
                  onClick={() => go(i)}
                />
              ))}
            </div>
            <button type="button" className="press__arrow" onClick={() => go(aim.current + 1)} aria-label="Next">
              <span aria-hidden="true">→</span>
            </button>
          </div>
          <p className="sr-only" aria-live="polite">
            {open ? `${index + 1} of ${N}: ${items[index].title}` : ''}
          </p>
        </section>
      </div>
    </dialog>
  );
}
