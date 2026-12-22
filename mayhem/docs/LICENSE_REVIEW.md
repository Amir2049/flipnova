# Licence review

| Component | Licence | How we use it |
|---|---|---|
| Ballistica (efroemling/ballistica) | MIT (whole repo; `src/external/*` keep their own) | Code ideas, numbers, and line-by-line ports (bot AI, power-up rules, spaz physics C++). Notice in `third_party/BALLISTICA_LICENSE.txt` and credited in-game. **No BombSquad assets** (models, textures, sounds, maps). |
| ODE (Ballistica's copy) | BSD option of ODE's BSD/LGPL dual licence | Compiled unmodified to wasm |
| three.js | MIT | npm dependency |
| @dimforge/rapier3d-compat | Apache-2.0 | npm dependency |
| @fontsource Lilita One, Nunito | SIL OFL 1.1 | UI fonts |
| Sound effects | CC0 (all packs) | Listed per pack in `AUDIO_LICENSES.md`. No music. |
| Characters | CC0 (KayKit, Kay Lousberg) | Five human-made KayKit characters (Caveman, Ninja, Superhero, Clown, Robot_One from The Complete KayKit Collection v6), converted by `tools/blender/import_kaykit.py`. Sources and licence in `ASSET_LICENSES.md`; credited in-game. |
| Other models and textures | Our own | Made by Blender scripts in `tools/blender/` or procedurally in code. No AI-generated images. |
| Vendored skills | MIT / Apache-2.0 | See `SKILLS_LOG.md` |

The project itself is `UNLICENSED` (private) in `package.json`. The new systems (ropes, clay beds, effects) are original code with no third-party source.
