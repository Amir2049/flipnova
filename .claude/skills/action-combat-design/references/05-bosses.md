<!-- Origin: https://github.com/cjdum/claude-gamedev-skills @ fcf1449 skills/action-combat-design | License: MIT (LICENSE copied alongside) | Vetted copy: markdown only, nothing executed. Left out: references 02 and 04 (waves, telemetry). Project rules win: no music, no AI-made assets, nothing copied from other games. -->

# 5. Bosses and minibosses: phases, patterns and learning

Open this chapter when designing a boss or miniboss, judging a boss fight, or tuning boss health, phases and telegraphs. The game-design skill's chapter 3 §9 covers boss principles from GMTK (Cuphead's telegraph rule, bosses as exams); this chapter adds Hades' exact data and a build checklist.

---

## 5.1 What a boss is for

- **An exam on what the section taught**, plus one twist that attacks the core habit (a boss that punishes standing in melee, a boss that is armoured until a verb opens it).
- **A rhythm the player learns over attempts.** Every attack should be readable on first sight, avoidable on the second or third, and punishable once learned. Sekiro's model: each attack type has a specific counter (sweeps are jumped, thrusts are countered, grabs are dodged), and perilous attacks are flagged by one consistent warning symbol [Superjump-Sekiro].
- **A showcase for the kit.** The boss should make every verb useful at some point in the fight (a phase with adds for the AoE, an armoured phase for the armour breaker, a ranged phase for the gun).

---

## 5.2 Hades' boss data [HadesData]

| Boss | Health | Notes |
|---|---|---|
| Megaera / Alecto / Tisiphone (Tartarus) | 4,400 / 4,600 / 5,200 | Three Furies rotate; each has its own move set and "rage" variants |
| Bone Hydra (Asphodel) | 6,000 (main head); support heads 410 health + 410 armour | Variants (colour-coded heads) change its attacks |
| Theseus and Asterius (Elysium) | Theseus 9,000 (12,000 with Extreme Measures); Asterius 14,000 (16,000) | Duo fight; Asterius can be met first as a miniboss, and beating him there makes him start the duo fight with less health |
| Hades (final) | 17,000 | Multiple phases |
| Charon (optional) | 16,500 | |

For scale: Megaera has about 27× a Thug's health and about 59 base sword combos (75 each); with typical boon damage by the end of Tartarus the fight takes on the order of a minute or two.

### Bone Hydra's phases [HadesWiki-Hydra]

- **Phase changes at 66% and 33% health.** At each threshold the Hydra retreats, becomes invulnerable, and spawns **support heads** at fixed points around the arena edge (3 at 66%, 6 at 33%). The main head becomes vulnerable again only when the support heads are dead.
- **Attacks escalate per phase** rather than appearing randomly: the lunge's damage rises (5 → 16) at 66%; the ground slam becomes a triple slam at 33%; the volley becomes a homing barrage at 66% (but reverts while support heads are alive, so the screen isn't overloaded).
- **Variants** (identified by head colour) change one attack family each: the "Slammer" head drops rubble, the summoner head spits orbs (50 health, 35 armour) that hatch an elite Bloodless unless destroyed within 5 s.
- **Telegraphs:** lunge 1.5 s tell; dart volley 1.3 s; roar volleys 1.1 s with **4.2 s of recovery**; summon 1.0 s with 5.0 s recovery [HadesData]. Big attacks leave big windows.

### What this teaches

1. **Phases by health thresholds, each a new problem.** The add phases turn a single-target fight into a crowd fight (the AoE's moment) and give the player a breather from the main pattern.
2. **Escalate existing attacks** before adding new ones, so the player's learning carries over.
3. **Don't stack the hardest version of everything at once** (the volley reverting while adds are alive).
4. **Long recoveries after big attacks** are the boss's punish windows; they make the fight feel fair and give damage dealers their moment.
5. **Variants of one boss** extend its life over many runs (Hydra heads, three Furies).
6. **Heat adds techniques, not just health** (Extreme Measures: new attacks per boss) [HadesWiki-Pact].

---

## 5.3 Building a boss

1. **Write the exam:** which verbs and enemy questions from the section does this boss test? Which bad habit does it punish?
2. **Choose 3–5 base attacks**, each with a distinct tell (pose, colour, sound) and a distinct correct answer (dash through, step out, close in, use range).
3. **Set telegraph lengths:** 0.6–1.0 s for single strikes; 1.0–2.0 s for area and arena-wide attacks; combos with a long first tell and short follow-ups (Megaera's whip: 0.65 / 0.10 / 0.30) [HadesData].
4. **Set recoveries:** 1.0–1.5 s after strikes, 2–4 s after the biggest attacks.
5. **Phases:** two or three, at fixed health thresholds (66/33 or 50), each adding one attack, one escalation, or a change of space (adds, hazards, arena shrinking).
6. **A breather at each phase change** (an invulnerable transition with a short animation) so the player can see the change and the music can shift.
7. **Health:** set from a target fight length (suggested 60–120 s for a first-section boss at expected player power; 90–180 s later), then divide by the expected damage per second of a typical build at that point, then check against a weak build (should still finish in under about 2× the target).
8. **Show progress:** a boss health bar with phase markers.
9. **No camera tricks:** the whole fight must be visible. A boss whose attacks come from off screen fails on fairness, whatever its tells.
10. **Variants and Heat versions:** plan one twist per boss for later runs.

---

## 5.4 Minibosses

- **An elite of a known enemy, with a room to itself and new attacks.** Hades' minibosses are armoured, super-elite versions of ordinary enemies (Wretched Sneak 1,000 health + 2,000 armour; super-elite Thug with 1,500 armour; Doomstone) or a pair of armoured Bloodless [HadesData][HadesWiki-Chamber].
- **Length:** 15–40 s.
- **Reward:** better than a normal room, shown on the door before entry (Hades marks them with a skull icon) [HadesWiki-Chamber].
- **Placement:** mid-section, as the first authored peak.

---

## 5.5 Boss checklist

- Can a first-time player read every attack on the first sight of it?
- Does every attack have one clear correct answer, and does the answer use the kit?
- Does every verb have a moment in the fight?
- Do big attacks leave big windows?
- Do phases change the problem, with a readable transition?
- Is the whole fight on screen?
- Does the fight length land in the target at expected power, and stay under 2× for a weak build?
- Does it have a later-run twist?
