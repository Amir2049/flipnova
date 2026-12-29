<!-- Origin: https://github.com/cjdum/claude-gamedev-skills @ fcf1449 skills/action-combat-design | License: MIT (LICENSE copied alongside) | Vetted copy: markdown only, nothing executed. Left out: references 02 and 04 (waves, telemetry). Project rules win: no music, no AI-made assets, nothing copied from other games. -->

# 3. The player's kit: niches, risk and reward, resource loops, and why one verb must not win

Open this chapter when you are designing or rebalancing the player's verbs (attack, special, ranged, dash, super), when one verb dominates the logs, or when an AoE or super goes unused.

---

## 3.1 Every verb needs a niche, a cost and a reason to exist in every fight

- **A niche is a situation where this verb is clearly the best answer.** Not "does damage", but "the only thing that breaks armour", "the only way to hit five swarmers at once", "the only safe answer to a sniper on a perch".
- **A cost is what you give up to use it:** time locked in an animation, a resource, a cooldown, exposure (standing still), or position (it moves you somewhere).
- **A reason in every fight:** if a verb is only useful against one rare enemy, the player forgets it exists. Each verb should matter in most rooms, and be the *only* answer in some (the game-design skill's law 8: a mechanic is deep only if the player can't ignore it).

### How the reference kits split the jobs

**Hades (Zagreus):** Attack, Special, Cast, Dash (with dash-strike), Call (a gauge super) [HadesWiki-Blade][HadesWiki-Cast].

| Verb | Base numbers | Niche | Cost |
|---|---|---|---|
| Attack (Stygian Blade) | 20 / 25 / 30 per hit, 3-hit combo; dash-strike 30 | Sustained single-target and small-group damage | You're in melee range; long final hit |
| Special (Nova Smash) | 50, area, knockback | Clearing space; hitting several; knocking into traps and walls | Slower, short cooldown-like recovery |
| Cast (Bloodstone) | 50, lodges in the enemy | Ranged hit; **marks** the target: with the "Boiling Blood" talent, +10% per rank (to +50%) Attack and Special damage to foes with a stone in them; "Abyssal Blood" instead slows them and cuts their damage by up to 30% | Limited ammo: 3 stones that must be picked up from the floor or the dead enemy (Infernal Soul), or 1 that regenerates after 3 s (Stygian Soul) |
| Dash | short, i-frames; dash-strike | Avoiding; repositioning; a fast opener | Cooldown; leaves you somewhere |
| Call | gauge from dealing and taking damage | Emergency answer or burst | Gauge fills slowly |

The Cast is the instructive one: its damage is modest, but it **makes the other verbs better on the marked target** and its ammo pulls the player across the room to collect it. One verb that buffs the others is an interlock, not a competitor.

**Hyper Light Drifter** [HLDWiki]: sword 1 damage per hit in a 3-hit chain with a 0.3–0.4 s lockout after; the pistol holds 6 shots of 1 damage; **each sword hit on an enemy gives back one shot.** Shooting then slashing cancels the gun's end lag ("plinking"), roughly doubling damage while the gun stays full. The gun's niche is ranged and fragile targets (2 HP riflemen, toads) and finishing; the sword's niche is everything up close and *feeding the gun*. Neither is complete alone.

**Doom Eternal** [DoomWiki-Chainsaw][DoomWiki-Belch][Shack-DoomEternal]: guns for damage, each with a target type (precision bolt for weak points, rockets for groups, shotgun for close); chainsaw for ammo (3 fuel units, one regenerates in 20 s; fodder costs 1, heavies 3); glory kills for health (and they charge the Blood Punch, a melee area hit that detonates small demons and staggers heavies); flame belch for armour (25 s cooldown, 12.5 s upgraded); grenades instantly kill weak demons but only stagger heavies.

### The "one tool, many jobs" pattern

Downwell's gunboots are jump, attack and reload at once; Hades' Cast is damage, mark and positional lure; HLD's sword is damage and reload [GMTK-Downwell via game-design skill]. When a verb has two jobs, the player uses it for one and gets the other "for free", which keeps it in play.

---

## 3.2 Risk and reward

- **Feed resources from the behaviour you want.** Doom heals you for close-range kills because the fantasy is aggression; Bloodborne's rally returns lost health if you hit back quickly [GMTK-4Ps][game-design §7]. If the reward for the risky verb is greater than the reward for the safe one, players take the risk.
- **The resource loop must be needed.** Doom Eternal reduced ammo capacity specifically so the chainsaw had to be used [AdamAtomic-Doom]. If the gun rarely runs dry, "the blade refills the gun" is a loop nobody notices.
- **Watch the attention cost.** Doom Eternal's critics argue the loop plus weak points plus wheel management demands a lot of attention and can feel prescribed [AdamAtomic-Doom]. Keep each loop simple enough to run on instinct after an hour.
- **Commitment is a risk.** A heavy attack that locks you in for 0.6 s next to an enemy with a 0.4 s tell is a gamble the player understands. Remove all commitment (everything instantly cancellable) and there is no risk, so no reward feels earned. Remove all cancels and the game feels sluggish. See 3.4.

---

## 3.3 Why one verb dominating is a design bug, and how to fix it

**A dominant verb means the other verbs are not answers to anything.** It shows up in logs as one verb doing most of the damage while the others are used rarely, or used without effect.

| Symptom in the log | Likely cause | Fixes that proven games use |
|---|---|---|
| Main attack does 75–90% of damage | Enemies don't ask questions only other verbs answer; main attack has no cost | Add armour/guards that the main attack bounces off (Hades armour, Dead Cells shields); add enemies the main attack can't reach safely (snipers, perched turrets); give the main attack a real commitment |
| AoE used often but does little damage | Enemies don't cluster; AoE radius small; AoE is used as an escape button | Swarm enemies (cheap, many, low HP); enemies that converge (melee rushers); knockback into walls and traps that deals damage; make the AoE the armour or guard breaker |
| AoE used rarely | Its cost outweighs its effect; nothing needs it | Same as above, plus a shorter cooldown or making it part of the combo (Hades boons that change the Special) |
| Super used on nothing | Gauge fills and the player fires it to "not waste" it; no target filter; no situation demands it | Make it cancellable with no cost if there are no targets; make it the answer to a specific threat (armour, an elite, a boss phase); give it a timing window it is designed for |
| Dash used far more than anything | Dash avoids everything; the dash-strike out-damages the combo | Shorter dash i-frames, enemies that punish the dash's end point, a dash-strike that does less than a combo or costs something |
| Ranged weapon unused | Melee is safe enough everywhere | Enemies that punish melee range (close-range punishers, explode on contact, ground pounds); ranged-only targets |

**Fixing order:**
1. **Change the enemies first.** The verb is underused because no enemy asks for it. Doom Eternal didn't nerf the super shotgun's damage; it added enemies that demand other answers [Shack-DoomEternal].
2. **Then the costs.** If the dominant verb has no commitment, add some (or add enemies that punish its commitment).
3. **Then the rewards.** Tie a resource to the underused verb (Doom's chainsaw: ammo; flame belch: armour) or have it mark targets for the others (Hades' Cast).
4. **Last, raw numbers.** Damage tweaks rarely change habits; they change TTK.

**Don't flatten.** Balance by exaggerating differences and attaching drawbacks, not by making every verb do the same thing at the same rate [game-design ch. 3 §11].

### Targets for a verb census (a suggested starting point, not published data)

For a Hades-like kit with a main attack, a special/AoE, a ranged weapon, a dash attack and a super, over a full run:
- **Main attack 40–60% of damage dealt** is normal and healthy for a melee-first game. Above about 70%, check whether the others have jobs.
- **Each other damage verb at least 10%**, *or* a measured non-damage job: armour broken, enemies interrupted, enemies knocked into hazards, shots refilled, damage avoided.
- **Useful-use rate at least 70%** for each verb: the share of uses that hit at least one enemy (or achieved its non-damage job).
- **Super: at least 90% of uses on a real target**, and a typical use should hit several targets or one high-value target.
- **Per room, every verb used at least once on average** by a competent player.

Log damage, uses, hits per use, kills, armour broken, interrupts and knock-into-hazard events per verb, per room.

---

## 3.4 Cancels, buffering and commitment

- **Cancel windows define the feel.** Hades lets you dash out of attack recovery, and some aspects let you dash between combo hits without breaking the combo [HadesWiki-Blade]. HLD lets the sword cancel the gun's end lag [HLDWiki]. Choose explicitly what cancels what:
  - **Into dash:** usually allowed from almost anything after the hit frame (the safety valve).
  - **Into another attack:** allowed in specific windows, which creates combos (gun into sword).
  - **Out of the super or heavy:** usually not, so they carry risk.
- **Buffer inputs.** Accept a press made slightly before an action can start (100–200 ms is common), so the game feels responsive without being instantly cancellable.
- **Commitment must match the enemy tells.** If enemy tells are 0.4 s and your heavy attack locks you for 0.7 s, every heavy is a read of the enemy's state; that is good. If your heavy locks you for 1.2 s, it's unusable near anything.
- **A dash-strike faster and stronger than the combo will be spammed.** Hades' dash-strike is a single hit inside the normal damage range (Stygius thrust 30, versus 75 for a full combo) [HadesWiki-Blade]. If the dash attack is the best damage per second *and* the safest move, it dominates.

---

## 3.5 Making an AoE matter

An AoE or slam is used for one of these jobs. Pick at least two and design enemies and rooms for them:
1. **Hit many:** needs swarms and enemies that converge on the player. Without crowds, an AoE is a weak single hit.
2. **Make space:** knock enemies away when surrounded. Needs enough pressure that the player gets surrounded.
3. **Push into things:** walls, pits, traps, other enemies. Hades has a whole god (Poseidon) built around knockback into walls and traps. Needs arenas with walls and hazards near the fight.
4. **Break guards or armour, or interrupt:** make the AoE the answer to an enemy state (a raised shield, a charge-up, a burrowed enemy).
5. **Trigger something:** detonate marks, pop lodged ammo, set off hazards.

**Feel checklist for an AoE:** a clear radius shown on the floor during wind-up or on impact, a heavy sound with low end, a camera kick, knockback that sends enemies visibly flying, damage numbers on every target hit, and a hit-stop that scales with the number of targets (capped).

---

## 3.6 Making a super matter

- **Supers need a designed situation.** Doom's BFG answers a room you can't handle; Hades' Call is an emergency or a burst tool tied to a god. If nothing in the game is worth a super, the player hoards it or wastes it.
- **Never let a super fire at nothing.** If a mark-and-shoot super (Deadeye style) is triggered with no valid targets, either don't consume the gauge, or auto-target the nearest threats, or show "no targets" before commitment. Two of three uses with no targets in a log is a UI and design failure, not a player failure.
- **Make it the answer to one specific problem** (armour, an elite's shield, a boss phase, a swarm) so the player saves it for that, and the decision of *when* becomes the skill.
- **Fill rate:** roughly once per one to two rooms in a Hades-like, so it's a regular decision, not a once-per-biome event.
- **Show the payoff loudly:** time slow, big numbers, a kill cascade. A super's value is partly its spectacle.

---

## 3.7 Kit checklist

1. For each verb: its niche, its cost, its best enemy, its best room shape.
2. Which enemy in the roster is the *only* good answer for each verb? If none, the verb is optional.
3. What cancels into what? What is buffered and for how long?
4. Which resources come from which verbs? Does the loop run in every room, or only when the player is careless?
5. Does any verb beat the main attack at its own job (damage per second while safe)? If so, it will dominate.
6. What does the log say: damage share, uses, useful-use rate and non-damage jobs per verb?
7. Does each upgrade make a verb *do something new* (a new job), not just more damage?
