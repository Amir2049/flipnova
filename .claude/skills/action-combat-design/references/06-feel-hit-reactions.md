<!-- Origin: https://github.com/cjdum/claude-gamedev-skills @ fcf1449 skills/action-combat-design | License: MIT (LICENSE copied alongside) | Vetted copy: markdown only, nothing executed. Left out: references 02 and 04 (waves, telemetry). Project rules win: no music, no AI-made assets, nothing copied from other games. -->

# 6. Feel that supports readability: hit reactions, stagger, armour, knockback and hit-stop

Open this chapter when hits don't read, enemies feel weightless, the player can't tell what hit them, or feedback is fighting readability. The game-design skill's chapter 7 covers juice in general; this chapter is about the feedback that *carries combat information*.

---

## 6.1 Every hit answers three questions

1. **Did I hit?** (flash, sound, number, particle on contact)
2. **How much did it matter?** (size of the reaction, number size, sound weight, hit-stop length)
3. **What state is the enemy in now?** (staggered, armoured, about to die, about to attack)

Feedback that answers only the first question makes every hit feel the same; enemies then feel "boring" because the player can't see the fight's state changing.

---

## 6.2 Hit reactions and stagger

- **Escalating pain states.** Doom 2016's demons react to sustained damage in steps: a mild twitch (which slightly spoils their aim), then falters and pushback, then a stagger that opens a glory kill [DoomAI]. The player reads damage as progress toward an opening.
- **Weapon-specific reactions give each tool a job.** In Doom 2016, the assault rifle stops imps moving; the shotgun staggers fodder quickly. A minigun that kept the Cacodemon in permanent falter was removed before release because it trivialised the fight [DoomAI]. Stun-lock is a balance bug.
- **Armour and poise.** Hades' armoured enemies ignore stagger and are barely knocked back until the armour breaks [HadesWiki-Armor]; armour is shown as a separate bar. Souls games use poise: heavy enemies don't flinch from light hits, so the player must time hits in windows rather than mash. This turns "can I interrupt it?" into readable information.
- **Interrupt rules must be learnable:** decide per enemy whether a hit interrupts its wind-up, and keep it consistent. Fodder: always interrupted. Standard: interrupted by heavy hits or during the first part of the tell. Heavy, armoured, elite: never by light hits.
- **Posture as a second health bar** (Sekiro) makes defence and aggression feed the same opening [Superjump-Sekiro]. A lighter version: a stun meter that fills from hits and opens an execution window (God of War 2018 uses a stun bar on enemies).
- **Staggered enemies should look staggered:** a distinct pose and a colour or glow, held long enough to act on (Doom's flashing glory-kill highlight [DoomWiki-Glory]).

---

## 6.3 Knockback

- **Knockback makes space and shows weight.** Light enemies fly, heavy enemies slide, armoured enemies barely move [HadesWiki-Armor].
- **Knockback must not undo the player's work.** Knocking an enemy out of the combo's reach makes the combo whiff. Typical fix: small knockback on early combo hits, big on the finisher and on the AoE.
- **Walls and hazards turn knockback into damage** (Hades' Poseidon boons; wall slams). An AoE with knockback in a room with no walls or hazards loses half its value.
- **Enemies hit into each other** should both react; it sells physicality and rewards aiming the knock.

---

## 6.4 Hit-stop, slow-motion and their budget

### Hades' numbers [HadesData]

- **Per-hit slow:** on a player weapon hit, the simulation drops to **10–30% speed for 0.01–0.04 s**, then lerps back to full speed over **0.02–0.10 s**. Each weapon has its own pair of values.
- **A cooldown between hit-slows of 0.2–0.25 s**, so a fast flurry doesn't freeze the game repeatedly. This is the key to fast combat with weighty hits.
- **The last kill in a room** slows the game to 35% speed for a short beat; some special moments (last stand, assists) nearly freeze it (0.5% speed).
- **Screen shake values** are small and short for routine events (distance 4, 0.3 s) and bigger for rare ones (distance 6–8, 0.3–1.0 s).

### Rules

- Scale stop length with the hit's importance (finisher > opener; kill > hit; heavy enemy > fodder), with a hard cap.
- Use a **cooldown or budget** so total frozen time stays small (aim for under about 10% of real time in heavy fights).
- Don't hit-stop the *enemy's* tell timing: freezing the whole simulation also freezes enemy wind-ups, which is fair; freezing only the player's animation while enemies continue is not.

---

## 6.5 The player getting hit

- **Being hit must be unmistakable:** a sound unlike any other, a flash on the player, a screen-edge or vignette cue, a short knockback, controller rumble [game-design ch. 7].
- **Post-hit invulnerability:** Hades gives 1.3 s of invulnerability after a hit that costs at least 25% of max life or at least 10 health within 0.6 s ("auto defense"); a Heat condition removes it [HadesData][HadesWiki-Pact]. A short window prevents stacking deaths; a long window makes the player careless.
- **Show the attacker.** If the player can't tell which enemy hit them, they can't learn. Flash the attacker briefly, or keep the hit's projectile visible on contact.
- **Off-screen threats need indicators** (God of War: white for nearby, flashing red for an incoming melee attack, purple for a projectile) [Prima-GoW][GoW-GDC].

---

## 6.6 Readability under chaos

- **Hierarchy of visual noise:** enemy tells and enemy projectiles on top; the player's own effects underneath; decoration lowest. The player's flashiest effects must never hide an enemy tell.
- **Reserve a colour for danger** and keep it out of the player's effects and the environment [game-design §1 law; Voidigo example in game-design §7].
- **Hitboxes match visuals.** Enter the Gungeon's hit detection was pixel-accurate with custom offsets so that shots that looked like hits counted; its spin-off shrank player and bullet hitboxes for more forgiving overlap [Gungeon-Exit]. Players forgive near misses and resent "that didn't touch me". Make enemy hitboxes slightly smaller than their art and player attack hitboxes slightly larger.
- **Damage numbers carry information** (crits, armour hits, weak hits) only if their styles are distinct and few.
- **Celia Hodent's perception rules** [Hodent]: players perceive what they expect and attend to little at a time; use consistent signs (the same shape and colour always means the same thing), feedback for every action, and reduce what the player must hold in memory.

---

## 6.7 Feel checklist for a combat verb or enemy

- Hit: flash, sound, particle at the contact point, number, hit-stop (with cooldown), reaction scaled by weight.
- Kill: bigger sound and burst; the body stays a while (permanence).
- Armour hit: a different sound and spark; armour bar visible.
- Stagger: a distinct pose and glow, long enough to act on.
- Knockback: weight-scaled; finisher-heavy; walls and hazards do something.
- Player hurt: unmistakable; attacker shown; short invulnerability after big hits.
- Nothing the player does hides an enemy tell.
