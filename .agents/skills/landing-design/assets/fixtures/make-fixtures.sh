#!/bin/bash
# Generates zero-cost test media for journey-engine.js: 3 scene clips, 2 connectors,
# posters, a stage still taken from the ACTUAL last frame of the last clip (the
# route G rule), and 3 transparent stage items. Desktop 16:9 and mobile 9:16.
# Every frame shows its scene and frame number, so scrubbing is easy to verify.
#
# Usage:  bash make-fixtures.sh            (needs ffmpeg with libx264, libwebp, drawtext)
# Output: ./out/  (ignored by git)
set -euo pipefail
cd "$(dirname "$0")"
OUT=out
mkdir -p "$OUT/vid" "$OUT/items"
command -v ffmpeg >/dev/null || { echo "ffmpeg not found" >&2; exit 1; }

FF="ffmpeg -hide_banner -loglevel error -y"
# Same encode settings the skill prescribes for real clips.
TAG="-colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv"
ENC_D="-an -c:v libx264 -preset medium -crf 20 -pix_fmt yuv420p -g 8 -keyint_min 8 -sc_threshold 0 -movflags +faststart $TAG"
ENC_M="-an -c:v libx264 -preset medium -crf 23 -pix_fmt yuv420p -g 4 -keyint_min 4 -sc_threshold 0 -movflags +faststart $TAG"

clip() { # name label hue seconds size enc out
  local label=$2 hue=$3 secs=$4 size=$5 enc=$6 out=$7
  $FF -f lavfi -i "testsrc2=size=${size}:rate=24:duration=${secs}" \
    -vf "hue=h=${hue}:s=0.55,scale=out_color_matrix=bt709:out_range=tv,drawtext=text='${label}  f%{n}':fontsize=h/14:fontcolor=white:box=1:boxcolor=black@0.55:boxborderw=12:x=(w-tw)/2:y=h*0.12" \
    $enc "$out"
}

i=0
for spec in "scene-1:Scene 1:0" "conn-1:Connector 1:60" "scene-2:Scene 2:120" "conn-2:Connector 2:180" "scene-3:Scene 3:240"; do
  name=${spec%%:*}; rest=${spec#*:}; label=${rest%%:*}; hue=${rest##*:}
  secs=4; case $name in conn-*) secs=2;; esac
  clip "$name" "$label" "$hue" "$secs" 1280x720 "$ENC_D" "$OUT/vid/$name.mp4"
  clip "$name" "$label" "$hue" "$secs" 720x1280 "$ENC_M" "$OUT/vid/$name-m.mp4"
  i=$((i+1))
done

# Frames taken from a clip must be converted with the clip's own colour matrix
# (BT.709 here, tagged on encode). Otherwise the poster or stage still is a few
# levels off in colour and the swap between still and video shows as a flash.
TORGB="-vf scale=in_color_matrix=bt709:in_range=tv:out_range=pc,format=rgb24"

# Posters = first frame of each scene clip.
for n in 1 2 3; do
  $FF -i "$OUT/vid/scene-$n.mp4"   -frames:v 1 $TORGB -c:v libwebp -quality 85 "$OUT/scene-$n.webp"
  $FF -i "$OUT/vid/scene-$n-m.mp4" -frames:v 1 $TORGB -c:v libwebp -quality 85 "$OUT/scene-$n-m.webp"
done

# Stage = ACTUAL last frame of the last clip (never a fresh render).
# Decode the final 0.3 s and keep overwriting: the file ends as the very last frame.
# (`-sseof -x -frames:v 1` would stop at the FIRST frame after the seek point,
#  which is one or more frames before the end, and the stage handoff then jumps.
#  Without `-f image2`, ffmpeg 8 writes those frames as an animated .webp.)
$FF -sseof -0.3 -i "$OUT/vid/scene-3.mp4"   -update 1 $TORGB -c:v libwebp -quality 90 -f image2 "$OUT/stage.webp"
$FF -sseof -0.3 -i "$OUT/vid/scene-3-m.mp4" -update 1 $TORGB -c:v libwebp -quality 90 -f image2 "$OUT/stage-m.webp"

# Stage items: transparent discs ("plates") with a label.
for spec in "a:Item A:0xd9a441" "b:Item B:0x4f8a6b" "c:Item C:0xb5483a"; do
  id=${spec%%:*}; rest=${spec#*:}; label=${rest%%:*}; col=${rest##*:}
  $FF -f lavfi -i "color=c=${col}:s=600x600,format=rgba" -frames:v 1 \
    -vf "geq=r='r(X,Y)':g='g(X,Y)':b='b(X,Y)':a='if(lt(hypot(X-300,Y-300),270),255,0)',drawtext=text='${label}':fontsize=64:fontcolor=white:x=(w-tw)/2:y=(h-th)/2" \
    "$OUT/items/$id.png"
done

echo "fixtures written to $(pwd)/$OUT"
ls -la "$OUT" "$OUT/vid" "$OUT/items" | awk '{print $5, $9}' | grep -v '^ $'
