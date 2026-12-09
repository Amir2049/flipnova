#!/bin/bash
# Run n headless HARIX matches for MIZAN, (nproc) at a time. Each run gets <out>/run_<i>/track.txt (ZF_TRACK),
# its .anims and stats/<date>.json; a run that crashes keeps the track it wrote so far.
# usage: run_harix.sh <n> <out dir> [first seed=1] [minutes=90]
# env: GF_BIN (gameplayfootball), GF_TEMPLATE (config to copy), ZF_TIME_SCALE (default 32),
#      CLOCK (match clock speed-up, default 8: a 90-minute match is ~19 simulated minutes; physics run in real time)
set -u
N=${1:?n}; OUT=${2:?out}; SEED0=${3:-1}; MIN=${4:-90}
S=/tmp/claude-0/-home-user-flipnova/9f0c370b-18f3-5259-afaa-b86d9ea1ddc1/scratchpad
BIN=${GF_BIN:-$S/zbuild_gles/gameplayfootball}; TPL=${GF_TEMPLATE:-$S/scout/s1.config}
J=$(nproc); mkdir -p "$OUT"
run() {
  local i=$1 d="$OUT/run_$1"; mkdir -p "$d/stats"
  sed -e "s|\"match_duration_minutes\" .*|\"match_duration_minutes\" \"$MIN.000000\"|" \
      -e "s|\"menu_smoke_match_time_scale\" .*|\"menu_smoke_match_time_scale\" \"${CLOCK:-8}.0\"|" \
      -e "s|\"random_seed\" .*|\"random_seed\" \"$((SEED0 + i))\"|" "$TPL" > "$d/match.config"
  echo "\"stats_dir\" \"$d/stats/\"" >> "$d/match.config"
  ( cd "$(dirname "$BIN")" && ZF_TIME_SCALE=${ZF_TIME_SCALE:-32} ZF_TRACK="$d/track.txt" \
      timeout $((MIN * 60 + 600)) "./$(basename "$BIN")" "$d/match.config" > "$d/log" 2>&1 )
  echo "run $i exit $? frames $(grep -c '^F' "$d/track.txt" 2>/dev/null)"
}
for i in $(seq 0 $((N - 1))); do
  run "$i" &
  while [ "$(jobs -rp | wc -l)" -ge "$J" ]; do sleep 2; done
done
wait
