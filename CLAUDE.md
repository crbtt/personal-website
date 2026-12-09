# Notes for Claude

John Corbett's portfolio. Phase 1 is a scroll-driven "Powers of Ten" zoom through a lab
(React 19 + Vite + three.js / react-three-fiber). Phase 2 (free-roam 3D lab) will live at `/lab`.
See README.md for the full map. To refine a Night shift beat, follow `prompt.md`.

## How a beat is wired

A "beat" is one scroll stop. Its pieces live in four places, always kept in the same order:

1. `src/content.js` → `beats[]` (text, stats) and `scaleSteps[]` (scale bar)
2. `src/scene/keyframes.js` → `keyframes[]` (camera pose; one per beat, same order)
3. `src/scene/levels/*` → the 3D geometry for that zoom level
4. `src/App.jsx` → scroll shell (`ENTER` / `SETTLE`, readout, panel pinning)

Adding, removing or reordering a beat means touching all four. Say so before editing.

## Visual direction

Night shift is the chosen look and the default (`src/scene/looks.js`, `DEFAULT_LOOK`). Clean room is
parked there in case we return to it, and `current` is the original build for reference. Reach them with
`?look=cleanroom` / `?look=current`; a review switcher shows when `?look` is in the URL. Build new
work for Night shift. It's fine if Night shift work breaks Clean room; don't spend time keeping it working,
but don't delete it.
Look plumbing: `looks.js` (config), `LookApplier.jsx` (re-skins materials by colour role),
`Post.jsx` (AO, bloom, grain, tone mapping), `geo.js` (bevelled boxes), `lab/LabDetails.jsx` (props).

## Working rules

- Work on one beat (or one transition between two beats) per change. Don't restyle beats that
  weren't asked about.
- Copy edits go in `content.js` only. Never invent facts, numbers or employers. Keep `// TODO confirm`
  markers until John confirms the value.
- Camera tweaks: change keyframe numbers, not `cameraAt()` math, unless asked.
- Shared look (colours, type, spacing) lives in `src/styles/app.css` tokens and `src/scene/palette.js`.
  Change the token, not individual components.
- Keep the fallbacks working: reduced motion / no WebGL (static stills), mobile (< 768 px), no JS.
- After any change, run `npm run build`. For visual changes, check the affected beat at desktop
  and at 390 px wide.
