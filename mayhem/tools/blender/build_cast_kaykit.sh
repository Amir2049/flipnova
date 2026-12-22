#!/bin/sh
# Rebuild the five KayKit characters (docs/ASSET_LICENSES.md). KAYKIT = a checkout of The Complete KayKit Collection
# (e.g. github.com/GeorgeQLe/assets-kaykit-3d-characters), read-only: nothing inside it is run.
set -e
B=${KAYKIT:-/home/user/ext/kaykit-chars}/assets/kaykit
BL=${BLENDER:-/opt/tools/blender-5.3.1-linux-x64/blender}
one() { "$BL" -b --factory-startup --python-exit-code 1 -P tools/blender/import_kaykit.py -- "$B/$1" "public/models/cast/kk_$2.glb" 0.64 2; }
one "mystery-monthly-series-5/8 - February 2025 - Caveman/characters/Caveman.glb" caveman
one "mystery-monthly-series-4/8 - February 2024 - Ninja/character/Ninja.glb" ninja
one "mystery-monthly-series-5/2 - August 2024 - Superhero/characters/Superhero.glb" superhero
one "mystery-monthly-series-4/11 - May 2024 - Clown/characters/Clown.glb" clown
one "mystery-monthly-series-4/12 - June 2024 - Robot/characters/Robot_One.glb" robot
