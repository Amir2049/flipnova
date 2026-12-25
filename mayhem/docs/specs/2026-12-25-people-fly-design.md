# 11.1: people fly, and one thing at a time

The owner after 11.0: "something is missing, the game has everything". The honest answer was: focus. His own yardstick: "our game comes from BombSquad, which is fun and funny." So nothing was added to a fight; two things were changed.

## Why it was not funny (measured, `mizan/laughs.mjs`, bots)
In 11.0 a minute held 74 blows, and only 23 % sent somebody flying (2.5 m, or 1.3 m up); half of all blows moved a body less than about a metre. A bomb is the funny thing (9 m), but 14 were thrown a minute and fewer than 2 hit. The fists before the kits were the same, so the kits were not the cause.

## What changed
1. **Wobble and fly** (`slapstick.js`): blows add up (250 damage, at least two of them); from half of it stars go round his head; the next good one sends him flying, farther the weaker he is. The blow that knocks out always does. Rest for 1.6 s and it fades.
2. **Bowling**: whoever stands in the way of a flying body goes down and flies too, twice at most.
3. **Bombs**: the blast is 1.2 times as wide and lifts 1.3 times as high in the fights; bots hold a bomb longer, so that it goes off where people are. Bot ghosts drop fewer than half as many pies.
4. **One thing at a time** (`steps.js`): the first fight is a fighter, his moves, bombs, power-up boxes and the ring. Weapons, the other arenas, surprises and cards open one after another: a won match opens one, a lost one half. The end of the match says what is new. Settings, Extras: as you play, everything, just the fight. Online the host's state counts for everybody.

## The review
Verb: the same buttons. Read: stars, a white trail, a scared face. Decision: finish the dizzy one or run from the other; stand where nobody is thrown at you. Counterplay: get away for two seconds. Engines: only the push of a blow changes, both agree. Agency: no dice.

## Measured (bots; nobody real has played it)
| a minute | 11.0 | 11.1, first fight | 11.1, everything open |
|---|---|---|---|
| blows | 74 | 65 to 70 | 59 to 67 |
| flights | 17 | 25 | 20 |
| two or more flying at once | 1.9 | 4.3 to 4.7 | 2.8 to 3.2 |
Blows of a bomb that hit, first fight: 6.1 a minute (1.8 before; bots without weapons also throw more, 23 against 14). Half the flights go 8.7 m far and 1.4 m up. A round with weapons and arenas, no cards: 41 s (52 before). Score a round of the thirteen fighters: 1.04 to 2.04 (77 rounds, about 24 each). Rules p95 2.2 ms.
Unit tests 352. Online, two pages: brawl and 2 VS 2, 41/41 each. Scenarios: ODE 162/162; Rapier 160/162 (`crate_footing`, old; `slap_bowl`, a body passed just over a head: fixed after, and both engines pass the slap scenarios run again).
Not known: whether real people laugh.
