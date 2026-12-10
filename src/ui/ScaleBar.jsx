import { useEffect, useRef } from 'react';
import { scaleSteps } from '../content.js';

// Always-visible scale bar. Shows the current power of ten; each step jumps to its beat.
// `power` is the live readout (e.g. 10^-2.4 m); `activeStep` the step currently at rest or nearest.
//
// Below 1024 px the steps are a horizontal strip that can overflow. The active step is kept
// centred in it, and `data-more` marks which edges have hidden steps so CSS can fade them.
export default function ScaleBar({ activeStep, readout, onJump }) {
  const stepsRef = useRef(null);

  // Mark the edges that hide steps (none when the strip fits, or in the vertical desktop bar).
  useEffect(() => {
    const el = stepsRef.current;
    if (!el) return;
    const update = () => {
      const max = el.scrollWidth - el.clientWidth;
      const more = [];
      if (max > 1) {
        if (el.scrollLeft > 1) more.push('start');
        if (el.scrollLeft < max - 1) more.push('end');
      }
      const v = more.join(' ');
      if (el.dataset.more !== v) el.dataset.more = v;
    };
    update();
    el.addEventListener('scroll', update, { passive: true });
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => {
      el.removeEventListener('scroll', update);
      ro.disconnect();
    };
  }, []);

  // Keep the active step centred in the strip. Scrolls only the strip itself (never the page,
  // which scrollIntoView could do), and only when it overflows.
  useEffect(() => {
    const el = stepsRef.current;
    const btn = el?.querySelector('[aria-current="step"]');
    if (!btn || el.scrollWidth - el.clientWidth <= 1) return;
    const e = el.getBoundingClientRect();
    const b = btn.getBoundingClientRect();
    const left = el.scrollLeft + (b.left - e.left) - (e.width - b.width) / 2;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollTo({ left, behavior: reduced ? 'auto' : 'smooth' });
  }, [activeStep]);

  return (
    <nav className="scalebar" aria-label="Scale: jump to a part of the story">
      <p className="scalebar__readout" aria-live="off">
        <span className="label">Scale</span>
        <span className="scalebar__value">{readout}</span>
      </p>
      <ol className="scalebar__steps" ref={stepsRef}>
        {scaleSteps.map((s) => (
          <li key={s.id}>
            <button
              type="button"
              className={`scalebar__step${activeStep === s.id ? ' is-active' : ''}${s.id === 'door' ? ' is-warm' : ''}`}
              aria-current={activeStep === s.id ? 'step' : undefined}
              onClick={() => onJump(s.id)}
            >
              <span className="scalebar__tick" aria-hidden="true" />
              <span className="scalebar__label">{s.label}</span>
              <span className="scalebar__caption">{s.caption}</span>
            </button>
          </li>
        ))}
      </ol>
    </nav>
  );
}
