#!/bin/bash
# cut.sh RENDER_DIR VARIANT DEST "L_CUT ..." "ID ..."
# Split a rendered take (render.py) into section clips that share their seam frame, encode them
# with the journey settings, and write each clip's first frame as its poster (colour-converted).
#   VARIANT  desktop | mobile      CRF_D / CRF_M override the quality (default 26 / 27);
#            GOP_D / GOP_M the keyframe interval (default 8 / 4; lower = smoother scrubbing, bigger)
#   L_CUT    log-zoom values where a new section starts (see the windows render.py prints)
#   ID       one id per section: DEST/vid/ID.mp4 (ID-m.mp4 for mobile) and DEST/ID.webp
#   STAGE=1  also write DEST/stage.webp (stage-m.webp): the last clip's actual last frame (route G)
set -e
R=$1; V=$2; O=$3; CUTSPEC=$4; IDS=($5)
D=$R/$V; mkdir -p "$O/vid"
TAG="-colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv"
CONV="scale=out_color_matrix=bt709:out_range=tv"
TORGB="scale=in_color_matrix=bt709:in_range=tv:out_range=pc,format=rgb24"
if [ "$V" = desktop ]; then SUF=""; Q="-crf ${CRF_D:-26} -g ${GOP_D:-8} -keyint_min ${GOP_D:-8}"; SH="unsharp=5:5:0.8:5:5:0.0"
else SUF="-m"; Q="-crf ${CRF_M:-27} -g ${GOP_M:-4} -keyint_min ${GOP_M:-4}"; SH="unsharp=5:5:0.6:5:5:0.0"; fi
FPS=$(python3 -c "import json;print(json.load(open('$D/timeline.json'))['fps'])")
CUTS=$(python3 -c "
import json;L=json.load(open('$D/timeline.json'))['L'];n=len(L)
idx=[0]+[min(range(n),key=lambda i:abs(L[i]-float(c))) for c in '$CUTSPEC'.split()]+[n-1]
print(' '.join(map(str,idx)))")
set -- $CUTS; k=0
[ $(( $# - 1 )) -eq ${#IDS[@]} ] || { echo "need $(( $# - 1 )) ids, got ${#IDS[@]}"; exit 2; }
while [ $# -ge 2 ]; do
  a=$1; b=$2; id=${IDS[$k]}
  ffmpeg -v error -y -framerate $FPS -start_number $a -i "$D/%05d.png" -frames:v $((b - a + 1)) -an -vf "$CONV,$SH" \
    -c:v libx264 -preset slow $Q -sc_threshold 0 -pix_fmt yuv420p $TAG -movflags +faststart "$O/vid/$id$SUF.mp4"
  ffmpeg -v error -y -i "$O/vid/$id$SUF.mp4" -frames:v 1 -vf "$TORGB" -c:v libwebp -quality 85 "$O/$id$SUF.webp"
  echo "$id$SUF: frames $a-$b, $(du -k "$O/vid/$id$SUF.mp4" | cut -f1) KB, poster $(du -k "$O/$id$SUF.webp" | cut -f1) KB"
  last="$O/vid/$id$SUF.mp4"
  shift; k=$((k + 1))
done
if [ "${STAGE:-0}" = 1 ]; then
  ffmpeg -v error -y -sseof -0.3 -i "$last" -update 1 -vf "$TORGB" -c:v libwebp -quality 90 -f image2 "$O/stage$SUF.webp"
  echo "stage$SUF: last frame of $(basename "$last")"
fi
