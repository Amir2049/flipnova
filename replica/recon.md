# Recon: physics slingshot genre (mobile)

Scope: **mobile web (portrait + landscape play), later wrapped for Android/iOS.** Slice: the core loop (fling → collapse → stars) + world map + one deep mode (Siege Run). For: a free game with fair monetisation (see fixes.md).
Clean-room: public store listings and our own play only. No code, art, levels or text copied.

## Sources
| source | url | gives |
|---|---|---|
| Store listing, Angry Birds 2 | https://apps.apple.com/us/app/angry-birds-2/id880047117 | choose-your-launcher, multi-stage levels, bosses, daily challenge, level-up, clans, arena, hats |
| Store listing, Angry Birds Reloaded | https://apps.apple.com/us/app/angry-birds-reloaded/id1539172625 | episodes, 2000+ levels, weekly competition, daily spin |
| Store listing, Splat! 2 | https://apps.apple.com/us/app/splat-2-slingshot-roguelike/id6745966578 | roguelike runs, skill combos, character upgrades |
| 1,179 player reviews | feedback.md | what to fix |

## Screens
| ID | screen | how you get there | purpose | key components | states |
|---|---|---|---|---|---|
| S01 | Splash / loading | app open | load assets | logo, progress bar | loading, error (no WebGL) |
| S02 | Title | after S01 | start | Play, Siege Run, Settings, Remove ads | first run, returning |
| S03 | World map | Play | pick a level | world tabs, level nodes with stars, lock | locked, 0–3 stars, new world |
| S04 | Level (play) | tap a node | the core loop | launcher, hero queue, HUD score/stars, pause, ability tap | aiming, flying, settling, win, lose |
| S05 | Pause | pause button | control | resume, restart, map, sound, haptics | — |
| S06 | Win | all Moonjacks gone | reward | 1–3 stars animation, score, best, next, replay, watch replay | new best, 3★ |
| S07 | Lose | out of heroes | retry | free retry, optional bonus hero (rewarded ad), map | — |
| S08 | Siege Run start | Title | roguelike | hero picker, run seed, best run | — |
| S09 | Upgrade pick | after each Siege fort | choose 1 of 3 | upgrade cards | rare, legendary |
| S10 | Run summary | run end | result | forts cleared, score, share card | new record |
| S11 | Settings | Title / Pause | options | sound, music, haptics, language AR/EN, trajectory dots on/off | — |
| S12 | Daily fort | Title | daily challenge | fixed seed, 3 shots, leaderboard (v2) | done today |

## Flows
- **F01 Play a level:** S03 → S04 (aim, release, ability tap, settle ×N) → S06 or S07. Happy path: 2 taps to start, 1 drag per shot.
  edge: hero leaves screen, physics never settles (timeout), Moonjack killed by falling debris after last hero.
- **F02 First run:** S01 → S02 → S03 level 1 with drag hint → S06. Number to beat: playing in under 5 s.
- **F03 Siege Run:** S08 → S04 → S09 → S04 … → boss → S10.
- **F04 Retry:** S07 → S04 instantly, no ad, no energy.
- **F05 Optional reward:** S07 → "bonus hero" → rewarded ad → S04 with +1 hero.

## Components
Launcher (rest, pulled, released) · hero (idle, queued, flying, ability used, spent) · block by material (intact, cracked, broken) · Moonjack (idle, hurt, popped; king boss with HP) · trajectory dots · score popups · star meter · level node · upgrade card · buttons (primary, secondary, icon) · modal · toast.

## Data model (local, no server for MVP)
```
Level     id, world, heroes[], blocks[{type,material,x,y,w,h,angle}], jacks[{x,y,kind}], gravity, starScores[3]   (high: listings + genre)
Progress  levelId -> {stars, best}, unlockedWorld, settings, adsRemoved            (localStorage)
Run       seed, fortIndex, upgrades[], heroes[], score                              (memory, saved on pause)
```

## Feature matrix
See features.csv (core rows = genre; fix rows = from fixes.md).

## Cannot be cloned (skip)
Characters, names, art, music, level layouts and story of any existing game; their clans, arena and player network; their licensed brand deals.

## Size
12 screens, 5 flows, 3 entities. Hard parts: stable 2D physics on phones (60 fps, settle detection), a deterministic replay, level content (fix: seeded fort generator + hand-tuned first 30). **Size: M** (a few weeks for MVP).

Next: `/replica-architect`.
