# Journey: a continuous camera flight through the product's world (routes F and G)

Read this when the page should feel like one camera travelling through places with no cuts, optionally ending on an interactive stage. It is the production guide; `media-pipeline.md` keeps only the summary.

The technique and most of the hard-won rules come from the MIT-licensed `scroll-world` skill by oso95 (github.com/oso95/scroll-world). This file adapts them to this skill's workflow, engine, and adapters. Where a rule was found or changed while building `assets/journey-engine.js`, it says so.

## What you build

`N scene stills → a chain of camera clips → encodes → engine config`. Scroll only drives time: the camera move is pre-rendered, and `assets/journey-engine.js` scrubs it. The visitor never sees a cut because every seam is **frame-identical**: each clip starts on the exact pixels where the previous one ended.

Tools:

| Piece | File |
|---|---|
| Engine and page template | `assets/journey-engine.js`, `assets/journey-template.html` |
| Pipeline (stills → chain → encodes → config) | `scripts/journey-chain.sh` |
| Generator adapters | `adapters/` (contract in `adapters/README.md`) |
| Zero-cost checks | `adapters/dryrun.sh` for the pipeline, `assets/fixtures/` for the engine |

## 1. Intake (adds to the design spec)

Ask only what you cannot default. The subject is the user's to state, in their own words; do not offer a made-up list of industries.

| Item | What to capture | How to ask |
|---|---|---|
| Journey | 4–7 scenes from the business's own value chain (where it starts → how it is made → where the visitor meets it → the product). Each scene: `id`, `label`, what is in it, eyebrow, title, one-sentence body, 0–3 tags. The last scene carries the CTA, or the stage (route G). | Propose a set, let the user edit. |
| Art direction | One **style preamble** (section 4), derived from the direction chosen in `directions.md`. | Offer 2–3 preambles by feel. |
| Camera | `walkthrough` (architecture A), `fly-through` (B), or `locked-iso` (A + locked clause). | **Always ask**, by feel, with the one-line trade-off from section 2. |
| Ending | CTA on the last scene, or an interactive stage (route G): what sits on it, the empty area, the items. | Ask when the visitor must choose something. |
| Mobile | Desktop only, or desktop + a native 9:16 chain (about twice the generations). Never ship a centre crop as "the mobile version" without saying so. | **Always ask**, with the number of extra generations. |
| Budget | Generator (adapter), tier, and the estimate from `journey-chain.sh estimate`. | Get a go **before** anything renders. |

## 1b. No generator

One real place with a straight photo of its room: `photo-journey.md` gives real camera movement at no cost. Otherwise, with keyframes and no video budget, chain the keyframes and show them with the engine's `chain` mode (`scripts/depth-dolly/README.md`): sharp stills, zoomed and dissolved, at no cost. Pick it at intake when the user declines the estimate, or to show a cheap version before paying for generation. It has no motion between stills. When the demo must close a client, a video generator from the same chained keyframes gives that.

## 2. Camera architecture

Three properties decide whether a chain reads as one camera:

- **Position continuity** at a seam: the next clip starts on the previous clip's actual last frame.
- **Velocity continuity** at a seam: the camera never reverses direction across a seam. A forward dive followed by a pull-back reads as a rewind or stutter, both forward and when the visitor scrolls back up.
- **Inside one clip the camera is free.** One clip is one continuous render, so orbits, crane-ups, and a push-in that eases back out are safe within it.

| Architecture | Shape | Fits | Cost and risk |
|---|---|---|---|
| **A · Continuous forward take** (`walkthrough`) | One clip ("leg") per scene. Leg 0 starts on scene 0's still; each next leg starts on the previous leg's **actual last frame**. No end frame. No connectors. | Grounded, photoreal, interiors, places, products in context. Default for realism. | Strictly sequential (each leg needs the previous one). A bad last frame poisons every leg after it, so review each one. |
| **B · Dive-in + aerial connector** (`fly-through`) | One dive per scene (outside → inside), then a connector from dive *i*'s last frame to dive *i+1*'s first frame. | Miniature, diorama, map-like, god's-eye worlds. The reversal at each seam reads as "zoom out to the map, fly to the next island". | Dives render in parallel. Needs a model with start **and** end frames. In a realistic look the reversal reads as a stutter: say so and confirm if the user picks B for photoreal. |
| **A + locked-iso** (`locked-iso`) | Architecture A, and every leg keeps one fixed high isometric angle; the world slides beneath it. | Calm, Emons-style. Cheapest re-rolls. | Some models rotate slightly on long legs; check the angle on each last frame. |

Why architecture A has **no end frame**: an end frame that is a wide establishing shot forces the camera to pull back to reach it, which is the main cause of stutter. The prompt steers where the leg arrives.

### Motion handoff contract (architecture A)

Every leg **begins by continuing a slow, steady forward glide** and **ends, in its final second, by settling back into that glide** toward the next scene. Between those two clauses, put an expressive move chosen from the concept:

| Concept | Mid-leg move |
|---|---|
| Product, luxury retail | slow half-orbit around the hero object, then continue past it |
| Real estate, hospitality | steadicam glide through doorways; gentle crane-up in atria |
| Industrial, process, logistics | low lateral track alongside the line, foreground parallax |
| Travel, outdoors, campus | drone-style rise and reveal, then a descending swoop |
| Food, craft, detail | push in close to the craft moment, ease back, carry on |
| Miniature world (architecture B) | dives + aerial hops: the connector is the grammar |

Expressive moves raise re-roll odds, because the model can end a move in a state that is not a clean forward drift. Budget about one extra re-roll per expressive leg. A plain forward glide is the zero-risk default for scenes that are the show on their own.

## 3. Generator choice: the frame-lock rule

Only models that can **continue** a shot can hold a seam:

- every chained clip needs a **start frame** (image-to-video, first frame);
- architecture B connectors also need an **end frame**;
- reference-only inputs ("in the style of this image") cannot hold a seam. Decline such a model with one line of why; do not ship a seam that pops.

**One model for the whole chain.** Each model has its own grain, colour, and motion character; switching mid-chain keeps the positions but the character shift reads as a pop. One exception: a single clip that a content filter keeps blocking may be re-rendered on another model with the same start/end frames.

**Qualify a new model or endpoint before a build** (two cheap low-resolution clips; `journey-chain.sh probe` runs both):

1. Prompt + start frame from a real still. The output's first frame must match the input: `probe` compares it with the same image after one H.264 round trip (the best any video can score) and reports LOCKED within 3 dB of it. The billed cost must match the advertised price.
2. Add an end frame from a different still. The last frame must land on that composition. A near miss (same composition, small prop drift) is acceptable: the engine's seam crossfade covers it, as long as the next clip starts from this clip's **actual** last frame.

Generators move fast: re-check the adapter's capabilities at the start of every build (`journey-chain.sh check`).

## 4. Prompts

All prompts are files (`prompts/<kind>_<id>.txt`), so re-rolls are reproducible and the pipeline can read them.

### Style preamble

One paragraph, **byte-identical** in every scene still. That identical text is what makes the scenes one world. Build it from the design spec: material and render style, light, lens, palette hexes from the tokens, background, and the no-text clause.

```text
[RENDER STYLE: e.g. "Isometric low-poly 3D diorama floating as a small rounded island"]
on a plain solid [BG_HEX] background with a soft contact shadow beneath it.
[MATERIAL + LIGHT: e.g. "Soft matte clay render, rounded toy-model shapes, gentle warm studio light, tilt-shift miniature look."]
Cohesive colour palette of [PALETTE HEXES]. Highly detailed, centred composition,
absolutely no text, no letters, no numbers, no logos.
```

Starting points (swap the first sentences; keep the palette and no-text tail):

| Preamble | Use with | Notes |
|---|---|---|
| Clay diorama (above) | Kinetic Maximal, Soft Product, playful brands | Architecture B. Default from scroll-world. |
| Papercraft: "Isometric layered paper-craft diorama, matte cardstock, clean die-cut edges, subtle drop shadows between layers." | Warm Editorial, education | B. |
| Glossy toy: "Isometric glossy vinyl-toy diorama, smooth plastic shading, soft rim light, collectible figurine look." | consumer, youth | B. |
| Neon night: "Isometric miniature at night, warm interior glow and neon signage, moody rim light, wet reflective ground." | Cinematic Noir, nightlife | B. |
| Photoreal architectural: "Ultra-photorealistic architectural photography of a single cohesive [subject], cinematic wide-angle, warm golden-hour light, natural materials, restrained designer furnishings, editorial magazine quality, shallow depth of field, no people." | Luxe Minimal, real estate, hospitality, restaurants | Architecture A. Full-bleed (no floating island, no background knockout). Do **not** pass a reference image for cohesion: it clones the same room. |

### Scene still

```text
[STYLE PREAMBLE]
Subject: [what is in this scene: the space, a few people doing the work, 3–5 concrete props that signal this stage].
```

- Name concrete props; they anchor the scene (ovens, crates, conveyor, awning, string lights, benches).
- **Compose for the centre** with a little headroom: the engine draws every clip with `object-fit: cover`, and the camera flies toward the focal point.
- Leave the side where the copy sits (left on desktop, bottom on mobile) calm: no essential detail under the text.
- Aspect 3:2, highest quality tier. One stills source per build (different sources render with different character).
- **Review the stills together before any video.** They must read as one world: same angle, palette, and light. Re-roll the odd one out.

### Leg (architecture A)

Start frame: scene 0's still for leg 0, then the previous leg's actual last frame. No end frame. Keep the **bold** clauses verbatim.

```text
Single continuous cinematic camera move, no cuts. **Continue the same slow, steady forward glide.**
[MID-LEG MOVE from section 2, or nothing for a plain glide.]
The camera moves into [SCENE] toward [FOCAL POINT].
**In the final second, settle back into a slow, steady forward glide toward [the doorway / opening / direction of the next scene].**
[STYLE TAIL + PALETTE]. Smooth, graceful, slow motion, subtle parallax. No text, no captions.
```

Locked-iso: replace the mid-leg slot in every leg with: "The camera keeps exactly the same high isometric angle throughout: no rotation, no orbit, no tilt. It only travels straight and level, the world sliding past beneath the same view."

Mid-leg phrasings: half-orbit "sweeping in a slow half-orbit around [the hero object], keeping it centred, then continuing past it" · crane-up "rising smoothly as the full scale of [the space] reveals below" · lateral track "tracking low and level alongside [the line], foreground objects sliding past in parallax" · push-in "pushing in close to [the craft moment] until it nearly fills the frame, then easing gently back out" · rise-and-swoop "climbing in a gentle arc over [the terrain], then swooping down toward [the next focal point]".

### Dive (architecture B)

Start frame: the scene still (solid-background version).

```text
Single continuous cinematic camera move, no cuts. Begin high and far, looking down at the whole [SCENE] from outside like a tiny model.
The camera slowly glides forward and descends toward it, sweeping in toward [FOCAL POINT], as if flying inside.
As the camera pushes in, the roof and upper structure gently lift and open away to reveal the warm interior.
[STYLE TAIL + PALETTE]. Smooth, graceful, slow motion, subtle parallax. No text, no captions.
```

No building to open (a field, plaza, road): replace the roof sentence with "the camera flies low across [the scene] toward [focal point]".

### Connector (architecture B)

Start frame: dive *i*'s actual last frame. End frame: dive *i+1*'s actual first frame. Both are extracted from the rendered clips, never taken from the stills.

```text
Single continuous camera move, no cuts. The camera smoothly pulls up and back out of [SCENE i], rising into the sky,
then glides forward across the connected miniature world and arrives above [SCENE i+1], beginning to descend toward it.
One connected miniature world, seamless flowing aerial transition. [STYLE TAIL + PALETTE]. Smooth graceful slow motion. No text, no captions.
```

Into a product finale: "…glides forward and the world dissolves toward a single giant [PRODUCT] floating in soft [BG] space, arriving in front of it."

### Mobile chain (9:16)

Prepend to every leg, dive, and connector prompt: "Vertical portrait composition, the [scene] centred with generous [BG] space above and below." The mobile chain frame-locks against **its own** renders, never the landscape ones. Partial portrait chains pop at both seams of the portrait clip, so render all of it or none.

### Stage ending (route G)

Plan the last scene as a stage: "…the camera settles high above [an empty table / counter / plinth], looking straight down, the centre of [the surface] clear and evenly lit, nothing on it." Measure the stage's empty area on the **extracted** last frame, not on the planned image (`media-pipeline.md`, route G).

### Copy per scene

`eyebrow` 2–4 words · `title` 3–6 words (first scene = the page's hero claim; last = the payoff) · `body` one sentence from the visitor's side · `tags` 0–3 short proofs. Concrete claims only (see the generic tells in `directions.md`).

## 5. Production order

`scripts/journey-chain.sh` runs these steps through the chosen adapter, resumes where it stopped, and never regenerates an existing file.

1. **check:** the adapter's CLI and login work and it can frame-lock (and end-frame, for B).
2. **estimate:** number of generations and, when the adapter can price them, the cost; add ~15% for re-rolls. If the adapter cannot price, render one still and one clip first and measure what they cost. Warn when the estimate passes ~70% of the balance.
3. **stills:** all scenes, then review them together for cohesion.
4. **previz chain:** the whole chain on the cheap tier, to validate the journey and the seams. Same model as final, so the previz translates.
5. **final chain:**
   - architecture A: `chain --next` renders one leg; **look at its last frame** (`frames/last_<id>.png`) before the next. It must look like a frame from a calm forward glide: no sideways blur, no half-finished orbit, angle unchanged for locked-iso. If not, `reroll <id>` (this also deletes every later leg, which depended on it).
   - architecture B: dives in parallel, then connectors from the extracted frames.
6. **encode:** desktop native resolution (never upscale), crf 20, GOP 8; mobile 720 wide, crf 23, GOP 4; no audio; faststart; BT.709 tags. Posters = each clip's first frame; stage = the last clip's last frame. Frames are converted with the clip's colour matrix.
7. **seams:** PSNR at every seam plus a side-by-side image per seam to judge by eye.
8. **config:** writes `journey.config.json` with every path for `mountJourney`; merge in the copy and the stage items.
9. **page QA:** `media-pipeline.md` route G QA, the `SKILL.md` checklist, and scroll forward and backward across every seam.

## 6. Pacing (engine config)

- `diveScroll` / `connScroll`: viewport-heights of scroll per clip (defaults 1.3 / 0.9).
- Per scene `scroll`: more scroll = longer dwell. Give the opening and finale more; keep transit scenes brisk.
- Per scene `linger` (0–0.6): the camera settles mid-scene, exactly while the copy peaks, then speeds up toward the seam; seam frames are untouched.
- `crossfade` (~0.08): seam insurance for near-miss end frames, never a substitute for the frame handoff. A crossfade cannot hide a content jump.
- Prefer expressive motion in the clip and restraint in the scroll mapping; they compound.

## 7. Seam QA

- Judge seams by **composition** (position, scale, props, light), not by a raw score. A correctly locked seam can read 18–25 dB at 1080p from detail shimmer alone; a real mismatch shows different composition or props.
- `journey-chain.sh seams` reports every seam: **ok** (≥ 30 dB), **check by eye** (18–30), **likely a pop** (< 18; a connector deliberately rendered from the wrong frame measured 10.5 dB in testing). For anything not ok, open the side-by-side image: different props or framing → redo the handoff from the actual frame; only shimmer or softness → fine.
- Scroll forward and **backward** across every seam on the page. A velocity reversal reads as a stutter in both directions.
- Still and clip must not flash on swap: posters and stage come from the encoded clips with the colour rule in `media-pipeline.md` (route F, step 8).
- **On the built page**, run `node scripts/journey-qa.mjs URL --cta SELECTOR` (desktop and mobile). It sweeps the journey in 0.1 vh steps and diffs consecutive screenshots. A step far above its neighbours is a visible jump, saved as a before/after pair. It also reports dead scroll, reverse mismatches, frame pacing, LCP, bytes, and the reduced-motion page.
  - Expected jumps: the stage panel appearing, and copy swapping between scenes when the change is large. Anything else is a defect: a seam pop, a late image, or a poster flash.
  - In the fixtures, every connector seam shows as a jump (about 12% against 1–2% around it): the fixture clips are test patterns, not frame-locked.
  - To compare two builds, such as before and after a fix or two techniques, run it on both with the same `--step`, then `node scripts/journey-qa.mjs compare OUT_A OUT_B`.
  - Headless pacing numbers are for comparing builds, not a device measurement.

## 8. Gotchas

| Symptom | Cause → fix |
|---|---|
| Pop at a seam | The handoff used a still or a fresh render instead of the neighbouring clip's actual frame. Extract real frames. |
| Camera "jumps back" at a seam | Velocity reversal: architecture B in a grounded look. Use A. |
| Stage or poster flashes when the video takes over | Wrong frame (`-frames:v 1` after `-sseof`) or wrong colour matrix. See `media-pipeline.md` route F, step 8. Found while building the engine (2026-12-19). |
| Content filter blocks innocent interiors (bed, pool, spa, wine, waterfall) | 1) re-roll, often passes on the 2nd–3rd try; 2) remove trigger words, add "empty, unoccupied, no people, architectural, tasteful"; 3) re-render that one clip on another model with the same frames; 4) last resort: set that connector to `null` (the engine crossfades the seam). |
| Many generations fail at once ("503", "not enough credits") | Launch fewer at once (5–6); re-roll the failures one by one; check the balance before assuming it is real. |
| Result URLs stop working | Most generators expire result URLs in hours or days. The adapters download immediately. |
| Style drift between scenes | Preamble not byte-identical, stills from two sources, or models mixed in the chain. |
| Wrong aspect from a generator | Some default to the input image's aspect: pass the ratio explicitly on every clip. |
| Clips picked the wrong scene's frames | Array loops run in zsh (1-indexed). Run the pipeline with `bash scripts/journey-chain.sh`, never inline loops in an interactive zsh. |
| Phone scrubbing stutters | Mobile encodes missing or not served. Ship the 720p GOP 4 variants; tighten to GOP 2 on very low-end devices. |
