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
