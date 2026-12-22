#!/bin/sh
# Sculpt the clay cast (tools/blender/build_cast_clay.py) -> public/models/cast/<name>.glb. Everyone, or the names given.
#   npm run build:cast -- titan yeti        (JOBS=n characters at a time, default 4)
set -e
cd "$(dirname "$0")/../.."
B=${BLENDER:-/opt/tools/blender-5.3.1-linux-x64/blender}
T=$(mktemp -d)
trap 'rm -rf "$T"' EXIT
[ $# -gt 0 ] || set -- titan relampago cacto yeti robot hueso croco gallo hongo pulpo buzo faraon calabaza
printf '%s\n' "$@" | xargs -P "${JOBS:-4}" -I{} sh -c "$B -b -t 1 --factory-startup --python-exit-code 1 -P tools/blender/build_cast_clay.py -- $T {} > $T/{}.log 2>&1 && grep '^\[cast\]' $T/{}.log && python3 -I tools/blender/pack_glb.py $T/{}.glb public/models/cast/{}.glb || { cat $T/{}.log; exit 1; }"
