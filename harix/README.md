# HARIX

HARIX is the football game for Android phones. It runs zocram4cc/GameplayFootball (Apache-2.0), the game
everyone knows from its own camera, renderer and stadium, on the phone's OpenGL ES 3. It adds our touch
controls, our brand and our ads. Everything about HARIX lives in this folder. The rest of the repository is
AFC, the older Godot game.

## Download

The latest build: <https://github.com/amir2049/flipnova/raw/apk/HARIX-0.5.apk> (the `apk` branch).

Best storage for the APKs is GitHub Releases: up to 2 GB per file, outside git history, a permanent link per
version. `release.sh` does it from any machine where `gh` is signed in. Cloud Claude sessions are not allowed to
create releases, so builds made there go on the `apk` branch.

## Folders

| Folder | What is in it |
|---|---|
| `engine/` | `CMakeLists.txt` builds their engine. It makes the phone's `libmain.so`, the headless `libzfengine.so` and the library for the Godot route. `patches/zocram-headless.patch` is every change we make to their source: the GLES 3 renderer path, the touch controls, the scripted pad, the camera, ad scenarios and the auto player. `src/` holds our glue: the headless SDL in `zf_sdl.cpp` and AFC's engine API served by their engine in `zf_api.cpp`. |
| `android/` | `harix_main.cpp` is the app's entry. It copies the data on first run, writes the phone config and shows the crash report. `build_harix_apk.sh` packages the APK without Gradle. |
| `tools/ui/` | `make_controls.py` draws the touch controls into `media/harix/controls.png`. |
| `tools/data/` | `brand_data.py` brands their data: league badge, ad boards and menus. `mixamo_to_anim.py` turns a Mixamo clip into their `.anim`. |
| `tools/brand/` | `make_mark.py` draws the HARIX mark and app icon. |
| `tools/ad/` | Tools for the ad videos. `zf_ad.py` cuts, grades and titles a clip, `beat.py` makes our own Maqsoum beat and `zf_void.py` covers the league badge. `remotion/` holds the edit template. |
| `docs/` | Screenshots that prove a stage works, such as the first GLES frame. `road_to_pes_gameplay.md` is the plan and the open sources for reaching PES-level gameplay. `movement_analysis.md` measures our movement against real players. |
| `build.sh` | Builds everything, from source to a signed APK. |
| `release.sh` | Publishes an APK as a GitHub Release. |

## Touch controls (0.4)

- **Left side:** a floating stick. It appears where the thumb lands and follows the thumb if it drifts past the
  ring.
- **Right side:** six buttons around the right thumb. They are sized in screen heights, so they sit the same on
  every phone.

| Button | With the ball | Without the ball |
|---|---|---|
| Big, bottom | Pass | Press |
| Right | Shoot | Team press |
| Middle | Through ball | Keeper out |
| Top | Cross | Slide tackle |
| Left, bottom | Sprint (held) | Sprint (held) |
| Left, middle | Skill | Switch player |

The names change by themselves when the ball changes side. A thumb can slide from one button to the next without
lifting. Before 0.4 the defending actions were not mapped at all. Now each one has its own key, the same as a
real gamepad's.

## Work folder

The build needs these, which are too big for git or not ours to keep. `build.sh` lists them:

- Their source at commit `efd50d9`, with `engine/patches/zocram-headless.patch` applied.
- Their data, branded.
- Android NDK r27c.
- SDL2 2.30.9, SDL2_image 2.8.2, SDL2_ttf 2.22.0 and SDL2_gfx 1.0.4.
- The SQLite amalgamation 3.46.1.
- aapt2 and r8.

```
harix/build.sh <work dir> 0.4 4
harix/release.sh <work dir>/out/HARIX-0.4.apk 0.4
```

Then bump `kVersion` in `android/harix_main.cpp` with any release whose data changed. Phones copy the data
again only when it changes.

## Project map

`graphify-out/` at the repository root is a knowledge graph of the whole code base, made by
[Graphify](https://github.com/Graphify-Labs/graphify):

- `graph.json` is the graph itself.
- `GRAPH_REPORT.md` summarizes the main parts and links.
- `graph.html` opens it in a browser.

The game engine itself (their source with our patch, 12,735 nodes) has its own graph in
`engine/graph/`; ask it with `graphify query "<question>" --graph harix/engine/graph/graph.json`.

Rebuild it after code changes with `pip install graphifyy` then `graphify update .` (no AI cost).

## Rules

- Only Apache, MIT, public-domain or CC0 code and art is allowed.
- No FIFA, PES or Konami assets.
- No real club crests or kits.
- Their database content is not shipped, since it is PES-derived.
