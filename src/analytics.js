// Privacy-friendly visit counts with GoatCounter (goatcounter.com): no cookies, no personal data,
// nothing stored on the visitor's device. It records the page, referrer, browser, screen size and
// country, plus the events below, so we can see how far people get through the run.
//
// Off until GOATCOUNTER_CODE is set (README → Analytics). Never counts in `npm run dev`, on
// localhost, or for visitors whose browser sends Do Not Track or Global Privacy Control.
//
// Events (each counted at most once per visit, so the numbers read as "visits that ..."):
//   beat/<id>         reached that beat (the furthest beats show where people stop)
//   page/<id>         opened the résumé, a pinboard page, the game or the recipes
//   out/<where>       followed a link out: email, linkedin, github, resume-pdf, or the site's host
//   mode/<mode>       how the visit was shown: 3d or stills, on a phone or desktop
//   stills/<reason>   switched to the stills (slow, lost, saver) or back (try-3d)
//   share, game/finished

export const GOATCOUNTER_CODE = 'johncorbett'; // dashboard: https://johncorbett.goatcounter.com

const LOCAL = /^(localhost|127\.|0\.0\.0\.0|\[::1\]|.*\.local$)/;

export const analyticsOn =
  !!GOATCOUNTER_CODE &&
  import.meta.env.PROD &&
  typeof window !== 'undefined' &&
  !LOCAL.test(window.location.hostname) &&
  navigator.doNotTrack !== '1' &&
  navigator.globalPrivacyControl !== true;

const queue = [];
const seen = new Set();
let started = false;

const send = ({ path, title }) => window.goatcounter.count({ path, title, event: true });

export function track(path, title = path) {
  if (!analyticsOn || seen.has(path)) return;
  seen.add(path);
  if (window.goatcounter?.count) send({ path, title });
  else queue.push({ path, title });
}

// Links out, wherever they are on the page (cards, résumé, pinboard pages, footer).
function outbound(e) {
  const a = e.target.closest?.('a[href]');
  if (!a) return;
  const href = a.getAttribute('href');
  if (href.startsWith('mailto:')) return track('out/email', 'Email link');
  let url;
  try {
    url = new URL(href, window.location.href);
  } catch {
    return;
  }
  if (/\.pdf$/i.test(url.pathname)) return track('out/resume-pdf', 'Résumé PDF');
  if (url.origin === window.location.origin) return;
  const host = url.hostname.replace(/^www\./, '');
  if (/(^|\.)linkedin\.com$/.test(host)) return track('out/linkedin', 'LinkedIn');
  if (/(^|\.)github\.com$/.test(host)) return track('out/github', 'GitHub');
  track(`out/${host}`, `Link out: ${host}`);
}

// Loads GoatCounter's script once the page has loaded, so it never delays the first paint. It counts
// the page view itself; queued events go out once it's ready.
export function startAnalytics() {
  if (!analyticsOn || started) return;
  started = true;
  document.addEventListener('click', outbound, { capture: true });
  const load = () => {
    const s = document.createElement('script');
    s.async = true;
    s.src = 'https://gc.zgo.at/count.js';
    s.dataset.goatcounter = `https://${GOATCOUNTER_CODE}.goatcounter.com/count`;
    s.onload = () => queue.splice(0).forEach(send);
    document.head.appendChild(s);
  };
  if (document.readyState === 'complete') load();
  else window.addEventListener('load', load, { once: true });
}
