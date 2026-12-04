#!/bin/bash
# HARIX: everything from source to a signed APK, in one place.
#
#   harix/build.sh <work dir> <version e.g. 0.4> <version code e.g. 4>
#
# The work dir holds what is too big or not ours to keep in git (see harix/README.md, "Work folder"):
#   zsrc/                zocram4cc/GameplayFootball at efd50d9 with engine/patches/zocram-headless.patch applied
#   zdata/               their data folder, branded by tools/data/brand_data.py
#   ndk/android-ndk-r27c, sdl_android/ (SDL2, SDL2_image, SDL2_ttf built for arm64), sdl_src/ (SDL/ = SDL2 2.30.9 source,
#   SDL2_gfx-1.0.4), sqlite_dl/sqlite-amalgamation-3460100, zfa_inc/ (boost headers + SDL headers, x86
#   intrinsics off), asdk/ (aapt2, r8.jar, android-34/android.jar)
# KEY=<signing key> picks the release key; without it the APK is signed with a throwaway debug key.
set -euo pipefail
W=$(cd "$1" && pwd); VNAME=$2; VCODE=$3
HERE=$(cd "$(dirname "$0")" && pwd)
NDK=$W/ndk/android-ndk-r27c
BIN=$NDK/toolchains/llvm/prebuilt/linux-x86_64/bin

# 1. the control art goes into the game's data
python3 "$HERE/tools/ui/make_controls.py" "$W/zdata/media/harix/controls.png"

# 2. the engine for the phone: libmain.so (their whole game on GLES 3 + our launcher)
cmake -S "$HERE/engine" -B "$W/harix_build" -G Ninja -DCMAKE_BUILD_TYPE=Release \
  -DCMAKE_TOOLCHAIN_FILE="$NDK/build/cmake/android.toolchain.cmake" -DANDROID_ABI=arm64-v8a \
  -DANDROID_PLATFORM=android-24 -DZF_ROOT="$W/zsrc" -DSDL2_GFX="$W/sdl_src/SDL2_gfx-1.0.4" \
  -DSDL2_HEADERS="$W/zfa_inc" -DBOOST_HEADERS="$W/zfa_inc" -DSDL_PREFIX="$W/sdl_android" \
  -DSQLITE_AMALGAMATION="$W/sqlite_dl/sqlite-amalgamation-3460100" -DGODOT_CPP="$W/deps/godot-cpp"
ninja -C "$W/harix_build" main

# 3. the APK
mkdir -p "$W/out"
VNAME=$VNAME VCODE=$VCODE STRIP="$BIN/llvm-strip" PATH="$BIN:$PATH" \
  "$HERE/android/build_harix_apk.sh" "$W/out/HARIX-$VNAME.apk" "$W/harix_build/libmain.so" "$W/sdl_android" \
  "$W/sdl_src/SDL" "$W/zdata" "$W/asdk"
echo "release it: harix/release.sh $W/out/HARIX-$VNAME.apk $VNAME"
