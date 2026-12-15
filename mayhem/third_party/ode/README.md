# ODE (Ballistica's copy) built to WebAssembly

- `ode/`: Open Dynamics Engine as shipped in Ballistica (`src/external/open_dynamics_engine-ef`),
  copied **unmodified**. ODE is dual-licensed LGPL 2.1+ / BSD; we use it under the BSD licence
  (`ode/LICENSE_BSD.TXT`), Copyright (C) 2001-2003 Russell L. Smith.
- `ballistica/base/dynamics/joint_fixed_ef.*`: Ballistica's soft fixed joint (MIT, Ballistica by
  Eric Froemling and contributors; licence in `third_party/BALLISTICA_LICENSE.txt`), unmodified.
- `shim/`: tiny stand-ins for headers the WebAssembly C library lacks (`<cmath>`, `<iostream>`,
  `<cassert>`) and for Ballistica's platform header (all platform macros off). No physics in them.
- `glue/`: `operator new/delete` on malloc, C entry points for the joint, and `ode_selftest`.

Build: `bash tools/ode/build_ode.sh` (clang + Ubuntu packages `wasi-libc`, `libclang-rt-18-dev-wasm32`)
writes `public/ode/ode.wasm`.

Check: the same scene (`glue/ode_selftest.cpp`: falling sphere and box on a plane with soft contacts,
a body hanging on JointFixedEF, dWorldQuickStep at 8 ms, 300 steps) built natively and as WebAssembly
gives bit-identical numbers (120 of 120). `tests/odeWasm.test.mjs` re-checks the wasm build against
the stored native output (`tests/fixtures/ode_native_selftest.txt`).
