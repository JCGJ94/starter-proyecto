#!/bin/bash
# Higgsfield adapter (CLI: `higgsfield`). Commands and flags follow scroll-world's
# pipeline (github.com/oso95/scroll-world, MIT), tested there in 2026-07.
# NOT run in this skill yet: run `journey-chain.sh probe` before the first build, and
# `higgsfield model get <model>` if a flag is rejected (vendors change flags).
#
# Login is interactive and must be done by the user: `higgsfield auth login`, then
# `higgsfield workspace set <id>` if they have several workspaces.
#
# Optional variables (set in journey.conf):
#   HF_MODEL     chain model for TIER=final   (default seedance_2_0; alternative kling3_0)
#   HF_PREVIZ    chain model for TIER=previz  (default seedance_2_0_mini; must frame-lock too)
#   HF_IMAGE     still model                  (default gpt_image_2)

ADAPTER_NAME="higgsfield"
ADAPTER_END_FRAME=1
ADAPTER_PARALLEL=5      # more at once triggers transient 503 / credit-race errors

_hf_model() { if [ "${TIER:-final}" = previz ]; then echo "${HF_PREVIZ:-seedance_2_0_mini}"; else echo "${HF_MODEL:-seedance_2_0}"; fi; }

_hf_opts() { # model -> flags (Kling has no --resolution and defaults sound on)
  case "$1" in
    kling3_0)          echo "--mode std --sound off" ;;
    seedance_2_0_mini) echo "--mode std --resolution 720p" ;;
    *)                 echo "--mode std --resolution 1080p" ;;
  esac
}

_hf_fetch() { # json out -> 0 ok | 2 filtered | 1 failed
  local url status
  status=$(jq -r '.[0].status // empty' "$1" 2>/dev/null)
  [ "$status" = "nsfw" ] && return 2
  url=$(jq -r '.[0].result_url // empty' "$1" 2>/dev/null)
  [ -n "$url" ] || return 1
  curl -fsSL "$url" -o "$2"
}

adapter_check() {
  local ok=0
  command -v higgsfield >/dev/null || { echo "higgsfield: CLI not on PATH (install it per the vendor's docs)" >&2; return 1; }
  command -v jq >/dev/null || { echo "higgsfield: jq is required" >&2; ok=1; }
  higgsfield workspace list >/dev/null 2>&1 || { echo "higgsfield: not logged in; the user must run 'higgsfield auth login'" >&2; ok=1; }
  if [ $ok -eq 0 ]; then
    local m; m=$(_hf_model)
    higgsfield model get "$m" > "$WORK/higgsfield-model.json" 2>/dev/null \
      && echo "higgsfield: $m schema saved to $WORK/higgsfield-model.json; confirm it lists start and end image inputs" >&2
  fi
  return $ok
}

# No adapter_estimate: the CLI exposes no prices. Calibrate: diff `higgsfield workspace list`
# before and after one still and one clip (scroll-world observed ~15 credits per still and
# 40–55 per standard clip on a Plus plan, 2026-07).

adapter_image() { # prompt_file ratio out_png
  local json="${3%.png}.json"
  higgsfield generate create "${HF_IMAGE:-gpt_image_2}" --prompt "$(cat "$1")" \
    --aspect_ratio "$2" --resolution 2k --quality high --wait --wait-timeout 15m --json \
    > "$json" 2> "${3%.png}.log" || return 1
  _hf_fetch "$json" "$3"
}

adapter_clip() { # prompt_file start_png end_png ratio seconds out_mp4
  local model opts json
  model=$(_hf_model); opts=$(_hf_opts "$model"); json="${6%.mp4}.json"
  # Local file paths only: references by job id are rejected by the media flags.
  if [ -n "$3" ]; then
    higgsfield generate create "$model" --prompt "$(cat "$1")" --start-image "$2" --end-image "$3" \
      $opts --aspect_ratio "$4" --duration "$5" --wait --wait-timeout 20m --json > "$json" 2> "${6%.mp4}.log" || return 1
  else
    higgsfield generate create "$model" --prompt "$(cat "$1")" --start-image "$2" \
      $opts --aspect_ratio "$4" --duration "$5" --wait --wait-timeout 20m --json > "$json" 2> "${6%.mp4}.log" || return 1
  fi
  _hf_fetch "$json" "$6"
}
