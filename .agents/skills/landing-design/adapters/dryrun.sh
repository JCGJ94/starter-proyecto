#!/bin/bash
# Dry-run adapter: ffmpeg stands in for the generators, at zero cost.
# Images are labelled placeholders; clips are a slow push-in that starts on the exact
# pixels of START_PNG and, when END_PNG is given, blends into it so the last frame is
# exactly END_PNG. That is the behaviour a frame-locking generator should have, so the
# whole pipeline (chaining, frame extraction, encodes, seams, config) can be tested.

ADAPTER_NAME="dryrun"
ADAPTER_END_FRAME=1
ADAPTER_PARALLEL=4

_dr_size() { # ratio -> WxH
  case "$1" in
    9:16) echo "720x1280" ;;
    3:2)  echo "1536x1024" ;;
    *)    echo "1280x720" ;;
  esac
}

adapter_check() {
  command -v ffmpeg >/dev/null || { echo "dryrun: ffmpeg not found" >&2; return 1; }
  ffmpeg -hide_banner -filters 2>/dev/null | grep -q ' zoompan ' || { echo "dryrun: ffmpeg lacks zoompan" >&2; return 1; }
  return 0
}

adapter_estimate() { echo "0 USD"; }

adapter_image() { # prompt_file ratio out_png
  local size label hue
  size=$(_dr_size "$2")
  label=$(basename "$3" .png)
  hue=$(( $(printf '%s' "$label" | cksum | cut -d' ' -f1) % 360 ))
  ffmpeg -hide_banner -loglevel error -y -f lavfi -i "testsrc2=size=${size}:rate=1:duration=1" -frames:v 1 \
    -vf "hue=h=${hue}:s=0.5,drawtext=text='${label}':fontsize=h/9:fontcolor=white:box=1:boxcolor=black@0.5:boxborderw=16:x=(w-tw)/2:y=(h-th)/2" \
    "$3" > "${3%.png}.log" 2>&1
}

adapter_clip() { # prompt_file start_png end_png ratio seconds out_mp4
  local size w h frames t0 cover
  size=$(_dr_size "$4"); w=${size%x*}; h=${size#*x}
  frames=$(( $5 * 24 ))
  # The prompt is not used: the point is the frame contract, not the content.
  cover="scale=${w}:${h}:force_original_aspect_ratio=increase,crop=${w}:${h},setsar=1"
  local push="${cover},zoompan=z='1+0.25*on/${frames}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=${frames}:s=${w}x${h}:fps=24,format=yuv420p"
  if [ -n "$3" ]; then
    # blend into the end frame over the last 40%; at the final frame the weight is exactly 1
    t0=$(awk -v f="$frames" 'BEGIN{printf "%.4f", f*0.6/24}')
    local tend; tend=$(awk -v f="$frames" 'BEGIN{printf "%.4f", (f-1)/24}')
    ffmpeg -hide_banner -loglevel error -y -loop 1 -i "$2" -loop 1 -i "$3" -filter_complex \
      "[0]${push}[a];[1]${cover},fps=24,format=yuv420p,trim=end_frame=${frames}[b];[a][b]blend=all_expr='A*(1-clip((T-${t0})/(${tend}-${t0}),0,1))+B*clip((T-${t0})/(${tend}-${t0}),0,1)'" \
      -frames:v "$frames" -an -c:v libx264 -crf 16 -pix_fmt yuv420p "$6" > "${6%.mp4}.log" 2>&1
  else
    ffmpeg -hide_banner -loglevel error -y -loop 1 -i "$2" -vf "$push" \
      -frames:v "$frames" -an -c:v libx264 -crf 16 -pix_fmt yuv420p "$6" > "${6%.mp4}.log" 2>&1
  fi
}
