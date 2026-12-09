import { LOOKS, lookId } from '../scene/looks.js';

// Review-only switcher between visual directions. Shown when the URL has ?look=…, so the
// public page is unaffected until a direction is chosen.
export default function LookSwitcher() {
  const show = typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('look');
  if (!show) return null;
  return (
    <nav className="look-switcher" aria-label="Visual direction (review)">
      <span className="label">Direction</span>
      {Object.entries(LOOKS).map(([id, l]) => (
        <a key={id} href={`?look=${id}${window.location.hash}`} aria-current={id === lookId ? 'true' : undefined} title={l.blurb}>
          {l.label}
        </a>
      ))}
    </nav>
  );
}
