#!/bin/bash
# Turns a zocram4cc engine data/ directory into HARIX's own: no 4chan boards, no
# real-club parodies, no 4chan crest on the pitch. Run after applying the engine patch.
#   build_original_data.sh <engine>/data
set -euo pipefail
DATA=${1:?usage: build_original_data.sh <engine>/data}
HERE=$(cd "$(dirname "$0")/.." && pwd)
DB=$DATA/databases/default
python3 "$HERE/data/original_league.py" "$DB"
# the old teams' art: 4chan boards, and crests/kits named after real clubs
for d in 1bundesliga 2hug ateam dbg eredivisie hdg ink lcg premierleague primeradivision smbg vn; do
  rm -rf "${DB:?}/images_teams/$d"
done
python3 "$HERE/kits/make_kits.py" "$DB"
python3 "$HERE/pitch/make_pitch_overlay.py" --out "$DATA/media/textures/pitch/overlay.png"
# goal net strands white like PES's, not the stock pale green (alpha untouched)
python3 - "$DATA/media/textures/stadium/goalnetting.png" <<'PY'
import sys, cv2
im = cv2.imread(sys.argv[1], cv2.IMREAD_UNCHANGED); im[..., :3] = (236, 240, 240)
cv2.imwrite(sys.argv[1], im)
PY
# the players' body: the CC0 MakeHuman player in the engine's skeleton (picked by "player_body" "fullbody_harix")
python3 "$HERE/data/mh_to_fullbody.py" "$HERE/../../assets/player.glb" "$DATA" > /dev/null
