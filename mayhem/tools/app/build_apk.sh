#!/bin/bash
# The Android app: bash tools/app/build_apk.sh SDK_DIR KEYSTORE OUT.apk
# SDK_DIR holds Google's build-tools (android-15) and platform (android-34-ext7 or android-34) folders. No Gradle.
# KEYSTORE is made if missing (password: "mayhem"). Keep it: Android only updates an app signed with the same key. Never commit it.
set -euo pipefail
SDK=$(realpath "$1"); KEY=$(realpath -m "$2"); OUT=$(realpath -m "$3"); HERE=$(cd "$(dirname "$0")" && pwd); W=$(mktemp -d); trap 'rm -r "$W"' EXIT
BT=$(dirname "$(find "$SDK" -name aapt2 -type f | head -1)"); JAR=$(find "$SDK" -name android.jar | head -1)
node "$HERE/build_web.mjs" --www "$W/assets/www"
"$BT/aapt2" compile --dir "$HERE/res" -o "$W/res.zip"
"$BT/aapt2" link -I "$JAR" --manifest "$HERE/AndroidManifest.xml" -A "$W/assets" -o "$W/a.apk" "$W/res.zip"
javac -Xlint:-options -source 11 -target 11 -classpath "$JAR" -d "$W/cls" $(find "$HERE/java" -name '*.java')
"$BT/d8" --release --min-api 24 --lib "$JAR" --output "$W" $(find "$W/cls" -name '*.class')
(cd "$W" && zip -q a.apk classes.dex); "$BT/zipalign" -f 4 "$W/a.apk" "$W/b.apk"
[ -f "$KEY" ] || keytool -genkeypair -keystore "$KEY" -storepass mayhem -keypass mayhem -alias game -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Project Mayhem"
"$BT/apksigner" sign --ks "$KEY" --ks-pass pass:mayhem --out "$OUT" "$W/b.apk"; "$BT/apksigner" verify --verbose "$OUT" | head -5; ls -la "$OUT"
