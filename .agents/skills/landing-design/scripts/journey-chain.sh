#!/bin/bash
# journey-chain.sh — scene stills → seamless camera chain → encodes → engine config.
# Production guide: references/journey.md. Generators: adapters/ (contract in adapters/README.md).
#
# Usage:  bash journey-chain.sh <command> [options]     (run from the job directory, or JOB=dir)
#
#   check              tools, adapter login and capabilities, prompt files
#   estimate           generations and cost before anything renders
#   stills             generate missing scene stills (review them together afterwards)
#   chain [--mobile] [--all]
#                      generate missing clips. Architecture A renders ONE leg per call
#                      (look at its last frame, then call again); --all renders every leg
#                      (previz). Architecture B renders all dives, then all connectors.
#   reroll CLIP [--mobile]
#                      delete a clip and every clip that depended on it, so `chain` redoes them
#   encode             desktop + mobile encodes, posters, stage still (BT.709, colour-safe)
#   seams              PSNR + side-by-side image at every seam of the encoded chain
#   config             write journey.config.json with every path for mountJourney()
#   probe START END    qualify the adapter: start-frame lock and end-frame landing
#
# Job directory layout:
#   journey.conf                 settings (below)
#   prompts/still_<id>.txt       one per scene (style preamble + subject)
#   prompts/leg_<id>.txt         architecture A, one per scene
#   prompts/dive_<id>.txt        architecture B, one per scene
#   prompts/conn_<k>.txt         architecture B, k = 1..N-1
#   prompts/portrait.txt         optional clause prepended to every mobile prompt
#   work/                        stills, raw clips, frames, logs (keep it out of the site)
#
# journey.conf (bash):
#   NAMES="garden kitchen table"   scene ids, in order
#   ARCH=A                         A (continuous forward legs) | B (dives + connectors)
#   ADAPTER=dryrun                 adapters/<name>.sh, or a path
#   STILLS_ADAPTER=                optional, for stills only (e.g. codex-images)
#   TIER=final                     previz | final (previz writes to work/previz, never mixed)
#   LEG_SECONDS=8  CONN_SECONDS=5
#   MOBILE=0                       0 | 1 (native 9:16 chain) | crop (centre-crop stopgap; say so)
#   PORTRAIT=cover                 mobile start canvas: cover (full-bleed crop) | island (still on BG)
#   BG="#f5f0e6"                   page/scene background, for island canvases
#   STAGE=0                        1 = export the last frame as the route G stage
#   OUT=public/journey             encoded assets
#   URL_BASE=journey               how the page reaches OUT (paths in journey.config.json)
#
# Requires bash (3.2+), ffmpeg/ffprobe with libx264 and libwebp, awk.
set -u

SKILL_DIR=$(cd "$(dirname "$0")/.." && pwd)
JOB=${JOB:-.}
cd "$JOB" || exit 1
[ -f journey.conf ] || { echo "journey.conf not found in $(pwd)" >&2; exit 1; }

# defaults, then the job's settings
NAMES=""; ARCH=A; ADAPTER=dryrun; STILLS_ADAPTER=""; TIER=final
LEG_SECONDS=8; CONN_SECONDS=5; MOBILE=0; PORTRAIT=cover; BG="#f5f0e6"; STAGE=0
OUT=public/journey; URL_BASE=journey
. ./journey.conf
[ -n "$NAMES" ] || { echo "NAMES is empty in journey.conf" >&2; exit 1; }
case "$ARCH" in A|B) ;; *) echo "ARCH must be A or B" >&2; exit 1 ;; esac

WORK=$(pwd)/work
STILLS="$WORK/stills"
TW="$WORK/$TIER"
mkdir -p "$STILLS" "$TW/clips" "$TW/clips-m" "$TW/frames" "$TW/frames-m" "$TW/canvas-m" "$TW/prompts-m" "$TW/seams"
export WORK TIER

log() { echo "[$(date +%H:%M:%S)] $*" | tee -a "$WORK/journey.log" >&2; }
die() { echo "error: $*" >&2; exit 1; }

# ---------------------------------------------------------------- adapters
# Load an adapter file and rename its functions with a prefix, so a clip adapter and a
# stills adapter can coexist (both define adapter_check / adapter_image).
load_adapter() { # name prefix
  local file="$1" fn
  case "$file" in */*) ;; *) file="$SKILL_DIR/adapters/$1.sh" ;; esac
  [ -f "$file" ] || die "adapter not found: $file"
  unset ADAPTER_NAME ADAPTER_END_FRAME ADAPTER_PARALLEL
  . "$file"
  for fn in check image clip estimate; do
    if declare -f "adapter_$fn" >/dev/null; then
      eval "$2_$fn() $(declare -f "adapter_$fn" | tail -n +2)"
      unset -f "adapter_$fn"
    fi
  done
  eval "$2_NAME=\${ADAPTER_NAME:-$1}; $2_END=\${ADAPTER_END_FRAME:-0}; $2_PAR=\${ADAPTER_PARALLEL:-3}"
}
load_adapter "$ADAPTER" clip
if [ -n "$STILLS_ADAPTER" ]; then load_adapter "$STILLS_ADAPTER" stills
else
  stills_NAME=$clip_NAME; stills_PAR=$clip_PAR
  stills_check() { clip_check; }
  stills_image() { clip_image "$@"; }
fi

# ---------------------------------------------------------------- chain model
N=$(set -- $NAMES; echo $#)
scene_at() { local i=$1; shift; set -- $NAMES; eval "echo \${$i}"; }   # 1-based

# Clips in playback order, one per line.
chain_order() {
  local i=0 n
  for n in $NAMES; do
    i=$((i+1))
    if [ "$ARCH" = A ]; then echo "leg_$n"
    else
      [ $i -gt 1 ] && echo "conn_$((i-1))"
      echo "dive_$n"
    fi
  done
}
clip_count() { chain_order | wc -l | tr -d ' '; }

# ---------------------------------------------------------------- frames and colour
# The colour matrix a clip was encoded with; untagged HD is assumed BT.709.
colour_of() { # clip -> "matrix range"
  local cs cr h
  cs=$(ffprobe -v error -select_streams v:0 -show_entries stream=color_space -of csv=p=0 "$1" 2>/dev/null)
  cr=$(ffprobe -v error -select_streams v:0 -show_entries stream=color_range -of csv=p=0 "$1" 2>/dev/null)
  h=$(ffprobe -v error -select_streams v:0 -show_entries stream=height -of csv=p=0 "$1" 2>/dev/null)
  case "$cs" in
    bt709) cs=bt709 ;; smpte170m|bt470bg) cs=bt601 ;; bt2020nc|bt2020c) cs=bt2020 ;;
    *) if [ "${h:-0}" -ge 720 ] 2>/dev/null; then cs=bt709; else cs=bt601; fi ;;
  esac
  case "$cr" in pc) cr=pc ;; *) cr=tv ;; esac
  echo "$cs $cr"
}
torgb_vf() { set -- $(colour_of "$1"); echo "scale=in_color_matrix=$1:in_range=$2:out_range=pc,format=rgb24"; }
first_frame() { ffmpeg -v error -y -i "$1" -frames:v 1 -vf "$(torgb_vf "$1")" "$2"; }
# -sseof + -frames:v 1 would return the first frame after the seek point, not the last one.
last_frame()  { ffmpeg -v error -y -sseof -0.3 -i "$1" -update 1 -vf "$(torgb_vf "$1")" "$2"; }

psnr() { # a.png b.png -> average dB ("inf" when identical); b is scaled to a's size
  local wh
  wh=$(ffprobe -v error -show_entries stream=width,height -of csv=p=0:s=x "$1")
  ffmpeg -v info -i "$1" -i "$2" -lavfi "[1]scale=${wh}[b];[0][b]psnr" -f null - 2>&1 \
    | sed -n 's/.*average:\([0-9.inf]*\).*/\1/p' | tail -1
}

# ---------------------------------------------------------------- mobile inputs
portrait_prompt() { # prompt_file -> prompt file with the portrait clause first
  local out="$TW/prompts-m/$(basename "$1")" clause
  if [ -f prompts/portrait.txt ]; then clause=$(cat prompts/portrait.txt)
  else clause="Vertical portrait composition, the scene centred with generous space above and below."; fi
  { echo "$clause"; cat "$1"; } > "$out"; echo "$out"
}
portrait_canvas() { # still_png -> 1080x1920 start canvas
  local out="$TW/canvas-m/$(basename "$1")"
  [ -f "$out" ] && { echo "$out"; return; }
  if [ "$PORTRAIT" = island ]; then
    # the still at ~94% width, its centre at ~45% height, on the background colour
    ffmpeg -v error -y -f lavfi -i "color=c=${BG/\#/0x}:s=1080x1920" -i "$1" \
      -filter_complex "[1]scale=1015:-2[s];[0][s]overlay=(W-w)/2:H*0.45-h/2" -frames:v 1 "$out"
  else
    ffmpeg -v error -y -i "$1" -vf "scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920" -frames:v 1 "$out"
  fi
  echo "$out"
}

# ---------------------------------------------------------------- generation
gen_clip() { # clip_name mobile(0|1)
  local name=$1 m=$2 sfx="" ratio="16:9" cdir="$TW/clips" fdir="$TW/frames" prompt start="" end="" secs id prev rc
  if [ "$m" = 1 ]; then sfx="-m"; ratio="9:16"; cdir="$TW/clips-m"; fdir="$TW/frames-m"; fi
  case "$name" in
    leg_*)
      id=${name#leg_}; prompt="prompts/leg_$id.txt"; secs=$LEG_SECONDS
      prev=$(chain_order | grep -B1 -x "$name" | head -1)
      if [ "$prev" = "$name" ]; then start="$STILLS/$id.png"; [ "$m" = 1 ] && start=$(portrait_canvas "$start")
      else start="$fdir/last_$prev.png"; fi ;;
    dive_*)
      id=${name#dive_}; prompt="prompts/dive_$id.txt"; secs=$LEG_SECONDS
      start="$STILLS/$id.png"; [ "$m" = 1 ] && start=$(portrait_canvas "$start") ;;
    conn_*)
      local k=${name#conn_}
      prompt="prompts/conn_$k.txt"; secs=$CONN_SECONDS
      start="$fdir/last_dive_$(scene_at "$k").png"; end="$fdir/first_dive_$(scene_at $((k+1))).png" ;;
  esac
  [ -f "$prompt" ] || { log "missing prompt $prompt"; return 1; }
  [ -f "$start" ] || { log "$name$sfx: start frame $start missing (generate the clip before it first)"; return 1; }
  [ -z "$end" ] || [ -f "$end" ] || { log "$name$sfx: end frame $end missing"; return 1; }
  [ "$m" = 1 ] && prompt=$(portrait_prompt "$prompt")
  log "$name$sfx: generating ($clip_NAME, $TIER, $ratio, ${secs}s)"
  clip_clip "$prompt" "$start" "$end" "$ratio" "$secs" "$cdir/$name.mp4"; rc=$?
  if [ $rc -eq 0 ] && [ -s "$cdir/$name.mp4" ]; then
    first_frame "$cdir/$name.mp4" "$fdir/first_$name.png"
    last_frame "$cdir/$name.mp4" "$fdir/last_$name.png"
    log "$name$sfx: ok · last frame: $fdir/last_$name.png"
    return 0
  fi
  rm -f "$cdir/$name.mp4"
  if [ $rc -eq 2 ]; then log "$name$sfx: BLOCKED by a content filter: re-roll, then follow references/journey.md (gotchas)"
  else log "$name$sfx: FAILED (logs next to $cdir/$name.*)"; fi
  return 1
}

run_parallel() { # max mobile names...
  local max=$1 m=$2 running=0 n; shift 2
  for n in "$@"; do
    gen_clip "$n" "$m" &
    running=$((running+1))
    if [ $running -ge "$max" ]; then wait; running=0; fi
  done
  wait
}

cmd_stills() {
  local id todo=""
  for id in $NAMES; do
    [ -f "$STILLS/$id.png" ] && continue
    [ -f "prompts/still_$id.txt" ] || die "missing prompts/still_$id.txt"
    todo="$todo $id"
  done
  [ -n "$todo" ] || { log "stills: all present"; return 0; }
  local running=0
  for id in $todo; do
    ( log "still $id: generating ($stills_NAME)"
      if stills_image "prompts/still_$id.txt" "3:2" "$STILLS/$id.png" && [ -s "$STILLS/$id.png" ]; then log "still $id: ok"
      else rm -f "$STILLS/$id.png"; log "still $id: FAILED"; fi ) &
    running=$((running+1)); if [ $running -ge "$stills_PAR" ]; then wait; running=0; fi
  done
  wait
  log "stills: review $STILLS/ together: one world (angle, palette, light). Delete an odd one and run again."
}

cmd_chain() {
  local m=0 all=0 a cdir name missing=0
  for a in "$@"; do case "$a" in --mobile) m=1 ;; --all) all=1 ;; *) die "unknown option $a" ;; esac; done
  [ "$m" = 1 ] && [ "$MOBILE" != 1 ] && die "MOBILE is not 1 in journey.conf"
  cdir="$TW/clips"; [ "$m" = 1 ] && cdir="$TW/clips-m"
  for name in $NAMES; do [ -f "$STILLS/$name.png" ] || die "still $name missing: run 'stills' first"; done
  if [ "$ARCH" = A ]; then
    for name in $(chain_order); do
      [ -f "$cdir/$name.mp4" ] && continue
      gen_clip "$name" "$m" || return 1
      if [ "$all" = 0 ]; then
        log "review the last frame above before the next leg: a calm forward glide (and the same angle for locked-iso)."
        log "good → run 'chain' again · bad → 'reroll $name'"
        return 0
      fi
    done
  else
    [ "$clip_END" = 1 ] || die "adapter $clip_NAME has no end frame; architecture B needs it"
    local dives="" conns=""
    for name in $(chain_order); do
      [ -f "$cdir/$name.mp4" ] && continue
      case "$name" in dive_*) dives="$dives $name" ;; conn_*) conns="$conns $name" ;; esac
    done
    [ -n "$dives" ] && run_parallel "$clip_PAR" "$m" $dives
    for name in $(chain_order); do case "$name" in dive_*) [ -f "$cdir/$name.mp4" ] || missing=1 ;; esac; done
    [ $missing = 0 ] || { log "some dives failed; re-run 'chain' to retry them before connectors"; return 1; }
    [ -n "$conns" ] && run_parallel "$clip_PAR" "$m" $conns
  fi
  missing=0
  for name in $(chain_order); do [ -f "$cdir/$name.mp4" ] || { missing=1; log "missing: $name"; }; done
  [ $missing = 0 ] && log "chain complete ($(clip_count) clips, $TIER$([ "$m" = 1 ] && echo ', mobile'))"
  return $missing
}

cmd_reroll() {
  local target="" m=0 a cdir fdir name drop=0 list=""
  for a in "$@"; do case "$a" in --mobile) m=1 ;; *) target=$a ;; esac; done
  [ -n "$target" ] || die "usage: reroll CLIP [--mobile]"
  chain_order | grep -qx "$target" || die "$target is not in the chain: $(chain_order | tr '\n' ' ')"
  cdir="$TW/clips"; fdir="$TW/frames"; [ "$m" = 1 ] && { cdir="$TW/clips-m"; fdir="$TW/frames-m"; }
  if [ "$ARCH" = A ]; then
    # every later leg started from a frame that descends from this one
    for name in $(chain_order); do [ "$name" = "$target" ] && drop=1; [ $drop = 1 ] && list="$list $name"; done
  else
    list=$target
    case "$target" in dive_*)
      local i=0 id k
      for id in $NAMES; do i=$((i+1)); [ "dive_$id" = "$target" ] && k=$i; done
      [ "$k" -gt 1 ] && list="$list conn_$((k-1))"
      [ "$k" -lt "$N" ] && list="$list conn_$k" ;;
    esac
  fi
  for name in $list; do rm -f "$cdir/$name".* "$fdir/first_$name.png" "$fdir/last_$name.png"; done
  log "reroll: removed$list. Run 'chain' to regenerate."
}

# ---------------------------------------------------------------- encode, posters, stage
enc() { # src out mobile
  local tag="-colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv"
  set -- "$1" "$2" "$3" $(colour_of "$1")
  local conv="scale=in_color_matrix=$4:in_range=$5:out_color_matrix=bt709:out_range=tv"
  if [ "$3" = 1 ]; then
    ffmpeg -v error -y -i "$1" -an -vf "scale=720:-2,$conv,unsharp=5:5:0.6:5:5:0.0" -c:v libx264 -preset slow -crf 23 \
      -pix_fmt yuv420p -g 4 -keyint_min 4 -sc_threshold 0 $tag -movflags +faststart "$2"
  elif [ "$3" = crop ]; then
    ffmpeg -v error -y -i "$1" -an -vf "crop=ih*9/16:ih,scale=720:-2,$conv,unsharp=5:5:0.6:5:5:0.0" -c:v libx264 -preset slow -crf 23 \
      -pix_fmt yuv420p -g 4 -keyint_min 4 -sc_threshold 0 $tag -movflags +faststart "$2"
  else
    # native resolution, never upscaled
    ffmpeg -v error -y -i "$1" -an -vf "$conv,unsharp=5:5:0.8:5:5:0.0" -c:v libx264 -preset slow -crf 20 \
      -pix_fmt yuv420p -g 8 -keyint_min 8 -sc_threshold 0 $tag -movflags +faststart "$2"
  fi
}
webp_first() { ffmpeg -v error -y -i "$1" -frames:v 1 -vf "$(torgb_vf "$1")" -c:v libwebp -quality "${3:-85}" "$2"; }
webp_last()  { ffmpeg -v error -y -sseof -0.3 -i "$1" -update 1 -vf "$(torgb_vf "$1")" -c:v libwebp -quality "${3:-90}" -f image2 "$2"; }

cmd_encode() {
  local name msrc mode id last
  mkdir -p "$OUT/vid"
  for name in $(chain_order); do
    [ -f "$TW/clips/$name.mp4" ] || die "$name missing: finish 'chain' first"
    enc "$TW/clips/$name.mp4" "$OUT/vid/$name.mp4" 0 || die "encode failed: $name"
    case "$MOBILE" in
      1) msrc="$TW/clips-m/$name.mp4"; mode=1
         [ -f "$msrc" ] || die "mobile $name missing: run 'chain --mobile' (or set MOBILE=crop and tell the user)" ;;
      crop) msrc="$TW/clips/$name.mp4"; mode=crop ;;
      *) msrc="" ;;
    esac
    [ -n "$msrc" ] && { enc "$msrc" "$OUT/vid/$name-m.mp4" "$mode" || die "mobile encode failed: $name"; }
    log "encoded $name ($(du -h "$OUT/vid/$name.mp4" | cut -f1))"
  done
  [ "$MOBILE" = crop ] && log "WARNING: mobile = centre crop of the 16:9 film. It is a stopgap; tell the user."
  # posters: first frame of each scene's own clip, from the ENCODED file (what the page plays)
  for id in $NAMES; do
    name="leg_$id"; [ "$ARCH" = B ] && name="dive_$id"
    webp_first "$OUT/vid/$name.mp4" "$OUT/$id.webp"
    [ -f "$OUT/vid/$name-m.mp4" ] && webp_first "$OUT/vid/$name-m.mp4" "$OUT/$id-m.webp"
  done
  if [ "$STAGE" = 1 ]; then
    last=$(chain_order | tail -1)
    # PNG masters in work/ for measuring (ffmpeg cannot always decode the webp it writes)
    webp_last "$OUT/vid/$last.mp4" "$OUT/stage.webp"; last_frame "$OUT/vid/$last.mp4" "$TW/stage.png"
    if [ -f "$OUT/vid/$last-m.mp4" ]; then
      webp_last "$OUT/vid/$last-m.mp4" "$OUT/stage-m.webp"; last_frame "$OUT/vid/$last-m.mp4" "$TW/stage-m.png"
    fi
    log "stage: $OUT/stage.webp is the last frame of $last. Measure stage.area (in % of this image) on it."
  fi
  log "encode done → $OUT"
}

# ≥30 dB: locked. 18–30: a locked seam can read this low from detail shimmer at 720p/1080p,
# so look at the side-by-side image. <18: very likely a different frame (a pop).
seam_verdict() {
  case "$1" in inf) echo ok; return ;; "") echo "LOOK (no value)"; return ;; esac
  awk -v p="$1" 'BEGIN{ if (p>=30) print "ok"; else if (p>=18) print "check by eye"; else print "LOOK: likely a pop" }'
}

cmd_seams() {
  local sfx prev name a b p verdict worst=99 any=0
  for sfx in "" "-m"; do
    [ -f "$OUT/vid/$(chain_order | head -1)$sfx.mp4" ] || continue
    prev=""
    for name in $(chain_order); do
      if [ -n "$prev" ]; then
        a="$TW/seams/${prev}${sfx}__last.png"; b="$TW/seams/${name}${sfx}__first.png"
        last_frame "$OUT/vid/$prev$sfx.mp4" "$a"; first_frame "$OUT/vid/$name$sfx.mp4" "$b"
        p=$(psnr "$a" "$b")
        ffmpeg -v error -y -i "$a" -i "$b" -filter_complex "[0]scale=-2:540[x];[1]scale=-2:540[y];[x][y]hstack" "$TW/seams/${prev}__${name}${sfx}.png"
        verdict=$(seam_verdict "$p")
        printf '%-28s %8s dB  %s  %s\n' "${prev}${sfx} → ${name}${sfx}" "$p" "$verdict" "$TW/seams/${prev}__${name}${sfx}.png"
        any=1
      fi
      prev=$name
    done
    if [ "$STAGE" = 1 ] && [ -f "$TW/stage$sfx.png" ]; then
      a="$TW/seams/${prev}${sfx}__last.png"; last_frame "$OUT/vid/$prev$sfx.mp4" "$a"
      p=$(psnr "$a" "$TW/stage$sfx.png")
      printf '%-28s %8s dB  %s\n' "${prev}${sfx} → stage" "$p" "$(seam_verdict "$p")"
    fi
  done
  [ $any = 1 ] || die "nothing encoded yet: run 'encode'"
  echo "Open the side-by-side image of every seam not marked ok: different props or framing = redo the handoff from the actual frame; only shimmer or softness = fine (references/journey.md, section 7)."
}

cmd_config() {
  local f="$OUT/journey.config.json" first=1 id name k=0 conns="" connsm=""
  mkdir -p "$OUT"
  {
    echo '{'
    echo '  "sections": ['
    for id in $NAMES; do
      name="leg_$id"; [ "$ARCH" = B ] && name="dive_$id"
      [ $first = 1 ] || echo ','
      first=0
      printf '    { "id": "%s", "label": "", "still": "%s/%s.webp"' "$id" "$URL_BASE" "$id"
      [ -f "$OUT/$id-m.webp" ] && printf ', "stillMobile": "%s/%s-m.webp"' "$URL_BASE" "$id"
      printf ', "clip": "%s/vid/%s.mp4"' "$URL_BASE" "$name"
      [ -f "$OUT/vid/$name-m.mp4" ] && printf ', "clipMobile": "%s/vid/%s-m.mp4"' "$URL_BASE" "$name"
      printf ', "eyebrow": "", "title": "", "body": "", "tags": [] }'
    done
    echo; echo '  ],'
    if [ "$ARCH" = B ]; then
      for name in $(chain_order); do case "$name" in conn_*)
        conns="$conns${conns:+, }\"$URL_BASE/vid/$name.mp4\""
        [ -f "$OUT/vid/$name-m.mp4" ] && connsm="$connsm${connsm:+, }\"$URL_BASE/vid/$name-m.mp4\"" ;;
      esac; done
    fi
    echo "  \"connectors\": [$conns],"
    if [ -n "$connsm" ]; then echo "  \"connectorsMobile\": [$connsm],"; fi
    if [ "$STAGE" = 1 ]; then
      printf '  "stage": { "still": "%s/stage.webp"' "$URL_BASE"
      [ -f "$OUT/stage-m.webp" ] && printf ', "stillMobile": "%s/stage-m.webp"' "$URL_BASE"
      echo ', "alt": "", "area": { "x": 30, "y": 35, "w": 40, "h": 35 }, "items": [] },'
    fi
    echo '  "crossfade": 0.08'
    echo '}'
  } > "$f"
  log "config: $f (fill label, copy, stage area and items, then pass it to mountJourney)"
}

cmd_check() {
  local bad=0 id k f
  for f in ffmpeg ffprobe awk; do command -v $f >/dev/null || { echo "missing: $f"; bad=1; }; done
  ffmpeg -hide_banner -encoders 2>/dev/null | grep -q libx264 || { echo "ffmpeg lacks libx264"; bad=1; }
  ffmpeg -hide_banner -encoders 2>/dev/null | grep -q libwebp || { echo "ffmpeg lacks libwebp"; bad=1; }
  clip_check || { echo "clip adapter $clip_NAME: not ready"; bad=1; }
  if [ -n "$STILLS_ADAPTER" ]; then stills_check || { echo "stills adapter $stills_NAME: not ready"; bad=1; }; fi
  [ "$ARCH" = B ] && [ "$clip_END" != 1 ] && { echo "architecture B needs end frames; $clip_NAME has none"; bad=1; }
  k=0
  for id in $NAMES; do
    k=$((k+1))
    [ -f "prompts/still_$id.txt" ] || { echo "missing prompts/still_$id.txt"; bad=1; }
    if [ "$ARCH" = A ]; then [ -f "prompts/leg_$id.txt" ] || { echo "missing prompts/leg_$id.txt"; bad=1; }
    else
      [ -f "prompts/dive_$id.txt" ] || { echo "missing prompts/dive_$id.txt"; bad=1; }
      [ $k -lt "$N" ] && { [ -f "prompts/conn_$k.txt" ] || { echo "missing prompts/conn_$k.txt"; bad=1; }; }
    fi
  done
  # the style preamble must be byte-identical: compare the first line of every still prompt
  if [ "$(for id in $NAMES; do [ -f "prompts/still_$id.txt" ] && head -1 "prompts/still_$id.txt"; done | sort -u | wc -l | tr -d ' ')" -gt 1 ]; then
    echo "warning: the first line of the still prompts differs; the style preamble should be identical"
  fi
  echo "job: $N scenes · architecture $ARCH · $(clip_count) clips · adapter $clip_NAME · stills $stills_NAME · tier $TIER · mobile $MOBILE · stage $STAGE"
  [ $bad = 0 ] && echo "check: ok" || echo "check: NOT ready"
  return $bad
}

cmd_estimate() {
  local legs conns clips total_clips stills=0 id name secs sum="" u e
  for id in $NAMES; do [ -f "$STILLS/$id.png" ] || stills=$((stills+1)); done
  clips=$(clip_count)
  total_clips=$clips; [ "$MOBILE" = 1 ] && total_clips=$((clips*2))
  echo "stills to generate: $stills ($stills_NAME)"
  echo "clips: $clips per chain × $([ "$MOBILE" = 1 ] && echo 2 || echo 1) = $total_clips ($clip_NAME, $TIER)"
  echo "with ~15% re-roll headroom: $(awk -v c="$total_clips" 'BEGIN{printf "%d", c*1.15+0.999}') clips"
  if declare -f clip_estimate >/dev/null; then
    sum=0
    for name in $(chain_order); do
      case "$name" in conn_*) secs=$CONN_SECONDS ;; *) secs=$LEG_SECONDS ;; esac
      set -- $(clip_estimate clip "$secs" "16:9"); e=$1; u=${2:-}
      sum=$(awk -v a="$sum" -v b="$e" 'BEGIN{print a+b}')
    done
    [ "$MOBILE" = 1 ] && sum=$(awk -v a="$sum" 'BEGIN{print a*2}')
    echo "clip cost: $(awk -v a="$sum" 'BEGIN{printf "%.2f", a}') $u · with headroom: $(awk -v a="$sum" 'BEGIN{printf "%.2f", a*1.15}') $u"
  else
    echo "cost: $clip_NAME cannot price itself. Render one still and one clip, measure the balance before and after, and extrapolate."
  fi
  echo "Get the user's go before rendering. Warn if this passes ~70% of the balance."
}

cmd_probe() {
  [ $# -ge 2 ] || die "usage: probe START.png END.png (two different real stills)"
  local d="$TW/probe" p1 p2
  mkdir -p "$d"
  printf 'Single continuous cinematic camera move, no cuts. Slow, steady forward glide into the scene. No text.\n' > "$d/p1.txt"
  printf 'Single continuous camera move, no cuts. Glide smoothly from the first scene to the second. No text.\n' > "$d/p2.txt"
  log "probe 1: start frame only"
  TIER=previz clip_clip "$d/p1.txt" "$1" "" "16:9" 4 "$d/probe1.mp4" || die "probe 1 failed (see $d/probe1.*)"
  first_frame "$d/probe1.mp4" "$d/probe1_first.png"
  ffmpeg -v error -y -i "$1" -vf "scale=$(ffprobe -v error -show_entries stream=width,height -of csv=p=0:s=x "$d/probe1_first.png" | tr x :):force_original_aspect_ratio=increase,crop=$(ffprobe -v error -show_entries stream=width,height -of csv=p=0:s=x "$d/probe1_first.png" | tr x :)" "$d/start_cover.png"
  p1=$(psnr "$d/probe1_first.png" "$d/start_cover.png")
  # Baseline: the same image through one H.264 round trip. Detailed or saturated images
  # cannot score higher than this, so the lock is judged against it, not a fixed 30 dB.
  ffmpeg -v error -y -i "$d/start_cover.png" -vf format=yuv420p -c:v libx264 -crf 18 -frames:v 1 "$d/baseline.mp4"
  first_frame "$d/baseline.mp4" "$d/baseline.png"
  local base; base=$(psnr "$d/baseline.png" "$d/start_cover.png")
  echo "start-frame lock: $p1 dB · codec baseline $base dB → $(awk -v p="$p1" -v b="$base" 'BEGIN{ if (p=="inf" || p>=b-3) print "LOCKED"; else if (p>=b-8) print "WEAK: compare the frames by eye"; else print "NOT LOCKED: the start image is used as a reference, not a first frame" }')"
  echo "  compare $d/probe1_first.png with $1"
  if [ "$clip_END" = 1 ]; then
    log "probe 2: start + end frame"
    TIER=previz clip_clip "$d/p2.txt" "$1" "$2" "16:9" 4 "$d/probe2.mp4" || die "probe 2 failed (see $d/probe2.*)"
    last_frame "$d/probe2.mp4" "$d/probe2_last.png"
    ffmpeg -v error -y -i "$2" -vf "scale=$(ffprobe -v error -show_entries stream=width,height -of csv=p=0:s=x "$d/probe2_last.png" | tr x :):force_original_aspect_ratio=increase,crop=$(ffprobe -v error -show_entries stream=width,height -of csv=p=0:s=x "$d/probe2_last.png" | tr x :)" "$d/end_cover.png"
    p2=$(psnr "$d/probe2_last.png" "$d/end_cover.png")
    echo "end-frame landing: $p2 dB · baseline $base dB → $(awk -v p="$p2" -v b="$base" 'BEGIN{ if (p=="inf" || p>=b-3) print "LANDS"; else if (p>=18) print "NEAR MISS: fine if the composition matches (the engine crossfades)"; else print "DOES NOT LAND: no real end-frame control" }')"
    echo "  compare $d/probe2_last.png with $2"
  fi
  echo "Also check the billed cost of the two clips against the advertised price."
}

case "${1:-}" in
  check) shift; cmd_check "$@" ;;
  estimate) shift; cmd_estimate "$@" ;;
  stills) shift; cmd_stills "$@" ;;
  chain) shift; cmd_chain "$@" ;;
  reroll) shift; cmd_reroll "$@" ;;
  encode) shift; cmd_encode "$@" ;;
  seams) shift; cmd_seams "$@" ;;
  config) shift; cmd_config "$@" ;;
  probe) shift; cmd_probe "$@" ;;
  *) sed -n '2,20p' "$0"; exit 1 ;;
esac
