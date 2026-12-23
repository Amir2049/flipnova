# COLOSSUS: the main game

## Why
The owner's verdict on 1.3: the game feels random and full of filler. They are right about the cause: 27 modes, a random
playlist, power-ups every 8 s, gift jars, stolen traits and twist cards, and none of them talks to the others. A round
had no shape: people fell off until one was left, and the rest waited.

Goal: one rule that everything else hangs from, that a spectator reads without a HUD, and that gives every round a
beginning, a middle and a climax made by the players.

Not a goal: more content. This update removes things from the main game.

## The rule
**Your clay is everything.** It is your health, your strength and your score, and you can see it: it is how big you are.

1. Hits knock lumps of clay off a fighter. The lumps lie on the ground in his colour. Anybody can pick them up.
2. Clay you pick up sticks to you, in the colour of whoever lost it. Bigger = hits harder, shoved less, slower, easier to hit.
   Smaller = faster, flies further.
3. A bomb is made of your own clay: throwing one costs a lump. A bomb that lands pays it back several times.
   Every clean blow knocks off at least one lump: a hit that shows nothing teaches nothing.
4. Fall off the island and half your clay splashes back onto it. You come back in two seconds. Nobody waits out a round.
5. Reach the target and you become the **COLOSSUS**: a giant patchwork of everybody you beat. A clock starts.
   Survive it and the round is yours. Everybody else now has the same enemy.
6. A colossus cannot hold a ledge, cannot be carried and loses clay with every hit. Below the line he is toppled: his clay
   bursts over the island and the hunt starts again, with a shorter clock.
7. When the round's time is up the biggest fighter becomes the last colossus: one stand decides it. Survive and win; bring
   him down and the one who did it wins.

## Design review
- **Verb**: hit, scoop, throw, push. No new button.
- **Read**: size and patches of colour on the body. A crown and a clock ring over the colossus.
- **Decisions**: fight or scoop; spend clay on a bomb or keep it; hit the nearest or the biggest; go for the target now or
  thin the others out first; as a hunter, hit the giant or eat what falls off him (you may be next).
  When not to use it: near the rim a big body is worth more to the others than to you.
- **Counterplay**: size announces the threat long before the transformation; hits shrink him back; the rim always works.
- **Interactions**: bombs (cost and payout), ledge, ropes, clay beds and springs, throws, slams, signatures, combos.
- **Agency**: nothing in it is drawn at random. New clay comes only from the well in the middle, at a fixed beat that everybody hears.
- **Engines**: velocities and effect channels only.
- **Cost**: at most 48 lumps, one instanced mesh. p95 simulation under 2 ms.

## What leaves the main game
Power-ups, gift jars, stolen traits, twist cards, ghosts, lives. They stay in the mini games, which move behind one button.

## Approaches considered
- *Tune the old round (fewer random things).* Cheap, but leaves a round without a shape.
- *A new campaign or more modes.* More content on a loop that is the problem.
- *One central economy (this).* Uses what already works (hits, ledge, throws, clay) and gives it a reason. Chosen.

## Success, measured with bots before anyone plays
- Rounds last 50 to 120 s; nobody is out for longer than 2.5 s at a time.
- 35 to 65 % of colossus stands fail.
- The leader changes at least twice in a round; first blood does not decide it (first leader wins < 45 % with four equal bots).

## What was measured (2026-12-23, equal bots, ODE)
Sixteen rounds, seeds 1 to 4, `node mizan/colossus.mjs`:

| Target | Measured |
|---|---|
| Rounds of 50 to 120 s | 60 s on average, 23 to 107. **Missed in part:** 7 of 16 were shorter than 50 s |
| Nobody out for longer than 2.5 s | longest 2.57 s |
| 35 to 65 % of stands fail | 19 of 35 failed (54 %) |
| At least two changes of leader | 5.8 to 8.3 a round |
| Leader after 15 s wins under 45 % | 6 of 16 (38 %) |

A hundred rounds with mixed line-ups (`node mizan/castbalance.mjs`): every fighter held 22.8 to 27.4 % of the clay (25 % is even);
wins ran from 13 % (Pulpo) to 41 % (Gallo) with about 31 rounds each, so the order of the fighters is not certain.
Bots stood in for people everywhere. Nobody has played it by hand yet.
