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

- 2026-12-19 · benchmark casa-de-ander (A WebGL zoom vs B engine + depth dolly) · route F without a generator
  Defect: the demo zoomed ×1.3 per keyframe, but the generated keyframes did not advance evenly. Measured: three of eight pairs were ×1.0 (same viewpoint, different details) and others ×1.4–2. Its dissolves overlaid framings that did not match.
  Rule: measure each keyframe pair (`scripts/depth-dolly/align.py`, or by hand under 30 inliers) and drive the camera from the measurements; when nothing generates video, use the depth dolly, not a uniform zoom.
  Evidence: `journey-qa.mjs compare`. Desktop: change per 0.1 vh 9.4% (A) vs 8.5% (B); pacing p95 50 vs 16.7 ms in headless Chromium; 0 jumps in both. B weighs 7.5 MB vs 2.4 MB. Side-by-side films in the benchmark branch report.
  Status: promoted to scripts/depth-dolly/README.md

- 2026-12-19 · benchmark casa-de-ander · journey engine
  Defect: four engine gaps, all seen on the real page.
  - The hero scene could not be the page's h1.
  - Server-rendered fallback content was wiped on mount.
  - The last scene's copy sat over the next section when there was no stage.
  - The copy gradient darkened the film even with no copy on screen.
  Rule: per-section `heading`, `data-lj-fallback` children hidden (not removed) while the engine runs, last copy fades out with the clip's last quarter (`keepLastCopy` to keep it), veil opacity follows the visible copy, silent scenes (no copy) for arrivals.
  Evidence: `/b` on casa-de-ander, desktop and mobile screenshots before and after; `engine-check.mjs` 54/54.
  Status: fixed in assets/journey-engine.js

- 2026-12-19 · benchmark casa-de-ander · media weight
  Defect: the skill's CRF 20 desktop encode gave 11.6 MB of clips for a 10 s depth-dolly journey.
  Rule: choose the CRF on a 1:1 crop of a detailed frame. Rendered, noise-free footage looked the same at CRF 26 (5.8 MB). Keep CRF 20 as the default only for generated footage with grain.
  Evidence: crops of the same frame at CRF 20, 23 and 26 (11.5 / 8.2 / 5.8 MB).
  Status: defaults set in scripts/depth-dolly/cut.sh

- 2026-12-19 · journey QA · all
  Defect: the first QA runs flagged by-design motion as journey defects: a header that hides on scroll down, an auto-scrolling dish strip, and a video seek landing on the neighbouring frame when scrolling back.
  Rule: mask parts that move by design (`--mask`); screenshot only once the picture is at rest; a reverse difference within one sweep step is not a mismatch.
  Evidence: casa-de-ander A: reverse diff 13% → 3.2% after masking; B: currentTime 4.619 vs 4.629 s is one frame apart.
  Status: fixed in scripts/journey-qa.mjs

- 2026-12-19 · benchmark casa-de-ander B4 · depth dolly camera and stage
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

- 2026-12-20 · benchmark casa-de-ander · dish cut-outs from Instagram
  Defect: `plate.py` found no rim on a grey plate or a black pan. Reel thumbnails carry a baked-in play icon over the food and are 640 px. A circular alpha clipped a heaped salad and the bowls of a board.
  Rule: use photo posts at 1080 px, or a frame of the reel; give a rough rim ellipse to `plate-ellipse.py`; add bowls or heaped food to the alpha as their own shapes. Leave out a dish whose plate is cut off in every frame.
  Evidence: 4 of 6 posts gave usable dishes. Pulpo and entrecot were left out: the plate leaves the frame in every frame of the reel. `/b` stage with 8 dishes; journey-qa 0 jumps.
  Status: fixed in scripts/depth-dolly/plate-ellipse.py

- 2026-12-20 · benchmark casa-de-ander B7 · pixelation, sideways tugs, dish stage
  Defect: four things the project owner saw on an iPhone.
  - The image pixelated at the deepest zoom: keyframes of 1536 px were magnified up to 2×.
  - Some dissolves pulled sideways: three of the eight pairs did not advance (×1.0) and had the furniture moved; another pair's manual target was 20 px off.
  - The dishes did not advance with the scroll, the plate filled the screen, and some cut-outs were broken.
  - Every dish arrived the same way.
  Rule:
  - Upscale keyframes 2× with `upscale.py` before rendering.
  - Drop non-advancing keyframes and align the first pair on a shared fixed feature (the door frame).
  - `stage.track` with a long table strip, plates cut out at one size, and a distinct `enter` per item. The panel steps back while an item arrives.
  - Clean the dish photos with an image model under strict rules (same plate, food and arrangement; only view, light, sharpness and removing hands or icons), with every result shown next to the original.
  Evidence:
  - Sideways motion (`lateral.py`, flow): max jerk 9.1 → 5.4 px on desktop, 4.6 → 2.7 px on mobile; p95 0.13 → 0.06 px.
  - journey-qa: 0 FAIL, 0 jumps.
  - Clips 6.2 MB desktop / 5.1 MB mobile at CRF 27/28: same as CRF 24 at 1:1.
  Status: fixed in assets/journey-engine.js and scripts/depth-dolly/

- 2026-12-21 · benchmark casa-de-ander B8 · 27" monitor and iPhone review of B7
  Defect: on a 27" monitor (2560×1440) and an iPhone, the owner saw:
  - the hero pixelated (a 1280×720 clip starting 2× zoomed);
  - facade → room dissolved two different places (the "approach" frame was re-imagined, with planters moved), so it distorted;
  - salon → table was too long;
  - the first dish arrived see-through;
  - a panning table strip read as a sheet over the table;
  - on iPhone the dishes showed as white boxes;
  - the scroll seemed to stall.
  Causes found:
  - `upscale.py` cast to uint8 without clipping: bicubic overshoot wrapped (white 256 → 0), leaving cyan and magenta fringes on every upscaled keyframe;
  - track items sat inside the stage media, so the media fade made them translucent;
  - per-frame `filter: blur() drop-shadow()` on transformed items (blank on iOS Safari, and a repaint every frame).
  Rule:
  - Make the next frame an EDIT of a crop of the previous one: crop around the door, then ask the image model to restore detail without moving anything and change only what is seen through the door. SIFT then matches it at scale 1.0 with 595 inliers, and the dissolve is invisible.
  - Paste the new doorway back into the hero, so both frames agree.
  - Hero at rest is a 4K still of frame 0 (`stillSet`). Desktop clips are 1080p with a keyframe every 4 frames (CRF 30 looks the same as CRF 27 at 1:1).
  - Track items: no CSS filter (bake shadows with `plate-shadow.py`), solid opacity on screen, the first item slides in during the stage fade, only the table image fades.
  Evidence: journey-qa pacing p95 33.4 → 16.8 ms desktop, 33.3 → 16.7 ms mobile; 0 jumps; sideways jerk max 0.85 px at 1920 (was 5.4 at 1280); desktop video 9.3 MB, mobile 4.8 MB.
  Status: fixed in assets/journey-engine.js and scripts/depth-dolly/ (upscale, render SIZE/ONLY, cut GOP, plate-shadow)


- 2026-12-21 · benchmark casa-de-ander B-extended (/bx) · review of B8
  Defect: after B8 the owner saw:
  - around the third scroll (facade → inside), the door's lettering and the awning blurred and melted;
  - the dish text looked like a generic box;
  - every dish arrived the same way.
  Cause:
  - B8's door frames were still separate generations, so the dissolve blended two shapes of the same sign.
  - The track had entrances, but nothing happened once a dish was on screen.
  Rule:
  - Build every keyframe as a chain: crop the previous one (`chain-crop.py`), have the image model restore it with nothing moved, check the geometry (`chain-check.py`), then paste every child back into its parent (`chain-backprop.py`).
  - Check every sign by eye: the model rewrote the brand as "Casa D'Isola" on three frames. An edit with the real logo as a second image fixed it, and the check passed again.
  - Each dish gets its own entrance and its own `moment` (sheen, steam, bounce, tilt, turn, or `parts` dropped one by one), and its words arrive one by one (`wordReveal`).
  - Dishes carry no numbers; the owner asked.
  - On a phone, the dish text sits at the bottom, above the action bar, so it never covers the plate. The prev/next arrows are hidden: the scroll moves the dishes.
  Evidence: chain checks 595–1473 matches (one step 255, second try); sideways jerk p95 0.58 px, max 0.89 px at 1920.
  Status: fixed in assets/journey-engine.js (moment, parts, wordReveal) and scripts/depth-dolly/ (chain-crop, chain-check, chain-backprop, plate-shadow --like)

- 2026-12-21 · benchmark casa-de-ander B-extended 2 (/bx2) · 27" monitor review of /bx
  Defect: the owner saw these on a 27" monitor:
  - on the first scroll, the awning, the wall and the door posts slid into the dining room, and the door still broke up;
  - the image pixelated;
  - the scroll from the room to the table felt empty;
  - the dishes never stopped: two half dishes and an empty centre.
  Cause:
  - The depth render warps every depth edge; with chained frames it is not needed.
  - The 1080p video, and 2× steps, magnified the parent 2× before the child took over.
  - `chain-backprop.py` took the high-pass of a zero-padded warp, so a hard, lighter rectangle showed on the awning.
  - A silent scene of 1 vh with nothing arriving.
  - Track items rested only at one point.
  Rule:
  - Show chains with the engine's `chain` mode (canvas, stills up to 3840 px, decoded off the main thread at the size the screen needs). Keep steps at 1.4× or less.
  - In backprop, warp with `BORDER_REPLICATE` and match each child's tones to its parent first.
  - Keep the descent to the table short, and bring the dishes' heading with it.
  - `track.rest` (about 0.55) holds each dish still and centred, the same going up as going down. The words leave over the whole change. `track.snap` glides to the nearest dish when the scroll stops between two.
  Evidence:
  - 1:1 captures at 2560×1440 are sharp.
  - Going down and up, 41 of 41 dish positions are identical; a dish is still at 56 % of positions.
  - Snap from 1.45 lands on 1.000.
  - Pages are 14.2 MB desktop and 8.4 MB mobile (video 0).
  - journey-qa: 0 FAIL. It flags the dish changes as "jumps" because the rests have zero motion around them.
  - Desktop pacing p95 is 33 ms in this container, which has no GPU: two 2000-px draws cost about 8 ms in software. Mobile pacing p95 is 16.8 ms.
  Status: fixed in assets/journey-engine.js (chain, track.rest, track.snap) and scripts/depth-dolly/ (chain-backprop tones and border fix, chain-pack.py)
