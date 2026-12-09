# Prompt: refine one Night shift beat

Paste this into a new Claude session opened on this repo, and fill in the two blanks at the top.
Run it once per beat, in scroll order. One beat per session keeps the work sharp and each change reviewable.

---

**Beat:** `____` (one of: `lab`, `bench`, `vial`, `ms`, `molecule`, `data`, `system`, `door`, `contact`)
**My notes on this beat (optional):** ____

You are refining the **Night shift** look of John Corbett's portfolio, one beat at a time.
Read `CLAUDE.md` and `README.md` first. Then work on the beat named above and nothing else.

## The goal

Make this beat look like a frame from an award-winning scroll experience (Awwwards Site of the Day
level): a real lab at night, photographed, not a 3D mockup. A recruiter should feel that the person
who made it knows labs from the inside. Every detail should be something a chemist would recognise.

## Rules for this session

- **One beat only.** The beat's geometry lives in `src/scene/levels/*` (or `src/scene/lab/*` for `lab`,
  `system`, `door`, `contact`), its camera in `src/scene/keyframes.js`, its copy in `src/content.js`.
  Shared changes (look config, post-processing, palette) are allowed only if this beat needs them, and
  you must check that the other beats still look right afterwards.
- **Night shift only.** It's fine if a change breaks the parked Clean room look (`?look=cleanroom`).
  Don't spend time keeping it working. Don't delete it either.
- **No invented facts.** Copy changes go in `content.js`, and only to tighten wording John has already
  approved. Keep every `// TODO confirm` marker.
- **Camera:** change keyframe numbers, not the `cameraAt()` math.
- **Fallbacks stay working:** reduced motion / no WebGL (static stills), mobile under 768 px, no JS.
- **Performance budget:** steady 60 fps on a recent laptop and no worse than 30 fps on a mid-range
  phone in `lite` mode. Prefer instancing, shared materials and canvas textures over new files. If a
  change adds more than about 50 KB gzipped to the Stage chunk, say so and why.

## How to work (do these in order)

1. **Look before touching anything.** Build, serve and screenshot the beat at 1440 × 900 and 390 × 844
   (script below). Look at the images properly.
2. **Write a short critique** in the chat: the 3–5 things that most give this beat away as CG, ranked by
   how much fixing each would help. Use the checklist and the per-beat notes below. Include anything from
   John's notes above.
3. **Fix the top items**, smallest change first. Re-screenshot after each meaningful change. Compare
   before and after yourself, not just once at the end.
4. **Check the neighbours:** screenshot the beat before and after this one, plus the scroll transition
   into and out of it, so nothing popped or broke.
5. **Finish:** `npm run build` passes, mobile checked, then commit on a branch named
   `night/<beat>` with a message listing what changed. Send John a before/after pair for the beat
   at desktop size, and a list of what you'd do next if there were more time.

### Screenshot script

```python
# python3 shoot.py <url> <out-prefix> <width> <height> <section-index>
import sys, asyncio
from playwright.async_api import async_playwright
url, out, w, h, idx = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4]), int(sys.argv[5])
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader',
                                          '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        pg = await b.new_page(viewport={'width': w, 'height': h})
        await pg.goto(url); await pg.wait_for_timeout(4000)
        await pg.evaluate(f"(()=>{{const s=document.querySelectorAll('section')[{idx}];"
                          f"window.scrollTo(0, s.offsetTop + innerHeight*0.6)}})()")
        await pg.wait_for_timeout(3500)   # software WebGL is slow; let the scroll smoothing settle
        await pg.screenshot(path=f"{out}.png")
        await b.close()
asyncio.run(main())
```

Section index = beat order: 0 lab · 1 bench · 2 vial · 3 ms · 4 molecule · 5 system (arriving) ·
6 system · 7 door · 8 contact. Run `npm run build && npx vite preview --port 4173` first.
Software rendering is slow and catches animations mid-cycle (the intake cards loop, the molecule
morphs into data), so take two shots a few seconds apart before deciding something is missing.

---

## What makes award-winning 3D scroll sites look real

Research from Awwwards, The FWA and Codrops write-ups of three.js / react-three-fiber sites, with lessons
from building the three directions on this site.

### Studios and sites worth studying

- **Lusion, Active Theory, 14islands, Immersive Garden, Resn, Unseen Studio, Noomo, Locomotive, Igloo Inc**:
  the studios behind most three.js Site of the Day winners. Their common stack is three.js (or R3F) with
  GSAP ScrollTrigger and Lenis for smooth scrolling, plus an EffectComposer post chain.
- **Oryzo (Lusion):** one object rendered like a film still, with depth scrolling along the Z axis.
  Lesson: one hero object per frame, lit like a product shot, beats a room full of equal-weight props.
  Every beat should have one obvious subject.
- **GQ × Audemars Piguet, "The Extraordinary Lab":** close-ups, dynamic light, reflective materials,
  dark environments, big camera moves, and the watch always pristine. The team ranked their priorities
  as interaction smoothness, asset weight, lighting quality and reflection accuracy. They choreographed
  the camera in Theatre.js rather than by hand-tuning numbers, and said every visual choice had to serve
  the story and pacing ("not 3D for the sake of 3D"). That's the closest reference for Night shift: a dark lab,
  precise instruments, light as the storyteller.
- **Orano (Immersive Garden, Site of the Month):** built most assets themselves in Blender to control
  weight. They wrote their own edge parser so wireframes showed quads, not triangles, drawn as
  `LineSegments` with custom materials. Lesson: if lines are used, they must be deliberate and clean;
  default triangle wireframes look cheap.
- **Floema:** soft shadows using PCSS (percentage-closer soft shadows), adapted from drei. Soft,
  distance-dependent shadow edges are a big step from hard shadow-map edges.
- **Shopify Editions Spring '26:** soft moving light baked into KTX2 array textures and raymarched,
  instead of flat video. They keep three.js objects in refs so React never walks big scene graphs on a
  re-render. This repo already follows that rule (`scrollState`, no re-render on scroll); keep it.
- **Cartier Watches & Wonders:** six scrollable 3D "alcoves", one scene per product, like museum rooms.
  It matches our beat structure: each beat is a room with its own lighting rig.
- **Fighter Ready (three.js forum):** a whole landing page that's a 3D gym you walk through on scroll,
  choreographed with GSAP. It's the nearest analogue to the lab, and worth comparing pacing against.
- **My Web Lab (Milan, Awwwards):** scroll-driven three.js, brutalist type and cinematic dark mode.
  A reference for how type and UI panels sit over a dark 3D scene.

### The techniques that separate "real" from "mockup"

Ranked by impact for this project:

1. **Contact darkening (ambient occlusion).** The single biggest tell of CG is objects that don't touch
   the ground. Interior showcases like Little Workshop's showroom get their realism mostly from baked
   AO maps and lightmaps, not real-time lights. A forum example worth remembering: a hotel scene with full PBR
   materials, environment reflections and AgX tone mapping still looked flat, because it had no AO and
   no bounce light. We use N8AO (screen-space). The next level is baked AO per object (Blender,
   `react-three-lightmap` in the browser, or the Quick AO Lightmapper), which costs nothing per frame.
2. **Baked lighting for static parts.** Archviz studios render lighting offline (Blender Cycles,
   Corona), bake it to textures, and display it with unlit materials. The browser shows exactly the
   offline render. For Night shift that means the room, benches and cabinets could be baked once, with
   only screens, LEDs and moving parts lit live. It's the route to film quality, at the cost of a Blender
   step and a few hundred KB of KTX2 textures.
3. **Motivated light.** Every light in a night scene needs a visible source: a screen, an LED, an
   under-cabinet strip, the fume-hood lamp, the doorway. No anonymous fill. Light pools with falloff
   on the floor and bench tops are what sell "night". Keep the ambient near zero and let the darks be dark.
4. **Bevels and edge highlights.** Nothing real has a perfectly sharp edge. Small radii catch the light
   and outline forms in the dark (`geo.js` does this). For hero objects, add chamfers and panel seams.
5. **Surface breakup.** Roughness variation, fine speckle on epoxy, worn floor wax, fingerprints on
   glass, label wear. Perfectly uniform colour and roughness read as CG. Canvas textures are fine for
   this; keep them tileable and subtle.
6. **Real-world clutter, placed by use.** Labs are lived in: gloves by the intake, tip boxes by the
   liquid handler, a notebook left open, cables dropping behind instruments, a waste carboy under the LC,
   tape labels with handwriting. Put things where a chemist would actually leave them.
7. **Camera language.** Long lenses for overviews, slight handheld drift, and depth of field on
   close-ups (focus on the hero, blur the rest). Ease the camera into each rest so it settles rather than
   stopping dead. Use the same motion vocabulary for every move.
8. **Post-processing restraint.** Bloom only on true emitters (screens, LEDs, signal green), vignette
   that's barely there, and fine grain to kill banding in the darks. Tone map with AgX for this dark look.
   Over-processed bloom is a common way award entries get marked down.
9. **Glass and liquid.** Use `MeshPhysicalMaterial` with transmission, thickness and IOR for vials,
   solvent bottles and the bench shield. Add a meniscus and caustic hints. Glass is where a chemist's eye
   checks for authenticity.
10. **Asset weight and smoothness first.** Studios reject effects that drop frames. Measure before and
    after, and keep `lite` mode honest.

### Lessons from building the three directions

- **N8AO erases thin lines.** Screen-space AO wipes out one-pixel `LineSegments` (it's why the drawing look
  needed AO turned off). If you bring back outlines in Night shift, draw them as thin meshes, or render
  them after the post chain.
- **AgX darkens bright surfaces.** Fine for Night shift. For any light-background look use
  `ToneMappingMode.NEUTRAL`.
- **`LookApplier` matches materials by original hex colour.** Two unrelated materials that share a hex
  get the same treatment. That's how the white molecule atoms briefly turned into "edges" and vanished.
  Line roles are now restricted to line materials. If something disappears or changes colour
  unexpectedly, check `ROLES` in `looks.js` first. Prefer giving new materials their own `userData.role`
  over relying on colour.
- **`useLevel` makes every material transparent** to fade zoom levels in and out. That affects sorting,
  shadows and AO. Glass and halos need `depthWrite: false`; solids keep depth writes.
- **Lights inside a level group** (the practical lights in `LabDetails`) switch on and off with the
  level's visibility. Three.js recompiles shaders when the light count changes, so expect a one-time
  hitch at transitions. Keep the practical-light count small, or fake pools with emissive decals on the
  floor and benches.
- **Each level is drawn at scale 1 when the camera rests on it**, so AO radius and shadow camera bounds
  tuned for the lab also roughly fit the bench and vial. Check them during transitions, where scale changes.
- **The bench level appears in the lab view at one tenth scale**: it is the liquid handler on the
  island. Changes to `BenchLevel` show up in the opening shot.
- **The Stage chunk is about 1.27 MB minified (386 KB gzipped)** after adding post-processing. Code-split
  heavy pieces or lazy-load the lower levels if it grows.

---

## Night shift: current state per beat

From the latest renders. Start from these, but trust your own screenshots over this list.

- **lab (10 m):** Strong already: under-cabinet pools, lit screens, warm task light. Weak: the liquid
  handler on the island is a plain white block at this scale; the front and right edges of the cut-away
  room end abruptly in black; floor reflections are faint; the status tags can collide with the
  cabinets. Ideas: a soft reflective polished-concrete floor (or fake it with a light-pool decal),
  a slightly visible ceiling-light grid or cable tray, and the LIMS traces glowing more on a darker floor.
- **bench (1 m):** The liquid handler is lit more flatly than the room around it, more like daylight
  than night. It needs its own rig: the deck LED bar as a key light, a cool rim, darker surroundings.
  The glass shield needs reflections. Plates, tips and troughs need surface detail; troughs need liquid
  with a meniscus. Consider depth of field focused on the active channel head.
- **vial (10 cm):** A good hero shot, but the vial sits in a black void. It should feel like it's still
  on the deck: a hint of the fixture and blurred plates behind. The glass needs transmission and
  refraction; the label needs wear and a curve that follows the vial; the scanner beam needs volumetric
  dust. Check the intake cards for legibility and bloom.
- **ms (1 cm → µm):** The ion optics read well. The gold rods want stronger reflections (an environment
  map with warm highlights); the ion stream can bloom harder as the hero. The background needs a dim
  interior: vacuum chamber walls, bolt rings.
- **molecule (1 nm):** The halos and wire shells are heavy and bloom too much green. Calm them down. The
  atoms should look like precise renders (subsurface-like soft shading), with element colours kept for
  meaning. Consider depth of field and a slow orbit.
- **system:** The overhead circuit-board view is the best "idea" shot on the site. Push it: a darker
  floor, crisper glowing traces, data pulses with short trails, instruments as silhouettes with only
  their LEDs and screens lit.
- **door:** The warm doorway against the cool lab is a good contrast. Add a warm spill on the floor
  through the door gap, and volumetric light in the doorway. The clock and cabinets should catch the
  warm light.
- **contact:** It inherits the door shot. Make sure the panel stays readable over the warm light, and
  that the final frame composes like an end card: door, a bit of the lab, and nothing cut awkwardly.

## Definition of done for a beat

- At a glance and at full size, nothing in the frame reads as a placeholder box.
- Every light has a visible source; darks are dark; bloom only on emitters.
- One clear subject; the camera settles on it gently.
- The text panel is readable at desktop and at 390 px wide.
- The neighbouring beats and transitions are unchanged or better.
- Build passes; frame rate is within budget; committed on `night/<beat>`.
