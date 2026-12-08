# Fixes and angle: physics slingshot genre

Sample: **1,179 App Store reviews** (official RSS feed, US, most recent) from 5 slingshot games:
Angry Birds 2, Angry Birds Friends, Angry Birds Reloaded, Splat! 2: Slingshot Roguelike, Slingshot Smash.
One store only (App Store); Google Play and Reddit not collected yet. Full ranking with linked quotes: `feedback.md`.

## 1. What they hate
| # | problem | reviews | sources | avg ★ |
|---|---|---|---|---|
| 1 | Too many ads, forced ads after every shot, no way to remove them | 190 | 5 | 2.2 |
| 2 | Pay-to-win, greedy gems/power-ups, tournaments you can't win without paying | 128 | 5 | 2.1 |
| 3 | Unfair / "rigged" / luck-based difficulty | 70 | 5 | 2.1 |
| 4 | Bugs, freezes, crashes | 58 | 5 | 2.8 |
| 5 | Updates made it worse, lost the soul of the original | 45 | 5 | 2.9 |
| 6 | Physics / aiming feel wrong | 34 | 5 | 3.1 |
| 7 | Repetitive, same levels, monotonous | 22 | 5 | 2.0 |
| 8 | Lives / energy / waiting, daily tasks that waste time | 27 | 5 | 3.5 |

Quotes: "Pay to win." · "Too rigged." · "Just completely lost the soul of the original." · "they designed every day tasks to waste your time" · "All 3,495 levels are the same" (links in `feedback.md`).

## 2. What is missing
| # | request | reviews | sources |
|---|---|---|---|
| 1 | More levels, modes, events | 72 | 5 |
| 2 | Real progression / upgrades / unlocks that feel earned | 70 | 5 |
| 3 | The classic pure-skill feel back | 67 | 5 |
| 4 | Bosses that are fun, not cheap | 10 | 3 |
| 5 | Level editor (thin) | 6 | 3 |
| 6 | Gravity modifiers, e.g. "low gravity" (thin) | 3 | 2 |
| 7 | Play with friends (thin) | 4 | 2 |

## 3. What is unsolved
- **Players who want pure skill without greed.** The big titles moved to gems, energy and power-ups; reviewers ask for the classic feel back (67) and hate pay-to-win (128).
- **Players who want depth that lasts.** The simple ones are "all the same" (Slingshot Smash), the deep one (Splat! 2) "fizzled out" after its roguelike loop got monotonous.

## 4. Fix plan
| fix | size | skill | evidence |
|---|---|---|---|
| Fair monetisation: no energy, no pay-to-win, ads only when the player chooses (rewarded), one-time "remove ads" purchase | S | build / launch | ads 190, p2w 128, energy 27 |
| Deterministic physics: the same shot always gives the same result, with a replay of every 3-star shot | M | architect / build | rigged/luck 70 |
| Roguelike "Siege Run" mode: chain of forts, pick an upgrade after each one, boss at the end | M | build | progression 70, modes 72, bosses 10 |
| Gravity powers: flip / low / zero gravity as abilities and level modifiers | S | build | gravity request (thin) + our flip identity |
| Level editor with share codes, and daily featured player levels | L | build / backend | level editor 6 (thin), repetitive 22 |
| Async friend duel: send a fort, friend gets 3 shots to beat your score | M | backend | friends (thin) |

## 5. The angle
- **A — Fair:** For slingshot fans who are sick of ads and pay-to-win, a destruction game where every star is earned by skill, never bought. *(ads 190 + p2w 128, 5 sources)* ← **recommended**
- **B — Endless depth:** For players who finished every level and got bored, a slingshot roguelike where no run is the same. *(progression 70, modes 72)*
- **C — Creator:** For players who want to build, a slingshot game where you build forts and challenge friends to break them. *(level editor, friends: thin, needs more evidence)*

Next: `/replica-brand`.
