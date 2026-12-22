# Third-party 3D assets

Only human-made assets under a licence we have read. No AI-generated assets, no BombSquad/Ballistica assets.

## Characters: KayKit (Kay Lousberg), CC0 1.0

Licence text (from the collection's `LICENSES/KayKit-CC0-License.txt`): "The Complete KayKit Collection v6 ...
License: (Creative Commons Zero, CC0) http://creativecommons.org/publicdomain/zero/1.0/ — This content is free to use in
personal, educational and commercial projects." Credit is optional; we credit "Kay Lousberg, www.kaylousberg.com" in the
in-game help. Kay sells EXTRA/SOURCE tiers and runs a Patreon (https://kaylousberg.itch.io/) if you want to support the work.

Fetched from the public mirror github.com/GeorgeQLe/assets-kaykit-3d-characters (a copy of The Complete KayKit Collection v6
with the CC0 licence file); the Adventurers 1.0 pack was cross-checked against Kay's own repo
github.com/KayKit-Game-Assets/KayKit-Character-Pack-Adventures-1.0 (same rig, same CC0 licence).

| Game slot | Name | KayKit file | Output |
|---|---|---|---|
| titan | BOULDER | mystery-monthly-series-5 / Caveman / Caveman.glb | public/models/cast/kk_caveman.glb |
| relampago | KAGE | mystery-monthly-series-4 / Ninja / Ninja.glb | public/models/cast/kk_ninja.glb |
| doble | MAXIMO | mystery-monthly-series-5 / Superhero / Superhero.glb | public/models/cast/kk_superhero.glb |
| sonrisa | GIGGLES | mystery-monthly-series-4 / Clown / Clown.glb | public/models/cast/kk_clown.glb |
| casco | BOLT-9 | mystery-monthly-series-4 / Robot / Robot_One.glb | public/models/cast/kk_robot.glb |

Changes we make (`tools/blender/import_kaykit.py`): weapons and IK/control bones removed, bones renamed to our skeleton,
a neck bone added, the T-pose arms lowered and baked as the rest pose, hats/capes bound to their bone, two levels of
subdivision for the clay look, scaled so the head joint sits at 0.64 m, exported without animation clips.

Rebuild one: `blender -b --factory-startup --python-exit-code 1 -P tools/blender/import_kaykit.py -- <KayKit.glb> public/models/cast/kk_<name>.glb 0.64 2`
