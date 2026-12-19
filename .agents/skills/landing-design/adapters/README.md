# Generator adapters

`scripts/journey-chain.sh` never calls a generator directly. It sources one adapter file that turns a few function calls into that generator's commands. The skill stays agent- and vendor-agnostic; the adapter holds the vendor's details, and a vendor change touches one file.

| Adapter | Images | Clips (start / end frame) | Prices itself | Status |
|---|---|---|---|---|
| `dryrun.sh` | ffmpeg placeholder | ffmpeg push-in, exact start and end frames | yes (0) | **Tested** in this skill: runs the whole pipeline at zero cost. |
| `higgsfield.sh` | `gpt_image_2` | `seedance_2_0` (final), `seedance_2_0_mini` (previz), `kling3_0` optional / ✓ ✓ | no: calibrate | Commands from scroll-world's tested pipeline (2026-07). **Not run in this skill** (no account where it was built); run `journey-chain.sh probe` before the first build. |
| `monid.sh` | none (use another adapter for stills) | Seedance 2.0 pay-per-clip / ✓ ✓ | yes (token formula) | Same source and status as above. |
| `codex-images.sh` | Codex `image_gen` (gpt-image-2, billed to the ChatGPT subscription) | none | no | Stills only, via `STILLS_ADAPTER=codex-images`. Same source and status. |

Before every build, run `bash scripts/journey-chain.sh check`. Generators change their flags, prices, and capabilities often; when `check` or `probe` disagrees with an adapter, fix the adapter and record it in `references/learnings.md`.

## Contract

An adapter is a bash file (bash 3.2 compatible: no associative arrays) that the pipeline `source`s. It may read these variables, all set by the pipeline:

| Variable | Meaning |
|---|---|
| `TIER` | `previz` (cheap, same model) or `final` |
| `WORK` | the job's work directory (scratch space) |

It must define:

```bash
ADAPTER_NAME="my-generator"
ADAPTER_END_FRAME=1      # 1 if clips accept an end frame (required for architecture B)
ADAPTER_PARALLEL=5       # how many generations to run at once

adapter_check            # 0 if the CLI is installed and logged in; explain problems on stderr
adapter_image PROMPT_FILE RATIO OUT_PNG
                         # one still; RATIO is "3:2"
adapter_clip PROMPT_FILE START_PNG END_PNG RATIO SECONDS OUT_MP4
                         # one clip that STARTS on START_PNG's pixels; END_PNG is "" when unused;
                         # RATIO is "16:9" or "9:16"; download the result to OUT_MP4 immediately
```

Optional:

```bash
adapter_estimate KIND SECONDS RATIO   # print "<number> <unit>" for one generation (KIND: image | clip)
```

Return codes for `adapter_image` and `adapter_clip`: `0` success · `2` blocked by a content filter (the pipeline suggests the filter steps in `references/journey.md`) · anything else is a failure. Write logs next to `OUT_*` with the extensions `.log` or `.json`, never secrets.

## Rules for every adapter

- **Frame-lock or nothing.** `adapter_clip` must use `START_PNG` as the first frame (image-to-video), not as a style reference. Set `ADAPTER_END_FRAME=1` only when the end frame is a real last-frame condition.
- **Pass the ratio explicitly.** Some generators follow the input image's aspect by default.
- **Download at once.** Result URLs expire.
- **No audio.** The page mutes video and the encode strips audio, so audio costs money for nothing.
- **Never put keys in the adapter.** Use the vendor CLI's own login or the environment.

## Adding a generator

1. Copy `dryrun.sh`, keep the function names, replace the bodies with the vendor's CLI or API calls.
2. Run `bash scripts/journey-chain.sh probe START.png END.png` with `ADAPTER=<yours>` and two real stills. Both probes must pass (`references/journey.md`, section 3).
3. Add a row to the table above with what was verified and the date.
