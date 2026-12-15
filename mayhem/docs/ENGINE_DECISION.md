# Engine decision record

**Decision:** a browser game built on Three.js (MIT), Rapier 3D (Apache-2.0) and Vite (MIT). It ships as static files: PC browsers first, with an Android path via a PWA or WebView wrapper.

## Ballistica (BombSquad's engine) was studied first
See `research/ballistica-study.md` for the full study.
- Its **code** is MIT, so the gameplay *numbers and algorithms* were ported: gravity 20, 3 s fuse, blast falloff, run gear-up, punch power from speed, knock-out ragdolls, carry and throw.
- We could not build it into a game of our own:
  - Builds link the closed-source `libballisticaplus.a`.
  - It requires a C++23 toolchain and Python 3.14.
  - **All of its art and audio is proprietary.** Using the engine would have meant rebuilding the whole content pipeline anyway.
  - Its renderer is a fixed-function style pipeline, which limits the custom clay shading this project depends on: triplanar fingerprints, SSS terminator, AO, tilt-shift grade.

## Why Three.js + Rapier
- **Full shader control** for the clay look: `onBeforeCompile` on the physical material, plus a custom post chain (GTAO, ACES, miniature blur, grade, grain).
- **Rapier**: deterministic fixed-step rigid bodies, joints for ragdolls and carrying, collision groups, convex hulls, revolute joints for the seesaw. Simulation cost measured in a real 4-bot match: ~0.4–0.5 ms per frame on average.
- **glTF** comes straight from the scripted Blender pipeline, with skins, morph targets and vertex colours.
- **Testability:** the game runs headless in Chromium, which is what makes MIZAN possible (deterministic stepping, screenshots, video with real audio).
- **Distribution:** static files with no installer. A gamepad and two keyboard layouts give local multiplayer on one PC, and there are touch controls for later Android work.

## Known trade-offs
- WebGL2 limits shadow quality and post effects compared with a native engine. The quality setting drops GTAO and lowers the pixel ratio on weak hardware.
- This build machine has no GPU. Render timings from headless SwiftShader are CPU-only and can't be used as performance claims, so GPU frame-time still has to be measured on real hardware.
