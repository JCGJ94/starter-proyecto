#!/bin/bash
# Stills through the Codex CLI's built-in image tool (gpt-image-2), billed to the user's
# ChatGPT subscription instead of generator credits. Stills only: use it as
# STILLS_ADAPTER=codex-images next to a clip adapter.
# Source: scroll-world (github.com/oso95/scroll-world, MIT), tested there with Codex >= 0.125.
# NOT run in this skill yet. Output is 1536x1024 (3:2).
# Use ONE stills source per build: Codex renders warmer and lighter than other sources.

ADAPTER_NAME="codex-images"
ADAPTER_PARALLEL=3

adapter_check() {
  command -v codex >/dev/null || { echo "codex: CLI not on PATH" >&2; return 1; }
  codex login status >/dev/null 2>&1 || { echo "codex: not logged in with a ChatGPT account" >&2; return 1; }
  return 0
}

adapter_image() { # prompt_file ratio out_png
  local dir name
  dir=$(cd "$(dirname "$3")" && pwd); name=$(basename "$3")
  # `< /dev/null` is required: parallel `codex exec` calls sharing stdin hang forever.
  # The '$imagegen' segment is single-quoted on purpose: the shell must not expand it.
  codex exec -C "$dir" -s workspace-write --skip-git-repo-check \
    'Use the image generation tool ($imagegen) to generate: '"$(cat "$1")"' Wide 3:2 landscape, high resolution. Save it as ./'"$name"'. Do not do anything else.' \
    > "${3%.png}.log" 2>&1 < /dev/null
  [ -f "$3" ]
}
