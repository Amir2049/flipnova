#!/usr/bin/env bash
# Rebuilds the three GDExtension addons WADI uses (git-ignored, ~33 MB of binaries)
# for Linux x86_64, Godot 4.7, at the commits the prototype was made with.
# Needs: git, python3, scons, g++.  Usage: tools/build_addons.sh [work dir]
set -euo pipefail
HERE=$(cd "$(dirname "$0")/.." && pwd)
W=${1:-$HERE/.addon_src}
mkdir -p "$W" "$HERE/addons"

get() { # url dir commit
  [ -d "$W/$2" ] || git clone --recursive "$1" "$W/$2"
  git -C "$W/$2" checkout -q "$3" && git -C "$W/$2" submodule update --init --recursive -q
}

# Terrain3D (MIT)
get https://github.com/TokisanGames/Terrain3D.git Terrain3D 69699ff0e3b629230dd1a0d7e6e7dda84cca2d26
(cd "$W/Terrain3D" && scons platform=linux target=template_debug -j"$(nproc)")
rm -rf "$HERE/addons/terrain_3d" && cp -r "$W/Terrain3D/project/addons/terrain_3d" "$HERE/addons/"

# Effekseer for Godot 4 (MIT); upstream build.py also builds x86_32, which we skip
get https://github.com/effekseer/EffekseerForGodot4.git EffekseerForGodot4 8706d2917c2487efac3a4943c16a10dfcfc5b127
sed -i 's/for arch in \["x86_32", "x86_64"\]/for arch in ["x86_64"]/' "$W/EffekseerForGodot4/Dev/Cpp/build.py"
(cd "$W/EffekseerForGodot4/Dev/Cpp" && python3 build.py platform=linux)
rm -rf "$HERE/addons/effekseer" && cp -r "$W/EffekseerForGodot4/Dev/Godot/addons/effekseer" "$HERE/addons/"

# godot_voxel (MIT); a relative godot-cpp path avoids "Argument list too long"
get https://github.com/Zylann/godot_voxel.git godot_voxel 44ef4bf1e9914fed7c02b5577c494ff11342d2d2
[ -d "$W/godot_voxel/godot-cpp" ] || cp -r "$W/Terrain3D/godot-cpp" "$W/godot_voxel/godot-cpp"
(cd "$W/godot_voxel" && GODOT_CPP_PATH=godot-cpp scons platform=linux target=template_debug -j"$(nproc)")
rm -rf "$HERE/addons/zylann.voxel" && cp -r "$W/godot_voxel/project/addons/zylann.voxel" "$HERE/addons/"
rm -f "$HERE/addons/zylann.voxel/voxel.gdextension-release"
sed -i 's#^linux.debug.x86_64 *=.*#linux.debug.x86_64 = "res://addons/zylann.voxel/bin/libvoxel.linux.template_debug.x86_64.so"#' \
  "$HERE/addons/zylann.voxel/voxel.gdextension"
echo "addons ready in $HERE/addons"
