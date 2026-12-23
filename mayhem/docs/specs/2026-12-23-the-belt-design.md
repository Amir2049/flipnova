# THE BELT (5.0): one goal for the whole game

## The problem
The owner: "the game is nice, but the goal is always the problem". The fights are good; nothing outside them said why to
play the next one. The title offered eight equal doors, a win changed a star in an album, and a new player waited for 40 MB.

## The answer, in one sentence
**Take the belt, keep it, send it to your friend.**

- There is one belt. CROCO has it when you arrive. Win a title fight and you wear it, really, on the body, in every fight.
- With the belt, every fight is a defence. Each defence puts a stud on it; 3, 6 and 10 change the strap (red, blue, black).
- Lose, and whoever won wears it. The studs are gone, the record stays, and the button says TAKE IT BACK.
- Beating a fighter opens that fighter's parts in the workshop, so the order of challengers starts with the closed ones.
- **SEND IT TO A FRIEND** makes a link that holds your name, your fighter and your defences. The friend's page opens on
  "OMAR SENT YOU A CHALLENGE" and fights *your fighter, played by the game* (it says so) whether you are there or not.
- In an online room or on one couch the belt goes to whoever wins a match, separately from your own.

Whoever wins the fight wears it: this one rule covers bots, friends, links and rooms, and nothing else had to be explained.

## What it replaced
Title: one big button that changes with the state, PLAY WITH FRIENDS, MORE. Nothing was removed; the road, the workshop, the
album, training and all the modes are under MORE. The very first press goes straight into a fight, and the first tip there
names the keys.

## Rules in numbers (`belt.js`)
Three fighters, one round, chosen by measuring (bots, 12 rounds a line, player's skill 0.75):

| In the ring | easy rival | hard rival |
|---|---|---|
| 2 fighters | 67 s, wins 8/12 | 61 s, wins 3/12 |
| **3 fighters** | 61 s, wins 10/12 | 50 s, wins 4/12 |
| 4 fighters | 62 s, wins 3/12 | 54 s, wins 6/12: luck decides |

An ordinary player (skill 0.45) won only 5 of 12 first fights: a low skill makes a bot slow, not gentle. So the early rivals
**show off** (`easy`, `ai.js`): every few seconds they taunt and stand there to be hit. After that, 12 rounds a line:

| Fight | rival / third / easy | wins of an ordinary player |
|---|---|---|
| the first | 0.26 / 0.15 / 0.5 | 11/12 (a beginner of 0.2: 10/12) |
| after two losses in a row | 0.2 / 0.15 / 0.84 | 10/12 |
| first defence | 0.36 / 0.16 / 0.4 | 7/12 |
| third defence | 0.48 / 0.28 / 0.2 | 7/12 |
| seventh defence | 0.78 / 0.58 / 0 | 3/12 |

Differences of two or three in twelve are noise. These are bots, not people.

## Download
Models are packed with meshopt and zipped when the game is built (`tools/squeeze.mjs`), and only what the first fight needs is
loaded before the title (`assets.load(first)`); the rest comes when nobody is fighting. 40.1 MB before the title became 12.9 MB
(33 models: 50.9 MB to 12.1 MB).

## Checked with
`node mizan/belt.mjs` (fresh device to a friend's link, real buttons, the end of the rounds is forced and says so),
`node mizan/beltshot.mjs` (the belt on all thirteen and three mixes), `node mizan/series.mjs` (the belt online).

## Not known
Whether people want the belt. That needs people: watch whether they press DEFEND IT without being asked, and send the link.
