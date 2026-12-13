# John Corbett — portfolio, Phase 1: the "Powers of Ten" run

A guided, scroll-driven camera move through scale: lab (10 m) → bench (1 m) → sample (10 cm) →
mass spec (1 cm → µm) → molecule (1 nm) → data → the LIMS (system) → the door → contact.
Phase 2 (the free-roam 3D lab) will live at `/lab`; a placeholder is there now.

## Run it

```bash
npm install
npm run dev       # http://localhost:5173
npm run build     # static site in dist/ (includes dist/lab/ and dist/404.html)
npm run preview
```

Deploy `dist/` to any static host (GitHub Pages, Netlify, Vercel). `base` is `./`, so it works
from a sub-path too.

## Where things live

| Path | What |
| --- | --- |
| `src/content.js` | **All text, numbers and links.** `// TODO confirm` marks placeholders. |
| `src/scene/keyframes.js` | The camera path: one keyframe per beat (zoom depth, angle, distance, target). |
| `src/scene/lab/layout.js` | The lab floor plan, shared with Phase 2. |
| `src/scene/lab/LabModel.jsx` | The lab model (room, benches, instruments, door, LIMS links). Reusable in Phase 2. |
| `src/scene/levels/*` | The zoom levels: bench, vial, mass spec, molecule/data. |
| `src/scene/Stage.jsx` | Canvas, camera rig, lights, LIMS labels. Lazy-loaded. |
| `src/App.jsx` | Scroll shell: beats, scale bar, résumé view, fallbacks. |
| `src/styles/app.css` | Wired Bench tokens and all styles. |

## How the scroll works

Native scrolling only. Each beat is a `<section>` (~1.4 screen-heights). While a section's top moves
from 95% to 20% of the viewport the camera travels to that beat; for the rest of the section the camera
rests and the text panel is pinned. Scrolling up scrubs backward. Total length is about 12 viewport-heights.

The zoom: each level is modelled at a comfortable size and drawn at scale `10^(levelDepth − d)`, where `d`
is the camera's zoom depth, so the move reads as one continuous zoom without float-precision trouble.

## Visual direction

The scene renders in the **Night shift** look by default. `?look=cleanroom` shows the parked Clean room
direction and `?look=current` the original build; with `?look` in the URL a small switcher appears.
Config lives in `src/scene/looks.js`.

## Fallbacks

- `prefers-reduced-motion` or no WebGL: a calm static page, one SVG still per scale level.
- Mobile (< 768 px): lighter scene, panels docked at the bottom, horizontal scale bar.
- No JavaScript: the full content and résumé are injected into `index.html` at build time.

## Analytics

Anonymous visit counts with [GoatCounter](https://www.goatcounter.com): no cookies, nothing stored on
the visitor's device, no personal data. Everything is in `src/analytics.js`, and it stays off until
`GOATCOUNTER_CODE` is set there (sign up at goatcounter.com and use the site code you pick). It never
counts in `npm run dev`, on localhost, or when the browser sends Do Not Track or Global Privacy
Control. A footer line (`analyticsNote` in `content.js`) says so when it's on.

Besides page views it records these events, each at most once per visit:

- `beat/<id>`: reached that beat. The drop-off between beats shows where people stop scrolling.
- `page/<id>`: opened the résumé, a pinboard page (`press`, `talks`, `edu`) or the game.
- `out/…`: `email`, `linkedin`, `github`, `resume-pdf`, or the host of any other link out.
- `mode/3d-phone`, `mode/stills-desktop`, …: how the visit was shown.
- `stills/<reason>`: started on or switched to the stills (`slow`, `lost`, `saver`,
  `reduced-motion`, `no-webgl`), and `stills/try-3d`.
- `share`, `game/finished`.

## Résumé PDF

`public/john-corbett-resume.pdf` is printed from `resume/john-corbett-resume.html`. After editing the
HTML, rebuild it with headless Chrome and check it is still one page:

```bash
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --no-pdf-header-footer --virtual-time-budget=8000 --print-to-pdf=public/john-corbett-resume.pdf "file://$PWD/resume/john-corbett-resume.html"
```

## Before going public

- Resolve the remaining `// TODO confirm` items in `src/content.js` (DFT method detail on the molecule
  beat, the safety line on the door beat), then set `SHOW_CONFIRM_MARKERS = false` in `src/ui/Panel.jsx`.
- Set the production domain in `index.html` (og:url, og:image).
