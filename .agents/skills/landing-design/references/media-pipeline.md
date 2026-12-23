# Media pipeline: from images (or video) to hero media

A reference video is never required. Good still images are enough: current image-to-video models can animate a still with controlled camera and subject motion, and code can animate a still without any generator. Choose the lightest route that delivers the spec.

## Routes

| Route | Needs | Best for | Cost and risk |
|---|---|---|---|
| A. Static | one strong image | any page; always the fallback | lowest |
| B. Image motion in code | image, optionally a depth map or cutout layers | subtle life without a generator | low; runs on any device with fallback |
| C. Image to video | an image-to-video model you can use | cinematic hero, ambient loops | generation time, artifacts, file size |
| D. Frame sequence scrub | a video from route C or a source video | scroll-scrubbed scenes that must be smooth on mobile and Safari | many files; needs a load budget |
| E. Reference video input | a reference clip | extracting a direction and motion intent | rights of the clip; inspiration only |
| F. Chained flight | an image-to-video model with start **and** end frame control | one continuous camera journey through several scenes, no cuts | several generations; budget and seam QA required |
| G. Video to interaction | route C, D, or F plus a planned final frame | a scroll journey that ends on a stage where the visitor interacts (products, dishes, configurator) | registration between video and DOM layers |
| H. Photo walk | a photo of the room, optionally one of the street, and an image model that edits photos; or straight shots, and the same ones with things taken away | from the street to the table of one real place, with real perspective and no video | a few measures per photo; WebGL2, with stills where it is missing |
| I. Item assembly | one photo of each item from straight above, and the same one emptied step by step | dishes or products that put themselves together when the scroll lands on them | one or two edited pictures per item |

Every route ends with: poster image, reduced-motion behavior, failure fallback, and an asset manifest entry.

## Preparing the source image

Whether generated or supplied, the hero image must be composed for a web layout:

- Aspect ratio for the target (16:9 desktop, plus a 4:5 or 9:16 crop for mobile, or one crop-safe focal area).
- Deliberate negative space where the headline will sit; subject away from that area.
- No text, logos, or UI inside the image unless they are real and licensed.
- Lighting and background stable enough to loop or fade into the page canvas.
- Highest resolution available; keep the master and export web versions.

To generate one with an image model, specify: subject, setting, lighting, lens/feel, palette (from the direction tokens), composition with the negative-space side, aspect ratio, and what must not appear.

## Route B: image motion in code

Use when no generator is available or when motion must stay subtle and cheap.

- **Layered parallax:** split the image into 2–3 layers (background, subject, foreground) with any cutout tool; move layers at different speeds on scroll or pointer. Keep movement small (a few percent) and scale fixed.
- **Depth-map displacement:** produce a grayscale depth map with any depth-estimation model; a small WebGL shader offsets pixels by depth from pointer or scroll. Clamp the offset to avoid edge tearing.
- **Masked reveal:** reveal the image with an animated clip-path or gradient mask on entry.
- **Light sweep or grain:** a slow overlay gradient or film grain adds life without moving the subject.

Avoid slow zoom ("Ken Burns") as the default; it reads as template motion and changes the composition the layout depends on.

## Route C: image to video

Use any image-to-video model you have access to. Models change quickly; check what the current one supports (start frame, end frame, camera controls, duration, resolution, loop) before writing the brief.

### Generation brief

```text
Start frame: <the prepared image>
End frame (optional): <same image for a seamless loop, or a planned final composition>
Aspect ratio / resolution / fps: 16:9 · 1080p or higher · 24–30 fps
Duration: 5–10 s (one scene; extend by chaining, not by asking for long clips)
Camera motion: <locked | slow dolly 2–3% | slow orbit a few degrees>; scale and framing fixed
Subject motion: <specific, slow, physically plausible: steam rises, fabric moves, light shifts>
Environment motion: <particles, clouds, reflections>
Keep fixed: composition, negative-space area, horizon, colors, subject identity
Forbidden: zoom in/out, camera drift, morphing, new objects, text or logo changes, flicker, sudden cuts
Final frame: hold-able, matches the start frame if looping
```

### Selection and checks

- Generate several takes; pick the one with stable framing and the least artifacting.
- Inspect frame by frame at the start, middle, and end: hands, faces, text, edges, flicker, and identity drift.
- For loops, check the seam; a cross-fade or ping-pong loop hides small mismatches.
- If no take is clean, fall back to route B with the same image. Do not ship artifacts.

## Route D: scroll scrubbing of a single clip

Two ways, chosen by asset, not by habit:

- **Video scrub (default):** set `currentTime` on a `<video>` loaded as a Blob. Frozen or jerky scrubbing almost always comes from hosts that do not serve byte ranges (seeks clamp to frame 0) or from seeks piling up on a phone decoder; the Blob load and seek coalescing in `assets/journey-engine.js` fix both. Encode with a keyframe every 8 frames (desktop) or 4 (mobile), not every frame: all-intra files are 3–4 times larger and are not needed.
- **Frame sequence on a canvas:** only for very short scrubs, transparent layers, or when the asset already is a sequence. It costs many requests and more bytes.

Example commands with ffmpeg (any equivalent tool works):

```bash
# Poster from the first frame
ffmpeg -i hero.mp4 -frames:v 1 -q:v 2 poster.jpg
# Frame sequence: lower fps and width keep the total size reasonable
ffmpeg -i hero.mp4 -vf "fps=24,scale=1600:-2" -c:v libwebp -quality 75 frames/%04d.webp
# Video scrub encode (desktop; mobile: scale=720:-2, -g 4, crf 23). Tag the colour space.
ffmpeg -i hero.mp4 -an -c:v libx264 -crf 20 -pix_fmt yuv420p -g 8 -keyint_min 8 -sc_threshold 0 \
  -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv -movflags +faststart hero-scrub.mp4
```

Load the first frames eagerly and the rest progressively. Provide a smaller set (for example half the frames, smaller width) for mobile.

## Scroll-controlled media engineering

Map a named scene interval, not the whole document:

```js
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
let last = -1;
function frame() {
  const r = scene.getBoundingClientRect();
  const progress = clamp(-r.top / (r.height - innerHeight), 0, 1);
  const i = Math.round(progress * (frames.length - 1));
  if (i !== last) { draw(frames[i]); last = i; } // skip redundant draws or seeks
  requestAnimationFrame(frame);
}
```

- Only run the loop while the scene is near the viewport (`IntersectionObserver`).
- For video, wait for `loadedmetadata`, set `currentTime` inside `requestAnimationFrame`, and skip redundant seeks.
- Test forward and reverse scrolling, refresh in the middle of the scene, and deep links.
- Hold the final frame on exit, then fade into the solid canvas with a gradient instead of a hard cut.
- A pinned scene must never trap scroll or focus; content stays in normal document order.
- Under `prefers-reduced-motion`, show the poster and let the content scroll normally.
- On small or low-power devices, simplify: fewer frames, shorter pin, or a plain autoplaying loop or poster.

## Delivery budget

- Poster first; `preload="metadata"`; load heavy media near the scene.
- Background video: `muted`, `playsinline`, `loop` if intended, no sound autoplay, `aria-hidden="true"` when decorative.
- Formats: MP4 (H.264) plus WebM (VP9/AV1) or AVIF/WebP for images; responsive variants by width.
- Set a size budget in the design spec. Without one, treat a hero background over a few megabytes as a risk to review.
- Test on slow network, data saver, low-memory mobile, iOS Safari, and Android before claiming it works.

## Route F: chained flight (continuous journey through scenes)

The camera enters each scene and flows to the next one without a visible cut. Technique from the MIT-licensed `scroll-world` skill (github.com/oso95/scroll-world). **Full production guide: `journey.md`** (intake, camera architectures, prompts, pacing, seam QA, gotchas). The essentials:

1. **Cohesive stills:** one per scene, one byte-identical style preamble, one stills source.
2. **Frame-locked chain:** every clip starts on the previous clip's **actual** last frame; architecture B connectors also end on the next clip's actual first frame. Models with reference-only inputs cannot hold a seam.
3. **Camera:** a continuous forward take for grounded places (A), dives plus aerial connectors for miniature worlds (B). The camera never reverses across a seam.
4. **Previz, then final**, on the same model, after stating the number of generations and their cost.
5. **Encodes:** desktop native resolution, GOP 8; mobile 720 wide, GOP 4; no audio; faststart; BT.709 tags. Mobile is a native 9:16 chain; a centre crop is a stopgap that must be stated.
6. **Pipeline and adapters:** `scripts/journey-chain.sh` runs stills → chain → encodes → seams → config through a generator adapter in `adapters/`. `adapters/dryrun.sh` runs it end to end at zero cost.
7. **Engine:** copy `assets/journey-engine.js` (and start from `assets/journey-template.html`); do not rewrite it per project. It loads clips as Blobs, coalesces seeks, primes iOS video, ignores URL-bar resizes, crossfades seams, runs as a sticky chapter so the page continues after it, renders stacked sections under reduced motion, and implements route G (`stage`). Fixes found in a project go back into the engine, not only into the project. Keep `assets/LICENSE-scroll-world.txt` next to it. Check it without generation cost: `bash assets/fixtures/make-fixtures.sh && node assets/fixtures/engine-check.mjs` (needs ffmpeg, python3, and Playwright).
8. **Frames for posters, connectors, and the stage** come from the clips themselves, with two rules (the pipeline applies both):
   - *Last frame:* decode the end and keep overwriting, `ffmpeg -sseof -0.3 -i clip.mp4 -update 1 last.png`. For a `.webp`, add `-f image2`: ffmpeg 8 writes an animation without it. `-sseof -x -frames:v 1` returns the first frame after the seek point, which is not the last one.
   - *Colour:* convert with the clip's own matrix, for BT.709 `-vf scale=in_color_matrix=bt709:in_range=tv:out_range=pc,format=rgb24`, and tag the encodes (`-colorspace bt709 …`). Otherwise the still is a few levels off and the swap between still and video flashes.
9. **Seam QA:** `journey-chain.sh seams`, then judge by composition and scroll forward and backward across every seam (`journey.md`, section 7).

## Route G: video to interaction (the journey ends on an interactive stage)

The scroll journey (route C, D, or F) arrives at a composition that becomes a static stage, and interactive elements appear on it. Example: the camera travels through a restaurant and lands on an empty table seen from above; dishes then appear on the table and the visitor swaps them.

1. **Plan the final frame first.** Generate or shoot the stage composition deliberately (for example an empty table, top-down camera, defined empty area for the product) and use it as the **end frame** of the last clip, so the camera lands there.
2. **Stage still = the actual last frame.** Generators land close to an end frame but rarely on its exact pixels, so the stage still is the **last frame extracted from the rendered clip** (rules in route F, step 8), never the planned image. Measure the empty area on that extracted frame.
3. **Stage layer:** when the clip reaches its final frame, show the stage still and stop scrubbing. The handoff must be invisible: same crop, same `object-fit`, same `object-position` at every viewport size. With `object-fit: cover` the image box differs from the viewport, so anchor items to the drawn image box, not the viewport (the engine's `stage.area` does this).
4. **Interactive items:** photograph or generate each item (dish, product) with the **same camera angle, lens, and light direction** as the stage, cut out on a transparent background, and place them in DOM or canvas layers anchored to the stage's empty area in percentages of the stage image.
5. **Interaction:** swap items with real controls (buttons, swipe, keyboard arrows) and a short transition (cross-fade, slight drop with shadow, or a Flip animation). Each item has a name, description, and price in real text, not baked into the image.
6. **Return path:** scrolling back up resumes the video from its final frame; scrolling down leaves the stage in normal flow.
7. **Fallbacks:** under reduced motion or without video, the page opens directly on the stage still with the interactive items; nothing depends on the journey to be usable.
8. **QA:** check the handoff at several viewport sizes (no jump, no scale pop), keyboard control of the items, item alignment with the stage, and contrast of item text over the stage.

## Routes H and I: photo walk and item assembly

`references/photo-journey.md` has the whole recipe. The walk replaces the clips of route F and ends on the stage of route G; the items are that stage's.

## Route E: reference video input

- Extract key frames at scene changes and transcribe speech if you can; cite timestamps.
- Classify findings as observed, stated, inferred, or open.
- Extract principles only (composition, pacing, motion type). Do not reuse the clip's frames as production assets unless rights are confirmed.

## Asset manifest (one entry per asset)

```text
Asset:
Route: A | B | C | D | E | F | G | H | I
Origin: supplied by client | generated (model, date) | licensed (provider, URL) | own photo
Prompt or source image:
License / commercial-use basis and attribution:
Dimensions / duration / fps / codec / file size:
Poster and fallback:
Alt text or aria-hidden:
Target section:
```

## Rights

- Generated media: check the generator's terms for commercial use and any restrictions on likeness, trademarks, and recognizable styles.
- Images from galleries, social media, or other sites are inspiration only until rights are verified.
- Never upload confidential client material to a third-party generator without the client's authorization.
