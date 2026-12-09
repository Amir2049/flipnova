#!/bin/bash
# Download MIZAN's real-football targets (never committed):
#   SkillCorner Open Data (MIT): tracking for every match in the opendata checkout -> $OUT/skc/<id>.jsonl
#   IDSSE (CC-BY 4.0, Bassek et al. 2025): 7 Bundesliga matches, DFL XML -> $OUT/idsse/
# usage: fetch_data.sh <out dir> <skillcorner opendata checkout>
set -euo pipefail
OUT=${1:?out dir}; SKC=${2:?skillcorner opendata checkout}
mkdir -p "$OUT/skc" "$OUT/idsse"
get() {  # url file: resumable, retried
  for i in 1 2 3 4; do curl -sfL -C - --retry 3 -o "$2" "$1" && return 0; sleep $((2**i)); done; return 1
}
for d in "$SKC"/data/matches/*/; do
  id=$(basename "$d"); f="$OUT/skc/$id.jsonl"
  [ -s "$f" ] && [ "$(head -c 7 "$f")" != "version" ] && continue
  get "https://media.githubusercontent.com/media/SkillCorner/opendata/master/data/matches/$id/${id}_tracking_extrapolated.jsonl" "$f"
done
HF=https://huggingface.co/datasets/pysport/idsse-data/resolve/main
for name in $(curl -sf https://huggingface.co/api/datasets/pysport/idsse-data/tree/main \
              | python3 -I -c "import sys,json;print(' '.join(x['path'] for x in json.load(sys.stdin) if x['path'].endswith('.xml')))"); do
  [ -s "$OUT/idsse/$name" ] || get "$HF/$name" "$OUT/idsse/$name"
done
echo done
