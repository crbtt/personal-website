import { scaleSteps } from '../content.js';

// Always-visible scale bar. Shows the current power of ten; each step jumps to its beat.
// `power` is the live readout (e.g. 10^-2.4 m); `activeStep` the step currently at rest or nearest.
export default function ScaleBar({ activeStep, readout, onJump }) {
  return (
    <nav className="scalebar" aria-label="Scale: jump to a part of the story">
      <p className="scalebar__readout" aria-live="off">
        <span className="label">Scale</span>
        <span className="scalebar__value">{readout}</span>
      </p>
      <ol className="scalebar__steps">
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
