# 4.0: the clay comes apart and goes together

The owner asked for "radical changes" and left the choice to us. The game is made of clay; the one thing clay does that
no other fighter can is come apart and be put together again. Until now it only lost crumbs. Three parts, one idea.

## 1. Clay Workshop: your own fighter
- A fighter is a HEAD, a BODY, two ARMS and two LEGS from any of the thirteen, each part in its own colour:
  13 x 13 x 13 x 13 = 28,561 creatures before colours.
- Every part means something, and you can see which: **head** = signature move, face, taunt, win pose; **body** = weight
  and girth; **arms** = strength, combo finisher; **legs** = speed, jump, run.
- No free lunch: legs carry the body and a body carries the arms. A heavy body on light legs is slower than those legs
  alone, strong arms on a light body hit softer than on their own. A clever build is a little better, never twice as good.
- The key `mix:head.body.arms.legs:colours` is all there is: it is saved, sent to a friend and turned into the same
  model, stats and moves on both sides.
- Three can be kept. They are picked in the lobby and online like anybody else. Bots turn up as mixes too.
- Five fighters' parts are open at the start; the others are won by beating that giant on the Giant Road.

## 2. Heads off (COLOSSUS, and the Giant Road)
- A blow that knocks you down (the third of a combo, a signature, a giant's fist, a bomb in the face) can take your
  **head** off. It flies, bounces, rolls, and it keeps making faces.
- A head is up to three lumps of your clay. Without it you still run and punch, but you feel your way with your arms and
  you have no signature.
- Touch your own head: it is back on. Somebody else takes it: he wears it **on top of his own** and it counts as clay.
  A headless one wears it where his own should be.
- **Decision**: whoever wears a head has its signature, ready at once, once. Use it and the head flies home, with the
  clay. Keep it and you are bigger, and nearer to being the COLOSSUS, but its owner is after you.
- **Counterplay**: knock the wearer down and every head he wears comes off (his own stays on: it was his helmet). A head
  that lies about, or was worn too long, goes home by itself. A neck that was just mended holds for a while.
- A toppled COLOSSUS loses his head too: whoever takes that one has his **colossal** signature, once.
- Giant Road: friends do not wear each other's heads, they bring them back.

| question | answer |
|---|---|
| verb | run and take; hold PUNCH. No new button |
| read | a body without a head, a head rolling on the grass, two heads on one neck: one frame is enough |
| decision | chase him or his head; spend it or keep it |
| counterplay | knock him down; get there first; it always comes back |
| interactions | clay and size, signatures, bombs and shocks (they kick it), the edge (it goes home), the colossus |
| agency | only blows of players take heads off |
| engines | the head flies in the rules (like a lump of clay), so ODE and Rapier are the same |
| cost | one ray a step while a head is in the air |

## 3. The Giant Road gives parts
Beating a giant opens his head, body, arms and legs in the workshop.

## As built
Numbers: `HEAD` in `src/game/heads.js`, `ROAD.head/ownT/own` in `road.js`, part rules in `mix.js`. What was measured and what was
changed because of it: `docs/GAMEPLAY_VISION.md`, section 4.0. Two things differ from the plan: on the Giant Road a hunter's head costs
one lump instead of three, and a giant's head never rolls off the island.
