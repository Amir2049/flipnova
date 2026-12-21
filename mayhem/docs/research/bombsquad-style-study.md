# BombSquad character style study (2026-12-21)

Request: "collect their pictures, study them all from every angle, then make completely new characters."

## Sources and how they were used

- 80 images from the fan wiki's public file list (bombsquad.fandom.com, MediaWiki API `list=allimages`):
  - 18 in-game portraits;
  - 18 renders of every character on one white-wood stage;
  - an 8-angle turntable of the default character;
  - 26 photos of the real clay sculptures the in-game models were made from.
- The images were kept in the session scratchpad only, for looking at. They are **not in this repo**, and nothing was traced, sampled, textured or measured into a model.
- The new cast shares no design with any BombSquad character: different people, costumes, shapes and colours. What was taken is the *style rules* below. Their art is proprietary (see `ballistica-study.md` §6). Only their code is MIT.

## What the pictures show

1. **Proportions.**
   - About 2.5–3 heads tall: the head is a third or more of the height.
   - The body is a small barrel. Legs are short and thin, ending in chunky boots.
   - The arms are longer than the legs and end in big mitten-like hands.
2. **Head.**
   - Round or egg-shaped, with the face low and wide.
   - **Big round eyes under a heavy upper lid** (about 40 % covered), set close together, giving their sleepy, cocky look.
   - Coloured irises, often violet or blue.
   - A small round nose and a short mouth line.
3. **One big shape on top.** Every character is told apart by its headgear or hair: a helmet, a pirate hat, a chef's hat, ears, a wizard hat, a top hat. It enlarges the silhouette and reads from far away.
4. **Smooth, simple surfaces.**
   - The clay sculptures are rough, but the game models are smoothed.
   - Detail (buttons, ties, belts, abs) is painted on in colour, not sculpted in depth.
   - The surface has a soft sheen.
5. **Colour.** One strong main colour plus one highlight (their texture masks exist for team colours), plus a small accent.
6. **Built from parts.**
   - The turntable shows separate pieces: upper arm, forearm, hand, thigh, shin and boot, with rounded ends at the joints.
   - The torso is one piece.
7. **Adults.**
   - Many are adult men: beards, stubble, an eyepatch, a moustache, a bald head.
   - The big head reads as a toy, not a child, because the faces are adult.

## Applied in `tools/blender/build_cast_toy.py`

- `toy()`: about 3 heads tall, with a barrel trunk (one piece), short legs, chunky boots, mitten fists and arms longer than the legs.
- `face()`: big eyes with a coloured iris, a black pupil and a heavy lid (40–46 % covered, tilt per character); a small nose; a mouth line on the head's front surface.
- Smooth toy finish (`SMOOTH` 0.35, few thumb marks), with detail laid on as coloured clay.
- One big top shape each, plus two strong colours.

| Slot | New character | Top shape | Colours |
| --- | --- | --- | --- |
| relampago (fast) | **COCO**, lifeguard | Blond hair and a red visor; an orange float ring at the waist | red, orange |
| titan (heavy) | **BRUNO**, lumberjack | Green beanie with a pompom; a bushy orange beard | red, green |
| doble (tricky) | **DOÑA PEPA**, grandma | Lilac hair set in coloured curlers; red cat-eye glasses | pink, lilac |
| sonrisa (hype) | **DJ BAJO**, hype man | Huge afro with red headphones; a microphone held high | yellow, red |
| casco (rusher) | **CHISPA**, firefighter | Yellow fire helmet with a long rear brim and a red badge; grey moustache | charcoal, yellow |

The gameplay of each slot (speed, mass, traits, AI) is unchanged; only the look, name and tagline changed.

Checks run in the game:
- `mizan/heroes.mjs` stance and punch renders (out/audit/heroes_toy4): 0 page errors.
- `mizan/punchstrip.mjs`: hand 0.52 m forward at contact (0.59 before; arms lengthened and `MAX_STRETCH` 1.25 → 1.4), damage 41, hit-stop 0.072 s, victim speed 1.59 m/s (all unchanged).
- `npm test`: 82/82.
- `mizan:smoke`: 0 page errors.

Not done yet:
- Nobody has played it by hand.
- The pupils barely show inside the irises.
- The old cast script (`build_cast_proto.py`) stays as the toolbox the new one imports.
