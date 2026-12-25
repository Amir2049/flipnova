# 9.1: two friends against two bots, bots that can fight, bigger arenas, a sharper picture

The owner asked for four things after playing 9.0: play with a friend on the same side against bots; bots that know how to play; a camera that is not so close, in arenas that are not so small; a picture that does not look bad on a phone.

## 2 VS 2
- `sides(players, apart)` in `modeCatalog.js` makes the teams: two people = one team against two bots. The button SIDES in the lobby and the room turns it round: each person with a bot. One person: with a bot. Three or four: as they come.
- Team mates cannot hurt each other with fists, weapons and bombs; machines hurt everybody (`fighter.js` `takeHit`, `rules.mates`). A team stands on its own side at the start (`TeamBrawl.start`).
- The way there: PLAY WITH FRIENDS → US TWO vs 2 BOTS, online or on this screen. A friend's name stands over their head (`ui.js` `_names`); two people at one screen: P1, P2.
- One phone holds one player on this screen (a second one needs a gamepad); two phones play online.
- When a round is over, who won is the only word on the screen (`ui.js` `_quiet`).

## Bots (`duel.js`)
What was wrong, measured (`mizan/botiq.mjs`, old brain against new in 2 VS 2): the old ones stood in front of a foe and swung without moving. A standing punch without the stick never connects; with the stick it reaches 1.24 m for about 80; out of a run 1.57 m for about 320.
- `pick`: whom to fight (near, weak, dazed, near the rim, holding my friend).
- `plan`: in, or a few steps away for a moment; come at a foe near the rim from the inner side.
- `fight`: run in, lead the target, swing at the distance the fist needs, step out, step aside for a runner, wait for a lit bomb to go off; with a weapon stop where it lands, with a gun keep the distance.
- `carry`: pick up somebody only when the rim is close enough to throw them over.
- Skill (easy .35, normal .6, hard .8, expert 1) sets how often they run in, how well they time it, how fast they wriggle out of a hold and go on with a combo.

| who against whom (rounds) | won |
|---|---|
| new .8 – old .8 (36 in two runs, the second with the final numbers) | 14 : 4 and 13 : 5 |
| new .35 – old .35 (24) | 14 : 10 |
| .6 – .35 (24) | 16 : 8 |
| .8 – .6 (23) | 13 : 10 |
| 1 – .8 (24) | 11 : 13: no difference that can be measured |

## Arenas and camera
All seven are 11.6 to 12.4 m by 8.2 to 9 m, near the size of the island. Each has two springs that throw you up (`pads`, no machine or start place next to them). The camera stands at 11.5 m for a fight and keeps some floor round you in the picture (`game.js` `_near`).

## Picture
- Light picture: 2.1 / 1.75 / 1.4 / 1.15 / 0.9 dots a point (was 1.75 to 0.7), soft shadows on the upper three levels, a sixth level with the old smallest size for phones that need it. From the third level on a picture that holds 27 a second keeps its sharpness and is shown at a steady 30.
- Measured on a software graphics chip (not a phone), the ring: the smallest level costs the same as 9.0.1's (51 and 53 ms); the third level 110 against 73 ms, for half as many dots again. Usual time between two pictures on a ×4 slowed processor, same hour, same machine: 77 ms, 9.0.1: 71 ms.
- A bug from 9.0.1: a comment in the middle of a line in `warm.js` switched off the jump over levels when a device is measured. Fixed.

## Not tested
A real phone, two real people. In every number above bots or scripts played.
