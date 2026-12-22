#!/bin/sh
# Sculpt the clay cast (tools/blender/build_cast_clay.py) -> public/models/cast/<name>.glb. All eight, or the names given.
#   npm run build:cast -- titan yeti        (JOBS=n characters at a time, default 4)
set -e
cd "$(dirname "$0")/../.."
B=${BLENDER:-/opt/tools/blender-5.3.1-linux-x64/blender}
[ $# -gt 0 ] || set -- titan relampago cacto yeti robot doble sonrisa casco
printf '%s\n' "$@" | xargs -P "${JOBS:-4}" -I{} sh -c "$B -b -t 1 --factory-startup --python-exit-code 1 -P tools/blender/build_cast_clay.py -- public/models/cast {} > /tmp/build_cast_{}.log 2>&1 && grep '^\[cast\]' /tmp/build_cast_{}.log || { cat /tmp/build_cast_{}.log; exit 1; }"
