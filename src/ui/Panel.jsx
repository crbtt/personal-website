import { person, contact, handoff } from '../content.js';

// Set to false once every [confirm] item has been checked.
export const SHOW_CONFIRM_MARKERS = true;

export function Pending() {
  if (!SHOW_CONFIRM_MARKERS) return null;
  return (
    <span className="pending" title="Placeholder until confirmed">
      confirm
    </span>
  );
}

function Readout({ r }) {
  if (!r) return null;
  if (r.before) {
    return (
      <figure className="readout">
        <div className="readout__well readout__well--ba">
          <span className="readout__before">
            <span className="sr-only">Before: </span>
            {r.before}
          </span>
          <span className="readout__arrow" aria-hidden="true">
            →
          </span>
          <span className="readout__value">
            <span className="sr-only">After: </span>
            {r.after}
          </span>
        </div>
        <figcaption className="label">{r.label}</figcaption>
      </figure>
    );
  }
  return (
    <figure className="readout">
      <div className="readout__well">
        <span className="readout__value">{r.value}</span>
        {r.unit ? <span className="readout__unit">{r.unit}</span> : null}
      </div>
      <figcaption className="label">{r.label}</figcaption>
    </figure>
  );
}

export function ContactBlock({ onOpenResume }) {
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
        <button type="button" className="btn btn--ghost" onClick={onOpenResume}>
          Résumé view
        </button>
        <a className="btn btn--ghost" href={contact.resumePdf.value} download>
          PDF{contact.resumePdf.confirm && <Pending />}
        </a>
        <a className="btn btn--primary" href={labHref}>
          {handoff.label} <span aria-hidden="true">→</span>
        </a>
      </div>
    </div>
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

export default function Panel({ beat, onOpenResume, headingLevel = 2 }) {
  const H = `h${headingLevel}`;
  const cls = `panel${beat.warm ? ' panel--warm' : ''}${beat.transition ? ' panel--transition' : ''}${beat.bare ? ' panel--bare' : ''}${beat.contact ? ' panel--contact' : ''}`;
  const body = (
    <>
      <p className="kicker">
        <span className="led" aria-hidden="true" />
        {beat.kicker}
      </p>
      <H id={`beat-${beat.id}-h`} className="panel__headline">
        {beat.headline}
      </H>
      {beat.lines.map((l, i) => (
        <p key={i} className="panel__line">
          {l}
        </p>
      ))}
      {beat.showRole && (
        <p className="panel__role label">
          {person.currentRole.title} · {person.currentRole.org} · {person.location}
          {person.currentRole.confirm && <Pending />}
        </p>
      )}
      <Readout r={beat.readout} />
      {beat.stats && (
        <ul className="stats">
          {beat.stats.map((s) => (
            <li key={s.label}>
              <span className="stats__v">{s.value}</span>
              <span className="label">{s.label}</span>
            </li>
          ))}
        </ul>
      )}
      {beat.link && (
        <p className="panel__link">
          <a href={beat.link.href} target="_blank" rel="noreferrer">
            {beat.link.label}
          </a>
        </p>
      )}
      {beat.credit && <p className="panel__credit">{beat.credit}</p>}
      {beat.more && (
        <details className="more">
          <summary>More</summary>
          <ul>
            {beat.more.map((m, i) => (
              <li key={i}>{m}</li>
            ))}
          </ul>
        </details>
      )}
      {beat.contact && <ContactBlock onOpenResume={onOpenResume} />}
    </>
  );
  return (
    <article className={cls} aria-labelledby={`beat-${beat.id}-h`}>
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
