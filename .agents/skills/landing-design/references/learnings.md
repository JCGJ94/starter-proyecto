# Learnings log

This file is how the skill improves with use. Read it at the start of every landing (workflow step 1) and append to it at the end (step 9).

## How to write an entry

One entry per real defect or confirmed success. Append only; never rewrite history.

```text
- <YYYY-MM-DD> · <project or page type> · <direction>
  Defect or success: <what happened, concretely>
  Rule: <the instruction that prevents it or repeats it>
  Evidence: <screenshot path, review note, metric, or user feedback>
  Status: new | promoted to <file#section>
```

Good rules are specific and testable ("Hero headline under 9 words when the hero has video"), not vague ("make it better").

## Promotion

When a rule appears in two or more projects, or the user confirms it as a standing preference:

1. Move it into the library it belongs to: `directions.md` (a direction's tokens or reject list, or the generic tells), `sections.md` (a recipe's acceptance criteria), `motion.md`, `media-pipeline.md`, or the QA checklist in `SKILL.md`.
2. Mark the entry here as `promoted to <file#section>`.
3. Remove or merge rules that a newer entry contradicts, and note why.

Keep this file short: promoted entries can be collapsed to one line each once they live in a library.

## Seed entries

- 2026-12-16 · skill design · all
  Defect: earlier skills defaulted to one dark, violet, serif look, so every page converged on it.
  Rule: shortlist 2–3 directions from `directions.md` and commit to one per brief; no default direction.
  Evidence: review of the cinematic-scroll skill v1.1.
  Status: promoted to SKILL.md#workflow step 3

- 2026-12-16 · skill design · all
  Defect: the earlier workflow required a reference video before motion design.
  Rule: still images are a complete input; use `media-pipeline.md` routes B or C to create motion.
  Evidence: user requirement, 2026-12-16.
  Status: promoted to SKILL.md#decision-gates

- 2026-12-16 · sourcing · all
  Defect: three resources from a viral list were offline (Vercel deployment disabled), and one paid library forbids reusing its templates or prompts.
  Rule: verify a source is live and its reuse terms before citing or copying from it.
  Evidence: `sources.md`, checked 2026-12-16.
  Status: promoted to sources.md#rules

- 2026-12-17 · research · cinematic journeys
  Success: five scroll references analyzed in a real browser (screenshots at scroll steps, detected libraries, frames from interaction clips). Reading code alone missed how the effects actually look.
  Rule: analyze references in a real browser at several scroll positions and in a mobile viewport before writing a recipe from them; extract frames from clips instead of guessing.
  Evidence: Codrops Cinematic3DScroll, Codrops Rotating On-Scroll, Monogrid and Wamos clips, joseph-san.com.
  Status: new

- 2026-12-17 · research · cinematic journeys
  Success: continuous scroll journeys come from three techniques (pre-rendered video, real-time 3D camera, CSS 3D on images); the strongest pages combine them and end on an interactive stage.
  Rule: choose the journey technique per chapter and plan the final frame as an interactive stage when the visitor must act.
  Evidence: scroll-world, Codrops demos; restaurant concept 2026-12-17.
  Status: promoted to media-pipeline.md#route-g, motion.md#continuous-journey

## Entries

- 2026-12-19 · journey engine (routes F and G) · all
  Defect: a stage still extracted with `ffmpeg -sseof -0.1 … -frames:v 1` was frame 94 of 96, not the last frame; the video-to-stage handoff jumped (mean RGB diff 10.7 of 255).
  Rule: extract a last frame with `-sseof -0.3 -i clip.mp4 -update 1 out.png` (decode to the end, keep overwriting).
  Evidence: `assets/fixtures/engine-check.mjs`, stage handoff check at 1280×800, before and after the fix.
  Status: promoted to media-pipeline.md#route-f step 8

- 2026-12-19 · journey engine (routes F and G) · all
  Defect: with the correct frame, the handoff still differed in colour (green channel off by ~20 levels): the untagged H.264 clip and the extracted still were converted with different YUV matrices.
  Rule: tag encodes as BT.709 and convert extracted frames with `scale=in_color_matrix=bt709:in_range=tv:out_range=pc,format=rgb24`; applies to posters too.
  Evidence: same check; mean RGB diff fell to 1.5–2.2 at three viewport sizes.
  Status: promoted to media-pipeline.md#route-f step 8

- 2026-12-19 · journey engine (route G) · all
  Defect: the hidden stage's buttons were reachable by keyboard before the stage appeared.
  Rule: any layer that is invisible until a scroll position is `inert` from mount, not only after its first state change.
  Evidence: keyboard focus check in `engine-check.mjs` (3 invisible stops → 0).
  Status: fixed in assets/journey-engine.js

- 2026-12-19 · journey pipeline · all
  Defect: a fixed "≳ 30 dB" start-frame threshold failed a correctly frame-locked clip: the test image scored only 29.0 dB after a single H.264 round trip, so no video could pass.
  Rule: judge frame lock against the codec baseline of the same image (LOCKED within 3 dB); judge seams in three bands (≥ 30 ok, 18–30 by eye, < 18 likely pop).
  Evidence: `journey-chain.sh probe` with `adapters/dryrun.sh` (29.1 vs baseline 29.3 → LOCKED) and with an adapter that ignores the start frame (5.3 dB → NOT LOCKED); a connector rendered from the wrong frame measured 10.5 dB in `seams`.
  Status: promoted to journey.md#3 and #7

- 2026-12-19 · journey pipeline · all
  Defect: ffmpeg could not decode the `.webp` it had just written ("image data not found"), so measurements on webp posters silently returned nothing; browsers decode them fine.
  Rule: measure on PNG masters kept in the work directory; ship webp to the page.
  Evidence: `journey-chain.sh seams`, stage comparison.
  Status: fixed in scripts/journey-chain.sh

- 2026-12-19 · restaurant benchmark (A WebGL zoom vs B engine + depth dolly) · route F without a generator
  Defect: the demo zoomed ×1.3 per keyframe, but the generated keyframes did not advance evenly. Measured: three of eight pairs were ×1.0 (same viewpoint, different details) and others ×1.4–2. Its dissolves overlaid framings that did not match.
  Rule: measure each keyframe pair (`scripts/depth-dolly/align.py`, or by hand under 30 inliers) and drive the camera from the measurements; when nothing generates video, use the depth dolly, not a uniform zoom.
  Evidence: `journey-qa.mjs compare`. Desktop: change per 0.1 vh 9.4% (A) vs 8.5% (B); pacing p95 50 vs 16.7 ms in headless Chromium; 0 jumps in both. B weighs 7.5 MB vs 2.4 MB. Side-by-side films in the benchmark branch report.
  Status: promoted to scripts/depth-dolly/README.md

- 2026-12-19 · restaurant benchmark · journey engine
  Defect: four engine gaps, all seen on the real page.
  - The hero scene could not be the page's h1.
  - Server-rendered fallback content was wiped on mount.
  - The last scene's copy sat over the next section when there was no stage.
  - The copy gradient darkened the film even with no copy on screen.
  Rule: per-section `heading`, `data-lj-fallback` children hidden (not removed) while the engine runs, last copy fades out with the clip's last quarter (`keepLastCopy` to keep it), veil opacity follows the visible copy, silent scenes (no copy) for arrivals.
  Evidence: `/b` of the restaurant benchmark, desktop and mobile screenshots before and after; `engine-check.mjs` 54/54.
  Status: fixed in assets/journey-engine.js

- 2026-12-19 · restaurant benchmark · media weight
  Defect: the skill's CRF 20 desktop encode gave 11.6 MB of clips for a 10 s depth-dolly journey.
  Rule: choose the CRF on a 1:1 crop of a detailed frame. Rendered, noise-free footage looked the same at CRF 26 (5.8 MB). Keep CRF 20 as the default only for generated footage with grain.
  Evidence: crops of the same frame at CRF 20, 23 and 26 (11.5 / 8.2 / 5.8 MB).
  Status: defaults set in scripts/depth-dolly/cut.sh

- 2026-12-19 · journey QA · all
  Defect: the first QA runs flagged by-design motion as journey defects: a header that hides on scroll down, an auto-scrolling dish strip, and a video seek landing on the neighbouring frame when scrolling back.
  Rule: mask parts that move by design (`--mask`); screenshot only once the picture is at rest; a reverse difference within one sweep step is not a mismatch.
  Evidence: version A: reverse diff 13% → 3.2% after masking; B: currentTime 4.619 vs 4.629 s is one frame apart.
  Status: fixed in scripts/journey-qa.mjs

- 2026-12-19 · restaurant benchmark B4 · depth dolly camera and stage
  Defect: three problems.
  - B2's camera moved only forward, so it read as a zoom.
  - Objects the camera passed close to smeared into streaks.
  - The journey ended on an empty frame, and A's separate dish strip did better there.
  Rule:
  - Add sway, roll and motion blur (`render.py` options). Cap near magnification with `near_max`.
  - End on the table and bring the dishes in as the stage, using rectified plate cut-outs (`plate.py`).
  - The stage fades in over `stage.fade` (0.3 vh by default). At the old 0.12 vh the panel appeared in one step.
  Evidence:
  - `journey-qa.mjs`: before the change, 1 jump at the stage handoff (13.9% in one step on desktop, 16.2% on mobile). After it, 0 jumps.
  - `compare` against A: 0/0 jumps. Median change per step 9.4% (A) vs 8.1% (B4).
  - Side-by-side films of A and B4.
  Status: fixed in assets/journey-engine.js and scripts/depth-dolly/

- 2026-12-20 · restaurant benchmark · dish cut-outs from Instagram
  Defect: `plate.py` found no rim on a grey plate or a black pan. Reel thumbnails carry a baked-in play icon over the food and are 640 px. A circular alpha clipped a heaped salad and the bowls of a board.
  Rule: use photo posts at 1080 px, or a frame of the reel; give a rough rim ellipse to `plate-ellipse.py`; add bowls or heaped food to the alpha as their own shapes. Leave out a dish whose plate is cut off in every frame.
  Evidence: 4 of 6 posts gave usable dishes. Two dishes were left out: the plate leaves the frame in every frame of the reel. `/b` stage with 8 dishes; journey-qa 0 jumps.
  Status: fixed in scripts/depth-dolly/plate-ellipse.py

- 2026-12-20 to 2026-12-21 · restaurant benchmark B7 → B-extended 2 · a journey without a video generator, reviewed on a 27" monitor and an iPhone
  Defect: four rounds of review, each finding the same kinds of problem.
  - **Depth render.** The awning, the walls and the door posts smeared into the room. The image pixelated: 1536 px keyframes and 1080p video magnified up to 2×.
  - **Separate keyframes.** Generated one by one, they did not match: planters moved and signs melted in the dissolves. One model rewrote the brand on three frames.
  - **Dishes.** They never stopped, arrived all the same way, and showed as white boxes on iPhone (an animated CSS `filter`).
  - **Scroll.** It felt empty where nothing arrived.
  Rule:
  - A journey through places with no video budget is a chain shown with the engine's `chain` mode (`scripts/depth-dolly/README.md`, chain route):
    - each keyframe is a restoration of a crop of the previous one, checked geometrically, with tones and detail propagated between them;
    - steps of 1.4× or less;
    - stills up to 3840 px, decoded off the main thread.
  - Check every sign and logo by eye.
  - Use the depth render only for one still, and check its edges.
  - Dishes: `track.rest` and `track.snap`, their own `enter` and `moment`, baked shadows, and no numbers.
  - The chain mode has no motion between stills. For a demo meant to close a client, propose a paid video generator from the same chain.
  Evidence:
  - 1:1 captures at 2560×1440 are sharp.
  - 41 of 41 dish positions are identical going down and up.
  - journey-qa: 0 FAIL. The dish changes count as "jumps" by design.
  - The page weighs 14.2 MB on desktop and 8.4 MB on mobile.
  - Pacing p95 is 16.8 ms on mobile. On desktop it is 33 ms in a container without a GPU; it has not been measured on a real GPU.
  - Earlier fixes along the way: `upscale.py` clips before casting to uint8; `chain-backprop.py` warps with `BORDER_REPLICATE`, so it leaves no hard rectangle.
  - The owner chose this version for the demo on 2026-12-21. The details of each round are in that project's git history.
  Status: fixed in assets/journey-engine.js (chain, track.rest, track.snap, moment, parts, wordReveal) and scripts/depth-dolly/ (chain-*.py, upscale, plate-shadow); promoted to scripts/depth-dolly/README.md

- 2026-12-22 · restaurant journey · photo layers on a hidden relief, and dishes that assemble themselves (routes H and I)
  Success: the owner called it the best of every round, on a laptop and on a phone. The round before it, with modelled furniture, was rejected at once: it looked like a 3D box.
  Rule: every visible pixel comes from a photo and geometry only says how far away it is. What a photo hides comes from the same photo with things removed, and the difference between two steps gives the cut-outs. The scroll brings an item; time assembles it.
  Evidence: owner review on both devices; first and last view equal to their photos (under 4 of 255); `photo-check.mjs`.
  Status: promoted to photo-journey.md

- 2026-12-23 · invented café · photo journey, one-order test: an agent with only the README sentence
  Defect: three. Neither the agent nor its reviewer saw the first two.
  - Both flower pots of the facade had holes, with the wall showing through. The sheet that promises everything that was cut out left the street out.
  - The foot of the bar spread over the floor like a skirt: the back was measured at the wall, and the bar stands in front of it.
  - The browser could not be installed in a sandbox that lets only the project be written. With the npm cache in its usual place, no package can.
  Rule: a sheet that says "everything" is checked for everything. A part of a thing may be almost the colour of the wall: its hue tells it from a gap, once the tone of the whole emptied photo is discounted (image models often return it warmer). A bar counts as the back wall. Packages and browser go inside the project.
  Evidence: in the photos of three places, the gaps that stay open measure up to 11 in hue and the parts recovered 14 to 26. A few real gaps of 14 to 17 are filled too, which does not show in the walk. The items come out byte for byte the same.
  Status: fixed in scripts/photo-journey/ (look.mjs, pixels.mjs), pinned in photo-check.mjs; promoted to photo-journey.md (steps 1 and 3)
