#!/bin/sh
# FLIPNOVA "FLIP FRENZY" — Microgame Frenzy style ad (1080x1920, ~41 s, 30 fps, effects only, no music)
#   sh marketing/ad-microgame/build.sh      (from the repo root; needs node, ffmpeg, python3 + numpy, git, curl, a Chromium)
set -e
ROOT=$(pwd); HERE="$ROOT/marketing/ad-microgame"
LIB=${LIB:-$HERE/.lemo-opuscar}
[ -d "$LIB" ] || git clone --depth 1 https://github.com/lemomo-ai/lemo-opuscar "$LIB"
(cd "$LIB" && [ -d node_modules/three ] || npm install --no-audit --no-fund)
sh "$LIB/styles/microgame/demo/tools/fonts.sh"            # OFL fonts (Titan One, Lilita One, VT323, Architects Daughter, Gochi Hand)
FILM="$LIB/films/flipnova-mg"; rm -rf "$FILM"; mkdir -p "$LIB/films"; cp -r "$HERE/src" "$FILM"
cp "$LIB/styles/microgame/demo/fonts/"*.ttf "$FILM/fonts/"
(echo -n "export default "; cat "$HERE/src/pixels.json"; echo ";") > "$FILM/pixels.js"
cd "$LIB"
node core/render/events.mjs films/flipnova-mg --size 1080x1920
node core/render/video.mjs films/flipnova-mg --fps 30 --workers 4 --size 1080x1920 --out films/flipnova-mg/out/video.mp4
python3 "$FILM/mix.py" "$FILM/events.json" "$ROOT/marketing/ad-shotcraft/public/sfx" "$ROOT/marketing/ad-flippo-legend/sfxretro" "$FILM/out/raw.wav"
ffmpeg -v error -y -i "$FILM/out/raw.wav" -af "acompressor=threshold=0.2:ratio=4:attack=3:release=120:makeup=1,volume=14dB,alimiter=limit=0.8:level=false:attack=1:release=50,alimiter=limit=0.8:level=false:attack=1:release=50,volume=-2dB" -ar 48000 -c:a pcm_s16le "$FILM/out/mix.wav"
ffmpeg -v error -y -i "$FILM/out/video.mp4" -i "$FILM/out/mix.wav" -map 0:v -map 1:a -c:v libx264 -crf 17 -preset slow -pix_fmt yuv420p \
  -color_primaries bt709 -color_trc bt709 -colorspace bt709 -c:a aac -b:a 192k -shortest -movflags +faststart "$HERE/flipnova-microgame.mp4"
ffmpeg -v error -y -ss 37 -i "$HERE/flipnova-microgame.mp4" -frames:v 1 -q:v 2 "$HERE/poster.jpg"
echo "done: $HERE/flipnova-microgame.mp4"
