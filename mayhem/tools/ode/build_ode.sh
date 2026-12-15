#!/usr/bin/env bash
# Build Ballistica's ODE (third_party/ode, BSD option of ODE's licence) to WebAssembly, unmodified
# sources, with clang + wasi-libc (Ubuntu packages wasi-libc, libclang-rt-18-dev-wasm32).
#   bash tools/ode/build_ode.sh        -> public/ode/ode.wasm
set -euo pipefail
cd "$(dirname "$0")/../.."
SRC=third_party/ode
OBJ="${OBJ_DIR:-out/ode-obj}"
mkdir -p "$OBJ" public/ode
rm -f -- "${OBJ:?}"/*.o "${OBJ:?}"/*.err
FLAGS=(--target=wasm32-wasi -isystem /usr/include/wasm32-wasi -O2 -fno-exceptions -fno-rtti
  -DdSINGLE -DdTRIMESH_ENABLED -DdTRIMESH_OPCODE -I"$SRC" -I"$SRC/shim" -I"$SRC/ode")
fails=0
for f in "$SRC"/ode/*.cpp "$SRC"/ballistica/base/dynamics/*.cc "$SRC"/glue/*.cpp; do
  [ -f "$f" ] || continue
  b=$(basename "${f%.*}")
  if ! clang++ "${FLAGS[@]}" -c "$f" -o "$OBJ/$b.o" 2>"$OBJ/$b.err"; then
    fails=$((fails+1)); echo "FAIL $b: $(grep -m1 'error' "$OBJ/$b.err")"
  fi
done
echo "compile failures: $fails"
[ "$fails" = 0 ] || exit 1
wasm-ld --no-entry --export-all --allow-undefined-file=tools/ode/wasi_imports.txt \
  -L/usr/lib/wasm32-wasi "$OBJ"/*.o -lc "$(clang -print-libgcc-file-name --target=wasm32-wasi)" \
  --initial-memory=33554432 --max-memory=268435456 --stack-first -z stack-size=1048576 \
  -o public/ode/ode.wasm
ls -la public/ode/ode.wasm
