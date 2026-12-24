# 8.0: MINI GAMES, and nothing else (2026-12-24)

**Asked for:** "fix the game modes; the idea is that it should be mini games, and that is the only mode"; and "make the game very light, it hangs on the phone and eats resources". Some players had called the game bad.

**What was wrong.** One button led to a fight, another to 28 classic modes, a road, three beast games and a mini-game party. Rounds lasted one to two minutes. A new player had to choose between things he had never seen, and a phone drew the picture of a desktop.

## The game now
1. PLAY. One press, and a match for four begins: me, whoever wears the belt, two bots.
2. A card says what this round is, in one line, with the buttons it needs. Everybody who has read it presses PUNCH and it starts; it starts by itself after 3.3 s (4.6 s for the first).
3. A mini game, about half a minute. One goal, one winner, one star.
4. Whoever is last picks the next game from three cards. (Somebody else each time when several are last.)
5. First to three stars, alone in front, wins the match and wears the belt.

Winning a game you had never won counts for good: it opens the parts of another creature for BUILD YOUR OWN (the 1st, 2nd, 4th, 6th, 8th, 10th, 13th and 16th new game), and all twenty together open midnight clay.

Online and on one screen it is the same match. The Giant Road and the older modes are in no menu any more. Their code stays, because the twenty games are made of it.

## The twenty (`src/game/minis.js`)
GEM RUSH, LAST ONE STANDING, THE FLOOR IS LAVA, FEED THE BEAST, ONE MAT TOO FEW, ONE IS THE BEAST, BALLOON BRAWL, HOLD THE LAMP, JUMP THE PIN, PAINT THE CLAY, CATCH THE FLIES, HOT POTATO, CLAY SUMO, FISH DINNER, BOMB RAIN, THE DANCE FLOOR, FREEZE TAG, CLAY HOCKEY, ONE LAP, KING OF THE RING.

Each entry is data: the rules class it uses (`mode`), its line, what each button does there, its maps, its time, and `set(rules)` for the numbers that make it short. A button that does nothing in a game is not on the phone's screen. Rules:
- one goal a game (in the beast's games nobody else's goal counts beside it);
- always a winner: no goal in hockey at the bell means the side the puck lies on has lost;
- no power-ups, traits, gifts or twists unless the game is about them;
- headlines only for what decides the game, and never over a banner.

## Light for phones (`src/render/lite.js`)
A phone gets the light picture by itself, or `?lite=1`: one drawing pass without filters, simpler clay, far fewer triangles, a smaller shadow, less dust, a slower redraw when the device cannot follow. It changes looks only: a light page and a full page play the same match online.

## Measured (bots and scripts, one computer, no real phone and no real players)
| what | before | now |
|---|---|---|
| triangles in one picture, worst found | 1.0 to 1.1 million | 0.15 to 0.19 million |
| the old island, same moment: drawing calls / triangles | 641 / 3.34 million | 96 / 0.14 million |
| rules for 1/60 s, processor 4x slower | 12.5 ms | 3.7 to 10.9 ms, by game |
| next game set up, processor 4x slower | not measured | 107 ms usual, 209 ms worst |
| memory over 80 games in a row | not measured | 23.4 to 24.7 MB, shapes 54 to 54 |

- Length with four bots: 5 to 54 s a game. A whole match: 1 to 4.5 minutes.
- ONE IS THE BEAST: the beast won 21 of 24 with one life for the others; with two lives, and three seconds lost for each tooth knocked out, 9 of 20.
- CLAY HOCKEY used to end without a goal; now it always has a winner.
- A bot of ordinary skill in the player's place won 4 of 4 first matches, 3 of 4 first defences and 1 of 4 seventh defences. Small numbers.

## Review (gameplay-design-review)
- **Verb:** move, jump, punch, grab, bomb; no new button. **Read:** card, one number on each player's card, one place in the world everybody wants. **Decision:** which game to pick when last; go for the goal or for whoever is ahead. **Counterplay:** the last one picks. **Agency:** nothing random decides a round except where bombs fall, and those are announced by a shadow.
- **Weak spots I know of:** ONE LAP is the plainest of the twenty. The first game of the first match is always GEM RUSH. The words are English only.

## Not known
Whether it is fun for people, and how it runs and feels on a real phone.
