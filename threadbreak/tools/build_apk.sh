#!/bin/bash
# bash tools/build_apk.sh GODOT KEYSTORE USER PASSWORD OUT.apk  (needs the 4.6.1 templates, java and an Android SDK named in the editor settings; the keystore never goes in the repo)
cd "$(dirname "$0")/.."; export JAVA_TOOL_OPTIONS= GODOT_ANDROID_KEYSTORE_RELEASE_PATH=$2 GODOT_ANDROID_KEYSTORE_RELEASE_USER=$3 GODOT_ANDROID_KEYSTORE_RELEASE_PASSWORD=$4
timeout 110 $1 --headless --path . --export-release Android "$5" 2>&1 | grep -iE "error|warn|fail" | head -20; ls -la "$5"
