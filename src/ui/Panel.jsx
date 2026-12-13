import { person, contact, handoff, press, beats, workExample, signalToNoise, deskNav } from '../content.js';
import { countable, formatCount } from './countUp.js';
import { track } from '../analytics.js';

// "Work example · 2 of 6": beats with an `example` number (content.js) are examples of John's work.
const EXAMPLES = beats.filter((b) => b.example).length;

// Set to false once every [confirm] item has been checked.
export const SHOW_CONFIRM_MARKERS = true;

// A line is a string, or { text, confirm } for wording still waiting on John.
const Line = ({ l }) => (typeof l === 'string' ? l : <>{l.text}{l.confirm && <Pending />}</>);

export function Pending() {
  if (!SHOW_CONFIRM_MARKERS) return null;
  return (
    <span className="pending" title="Placeholder until confirmed">
      confirm
    </span>
  );
}

// The value of a readout. With `animate` (the 3D run, motion allowed) and a plain number, the real
// value stays in the DOM for screen readers and an aria-hidden copy counts up over it (countUp.js).
function Value({ text, animate, children }) {
  const c = animate ? countable(text) : null;
  if (!c) return <span className="readout__value">{children}{text}</span>;
  return (
    <span className="readout__value">
      <span className="readout__real">
        {children}
        {text}
      </span>
      <span className="readout__count" aria-hidden="true">
        {formatCount(c, 0)}
      </span>
    </span>
  );
}

function Readout({ r, animate }) {
  if (!r) return null;
  const text = r.before ? r.after : r.value;
  const counts = animate && countable(text);
  // `cite`: a citation rather than a number (the paper's title as the value), set smaller so it wraps
  const cls = `readout${counts ? ' readout--count' : ''}${r.cite ? ' readout--cite' : ''}`;
  if (r.before) {
    return (
      <figure className={cls} data-value={counts ? text : undefined}>
        <div className="readout__well readout__well--ba">
          <span className="readout__before">
            <span className="sr-only">Before: </span>
            {r.before}
          </span>
          <span className="readout__arrow" aria-hidden="true">
            →
          </span>
          <Value text={text} animate={animate}>
            <span className="sr-only">After: </span>
          </Value>
        </div>
        <figcaption className="label readout__label">{r.label}</figcaption>
      </figure>
    );
  }
  // a citation links to the paper
  const value = r.href ? (
    <a className="readout__cite-link" href={r.href} target="_blank" rel="noreferrer">
      <Value text={text} animate={false} />
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  ) : (
    <Value text={text} animate={animate} />
  );
  return (
    <figure className={cls} data-value={counts ? text : undefined}>
      <div className="readout__well">
        {value}
        {r.unit ? <span className="readout__unit">{r.unit}</span> : null}
      </div>
      <figcaption className="label readout__label">{r.label}</figcaption>
    </figure>
  );
}

// The system share sheet (Messages, Mail, LinkedIn…), on touch devices that have one; desktops keep
// the card as it was. Shares the site's front page, not whatever beat or page is open.
const canShare = typeof navigator !== 'undefined' && !!navigator.share && typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches;
const share = () => {
  track('share', 'Opened the share sheet');
  // the base is relative ('./'), so resolve it against the page: the front page without ?query or #hash
  const url = new URL(import.meta.env.BASE_URL || '/', window.location.href).href;
  navigator.share({ title: document.title, url }).catch(() => {
    /* the visitor closed the sheet */
  });
};

export function ContactBlock({ onOpenResume, onOpenGame, gameLink = false }) {
  const base = import.meta.env.BASE_URL || '/';
  const labHref = base + handoff.href.replace(/^\//, '') + '/';
  return (
    <div className="contact">
      <ul className="contact__list">
        <li>
          <span className="label">Email</span>
          <a href={`mailto:${contact.email.value}`}>{contact.email.value}</a>
          {contact.email.confirm && <Pending />}
        </li>
        <li>
          <span className="label">LinkedIn</span>
          <a href={contact.linkedin} target="_blank" rel="noreferrer">
            linkedin.com/in/john--corbett
          </a>
        </li>
        <li>
          <span className="label">GitHub</span>
          <a href={contact.github.value} target="_blank" rel="noreferrer">
            {contact.github.label}
          </a>
          {contact.github.confirm && <Pending />}
        </li>
      </ul>
      <div className="contact__actions">
        <button type="button" className="btn btn--primary" onClick={onOpenResume}>
          View résumé
        </button>
        <a className="btn btn--ghost" href={labHref} title={handoff.note}>
          {handoff.label} <span aria-hidden="true">→</span>
        </a>
        <span className="contact__note label">{handoff.note}</span>
      </div>
      {canShare && (
        <p className="contact__share">
          <button type="button" className="contact__share-btn" onClick={share}>
            {contact.share.label}
          </button>
        </p>
      )}
      {gameLink && onOpenGame && (
        <p className="contact__game">
          <a href="#signal-to-noise" onClick={(e) => (e.preventDefault(), onOpenGame())}>
            {signalToNoise.link}
          </a>
        </p>
      )}
    </div>
  );
}

// Public write-ups about John, shown as link cards on the desk (contact) card and in the résumé view.
export function Featured({ className = '' }) {
  return (
    <section className={`featured ${className}`} aria-label="Featured in">
      <p className="label featured__label">Featured in</p>
      <ul className="featured__list">
        {press.map((p) => (
          <li key={p.href}>
            <a href={p.href} target="_blank" rel="noreferrer">
              <span className="featured__title">
                {p.title} <span aria-hidden="true">↗</span>
              </span>
              <span className="featured__note">
                {p.note} · <span className="featured__source">{p.source}</span>
              </span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

// The contact card leads with a photo: the last frame of the run is a person, not a room.
function Portrait() {
  const base = import.meta.env.BASE_URL || '/';
  const p = person.portrait;
  return (
    <figure className="portrait">
      <picture>
        <source srcSet={base + p.webp} type="image/webp" />
        <img src={base + p.jpg} alt={p.alt} width="720" height="900" loading="lazy" decoding="async" />
      </picture>
      <figcaption className="label">
        {person.name} · {person.location}
      </figcaption>
    </figure>
  );
}

// The panel's optional parts. `compact` (the 3D run on phones) docks the panel as a short sheet:
// kicker, headline and readout, with the rest behind a "Details" toggle, so the scene keeps most of
// the screen. Beats without a readout (the opening) keep their stats in view instead. The static page
// and the no-JS prerender always show everything.
function parts(beat, compact) {
  const lines = beat.lines.map((l, i) => (
    <p key={i} className="panel__line">
      <Line l={l} />
    </p>
  ));
  // the opening's "Recently:" list
  if (beat.recent) {
    lines.push(
      <div key="recent" className="panel__recent">
        <p className="panel__recent-label">{beat.recent.label}</p>
        <ul className="panel__bullets panel__bullets--recent">
          {beat.recent.items.map((r, i) => (
            <li key={i}>
              <Line l={r} />
            </li>
          ))}
        </ul>
      </div>
    );
  }
  // `more`: résumé-style bullets under the lines (on phones, inside the "Details" toggle)
  const more = beat.more ? (
    <ul className="panel__bullets">
      {beat.more.map((m, i) => (
        <li key={i}>
          <Line l={m} />
        </li>
      ))}
    </ul>
  ) : null;
  const aboutList = beat.about ? (
    <ul className="panel__about">
      {beat.about.map((a, i) => (
        <li key={i}>
          <Line l={a} />
        </li>
      ))}
    </ul>
  ) : null;
  // the desk card: a short bio behind its own toggle (the desk props show it too)
  const about = aboutList ? (
    compact ? (
      aboutList
    ) : (
      <details className="more more--about">
        <summary>About me</summary>
        {aboutList}
      </details>
    )
  ) : null;
  const detail =
    lines.length > 0 || beat.showRole || (!compact && more) ? (
      <>
        {lines}
        {!compact && more}
        {beat.showRole && (
          <p className="panel__role label">
            {person.currentRole.title} · {person.currentRole.org} · {person.location}
            {person.currentRole.confirm && <Pending />}
          </p>
        )}
      </>
    ) : null;
  const stats = beat.stats ? (
    <ul className="stats">
      {beat.stats.map((s) => (
        <li key={s.label}>
          <span className="stats__v">{s.value}</span>
          <span className="label">{s.label}</span>
        </li>
      ))}
    </ul>
  ) : null;
  const rest =
    beat.link || beat.credit || (compact && (beat.more || about)) ? (
      <>
        {compact && about}
        {beat.link && (
          <p className="panel__link">
            <a href={beat.link.href} target="_blank" rel="noreferrer">
              {beat.link.label}
            </a>
          </p>
        )}
        {beat.credit && <p className="panel__credit">{beat.credit}</p>}
        {compact && more}
      </>
    ) : null;
  return { detail, stats, rest, about: compact ? null : about };
}

// Phones in the 3D run: the desk is the menu (App lays tappable labels over the résumé, the board,
// the diplomas and the monitor), so the contact card shrinks to a strip: photo, headline, the hint
// and Share. The static page and desktop keep the full card.
function DeskStrip({ beat, H }) {
  const base = import.meta.env.BASE_URL || '/';
  const p = person.portrait;
  return (
    <article className="panel panel--warm panel--desk" aria-labelledby={`beat-${beat.id}-h`}>
      <picture className="panel--desk__photo">
        <source srcSet={base + p.webp} type="image/webp" />
        <img src={base + p.jpg} alt="" width="720" height="900" loading="lazy" decoding="async" />
      </picture>
      <div className="panel--desk__body">
        <p className="kicker">
          <span className="led" aria-hidden="true" />
          {beat.kicker}
        </p>
        <H id={`beat-${beat.id}-h`} className="panel__headline">
          {beat.headline}
        </H>
        <p className="panel--desk__hint">{deskNav.hint}</p>
        {canShare && (
          <p className="contact__share">
            <button type="button" className="contact__share-btn" onClick={share}>
              {contact.share.label}
            </button>
          </p>
        )}
      </div>
    </article>
  );
}

const hideDetails = (e) => {
  const d = e.currentTarget.closest('details');
  d.open = false;
  d.closest('.panel')?.scrollTo({ top: 0 });
  d.querySelector('summary')?.focus({ preventScroll: true });
};

export default function Panel({ beat, onOpenResume, onOpenGame, gameLink, headingLevel = 2, compact = false, animate = false }) {
  const H = `h${headingLevel}`;
  if (beat.contact && compact) return <DeskStrip beat={beat} H={H} />;
  const cls = `panel${beat.warm ? ' panel--warm' : ''}${beat.transition ? ' panel--transition' : ''}${beat.bare ? ' panel--bare' : ''}${beat.contact ? ' panel--contact' : ''}${compact ? ' panel--compact' : ''}`;
  const { detail, stats, rest, about } = parts(beat, compact);
  const statsInView = !compact || !beat.readout;
  const hidden = compact && (detail || (!statsInView && stats) || rest);
  const body = (
    <>
      <p className="kicker">
        <span className="led" aria-hidden="true" />
        {beat.kicker}
        {beat.example && (
          <span className="kicker__tag">
            {workExample} · {beat.example} of {EXAMPLES}
          </span>
        )}
      </p>
      <H id={`beat-${beat.id}-h`} className="panel__headline">
        {beat.headline}
      </H>
      {!compact && detail}
      <Readout r={beat.readout} animate={animate} />
      {statsInView && stats}
      {!compact && rest}
      {hidden && (
        <details className="panel__details">
          {/* reads "Hide" while open, so it's clear how to get back to the run */}
          <summary>
            <span className="panel__details-closed">Details</span>
            <span className="panel__details-open">Hide</span>
          </summary>
          <div className="panel__details-body">
            {detail}
            {!statsInView && stats}
            {rest}
            {/* a long section scrolls the toggle out of view: a second Hide at the end closes it and
                brings the card back to its top */}
            <button type="button" className="panel__details-hide" onClick={hideDetails}>
              Hide
            </button>
          </div>
        </details>
      )}
      {beat.featured && <Featured />}
      {beat.contact && <ContactBlock onOpenResume={onOpenResume} onOpenGame={onOpenGame} gameLink={gameLink} />}
      {about}
    </>
  );
  return (
    <article className={cls} aria-labelledby={`beat-${beat.id}-h`} data-lenis-prevent={compact || beat.contact ? '' : undefined}>
      {beat.contact ? (
        <>
          <Portrait />
          <div className="panel__body">{body}</div>
        </>
      ) : (
        body
      )}
    </article>
  );
}
