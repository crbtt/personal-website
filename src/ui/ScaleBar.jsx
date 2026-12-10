import { useEffect, useRef } from 'react';
import { scaleSteps } from '../content.js';

// Always-visible scale bar. Shows the current power of ten; each step jumps to its beat.
// `readout` is the live value (e.g. 10⁻² m); `activeStep` the step currently at rest or nearest.
//
// On desktop it is a slim rail of ticks at the right edge: only the active step's caption shows,
// beside the rail, and hovering or focusing it shows every step. The steps after the zoom (the
// first label without a number: data, system, door) are set apart as chapters, not more scales.
//
// Below 1024 px the steps are a horizontal strip that can overflow. The active step is kept
// centred in it, and `data-more` marks which edges have hidden steps so CSS can fade them.

const firstChapter = scaleSteps.findIndex((s) => !/\d/.test(s.label));

// Centre the active step in the strip. Scrolls only the strip itself, never the page (which
// scrollIntoView could do), and only when it overflows.
function centre(el, animate) {
  const btn = el?.querySelector('[aria-current="step"]');
  if (!btn || el.scrollWidth - el.clientWidth <= 1) return;
  const e = el.getBoundingClientRect();
  const b = btn.getBoundingClientRect();
  const left = el.scrollLeft + (b.left - e.left) - (e.width - b.width) / 2;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  el.scrollTo({ left, behavior: animate && !reduced ? 'smooth' : 'auto' });
}

export default function ScaleBar({ activeStep, readout, onJump }) {
  const stepsRef = useRef(null);

  // Mark the edges that hide steps (none when the strip fits, or in the vertical desktop bar),
  // and re-centre the active step when the strip resizes.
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
    const ro = new ResizeObserver(() => {
      update();
      centre(el, false);
    });
    ro.observe(el);
    return () => {
      el.removeEventListener('scroll', update);
      ro.disconnect();
    };
  }, []);

  useEffect(() => {
    centre(stepsRef.current, true);
  }, [activeStep]);

  return (
    <nav className="scalebar" aria-label="Scale: jump to a part of the story">
      <p className="scalebar__readout" aria-live="off">
        <span className="label">Scale</span>
        <span className="scalebar__value">{readout}</span>
      </p>
      <ol className="scalebar__steps" ref={stepsRef}>
        {scaleSteps.map((s, i) => (
          <li key={s.id} className={i === firstChapter ? 'is-chapter' : undefined}>
            <button
              type="button"
              className={`scalebar__step${activeStep === s.id ? ' is-active' : ''}${s.id === 'door' ? ' is-warm' : ''}`}
              aria-current={activeStep === s.id ? 'step' : undefined}
              onClick={() => onJump(s.id)}
            >
              <span className="scalebar__tick" aria-hidden="true" />
              <span className="scalebar__text">
                <span className="scalebar__label">{s.label}</span>
                <span className="scalebar__caption">{s.caption}</span>
              </span>
            </button>
          </li>
        ))}
      </ol>
    </nav>
  );
}
