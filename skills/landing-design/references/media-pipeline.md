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

## Route D: frame sequence for scroll scrubbing

Scrubbing a `<video>` by setting `currentTime` depends on keyframe spacing and is often jerky on mobile and Safari. A sequence of images drawn to a canvas scrubs reliably.

Example commands with ffmpeg (any equivalent tool works):

```bash
# Poster from the first frame
ffmpeg -i hero.mp4 -frames:v 1 -q:v 2 poster.jpg
# Frame sequence: lower fps and width keep the total size reasonable
ffmpeg -i hero.mp4 -vf "fps=24,scale=1600:-2" -c:v libwebp -quality 75 frames/%04d.webp
# If you keep video scrubbing instead, encode with a keyframe on every frame (larger file)
ffmpeg -i hero.mp4 -c:v libx264 -g 1 -crf 23 -movflags +faststart -an hero-scrub.mp4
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

Technique learned from the MIT-licensed `scroll-world` skill (github.com/oso95/scroll-world): the camera enters each scene and flows to the next one without a visible cut.

1. **Scene stills:** one image per scene in one consistent style (same lighting, palette, lens, and camera height). Re-generate any still that breaks cohesion before continuing.
2. **Scene clips:** one image-to-video clip per scene, starting from its still.
3. **Seam rule:** a connector clip between scene *i* and scene *i+1* uses as start frame the **last frame of clip i** and as end frame the **first frame of clip i+1**, both extracted from the **rendered videos**, never from the stills. Only models that accept both start and end frames can hold a seam; a reference-image-only model cannot.
4. **Camera grammar:** choose one per page: a continuous forward take (walkthroughs, interiors, realistic places) or dive-in plus aerial connectors (miniature or diorama worlds).
5. **Previz first:** render the whole chain once at low resolution to validate the journey and seams, then render the final quality. State the number of generations and the estimated cost before spending.
6. **Encoding for scrubbing:** desktop around 1080p with a keyframe every ~8 frames; mobile around 720p with a keyframe every ~4 frames (a phone decodes from the nearest keyframe on every seek). Never upscale beyond the native output. No audio, `faststart`.
7. **Mobile:** render a native 9:16 chain composed for phones when budget allows; a center crop of the 16:9 film is a stopgap that must be stated.
8. **Engine:** load each clip as a Blob so it is always seekable, scrub `currentTime` per named scene interval, cross-fade briefly at seams, lazy-load clips near their scene, and under reduced motion never load clips (stills only).
9. **Seam QA:** judge composition continuity at each seam (position, scale, lighting), not a raw similarity score. Scroll forward and backward across every seam.

## Route G: video to interaction (the journey ends on an interactive stage)

The scroll journey (route C, D, or F) arrives at a composition that becomes a static stage, and interactive elements appear on it. Example: the camera travels through a restaurant and lands on an empty table seen from above; dishes then appear on the table and the visitor swaps them.

1. **Plan the final frame first.** Generate or shoot the stage image deliberately (for example an empty table, top-down camera, defined empty area for the product). Use it as the **end frame** of the last clip so video and stage match exactly.
2. **Stage layer:** when the clip reaches its final frame, show the stage still (same pixels) and stop scrubbing. The handoff must be invisible: same crop, same `object-fit`, same position at every viewport size.
3. **Interactive items:** photograph or generate each item (dish, product) with the **same camera angle, lens, and light direction** as the stage, cut out on a transparent background, and place them in DOM or canvas layers anchored to the stage's empty area in percentages of the stage box.
4. **Interaction:** swap items with real controls (buttons, swipe, keyboard arrows) and a short transition (cross-fade, slight drop with shadow, or a Flip animation). Each item has a name, description, and price in real text, not baked into the image.
5. **Return path:** scrolling back up resumes the video from its final frame; scrolling down leaves the stage in normal flow.
6. **Fallbacks:** under reduced motion or without video, the page opens directly on the stage still with the interactive items; nothing depends on the journey to be usable.
7. **QA:** check the handoff at several viewport sizes (no jump, no scale pop), keyboard control of the items, item alignment with the stage, and contrast of item text over the stage.

## Route E: reference video input

- Extract key frames at scene changes and transcribe speech if you can; cite timestamps.
- Classify findings as observed, stated, inferred, or open.
- Extract principles only (composition, pacing, motion type). Do not reuse the clip's frames as production assets unless rights are confirmed.

## Asset manifest (one entry per asset)

```text
Asset:
Route: A | B | C | D | E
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
