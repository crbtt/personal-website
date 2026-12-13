import { useEffect, useRef } from "react";
import { person, contact, resume } from "../content.js";
import { Pending, Featured } from "./Panel.jsx";

// The quick-read path: a plain, printable résumé. It opens as a page under the site's top bar
// (a non-modal <dialog>, so the nav stays usable; the rest of the page is made inert by App),
// arriving as the camera lands on the printed copy on John's desk.
const touch = typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches;

export default function ResumeView({ open, onClose }) {
  const ref = useRef();
  const closeBtn = useRef();
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) {
      d.show();
      d.scrollTop = 0;
      closeBtn.current?.focus({ preventScroll: true });
    }
    if (!open && d.open) d.close();
  }, [open]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  return (
    <dialog
      ref={ref}
      className="resume"
      data-lenis-prevent
      aria-labelledby="resume-title"
    >
      <div className="resume__sheet">
        <div className="resume__bar">
          <span className="label">Certificate of analysis · quick read</span>
          <span className="resume__actions">
            <button
              type="button"
              className="btn btn--ghost"
              onClick={() => window.print()}
            >
              Print
            </button>
            <a
              className="btn btn--ghost"
              href={(import.meta.env.BASE_URL || "/") + contact.resumePdf.value}
              // Phones open the PDF in the browser's viewer (Back returns here) rather than
              // downloading it: in-app browsers (LinkedIn, Gmail) often ignore a download link,
              // and Safari would ask where to save it.
              download={touch ? undefined : true}
            >
              PDF{contact.resumePdf.confirm && <Pending />}
            </a>
            <button
              ref={closeBtn}
              type="button"
              className="btn btn--primary"
              onClick={() => onClose()}
            >
              Close
            </button>
          </span>
        </div>
        <div className="resume__body">
          <header className="resume__head">
            <h2 id="resume-title">{person.name}</h2>
            <p className="resume__headline">{person.headline}</p>
            <p className="resume__meta">
              {person.currentRole.title}
              {person.currentRole.confirm && <Pending />} ·{" "}
              {person.currentRole.org} · {person.location}
            </p>
            <p className="resume__meta">
              <a href={`mailto:${contact.email.value}`}>
                {contact.email.value}
              </a>
              {contact.email.confirm && <Pending />} ·{" "}
              <a href={contact.linkedin} target="_blank" rel="noreferrer">
                LinkedIn
              </a>{" "}
              ·{" "}
              <a href={contact.github.value} target="_blank" rel="noreferrer">
                GitHub
              </a>
              {contact.github.confirm && <Pending />}
            </p>
            <p>{person.shortBio}</p>
          </header>

          <section aria-labelledby="r-exp">
            <h3 id="r-exp">Experience</h3>
            {resume.experience.map((e) => (
              <div key={e.org} className="resume__org">
                <h4>{e.org}</h4>
                {e.roles.map((r) => (
                  <div key={r.title} className="resume__role">
                    <p className="resume__role-head">
                      <strong>{r.title}</strong>
                      {r.confirm && <Pending />}{" "}
                      <span className="resume__dates">{r.dates}</span>
                    </p>
                    <ul>
                      {r.highlights.map((h) => (
                        <li key={h}>{h}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            ))}
          </section>

          <section aria-labelledby="r-pub">
            <h3 id="r-pub">Publications</h3>
            {resume.publications.map((p) => (
              <p key={p.href} className="citation">
                {p.citation.split("Corbett J").map((part, i, arr) =>
                  i < arr.length - 1 ? (
                    <span key={i}>
                      {part}
                      <strong>Corbett J</strong>
                    </span>
                  ) : (
                    <span key={i}>{part}</span>
                  ),
                )}{" "}
                <a href={p.href} target="_blank" rel="noreferrer">
                  {p.href.replace("https://", "")}
                </a>
                <br />
                <span className="resume__note">
                  Contribution: {p.contribution}
                </span>
              </p>
            ))}
            <h3>Talks</h3>
            <ul>
              {resume.talks.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="r-skills">
            <h3 id="r-skills">Skills</h3>
            <dl className="skills">
              {resume.skills.map((g) => (
                <div key={g.domain}>
                  <dt>{g.domain}</dt>
                  <dd>{g.items.join(", ")}</dd>
                </div>
              ))}
              <div>
                <dt>Languages</dt>
                <dd>{resume.languages}</dd>
              </div>
            </dl>
          </section>

          <Featured className="featured--resume" />

          <section aria-labelledby="r-edu">
            <h3 id="r-edu">Education</h3>
            <ul>
              {resume.education.map((e) => (
                <li key={e}>{e}</li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </dialog>
  );
}
