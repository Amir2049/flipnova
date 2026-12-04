#!/bin/bash
# Package HARIX for Android without Gradle: SDL's Java activity (javac + d8), the native libraries, the game's
# data as assets, the icon; aapt2 links the manifest; tools/sign_apk.py aligns and signs.
#   build_harix_apk.sh <out.apk> <libmain.so> <sdl prefix> <sdl source> <game data dir> <android tools dir>
set -euo pipefail
OUT=$1; LIBMAIN=$2; SDLP=$3; SDLSRC=$4; DATA=$5; T=$6
HERE=$(cd "$(dirname "$0")" && pwd)
ROOT=$(cd "$HERE/../.." && pwd)
NDKBIN=$(dirname "$(command -v llvm-strip || true)")
W=$(mktemp -d)
mkdir -p "$W/src/com/harix/game" "$W/classes" "$W/res/mipmap-xxhdpi" "$W/assets" "$W/apk/lib/arm64-v8a"
cp -r "$SDLSRC/android-project/app/src/main/java/org" "$W/src/"
cat > "$W/src/com/harix/game/HarixActivity.java" <<'J'
package com.harix.game;
import org.libsdl.app.SDLActivity;
public class HarixActivity extends SDLActivity {
    @Override protected String[] getLibraries() {
        return new String[] { "SDL2", "SDL2_image", "SDL2_ttf", "main" };
    }
}
J
javac -nowarn --release 8 -cp "$T/android-34/android.jar" -d "$W/classes" $(find "$W/src" -name "*.java") 2>&1 | grep -v "^Note:\|warning" || true
java -cp "$T/r8.jar" com.android.tools.r8.D8 --release --min-api 24 --lib "$T/android-34/android.jar" \
  --output "$W/apk" $(find "$W/classes" -name "*.class") 2>&1 | grep -v "JAVA_\|Picked up" || true
cat > "$W/AndroidManifest.xml" <<M
<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android" package="com.harix.game"
    android:versionCode="${VCODE:-3}" android:versionName="${VNAME:-0.3}" android:installLocation="auto">
  <uses-feature android:glEsVersion="0x00030000" android:required="true" />
  <uses-feature android:name="android.hardware.touchscreen" android:required="false" />
  <uses-permission android:name="android.permission.VIBRATE" />
  <application android:label="HARIX" android:icon="@mipmap/icon" android:hasCode="true"
      android:extractNativeLibs="true" android:allowBackup="true"
      android:theme="@android:style/Theme.NoTitleBar.Fullscreen" android:hardwareAccelerated="true">
    <activity android:name="com.harix.game.HarixActivity" android:label="HARIX" android:exported="true"
        android:screenOrientation="sensorLandscape" android:launchMode="singleInstance"
        android:configChanges="layoutDirection|locale|orientation|uiMode|screenLayout|screenSize|smallestScreenSize|keyboard|keyboardHidden|navigation"
        android:preferMinimalPostProcessing="true">
      <intent-filter>
        <action android:name="android.intent.action.MAIN" />
        <category android:name="android.intent.category.LAUNCHER" />
      </intent-filter>
    </activity>
  </application>
</manifest>
M
python3 -c "from PIL import Image; Image.open('$ROOT/assets/brand/app_icon.png').resize((192,192)).save('$W/res/mipmap-xxhdpi/icon.png')"
"$T/aapt2" compile --dir "$W/res" -o "$W/res.zip"
# the game's data: every file, listed for the first-run copy (harix_main.cpp)
(cd "$DATA" && find media databases locale -type f ! -name "*.geomcache" | sort) > "$W/assets/harix_files.txt"
(cd "$DATA" && tar cf - $(cat "$W/assets/harix_files.txt")) | (cd "$W/assets" && tar xf -)
"$T/aapt2" link -I "$T/android-34/android.jar" --manifest "$W/AndroidManifest.xml" --min-sdk-version 24 \
  --target-sdk-version 34 -A "$W/assets" -o "$W/base.apk" "$W/res.zip"
for l in libSDL2.so libSDL2_image.so libSDL2_ttf.so; do cp "$SDLP/lib/$l" "$W/apk/lib/arm64-v8a/"; done
cp "$LIBMAIN" "$W/apk/lib/arm64-v8a/libmain.so"
"${STRIP:-llvm-strip}" --strip-unneeded "$W/apk/lib/arm64-v8a/"*.so
(cd "$W/apk" && zip -q -r "$W/base.apk" classes.dex lib)
python3 "$ROOT/tools/sign_apk.py" "$W/base.apk" "$OUT" ${KEY:-}
rm -rf "$W"
echo "built $OUT"
