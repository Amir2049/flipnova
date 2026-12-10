#!/bin/sh
# FLIPNOVA — 2.5D Pixel Art ad (1080x1920, 26 s, 30 fps, effects only, no music)
# Built on the Lemo-Opuscar film library (code under MIT, see LICENSE-lemo-opuscar-MIT.txt).
#   sh marketing/ad-hd2d/build.sh           (run from the repo root; needs node, ffmpeg, python3 + numpy, git, a Chromium)
# Steps: clone the library, drop src/ in as films/flipnova, render the picture, mix the sound, mux, poster.
set -e
ROOT=$(pwd); HERE="$ROOT/marketing/ad-hd2d"
LIB=${LIB:-$HERE/.lemo-opuscar}
[ -d "$LIB" ] || git clone --depth 1 https://github.com/lemomo-ai/lemo-opuscar "$LIB"
(cd "$LIB" && [ -d node_modules/three ] || npm install --no-audit --no-fund)
rm -rf "$LIB/films/flipnova"; mkdir -p "$LIB/films"; cp -r "$HERE/src" "$LIB/films/flipnova"
# pixels.js = the game's own 5x7 font glyphs and skin sprites (exported by marketing/ad-shotcraft/tools/export.js)
(echo -n "export default "; cat "$HERE/src/pixels.json"; echo ";") > "$LIB/films/flipnova/pixels.js"
cd "$LIB"
# picture (software WebGL is fine, just slow: ~3 s a frame)
node core/render/video.mjs films/flipnova --fps 30 --workers 4 --size 1080x1920 --out films/flipnova/out/video.mp4
# sound: game SFX + CC0 retro kit + synthesized wind/lava/thunder, mastered to -14 LUFS
python3 films/flipnova/mix.py "$ROOT/marketing/ad-shotcraft/public/sfx" "$ROOT/marketing/ad-flippo-legend/sfxretro" films/flipnova/out/raw.wav
ffmpeg -v error -y -i films/flipnova/out/raw.wav -af "volume=8dB,alimiter=limit=0.84:level=false:attack=2:release=60" -ar 48000 films/flipnova/out/mix.wav
# master: H.264 yuv420p + AAC
ffmpeg -v error -y -i films/flipnova/out/video.mp4 -i films/flipnova/out/mix.wav -map 0:v -map 1:a -c:v libx264 -crf 17 -preset slow -pix_fmt yuv420p \
  -color_primaries bt709 -color_trc bt709 -colorspace bt709 -c:a aac -b:a 192k -shortest -movflags +faststart "$HERE/flipnova-hd2d.mp4"
ffmpeg -v error -y -ss 21.6 -i "$HERE/flipnova-hd2d.mp4" -frames:v 1 -q:v 2 "$HERE/poster.jpg"
echo "done: $HERE/flipnova-hd2d.mp4"
