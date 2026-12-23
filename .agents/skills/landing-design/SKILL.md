---
name: landing-design
description: "Design and build distinctive, conversion-focused landing pages in one shot from a brief, reference images, or reference video. Use for landing pages, hero sections, marketing sites, product launches, portfolios, scroll-driven or cinematic pages, a scroll walk through photos of a real place (street, door, table) where dishes or products assemble themselves, image-to-video hero media, shader or 3D backgrounds, CTA design, and redesigns that must not look AI-generic. Provides a library of visual directions, section recipes, motion and shader recipes, a media pipeline that turns still images into hero motion, source and licensing rules, and a learnings log that improves results over time."
license: MIT
metadata:
  version: "2.0"
  supersedes: "cinematic-scroll-web-design 1.1, web-design-toolkit 0.1.0"
---

# Landing design

Produce a landing page that is specific to its product, converts, and holds up in production. The goal is a strong **one-shot** result: decide everything that matters before writing code, then build once and correct with small, targeted fixes.

This skill is agent-agnostic. It names capabilities ("if you can view images", "if you can generate video"), not products or tools. When a capability is missing, use the fallback stated next to it and say so in the output.

## Files

Read only what the current step needs.

| File | Read when |
|---|---|
| `references/directions.md` | Choosing the visual direction (step 3). Library of distinct styles with tokens. |
| `references/sections.md` | Planning the page (step 4). Library of section recipes and a worked example. |
| `references/motion.md` | Choosing motion, scroll effects, shaders, or 3D (step 4–6). |
| `references/media-pipeline.md` | Any hero image, video, image-to-video, or scroll-controlled media. |
| `references/sources.md` | Before taking code, prompts, fonts, or assets from an outside library. |
| `references/learnings.md` | Always at step 1, and append at step 9. |
| `references/journey.md` | The page is a continuous camera journey (routes F and G): intake, camera, prompts, pacing, seam QA. |
| `references/photo-journey.md` | There are photos of a real place and of its items, and the page should walk in and see each item assemble itself (routes H and I). No video. It is the whole recipe (tools, measures, page and checks) and takes the place of the workflow below. |
| `assets/journey-engine.js`, `assets/journey-template.html` | Routes F and G. Copy them into the project; do not rewrite the engine. `assets/fixtures/` checks it without generation cost. |
| `scripts/depth-dolly/` | A journey from still keyframes with no video generator: keyframes chained by crop-and-restore and shown with the engine's `chain` mode (recommended), dishes on the table with per-dish moments, and a depth render for a single still. Its README starts with which route to pick. |
| `scripts/journey-qa.mjs` | Checking a built journey page in a browser: jumps, dead scroll, reverse, pacing, LCP, bytes, reduced motion. `compare` puts two builds side by side. |
| `scripts/journey-chain.sh`, `adapters/` | Producing a journey's media: stills → chain → encodes → seams → config, through one generator adapter (`adapters/README.md`). `adapters/dryrun.sh` tests it at zero cost. |

## Roles

The workflow has three roles. A multi-agent setup can give each to a different agent; a single agent runs them in order and switches hats explicitly.

- **Director** (steps 1–4): brief, evidence, direction, page plan. Writes the design spec. Does not write page code.
- **Builder** (steps 5–7): implements the spec section by section. Does not change the direction or tokens; reports conflicts back.
- **Reviewer** (step 8): checks the build against the spec and the QA list with fresh eyes. Reports defects with one fix each; does not redesign.

Hand-offs are the design spec (step 4 output) and the defect list (step 8 output), never a paraphrase.

## Workflow

1. **Load learnings.** Read `references/learnings.md`. Apply every rule that matches this brief.
2. **Brief and evidence.** Capture product, audience, single primary action, tone, platform, stack, deadline, constraints, and real content (copy, logos, numbers, testimonials). Classify the input mode:
   - **Text only** → go to step 3 and pick from the library.
   - **Reference images** → inspect them (if you cannot view images, ask for a written description); record what is observed. Images are enough to drive motion; see `media-pipeline.md`.
   - **Reference video** → extract key frames and transcribe speech if you can; cite timestamps.
   - **Reference URLs** → view them; extract principles (composition, rhythm, type scale, motion), never copy code, copy, or assets.
   Label every finding: *observed*, *stated by user*, *inferred*, or *open*. Never promote an inference to a fact.
3. **Choose one direction.** From `directions.md`, shortlist 2–3 directions that fit the brief, state in one line why each fits, then commit to one. Never average two directions. If references exist, adapt the chosen direction's tokens to them and record what changed.
4. **Write the design spec** before any page code (template below). Pick sections from `sections.md` and motion from `motion.md`. Every section has a distinct purpose and composition; remove duplicates now, not after building.
5. **Prepare media.** Follow `media-pipeline.md`: asset manifest with source and rights, generation briefs, poster and fallback for every moving asset.
6. **Build the hero first** as a tracer bullet: layout, type, media, CTA, responsive states, reduced motion. Validate it against the spec before continuing.
7. **Build the remaining sections** one or two at a time, reusing locked tokens. After each batch, compare against the spec and fix drift.
8. **Review.** Run the QA checklist. For each defect write: *defect · one change · invariants to keep*. Apply fixes one at a time; never regenerate the whole page to fix one defect.
9. **Record learnings.** Append to `references/learnings.md` what failed and the rule that would have prevented it. Promote a rule into the libraries when it recurs (see that file).

## Decision gates

| Condition | Action |
|---|---|
| No primary action is defined | Stop and ask; a landing page without one goal cannot be judged. |
| Only still images are available but motion is wanted | Use the image-to-video or image-motion routes in `media-pipeline.md`. Video is never a prerequisite. |
| No video generator is available | With a photo of the room, build the photo journey (`references/photo-journey.md`): real camera movement at no cost. For a journey through several places, chain the keyframes and show them with the engine's `chain` mode (`scripts/depth-dolly/README.md`). For a single still, use code-driven motion (layered parallax, depth-map displacement, masked reveals) or ship a static hero. When the demo must close a client, propose a paid video generator (route F) from the same chained keyframes. |
| An asset comes from social media, a gallery, or a paid library | Inspiration only until rights are verified for this use; see `sources.md`. |
| The page should feel like one continuous journey through places | One real place that was photographed: `references/photo-journey.md` (routes H and I). Several places, or a camera that turns and flies: use direction 10 (Continuous Camera), the "Journey pages" recipes in `sections.md`, the chained flight (route F) and, if the visitor must act at the end, the video-to-interaction stage (route G) built with `references/journey.md`, `scripts/journey-chain.sh`, and `assets/journey-engine.js`. |
| Interactive 3D is requested | Choose explicitly: pre-rendered video, WebGL/canvas, or static. Generated video with "depth" is not interactive 3D. |
| Two sections look alike | Redesign or delete one before building further. |
| Text is hard to read over media | Fix placement, type, contrast, or a documented subtle gradient; do not add boxes or chrome. |
| Motion is decorative or heavy | Cut it, or keep it with a reduced-motion and static fallback. |
| A section looks AI-generic | Name the exact defect (see `directions.md`, "Generic tells") and issue one corrective change. |

## Design spec template

The director fills this before building. It is the builder's contract.

```text
Product / audience / primary action:
Input mode and evidence summary:
Direction: <name from directions.md>  — why: <one line>
Adjustments to direction tokens (and the evidence for each):
Tokens: canvas, surface, text, muted, accent (role: CTA/active only unless stated), border, radius, spacing scale, type pair and scale
Sections (in order): | section | recipe/variant | purpose | content source | media | motion |
Hero media plan: mode (static / image-motion / image-to-video / scroll-scrub / journey / shader / 3D), poster, fallback
Journey (if any): scenes, architecture (A / B / locked-iso), style preamble, ending (CTA or stage), mobile chain, adapter + tier, estimate approved by the user
Motion budget: signature effect (max one), supporting effects, reduced-motion behavior
CTA: primary label, secondary label, placements
Performance budget: LCP target, max hero media size, JS budget for effects
Open questions and assumptions:
Reject list: <what this page must not do>
```

## Output contract

Deliver: the design spec, the page code (or the plan if code was not requested), the asset manifest with rights, the QA results with what was and was not verified, and the learnings entry. Mark assumptions. Never claim a check you did not run (for example mobile, Safari, or slow network).

## QA checklist

- **Message:** the hero states what it is, for whom, and the primary action within the first viewport, with media failed or disabled.
- **Distinctiveness:** none of the generic tells in `directions.md` remain; the page matches the chosen direction, not a default.
- **Conversion:** one primary action, repeated at natural decision points; secondary actions visibly subordinate; real proof near claims.
- **Structure:** each section has a distinct composition and purpose; no accidental duplicates or overly tall sections.
- **Responsive:** desktop, tablet, mobile portrait, and landscape; crop-safe media focal areas; no horizontal overflow; touch targets at least 44 px.
- **Accessibility:** semantic landmarks and heading order, visible focus, keyboard traversal, 200% zoom, text contrast over every media state, alt text, decorative media `aria-hidden`, content never available only through animation.
- **Motion:** `prefers-reduced-motion` removes nonessential motion; pinned scenes never trap scroll or focus; scrubbing works forward and in reverse. Journeys: `scripts/journey-qa.mjs` reports no unexplained jump.
- **Performance:** poster-first media, lazy loading near the viewport, shaders pause off screen, no layout shift from media or fonts, compressed media within budget.
- **Failure states:** media error, no WebGL, slow network, and blocked autoplay each leave a usable page.
- **Rights:** every asset, font, and borrowed component has a recorded source and license.
