#!/bin/bash
# bash tools/import.sh GODOT : once after a fresh checkout or a new backdrop (.import files are not in the repo)
cd "$(dirname "$0")/.."; timeout 100 "$1" --headless --path . --import >/dev/null 2>&1
# far pictures: small on disk, with mipmaps (the wet floor looks into the small ones)
for f in models/*.webp.import; do sed -i 's#compress/mode=.*#compress/mode=1#; s#compress/lossy_quality=.*#compress/lossy_quality=0.86#; s#mipmaps/generate=.*#mipmaps/generate=true#; s#detect_3d/compress_to=.*#detect_3d/compress_to=0#' $f; done
timeout 100 "$1" --headless --path . --import 2>&1 | grep -E "ERROR|rror:"; exit 0
