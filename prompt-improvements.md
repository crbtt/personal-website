# Prompt: improvements to the scroll run

Paste this into a new Claude session opened on this repo and fill in the blank at the top.
Do **one item per session** (one branch, one reviewable change). Items are ranked by how much they
improve the run for a first-time visitor; the earlier ones are mostly about flow and readability, the
later ones about polish, speed and launch.

This file sits alongside `prompt.md`. `prompt.md` is for making one beat look real. This file is for
everything around the beats: pacing, transitions, UI, mobile, loading and sharing. When an item is
about one beat's look, follow `prompt.md`'s process for that beat as well.

## Status (updated 2026-12-09)

| | Items |
|---|---|
| Done, on `main` | 1–9, 11–20 (each item below says what was built and what's still unchecked) |
| Partly open | 18 (lazy lower levels skipped), 20 (domain and `og.jpg`) |
| Removed | 10 (end card and "Replay"): the end of the run and the "Explore lab →" button wait on Phase 2 (`/lab`) and where the site goes after it. John is returning to Phase 2 before the site goes live, so don't redesign the contact beat's actions or the footer here. |

### Notes for the next agent

- **Branching.** Every item so far was merged into `main`. Start each new item from `main` on a
  `run/<short-name>` branch. The repo is **public**: don't commit `.claude/`, local screenshots or
  anything personal beyond what `content.js` already shows.
- **The soft snap moves mid-transition screenshots.** It snaps to a rest 160 ms after scrolling stops.
  To hold a transition frame, dispatch `new PointerEvent('pointerdown', { pointerType: 'mouse' })` on
  `window` first (a held mouse button pauses the snap), and `pointerup` when done. This is for the test
  page only, never the code.
- **The in-app browser pane can run the 3D scene at about 1 fps.** Wait about 4 s after each scroll
  before a screenshot, or read values from the DOM. A full sweep in 2% steps doesn't fit in one script
  call. Check curves numerically (they're pure functions of `t`), then spot-check.
- **Measuring contrast.** In dev, `window.__probeCanvas({ x, y, width, height })` resolves with the
  finished frame's pixels under that rect (see item 13).
- **Data → system now has its own machinery** (`pullback.js`, `DataBeacon`, `pullGate`). Anything
  that positions lab-scale things during `t` 5 → 6 must add `pullbackAt(t).lab`, as the practical
  lights and LIMS labels do.
- **Hidden pane.** When `document.visibilityState` is `hidden`, the browser runs no animation
  frames and no smooth scrolls: Warmup never starts (the 5 s fallback lifts the loader) and
  `scrollTo({ behavior: 'smooth' })` doesn't move. Show the pane, or check with instant scrolls.
- **Scale bar.** Desktop is a 52 px rail (item 4); the subject-framing check is "no hero object
  under x > innerWidth − 2vw − 52". Hover chips can't use `backdrop-filter` (nested inside the
  rail's, Chromium drops them).
- **Panels.** Opacity and lift come from `--o` / `--y` (item 1), the parts' stagger from `--reveal` (item 3). On phones in the 3D run, panels are
  `compact` (item 6), and the content splits into `parts(beat)` in `Panel.jsx`.

---

**Item:** `__` (one of the open items above)
**My notes (optional):** ____

Read `CLAUDE.md`, `README.md` and the item below, then work on that item and nothing else.

## Rules for every item

- Follow `CLAUDE.md`. In particular: one beat or one transition per change. Copy edits only in
  `content.js`, with no new facts, numbers or employers, and every `// TODO confirm` kept. Camera
  tweaks change keyframe numbers, not `cameraAt()`. Shared look changes go in tokens (`app.css`,
  `palette.js`, `looks.js`), not in individual components.
- **Items marked ⚠ four places** add, remove or reorder something that lives in `content.js`,
  `keyframes.js`, `levels/*` and `App.jsx`. Say so and list the edits before making them.
- **Night shift only.** Don't spend time on Clean room (`?look=cleanroom`), and don't delete it.
- **Fallbacks still work:** reduced motion / no WebGL (static stills), mobile under 768 px, no JS
  (the prerendered content in `vite.config.js`).
- **Performance budget** (from `prompt.md`): 60 fps on a recent laptop, 30 fps or better on a mid-range
  phone in `lite` mode. If the Stage chunk grows by more than about 50 KB gzipped, say how much and why.
- **Finish:** `npm run build` passes. Screenshot before and after at 1440 × 900 and 390 × 844. Commit on
  a branch named `run/<short-name>`.

### Screenshot positions

The soft snap (item 2) pulls the page to a rest when scrolling stops; hold it off as described in
"Notes for the next agent" before shooting a transition.

A beat is **at rest** while its section's top is between 20% of the viewport and −45% (the next
section's top reaching 95%). Use `offsetTop + 0.1 × innerHeight` for a rest shot. The script in
`prompt.md` uses `+ 0.6 × innerHeight`, which is 15% into the *next* transition, so its shots show the
next panel fading in. To shoot transition fraction `k` into beat `i`, scroll to
`sections[i].offsetTop − innerHeight × (0.95 − 0.75 × k)`.

---

## A. Flow and pacing

### 1. One panel on screen at a time ✅ done (`e859442`)

**Done.** `App.jsx` → `panelFade(t, i, n)` gives each panel's opacity from the eased beat position
`t`, using the formula above. A second panel never goes above about 0.03 opacity (checked numerically
over every `t`, and at each transition's 30/50/70% points in the browser at 1440 × 900 and 390 × 844).
Panels also rise 12 px into place and lift 12 px away through `--y`, and ignore clicks while
nearly invisible. Whatever item 3 adds should build on `--o` / `--y`, not replace them.

### 2. Soft snap to the nearest rest ✅ done (`7ff2339`)

**Done.** `App.jsx`, the "Soft snap" effect. After 160 ms of quiet with no finger or mouse button
down, if `t` is 12–88% into a transition, it eases to the nearest rest over 0.9 s, leaning the way the
visitor was going. It moves only to the edge of that beat's rest zone (`restRange(i)`), not to the
section top. One Lenis path covers wheel and touch, and Lenis already stops on touch, so there's no
separate `scrollend` handler. Wheel, key, touch or click cancels the snap and resets Lenis. It never
snaps with the résumé open, during the dive, or with reduced motion (no Lenis). The snap expires after
1 s, so a `scrollTo` that replaces it (a topbar jump) can't leave it stuck.
Not yet checked by hand: cancelling mid-snap with the wheel, and touch momentum on a real phone.

### 3. Panel entrance choreography, with readouts that count up ✅ done (`f7d5b80`)

**Done.** App sets `--reveal` (the panel's fade-in, `fin`) next to `--o`. In `app.css` the direct
children of `.panel` / `.panel__body` get `--i` by class (kicker 0, headline 1, lines 2, readout 3,
stats/contact 4, link/credit/More/Details 5) and follow `--reveal` 0.08 apart, so parts inside a
closed Details toggle don't animate. `src/ui/countUp.js`: readouts with a plain number count up over
900 ms the first time the panel's opacity passes 0.9 (`data-counted` on the panel, once per visit);
`2024` and `0` don't count. Before → after strikes `4 hours` (a scaled line) for 320 ms, then
counts `13 min`. The real value stays in the DOM (transparent while counting) and the counting copy
is `aria-hidden`. Panel takes `animate` (App passes `immersive`), so the static page, reduced motion
and the prerender are unchanged. The stagger is scroll-driven, not timed, so a fast scroll shows it
quickly and the snap's 0.9 s glide sets the pace at rest.
Not yet checked by hand: how the count reads at 60 fps (the pane ran it at a few fps).

<details><summary>Original brief</summary>


**What's wrong.** Panels only fade. Award-level scroll sites stagger the type in: kicker, headline,
body, then the number. The readout wells (`2 weeks`, `0 of 3,243`, `~165,000`) are the strongest proof
on the page and arrive static.
(Since items 1 and 6: drive the stagger alongside the existing `--o` / `--y`, and remember that on phones
the lines and stats may be inside the closed "Details" toggle, so only the visible parts should animate.)

**How.**
- In `Panel.jsx`, give the kicker, headline, lines, readout and stats a `--i` index. In `app.css`, drive
  `opacity` and `translate` from a `--reveal` property (0 → 1) that `App.jsx` sets on the panel next to `--o`,
  with each child delayed by `--i × 0.08` of the reveal range. Pure CSS, no React re-renders on scroll.
- Readouts: when a panel's reveal first crosses 0.9, count the numeric part up over 900 ms (ease-out,
  tabular numerals). Parse only plain numbers (`2`, `0`, `13`, `~165,000` → keep `~` and commas). For the
  before → after readout, strike through `4 hours` first, then count `13 min` up.
- The real value stays in the DOM for screen readers; the animated copy is `aria-hidden`. No counting with
  reduced motion or in the static page.

**Done when.** Each panel's arrival reads as one short sequence (about 600 ms) at rest, and scrolling back
up and down again doesn't replay the count-up more than once per visit.

</details>

### 4. Desktop scale bar: a slim rail that doesn't cover the subject ✅ done (`6e6e444`)

**Done.** At 1024 px and up (`@media (min-width: 1024px)` in `app.css`) the scale bar is a 52 px
rail: "Scale" and the live readout (12 px, wraps for "the system") on top, ticks below. Only the
active step's caption shows, as a chip left of the rail; hover or focus shows every step's label and
caption. `data · system · door` sit after a short hairline with squarer ticks (`is-chapter`, the
first label without a digit). The header still says "Scale" (renaming waits for John). No keyframes
changed: at 1440 × 900 and 1280 × 800 every beat's subject is clear of the rail. The active chip
can touch the edge of the scene (the vial rack's right vial, the contact monitor's lower right).

<details><summary>Original brief</summary>


**What's wrong.** The scale bar is about 150 px wide, mid-right. The camera's view offset
(`setViewOffset(−0.17w)` in `Stage.jsx`) pushes every subject right, straight under it: it covers the
molecule, the system board's right edge and the monitor on John's desk. The last three steps (`data`,
`system`, `door`) aren't scales, so a scale bar labelled "Scale" is slightly off for them.

**How.**
- In `ScaleBar.jsx` / `app.css`, collapse the bar to a 44 px rail: the live readout on top, ticks below,
  label and caption shown on hover or focus and for the active step only.
- Split the rail visually after `1 nm` (a gap and a hairline), so `data · system · door` read as chapters
  after the zoom rather than more powers of ten. Rename the header from "Scale" only if John approves.
- Re-check each beat's framing afterwards. If a subject still sits under the rail, change that beat's
  keyframe `target`, not the view offset.

**Done when.** At 1440 × 900 and 1280 × 800, no beat's hero object is behind the rail.

</details>

### 5. Mobile scale bar: keep the active step in view ✅ done (`c84cf58`)

**Done.** The strip's overflow moved from `.scalebar` to `.scalebar__steps`. `ScaleBar.jsx` centres
the active step when it changes and when the strip resizes, scrolling only the strip (`scrollTo` on
the list rather than `scrollIntoView`, which can scroll the page too); smooth unless reduced motion.
`data-more="start end"` marks the edges hiding steps and the mask fades only those. At 375 px,
`door` is fully visible at its beat. Not yet checked by hand: the smooth scroll on a real phone.

<details><summary>Original brief</summary>


**What's wrong.** Below 1024 px the scale bar is a horizontally scrolling strip. At 390 px, `door` is
cut off at the right edge, and the active step can scroll out of view with no sign that there's more.

**How.**
- In `ScaleBar.jsx`, when `activeStep` changes, call `el.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' })`
  on the active button (`'auto'` with reduced motion).
- Add edge fades with `mask-image: linear-gradient(to right, transparent, #000 16px, #000 calc(100% − 16px), transparent)`
  on `.scalebar__steps`, only while it overflows.

**Done when.** At 390 px the active step is always fully visible and the strip clearly scrolls.

</details>

### 6. Mobile panels: a compact sheet, and stats that fit ✅ done (`3cae1c7`)

**Done.** `Panel.jsx` takes a `compact` prop (App passes `immersive && mobile`). Compact panels show
kicker, headline and readout, with lines, role, link, credit and More behind a `<details>`
"Details" toggle. The parts are built in `parts(beat)`. Beats without a readout (the opening) keep their
stats in view. Contact keeps its actions, with the portrait as a 58 px round thumbnail. The static page
and the no-JS prerender always show everything. At 390 × 844, sheets are 26–41vh and the scene keeps
58–86% of the screen; nothing overflows horizontally. Stats use `repeat(3, auto)` with
`clamp(18px, 5.4vw, 24px)`. `Stage.jsx` → `MOBILE_SHIFT` (0.1, was 0.17) raises subjects to the
window between the topbar and the sheet. An opened sheet scrolls inside itself (`data-lenis-prevent`).
Not yet checked by hand: the Details toggle and contact sheet on a real phone.

## B. Camera and transitions

### 7. A zoom you can feel: radial speed blur on decade changes ✅ done (`8e62ba6`)

**Done.** `src/scene/ZoomBlur.js` is a postprocessing `Effect` (8 samples back toward the camera
target on screen, weighted to the source pixel, `CONVOLUTION` so it gets its own pass). `Post.jsx` →
`ZoomBlur` sets strength from |Δd|/Δt through `cameraAt()` (0.014 per decade per second, capped at
0.06) and sets `BlendFunction.SKIP` at rest, which skips the pass. It runs for the first 60 frames so
its shader compiles behind the loader. Off in lite and from quality rung 1 (item 19). Not checked: how
it feels at a real 60 fps (the review pane runs ~12).

**What's wrong.** The powers-of-ten moves (lab → bench → vial → ms → molecule) change scale by whole
decades, but the frame looks the same mid-zoom as at rest. Nothing says "fast".

**How.**
- Add a small custom `postprocessing` `Effect` (`src/scene/ZoomBlur.js`): sample the frame 6–8 times along
  the vector to a centre point, weighted toward the source pixel.
- In `Post.jsx`, set its strength each frame from `|Δd| / Δt`, using `cameraAt(t).d` this frame against
  last frame, clamped and smoothed. Centre it on the camera target projected to screen space.
- Strength 0 at rest (and `BlendFunction.SKIP`, like the bench depth of field, so it costs nothing).
  Skip it in `lite` and with reduced motion.

**Done when.** A fast scroll through a zoom shows a short radial streak that's gone the moment the
camera settles; frame time at rest is unchanged.

### 8. Camera weight: a damped follow and a breathing rest ✅ done (`14f6dae`)

**Done.** John: this adds the spring layer the brief said to flag. App now writes
`scrollState.tScroll`; `Stage.jsx` → `SceneClock` (priority −1, before every other frame callback)
springs `scrollState.t` toward it with an exact critically damped step (ω = 16, no overshoot at any
frame rate), so camera, levels, tags and the pull-back all read one t. It snaps on the first frame,
after a gap over 250 ms and during the résumé dive. The soft snap and the scroll cue read `tScroll`,
so they don't wait on the spring. `cameraAt()` is untouched. Rest drift is two octaves of value noise
(~0.35° yaw, 0.25° pitch), faded mid-move; the mass-spec trip keeps its sway. Measured settle to 95%:
~400 ms in the slow pane (theory ~300 ms). Raise `SPRING_W` to tighten it.

**What's wrong.** The camera pose is a pure function of scroll (smoothed only by Lenis), so it stops
exactly when the wheel stops, with no settle. At rest the drift is a single sine on yaw and pitch, which
loops visibly.

**How.**
- In `CameraRig` (`Stage.jsx`), keep `cameraAt(t)` as the target pose and follow it with a critically damped
  spring per component (yaw, pitch, dist, fov, target xyz), stiffness about 60 and damping about 15.
  This adds a layer on top of `cameraAt()` and leaves its maths alone, but tell John before changing it.
- Replace the sines with two octaves of low-frequency noise (amplitude about 0.25°, 0.05 Hz and 0.13 Hz),
  scaled by how close to rest `t` is.
- Turn the spring off during the résumé dive, which has its own easing.
- Since items 2 and 9: the soft snap already eases into each rest, so make sure the spring doesn't add a
  second, laggier settle on top of it. The data → system pull-back keeps the core on the server's screen
  spot only if the camera follows `cameraAt()` closely there; check that segment after adding the spring.

**Done when.** Stopping the wheel mid-move gives a soft 200–300 ms settle with no overshoot past the
keyframe, and the rest drift no longer repeats visibly within 30 seconds.

### 9. Data → system: make the pull-back a match cut ✅ done (`aee753d`)

**Done.** Chose "pass through dark". For `t` 5 → 6, `src/scene/pullback.js` translates the zoom
stack so the pull-back is centred on the LIMS server (`tagAnchors.rack`) instead of the liquid
handler (the world origin). Levels get it through a new `offset` option on `useLevel`, and the
practical lights and LIMS labels add `pullbackAt(t).lab`. `cameraAt()` is untouched. The system
keyframe has a `via` at 0.45 that turns to the top-down angle while it's dark. From then on the core
holds the server's on-screen spot (checked at 1440 × 900 and 390 × 844, within 2 px of the
`rack` anchor). The core is drawn at stage level for this segment (`DataBeacon` in
`DataField.jsx`), so it outlives the data level's fade. It fades into the server's own glow by
`t ≈ 6`. Bench and vial levels are gated off for the segment (`pullGate`). `readoutFor()` tracks the
real depth (`10⁻⁸ … 10¹ m`). Open questions: the 40–60% stretch is a dark frame with just the core
(a brighter halo, or item 14, would give it more). The key light's shadow camera is fixed around
the origin, so shadows may be a little off in the last 20% while the lab is translated.

## C. Look, per beat (follow `prompt.md`'s process for these)

### 11. Door: a real outside ✅ done (`ba1daa8`)

**Done.** `src/scene/lab/DoorLight.jsx` replaces the flat amber fill: a blurred evening-sky and
corridor canvas drawn above 1 so bloom rims the opening, a light shaft cut to the shape the doorway
casts on the floor (additive sheets fading from the door), and 70 slow dust motes. The floor spill is a
little stronger. All of it follows `amber()`. Watch for NaN in these shaders: GLSL `smoothstep` with
edge0 > edge1 and `pow` of a negative base both gave a black frame through bloom.

**What's wrong.** The doorway is a flat, evenly lit beige plane. It's the emotional turn of the story
("outside the lab"), and it reads as a cardboard cut-out.

**How.**
- In `LabModel.jsx` / `LabDetails.jsx`, replace the door fill with an emissive canvas texture: a blurred,
  warm corridor or evening gradient, brighter at the top, so bloom gives it a glow edge.
- Add a light shaft: an additive, open-ended cone mesh from the door into the room, with a shader that
  fades by fresnel and distance, plus 40–80 slow dust motes (instanced points) inside it.
- Add a warm spill decal on the floor through the doorway (a transparent quad with a radial texture,
  `depthWrite: false`), so the practical door light has a visible landing. The stool, clock and cabinets
  should pick up the warm side.

**Done when.** The doorway is the brightest, warmest thing in the door frame, and it looks like light
coming in, not a lit panel.

### 12. Molecule: calmer halos, rendered atoms ✅ done (`d1e9d27`)

**Done.** `MoleculeLevel.jsx`: physical atom material, back-face halos at 0.065, shells only on
heteroatoms, capsule bonds, a slow 4°/s turn, and light depth of field on the molecule
(`moleculeDofAt`; `Post.jsx` picks bench or molecule focus).

**What's wrong.** The halos and wire shells are dense and bloom green over the atoms. Behind the
scale bar the molecule reads as a cluster of soft balls. (The earlier work in `MoleculeLevel.jsx`, which
calms the halos as the molecule becomes a graph, is committed; build on it.)

**How.**
- Cut halo opacity by about half and limit them to the atom being "read", or one ring per atom.
- Atoms: `MeshPhysicalMaterial` with `clearcoat 0.6`, `sheen 0.3`, slightly lower roughness, element
  colours kept for meaning. Bonds as thin capsules so the structure reads as chemistry.
- A slow orbit of about 4° per second while resting (sum it into the yaw offset in `CameraRig`, gated to
  this beat). Light depth of field focused on the molecule centre, reusing the bench depth-of-field pattern
  in `Post.jsx`.
- Move the molecule left of the scale rail (keyframe `target`; see item 4).

**Done when.** At full size a chemist could count the rings and see bonds, and the green glow sits behind
the atoms, not on top of them.

### 13. Text over bright scenes stays readable ✅ done (`526d78a`)

**Done.** `bright: true` in `content.js` on bench, vial, ms **and molecule** (it measured the
brightest backdrop of all). On desktop, `.stage::after` is the text-safe gradient, with strength
`--scrim` set by App (1 on bright beats, `SCRIM_BASE` 0.5 elsewhere, weighted by panel opacity).
Night shift panel glass is a token, `--glass` 0.72 / `--glass-bright` 0.8. A dev-only probe,
`ContrastProbe` in `Stage.jsx`, exposes `window.__probeCanvas(rect)`, which reads the finished frame
after Post (left out of production builds). Measured against the worst pixel at 1440 × 900: body
text 9.3:1 or better, muted labels 5.2:1 or better, on every beat (body was 6.0:1 at worst before).
Not measured: contrast on mobile, where there's no scrim, only the denser glass.

### 14. Data: name the streams ✅ done (`04dfd61`)

**Done.** `DataField.jsx`: the first six streams carry instrument names (canvas sprites riding each
stream's head; `headAt` mirrors the shader), and the rack label rides the core as "LIMS server"
(`Stage.jsx` → `coreLabelAt`) through the match cut, landing on the server.

**What's wrong.** The data vortex looks good but carries one line of copy and no information. "Every instrument
writes to one place" isn't shown: the streams are anonymous.

**How.**
- In `DataField.jsx`, tag 5–7 of the streams with small mono labels taken from `stations` in
  `src/scene/lab/layout.js` (the same instrument names used on the status tags: QTOF, LC-MS/MS, liquid handler,
  sample intake, methods & QC). Render them as billboarded canvas-text sprites that ride their stream and fade
  as they reach the core.
- Label the core "LIMS" in the last 20% of the beat, the same name and style as the system beat's label, so
  item 9's match cut pays off. From `t` = 5 the core is `DataBeacon` (stage level, positioned by
  `pullbackAt(t).core`), so a label that should ride the pull-back belongs to the beacon, not to `DataField`.
- No new copy beyond names already on the site.

**Done when.** A visitor can read three or more instrument names spiralling into one labelled core before the
pull-back.

### 15. Shadows that are actually soft ✅ done (`186fcae`)

**Done.** The canvas uses `shadows='percentage'` (PCF, which blurs by `shadow.radius` in three r187),
so the PCFSoft warning is gone; the bench key light has `shadow-radius={5}`. `LabModel.jsx` →
`LabContactShadows` adds soft contact decals under benches, instruments and the rack. The
`willReadFrequently` canvas warnings are fixed in `deskTextures.js`.

**What's wrong.** The console warns: `PCFSoftShadowMap has been removed. Using PCFShadowMap instead.` The canvas
asks for `shadows="soft"`, which three r187 no longer has, so the soft shadows planned in `looks.js` are hard-edged.

**How.**
- Try `shadows="variance"` (VSM) on the canvas in `Stage.jsx`, with `shadow-radius` 4–8 and `shadow-blurSamples`
  8–16 on the key light and the bench spot. Watch for light bleeding under thin objects, and raise `shadow-bias` if
  it shows.
- If VSM bleeds, keep PCF and add baked contact-shadow decals under the instruments and benches instead
  (a radial-gradient quad per footprint, multiplied). They cost nothing per frame and do most of the work.
- Remove the console warning either way.

**Done when.** Shadow edges soften with distance from the caster in the lab and bench beats, with no new
artefacts and no frame-time regression.

### 16. Status tags and labels that never collide ✅ done (`4513c1e`)

**Done.** `Stage.jsx` → `TagProjector` caches sizes and the panel, rail and topbar rects, tries every
left/right combination and picks the lowest lifts (base 34 px, up to 200 px), re-solving only when an
anchor moves > 4 px. A tag whose anchor or stem is under the panel or rail hides. Checked at 1024,
1280, 1440 and 1920: no overlaps (Sample intake hides below 1440, its anchor is under the panel).

**What's wrong.** Status tags in the opening shot use fixed leader heights (`TAG_LIFT` in `App.jsx`) tuned for
one aspect ratio. At other sizes they overlap each other or the opening panel. The LIMS labels in the system beat
can touch at narrow desktop widths.

**How.**
- In `TagProjector` (`Stage.jsx`), after projecting, run a small greedy relaxation each frame: sort tags by
  screen x, and where two boxes overlap, raise the later one's lift in 8 px steps (cap about 160 px). Write the lift
  to `--lift` on the element, eased so it doesn't jump.
- Hide any tag whose box intersects the active panel's rect or the scale rail (read their rects once per resize).
- Read the box sizes once after fonts load and cache them; no layout reads per frame.

**Done when.** At 1024, 1280, 1440 and 1920 px wide, no tag overlaps another tag, the panel or the rail.

## D. Speed and loading

### 17. A first frame that isn't black ✅ done (`c8318a6`)

**Done.** `.loading-still` shows `<Still step="lab" />` at 55% opacity where the opening shot will
sit (right of the panel on desktop, under the topbar on phones) and fades out once Warmup starts,
when the real scene is drawing. The loader reads "Loading" (the Stage chunk; `lazy()` fires
`stage:loaded`), "Building the lab", then "Warming up" with a filling bar (`onWarmProgress` from
`Warmup`, written to `--k` on the bar, no React re-render per frame). `deskTextures.js` makes the
canvases `grain()` reads back with `willReadFrequently`; the console warnings are gone.
Not done: timing at 4× CPU slowdown (the pane can't throttle). The still is the schematic SVG,
not a render; a real still of the opening shot would pair with item 20's `og.jpg`.

<details><summary>Original brief</summary>


**What's wrong.** The loader ("Equilibrating the column") sits on a black screen for the 1.35 MB Stage chunk,
the canvas-texture generation and the shader warm-up. The console shows repeated
`getImageData ... willReadFrequently` warnings from texture generation.

**How.**
- Show the lab still (`<Still step="lab" />` from `Stills.jsx`, already used by the static page) full-bleed
  behind the loader, framed like the opening keyframe, and cross-fade it out when `ready` fires.
- Make the loader honest in three steps: "Loading" (chunk), "Building" (textures), "Warming up" (Warmup).
  Report progress from `Stage.jsx` through `onWarm` callbacks.
- In `src/scene/lab/deskTextures.js` (which calls `getImageData`), create those contexts with
  `getContext('2d', { willReadFrequently: true })`.

**Done when.** The first paint shows the lab, not black; the warnings are gone; time to ready is the same or
better (measure with the Performance panel at 4× CPU slowdown).

</details>

### 18. Split the Stage chunk and warm up in the background ✅ done (`23adb47`)

**Partly done.** `vite.config.js` splits `three` (746 kB / 189 gz) and `post` (postprocessing, n8ao,
@react-three/postprocessing: 304 / 128) from `Stage` (313 / 100), so they cache independently and the
900 kB warning is gone. `includeDependenciesRecursively: false` matters: without it the post group
pulls React in and `index.html` preloads everything. Lazy lower levels were measured and skipped:
MassSpec, Molecule and DataField are ~10 kB gzipped together, nowhere near 40%, and not worth the
warm-up risk. A real 40% cut would mean loading post-processing after the first frame; not attempted.

**What's wrong.** `Stage-*.js` is about 1,349 KB minified, 411 KB gzipped (as of item 13), over the 900 KB warning, and everything
(all levels, post-processing) must download and compile before the opening shot can show.

**How.**
- In `vite.config.js`, split `three`, `postprocessing`/`n8ao` and the app scene into separate chunks
  (`build.rolldownOptions.output.codeSplitting`, as the build warning suggests) so they cache independently.
- Lazy-load the lower levels (`MassSpecLevel`, `MoleculeLevel`, `DataField`) after the lab shot is
  interactive. Mount them hidden, then warm their shaders with `renderer.compileAsync(scene, camera)` during idle
  time. That uses `KHR_parallel_shader_compile` where available instead of blocking.
- Keep `Warmup` for what's on screen at load (lab, bench, vial); move the rest to the background pass. Make
  sure a visitor who scrolls fast never reaches a level before it's ready (hold the snap or show a dim level).

**Done when.** The opening shot is interactive with roughly 40% less JavaScript, and a fast scroll to the
molecule shows no compile hitch on a second visit or after idle warm-up.

### 19. A quality ladder beyond pixel ratio ✅ done (`6e8cd79`)

**Done.** `AdaptiveDpr` steps DPR down to 1, then `scrollState.quality`: rung 1 skips zoom blur and
depth of field, rung 2 disables AO (no rebuilds). Stepping up is slower for quality (8 good windows)
than for DPR (4). `?debug` shows fps, DPR, rung and t. Checked that it walks 1.75 → 1 → q1 → q2 in the
slow pane and the frame stays clean. Not checked: 30 fps under 6× CPU throttle.

**What's wrong.** `AdaptiveDpr` only lowers the pixel ratio (to 1.0). On a weak laptop GPU that still runs
N8AO, soft shadows, bloom, depth of field and 2,200 ion particles, with nothing else to give.

**How.**
- Extend `AdaptiveDpr` in `Stage.jsx` into a ladder. When frames stay slow at DPR 1: (1) N8AO quality to
  `performance`, (2) shadows off for the key light, (3) depth of field off, (4) `lite` particle counts. Step
  back up with the same hysteresis.
- Hold the tier in `scrollState.quality` and read it in `Post.jsx` and the levels, so changing tier causes no
  React re-render on scroll.
- Add a `?debug` overlay with fps, `renderer.info.render.calls`, triangles, programs and the current tier,
  so the budget in `prompt.md` can be checked rather than guessed.

**Done when.** With 6× CPU throttle and a forced low DPR the run holds 30 fps or better, and the debug
overlay shows which tier it settled on.

## E. Launch

### 20. Link previews and metadata ✅ done (`dfda068`)

**Partly done.** `index.html` has `og:type/title/description` and `twitter:card`; `og:url` and
`og:image` are commented under `TODO confirm: domain`. `og.jpg` isn't rendered: headless Chrome here
can't draw the scene in time, and the opening shot shows the "confirm" tag on the role, so render it
once the role is confirmed. A JSON-LD `Person` (name, LinkedIn; no job title yet) is built from
`content.js` in `vite.config.js`. The prerender is unchanged.

**What's wrong.** `index.html` has a title and description but no Open Graph or Twitter card tags. When the
link is pasted into LinkedIn, Slack or an email (how recruiters will share it) it shows no image.

**How.**
- Render a 1200 × 630 still of the opening shot (the screenshot script at that viewport, `t = 0`), save it as
  `public/og.jpg`, under 300 KB.
- Add to `index.html`: `og:title`, `og:description` (reuse the existing description), `og:image`, `og:type=website`,
  `twitter:card=summary_large_image`. `og:image` and `og:url` need the absolute production URL; leave them as
  `<!-- TODO confirm: domain -->` until John picks one.
- Optional: JSON-LD `Person` built in `vite.config.js` from `person`/`contact` in `content.js` (name, job title
  only once confirmed, `sameAs` LinkedIn), so no fact is typed twice.

**Done when.** A card validator shows the image, title and description (once the domain is set), and the
no-JS prerender is unchanged.

---

## Suggested order

Everything except item 10 (removed) is done. Left: pick a domain and render `og.jpg` (20); check 7, 8
and 19 at a real 60 fps and under 6× CPU throttle; and, if load time matters, defer post-processing past
the first frame (18). Launch waits on Phase 2.
