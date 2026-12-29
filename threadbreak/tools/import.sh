#!/bin/bash
# bash tools/import.sh GODOT : once after a fresh checkout or a new backdrop (.import files are not in the repo)
cd "$(dirname "$0")/.."
# the photographed surfaces: sheets of 4 by 2 that become one picture with 8 layers
for f in models/photo/*_[ad].webp; do [ -f $f.import ] || printf '[remap]\n\nimporter="2d_array_texture"\ntype="CompressedTexture2DArray"\n\n[deps]\n\nsource_file="res://%s"\n\n[params]\n\ncompress/mode=1\ncompress/high_quality=false\ncompress/lossy_quality=0.86\ncompress/hdr_compression=1\ncompress/channel_pack=0\nmipmaps/generate=true\nmipmaps/limit=-1\nslices/horizontal=4\nslices/vertical=2\n' "$f" > $f.import; done
timeout 100 "$1" --headless --path . --import >/dev/null 2>&1
# far pictures: small on disk, with mipmaps (the wet floor looks into the small ones)
for f in models/*.webp.import models/photo/sky.webp.import; do sed -i 's#compress/mode=.*#compress/mode=1#; s#compress/lossy_quality=.*#compress/lossy_quality=0.86#; s#mipmaps/generate=.*#mipmaps/generate=true#; s#detect_3d/compress_to=.*#detect_3d/compress_to=0#' $f; done
timeout 100 "$1" --headless --path . --import 2>&1 | grep -E "ERROR|rror:"; exit 0
