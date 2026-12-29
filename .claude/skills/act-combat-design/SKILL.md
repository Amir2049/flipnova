---
name: act-combat-design
description: Boss paradigms, movesets, hit feel by tier (hit-stop, shake, poses), boss AI and arena, and named mistakes of action (ACT) combat. Use when building or judging a boss, an enemy's attack table, the player's combo, or why blows feel weightless, spammy or unfair. References are in Chinese.
---

<!-- Origin: https://github.com/koisama0411/act-combat-design @ 167f804 | This page is written for this project, the references are theirs | License: MIT (LICENSE copied alongside) | Vetted copy: markdown only (Chinese), nothing executed. Project rules win: no music, no AI-made assets, nothing copied from other games. -->

# ACT combat design (five chapters)

- `references/boss-paradigms.md`: what a boss is asked to do, phases, posture, windows.
- `references/moveset-design.md`: an attack as wind-up, active, recovery, range, tell, answer, ban on repeats.
- `references/hit-feel-tech.md`: hit-stop, shake, pose and effect layers per weight of a blow, in frames at 60 a second.
- `references/boss-ai-and-arena.md`: choosing by distance, state of the player, phase and cooldown.
- `references/anti-patterns.md`: read before saying done.

Numbers this project took from it: hit-stop 3 / 5 / 7 / 10 / 15 frames (light, mid, heavy, crit, finisher), a heavy one at least half as long again as a light one, frozen time under a tenth of the fight, never the same attack three times, a light blow never interrupts a boss.
