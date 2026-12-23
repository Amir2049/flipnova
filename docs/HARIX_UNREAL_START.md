# HARIX on Unreal: start here

For the Claude Code session running on the user's Windows laptop. Follow this file.

Talk to the user in simple, short Egyptian Arabic. They have little free time and dislike
complexity: do the work yourself, and ask only for what needs their hands (a Windows admin
prompt, an Epic/Fab login).

## The game
HARIX (nicknamed "الحريف"): a complete, original **11 v 11** football game on a full
105x68 m pitch in a stadium. The user rejected the 4 v 4 alley version. PC first, with
gamepad (Xbox and PlayStation) from day one plus keyboard; mobile later. They want a
stunning result that they can actually play.

Background to reuse (numbers and ideas, not the old engine code): `docs/HANDOFF_ar.md`,
`harix/`, `research_notes/`, `docs/research_notes/`, `harix/tools/brand/`.

## Known state on 17 Dec 2026 (check again)
- UE 5.9 is installed in the `Epic Games` folder.
- RTX 5050 laptop GPU, Ryzen 7 250, 15.3 GB RAM (tight), 222 GB free on C:.
- No C++ compiler (Visual Studio) and no system git. UE ships git under
  `Engine/Binaries/ThirdParty/Git`.
- `ModelContextProtocol` and `Toolsets` plugins are under `Engine/Plugins/Experimental`.

## Hard limits
- **Never touch VelaLab** or anything in `Documents/Codex`: no edits, and do not close its
  editor. If it is using the RAM, tell the user and let them close it.
- Do not touch Fortnite or rocketleague, and do not modify the UE install. Work only in a
  new `HARIX` folder inside `Epic Games`.
- Original game: no FC/PES names, assets, real clubs, players or kits, and no copy of their
  look. Only content whose licence allows shipping (Epic content under its terms, CC0, MIT,
  BSD, Apache). Record source and licence in `ASSETS.md`. LAFAN1 is non-commercial: not used.
- Install only official tools needed to build. Say what and how big in one line first.
- Commit to a local git repo as you go. Do not push or publish.

## Order of work
1. Tools: get the C++ compiler that UE 5.9 asks for working.
2. Project: C++ and Enhanced Input; Unreal MCP if useful.
3. **Playable first.** Pitch, goals, ball with drag, Magnus and bounce. Run, sprint, dribble
   with separate touches, pass, through ball, lob, charged shot, tackle, switch player, all on
   the gamepad with rumble. Broadcast camera. Then 11 v 11 AI with formations (only the nearest
   one or two press), keepers with a human reaction delay, score, clock, restarts, offside, fouls.
4. **Then the looks.** Epic's free animation content (e.g. Game Animation Sample, if the user
   adds it from Fab), stadium, night floodlights with Lumen, grass, kits, crowd, nets, goal
   replay, menus, HUD, sound. Target 60 fps at 1080p on this laptop, measured.
5. A packaged build or one-click shortcut, with a short Arabic list of gamepad buttons.

Run it to verify: take in-engine screenshots, criticise them, fix what looks bad, and show the
user real pictures at each milestone. Never claim something works that you did not run. Test the
ball and the rules automatically. At each milestone say what to try in 5 minutes and what is
still weak. Keep going between milestones without waiting for approval.
