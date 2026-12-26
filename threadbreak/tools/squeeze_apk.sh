#!/bin/bash
# bash tools/squeeze_apk.sh IN.apk OUT.apk BUILDTOOLS KEYSTORE USER PASSWORD : packs the engine tighter, aligns and signs again (contents stay the same)
set -e; IN=$(realpath "$1"); OUT=$(realpath -m "$2"); B=$3; T=$(mktemp -d); export JAVA_TOOL_OPTIONS=
cp "$IN" "$T/a.apk"; mkdir "$T/x"; unzip -q "$IN" 'lib/*' classes.dex -d "$T/x"; (cd "$T/x"; 7z a -tzip -mm=Deflate -mx=9 -mfb=258 -mpass=8 ../a.apk lib classes.dex > /dev/null)
"$B/zipalign" -f -p 4 "$T/a.apk" "$T/b.apk"; "$B/apksigner" sign --ks "$4" --ks-key-alias "$5" --ks-pass "pass:$6" --key-pass "pass:$6" --out "$OUT" "$T/b.apk" 2>/dev/null; "$B/zipalign" -c -p 4 "$OUT"; "$B/apksigner" verify "$OUT" 2>/dev/null; rm -f "$OUT.idsig"; ls -la "$OUT"; rm -r "$T"
