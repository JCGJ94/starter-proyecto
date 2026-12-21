# Depth dolly: a journey from still keyframes, no video generator

Turns a chain of keyframes into one continuous camera move with real depth parallax: near objects pass faster than the far wall. It runs locally at no cost and makes no external calls once the model is downloaded. The output plugs into the same engine as generated clips (`assets/journey-engine.js`).

Use it when there is no video budget, to show the client a journey before paying for generation, or as the shipped version when the keyframes are good.

It cannot invent what the keyframes do not show. A tilt (looking down at a table) or a viewpoint change becomes a dissolve, not a camera move.

Benchmarked on casa-de-ander, 2026-12-19, against a WebGL zoom over the same keyframes:
- 0 visible jumps;
- smoother frame pacing;
- more parallax;
- about 3× the bytes (see `references/learnings.md`).

## Needs

- `python3` with `numpy`, `opencv-python-headless` and `onnxruntime` (`pip install numpy opencv-python-headless onnxruntime`), plus `ffmpeg` with libx264 and libwebp.
- **Depth Anything V2 Small** as ONNX: `depth_anything_v2_vits.onnx`, about 99 MB. The Small model weights are Apache-2.0; the Base and Large weights are non-commercial, so do not use them for client work. The tested export is the v2.0.0 release of github.com/fabio-sim/Depth-Anything-ONNX. Check the license of the export you download and record it in the asset manifest (`sources.md`).

## Steps

1. **Keyframes.** Stills of one walk, each a few steps after the previous one, all with the same aspect (3:2 or 16:9). The image adapters or a photographer produce them (`journey.md` §4).
1b. **Keyframes as a chain (recommended).** Keyframes generated one by one do not match: a planter moves, the awning changes, and the dissolve between them shows letters and posts melting (the benchmark's "door blur"). Make each keyframe from the previous one instead:
   ```bash
   python3 chain-crop.py k01.png crop02.png 810 590 1.7   # the next step: crop around (810, 590), 1/1.7 of the size, enlarged
   # give crop02.png to the image tool: "restore this blurry crop at full detail; do not move, add or remove anything; keep all text exactly"
   python3 chain-check.py crop02.png k02.png               # passes at ≥250 matches, scale within 3 %, centre within 12 px, rotation < 0.5°
   ```
   - Retry the image tool when the check fails. Re-check every sign and logo by eye: a model can rewrite a brand name (it wrote "Casa D'Isola" for "Casa D'Ander"). Fix it with an edit that passes the real logo as a second image, then check again.
   - A step can be the threshold (half inside) to cross a door; the last one can turn to the table.
   - The pair measurement is known (it is the crop), so `next` is `{ "scale": 1.7, "target": [810, 590] }` with no `align.py`.
   - Then `python3 chain-backprop.py frames steps.json out` (steps: `[{ "name", "from", "scale", "x0", "y0" }]` or `cx`, `cy` instead of `x0`, `y0`). First every child takes its parent's tones (a sign restored a shade lighter would flash in the dissolve). Then it pastes every child's detail back into its parent, last to first. Each pair then agrees where it overlaps (low-frequency difference about 1/255 in the benchmark), so the dissolve shows no morphing.
   - Keep every step at 1.4× or less. A step of 2× magnifies the parent 2× before the child takes over, and that is what pixelates on a 27" screen. To split a long step, crop the parent towards the same fixed point at √scale, restore it, and chain the old child to it.
1c. **Chains need no depth render: show them with the engine's `chain` mode (recommended).** The frames already share their geometry, so a plain zoom from one to the next is exact. The depth render (steps 2–6) warps every edge it moves: posts, awnings and plants stretch into what is behind them. Upscale every frame (`upscale.py`, 2.5×), then:
   ```bash
   python3 chain-pack.py up steps.json public/journey/chain   # 3840 px desktop, 2560 px mobile, feathered borders; prints the config
   ```
   Paste the printed `chain` into the engine config (replace `BASE`), give each section `frames: [from, to]`, and skip steps 2–6. In the benchmark this used 7.7 MB on desktop and 4.6 MB on mobile, against 11.7 and 6.7 MB of video. It was sharp at 1:1 on 2560×1440, matched exactly when scrolling back, and nothing stretched.
2. **Depth**, one map per keyframe (about 1 s each on a CPU):
   ```bash
   DEPTH_MODEL=path/to/depth_anything_v2_vits.onnx python3 depth.py k01.png depth/k01.png
   ```
   Look at the maps. Near should be bright, and edges should follow the objects.
3. **Measure each pair.** Generated keyframes do not advance at a constant zoom: in the benchmark, three of eight pairs were ×1.0 (same viewpoint, different details) and others were ×1.4–2.
   ```bash
   python3 align.py k01.png k02.png   # {"scale": 1.37, "cx": 771, "cy": 510, "inliers": 96, ...}
   ```
   Trust it at 30 inliers or more. Below that, measure by hand (a door's width in both frames), overlay frame B scaled into frame A to check, and write the values in the config.
3b. **Upscale the keyframes** the camera magnifies (free, local, faithful): `python3 upscale.py realesr-general-x4v3.pth k01.png up/k01.png 2 0.75` (Real-ESRGAN compact model, BSD-3, run with onnxruntime; no PyTorch). 2× plus a 25% bicubic mix: sharper at the deepest zoom without invented texture (mean difference 3/255 once reduced back). Keep the depth maps from the originals: `render.py` resizes them. Measure pairs on the originals and multiply the targets by the scale.
   Drop keyframes that do not move the camera (pair scale within ±0.05 of 1). Fusing two near-identical views with the furniture moved is pure ghosting and a sideways tug; compose the neighbours' measurements instead.
4. **Config** (`casa.json`):
   ```json
   { "fps": 24, "speed": 0.16, "overscan": 1.14, "parallax": 0.85, "hero_fy": 0.0, "hero_settle": 0.3,
     "frames": [
       { "name": "k01", "image": "k01.png", "depth": "depth/k01.png", "next": { "scale": 2.05, "target": [730, 705] } },
       { "name": "k02", "image": "k02.png", "depth": "depth/k02.png" } ] }
   ```
   - `next` holds the pair measurement: the scale, and the target, which is where the next frame's centre falls in this frame's pixels.
   - `speed` is log-zoom per second, which sets a constant perceived camera speed.
   - `parallax` runs from 0 (flat zoom) to 1.
   - The first frame starts unscaled and anchored at `hero_fy`, so a sign at the top stays in view. The last frame lands unscaled and centred, so a CSS background of the same image continues it without a seam.
   - Optional per frame: `dwell` stretches a dissolve and `lead` starts it earlier.
   - Camera, all optional (the casa-de-ander values in brackets):
     - `sway: [x, y]` is a slow drift in screen fractions [0.02, 0.012].
     - `roll` is a slow tilt in degrees [0.5]. Near and far layers move apart with it, so the depth reads even when the zoom is slow.
     - `shutter` is motion blur by temporal supersampling: the share of the frame interval the shutter is open [0.5]. Render time grows with it.
     - `near_max` caps how much a near object may grow before its pixels smear [2.6]. Lower it if chair backs or plants turn into streaks as the camera passes them.
5. **Render** both variants. Each takes about 40 s for 240 frames on a CPU. The script prints the dissolve windows in log-zoom.
   ```bash
   python3 render.py casa.json out desktop    # 1280×720
   python3 render.py casa.json out mobile     # 720×1280
   SIZE=1920x1080 python3 render.py casa.json out desktop          # large screens
   SIZE=3840x2160 ONLY=0 python3 render.py casa.json hero desktop  # 4K hero still = frame 0
   ```
   Give the first section `stillSet` (and `stillSetMobile`) from the frame-0 still at 1920/2560/3840: the engine keeps it on top of the clip while the page is at rest, so the hero is as sharp as the screen.
   Look at a contact sheet before going on. Doubled outlines during a dissolve mean the pair measurement is wrong.
6. **Cut into sections and encode.** Clips share their seam frame, so the engine's seams are exact (`connectors: null`, small `crossfade`). Pick the cut points from the printed windows, one per chapter boundary:
   ```bash
   GOP_D=4 CRF_D=30 bash cut.sh out desktop public/journey "0.80 1.10 1.40" "facade door room table"
   bash cut.sh out mobile  public/journey "0.80 1.10 1.40" "facade door room table"
   ```
   - `STAGE=1 bash cut.sh …` also writes `stage.webp` (or `stage-m.webp`) from the last clip's true last frame, so a stage over that frame starts with no seam.
   - The defaults are CRF 26 on desktop (GOP 8) and CRF 27 on mobile (GOP 4). This footage has no noise; at 1:1 these looked the same as CRF 20 at half the weight. Check a 1:1 crop before you lower the weight further.
7. **Wire the engine.**
   - One section per clip, `still` = the poster `cut.sh` wrote.
   - Give each scene's `scroll` in proportion to the log-zoom it covers, and shorten the hero.
   - A closing scene with no copy (silent) lets what follows arrive on a clear frame.
   - Then run `scripts/journey-qa.mjs`.
8. **A dish track (optional).** With `stage.track`, the dishes advance with the scroll along the table: `python3 make-strip.py stage.webp mesa-larga.webp x 8` (and `stage-m.webp … y 8`) builds the long table from the last frame (mirrored tiles, so planks run on). Give each item its own `enter`. Cut dishes on a plain background with `cutout-flat.py` (all plates come out the same size), then bake their shadow with `python3 plate-shadow.py cut.png platos/id.webp 1024`: track items get no CSS filter (iOS Safari can paint an item with an animated `filter` as a white box). Leave `strip` out to keep the table still; only the dishes move.
8b. **Make each dish an event (optional).** Per item, `enter` picks the entrance and `moment` adds what happens at rest: `'sheen'` (a light sweep over the plate), `'steam'`, `'bounce'`, `'tilt'` (3D tip towards the viewer), `'turn'`. `parts: [url, …]` drops layers in one by one over the item (bowls on a board, toppings): cut them on the base's canvas with `python3 plate-shadow.py part.png platos/id-p0.webp 1024 --like base.png`. `stage.wordReveal: true` brings name and description in word by word. Use a different pair per dish.
9. **Things on the last frame (optional).** For a restaurant, the camera can end on the table and the dishes arrive there as the engine's stage (`transition: 'drop'`). Cut each dish photo to a top-down plate with alpha:
   ```bash
   python3 plate.py photo.jpg public/journey/platos/dish.webp            # prints "covered"
   python3 plate.py photo.jpg public/journey/platos/dish.webp 42,34,0.915 # move or shrink the circle
   ```
   - Use only photos where `covered` is about 0.95 or more. A plate cut off by the photo's edge leaves a straight side.
   - Look at every result. A white tablecloth or a ring of sauce can pull the rim fit off. Fix that with the override; do not trust the number alone.
   - Good source photos show the whole plate from above or slightly tilted, with little hand in the frame.
   - Plates without a white rim (grey stoneware, a black pan), or a white plate on a white table: `python3 plate-ellipse.py photo.jpg out.png cx,cy,w,h,angle` with a rough ellipse of the rim. It refines the ellipse on edges.
   - Videos (reels) often show the dish better than their thumbnails: pick the frame with the whole plate (`ffmpeg -ss T -i reel.mp4 -frames:v 1 f.png`). Thumbnails of reels carry a play icon baked in.
   - Food piled above the rim (salads) or bowls standing on a board get clipped by a circular alpha. Add their shapes to the alpha (an ellipse per bowl) rather than growing the circle over the background.
