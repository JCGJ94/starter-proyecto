#!/bin/bash
# Monid adapter: Seedance 2.0 billed per clip in USD (CLI: `monid`).
# Request shapes follow scroll-world's pipeline §7 (github.com/oso95/scroll-world, MIT),
# qualified there on 2026-07-25. NOT run in this skill yet: run `journey-chain.sh probe`
# before the first build, and `monid inspect` if the endpoint's input schema changed.
# Clips only: pair it with STILLS_ADAPTER=higgsfield or codex-images for the stills.
#
# Optional variables (set in journey.conf):
#   MONID_RES_FINAL   default 1080p        MONID_RES_PREVIZ  default 480p (same model)

ADAPTER_NAME="monid"
ADAPTER_END_FRAME=1
ADAPTER_PARALLEL=5

_mo_res() { if [ "${TIER:-final}" = previz ]; then echo "${MONID_RES_PREVIZ:-480p}"; else echo "${MONID_RES_FINAL:-1080p}"; fi; }

adapter_check() {
  command -v monid >/dev/null || { echo "monid: CLI not on PATH" >&2; return 1; }
  command -v jq >/dev/null || { echo "monid: jq is required" >&2; return 1; }
  monid keys list >/dev/null 2>&1 || { echo "monid: no active API key ('monid keys list')" >&2; return 1; }
  echo "monid: balance: $(NO_COLOR=1 monid balance 2>/dev/null | tr '\n' ' ')" >&2
  return 0
}

adapter_estimate() { # kind seconds ratio -> USD, token-priced w*h*24*sec/1024 at $7/1M (<=720p), $7.7/1M (1080p)
  [ "$1" = clip ] || { echo "n/a"; return; }
  local res px rate
  res=$(_mo_res)
  case "$res" in 1080p) px=$((1920*1080)); rate=7.7 ;; 720p) px=$((1280*720)); rate=7 ;; *) px=$((854*480)); rate=7 ;; esac
  awk -v px="$px" -v s="$2" -v r="$rate" 'BEGIN{printf "%.2f USD\n", px*24*s/1024*r/1000000}'
}

# Frames travel by URL (inline base64 is rejected): upload to Monid's free file system.
# Quirk: /cat wants the same relative path given to /put, not the "home/..." path it echoes.
_mo_frame_url() { # local_png remote_name
  local jpg size up
  jpg="$WORK/monid_$2.jpg"
  ffmpeg -v error -y -i "$1" -vf "scale='min(1536,iw)':-2" -q:v 2 "$jpg" || return 1
  size=$(wc -c < "$jpg" | tr -d ' ')
  up=$(NO_COLOR=1 monid run -p sfs -e /put -i "{\"path\":\"chain/$2.jpg\",\"sizeBytes\":$size,\"ttl\":\"1h\"}" -w 60 -j | jq -r '.output.uploadUrl')
  [ -n "$up" ] && [ "$up" != null ] || return 1
  curl -fsS -T "$jpg" "$up" > /dev/null || return 1
  NO_COLOR=1 monid run -p sfs -e /cat -i "{\"path\":\"chain/$2.jpg\",\"ttl\":\"1d\"}" -w 60 -j | jq -r '.output.url'
}

_mo_wait() { # run_id out_json   (the CLI's own wait caps at 120 s; Seedance can take longer)
  while :; do
    NO_COLOR=1 monid runs get -r "$1" -j > "$2" 2>/dev/null
    case "$(jq -r '.status // empty' "$2")" in COMPLETED|FAILED|BLOCKED|STOPPED|TIME_OUT) break ;; esac
    sleep 8
  done
}

adapter_image() { echo "monid: no image endpoint in this adapter; set STILLS_ADAPTER" >&2; return 1; }

adapter_clip() { # prompt_file start_png end_png ratio seconds out_mp4
  local base su eu body rid json url status
  base=$(basename "${6%.mp4}"); json="${6%.mp4}.json"; body="${6%.mp4}.body.json"
  su=$(_mo_frame_url "$2" "${base}_start") || return 1
  if [ -n "$3" ]; then
    eu=$(_mo_frame_url "$3" "${base}_end") || return 1
    jq -n --arg p "$(cat "$1")" --arg s "$su" --arg e "$eu" --arg r "$(_mo_res)" --arg ra "$4" --argjson d "$5" \
      '{content:[{type:"text",text:$p},{type:"image_url",image_url:{url:$s},role:"first_frame"},{type:"image_url",image_url:{url:$e},role:"last_frame"}],
        resolution:$r, duration:$d, ratio:$ra, generate_audio:false}' > "$body"
  else
    jq -n --arg p "$(cat "$1")" --arg s "$su" --arg r "$(_mo_res)" --arg ra "$4" --argjson d "$5" \
      '{content:[{type:"text",text:$p},{type:"image_url",image_url:{url:$s},role:"first_frame"}],
        resolution:$r, duration:$d, ratio:$ra, generate_audio:false}' > "$body"
  fi
  rid=$(NO_COLOR=1 monid run -p bytedance -e /v1/video/seedance-2.0 -f "$body" -j 2> "${6%.mp4}.log" | jq -r '.runId')
  [ -n "$rid" ] && [ "$rid" != null ] || return 1
  _mo_wait "$rid" "$json"
  status=$(jq -r '.status' "$json")
  # BLOCKED is a workspace budget or run cap: terminal, tell the user.
  [ "$status" = BLOCKED ] && { echo "monid: run blocked by a budget or run cap" >&2; return 1; }
  url=$(jq -r '.output.content.video_url // empty' "$json")
  [ -n "$url" ] || return 1
  curl -fsSL "$url" -o "$6" && echo "monid: $(basename "$6") cost $(jq -r '.cost.value' "$json")" >&2
}
