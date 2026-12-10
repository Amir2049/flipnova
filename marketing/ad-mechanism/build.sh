#!/bin/sh
# Rebuild "Inside One Flip". Needs a clone of github.com/lemomo-ai/lemo-opuscar (MIT) with npm install, ffmpeg, python3 + numpy.
set -e
HERE=$(cd "$(dirname "$0")" && pwd); LIB=${LIB:-$HERE/.lemo-opuscar}
[ -d "$LIB" ] || git clone --depth 1 https://github.com/lemomo-ai/lemo-opuscar "$LIB" && (cd "$LIB" && npm install)
rm -rf "$LIB/films/flipnova-mech"; cp -r "$HERE/src" "$LIB/films/flipnova-mech"; cd "$LIB"
node core/render/events.mjs films/flipnova-mech --size 1080x1920
node core/render/video.mjs films/flipnova-mech --fps 30 --workers 4 --size 1080x1920 --out films/flipnova-mech/out/video.mp4
R=$HERE/../..
python3 films/flipnova-mech/mix.py films/flipnova-mech/events.json "$R/marketing/ad-shotcraft/public/sfx" "$R/marketing/ad-flippo-legend/sfxretro" /tmp/mech_raw.wav
CH='acompressor=threshold=0.2:ratio=4:attack=3:release=120:makeup=1,volume=14dB,alimiter=limit=0.8:level=false:attack=1:release=50'
ffmpeg -y -v error -i /tmp/mech_raw.wav -af "$CH,$CH,volume=-2dB" -c:a pcm_s16le /tmp/mech_master.wav
ffmpeg -y -v error -i films/flipnova-mech/out/video.mp4 -i /tmp/mech_master.wav -map 0:v -map 1:a -c:v libx264 -crf 18 -pix_fmt yuv420p \
  -color_primaries bt709 -color_trc bt709 -colorspace bt709 -c:a aac -b:a 192k -shortest -movflags +faststart "$HERE/flipnova-inside-one-flip.mp4"
