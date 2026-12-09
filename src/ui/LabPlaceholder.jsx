import { person } from '../content.js';
import Still from './Stills.jsx';

// Placeholder for Phase 2, the free-roam 3D lab.
export default function LabPlaceholder() {
  const home = import.meta.env.BASE_URL === './' ? '../' : import.meta.env.BASE_URL;
  return (
    <main className="lab-placeholder">
      <div className="lab-placeholder__inner">
        <Still step="door" />
        <p className="label">Phase 2 · the lab</p>
        <h1 className="panel__headline">The lab is still being built.</h1>
        <p className="panel__line">A free-roam 3D lab is coming here. Until then, the guided run covers everything.</p>
        <p>
          <a className="btn btn--primary" href={home}>
            ← Back to the run
          </a>
        </p>
        <p className="label">{person.name}</p>
      </div>
    </main>
  );
}
