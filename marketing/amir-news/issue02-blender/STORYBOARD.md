# AMIR NEWS · Issue 02 — "Operation: The Next Idea" (real 3D, Blender)

A film built entirely from code in Blender (Cycles path tracing): lighting, depth of field, motion blur.
The hero is AMIR, the golden cube king of the channel. Night, a neon city, a rooftop chase. 16 shots, 24 fps.
Sound: effects only (shaped noise), **no music and no tones**. Room left for AMIR's voice.

| # | Frames | Shot | Arabic caption |
|---|---|---|---|
| 1 | 1–40 | Close-up on AMIR on his roof: the eyes switch on and the crown glints | AMIR NEWS · ISSUE 02 / العميل AMIR |
| 2 | 41–88 | Crane over the neon city; the Shadow runs with the glowing file | ملف سري اتسرق… |
| 3 | 89–118 | Insert: the TOP SECRET file thrown in the air and caught | جوّاه… اللعبة الجاية |
| 4 | 119–142 | Extreme close-up: AMIR's eyes narrow | — |
| 5 | 143–190 | Side-tracking chase; AMIR jumps the first gap | — |
| 6 | 191–226 | Silhouette leap across the second gap against the moon | — |
| 7 | 227–262 | Three quick cuts: feet land / the cape / the Shadow looks back | — |
| 8 | 263–310 | Running past the "3 YEARS OF GAMES" billboard | — |
| 9 | 311–346 | The big jump against the moon; he snatches the file out of the Shadow's hand | ومسكه! |
| 10 | 347–358 | Impact landing (2-frame negative flash) | — |
| 11 | 359–394 | He opens the file | — |
| 12 | 395–418 | Insert: the NEXT GAME page, empty (silence) | الملف… فاضي! |
| 13 | 419–442 | Shock: the eyes go huge and the crown flies off his head | — |
| 14 | 443–478 | The stamp slams down: NOT INVENTED YET | علشان اللعبة الجاية… لسه محدش اخترعها |
| 15 | 479–550 | Alone on the edge of the roof, under the moon | — |
| 16 | 551–630 (+2 s end card) | He turns to the camera, happy eyes | اكتبولي في الكومنتات: أعمل لعبة عن إيه؟ |

## Files
- `src/film.py` — the whole film in one Blender file (models, set, lighting, animation, 18 cameras).
  It needs the kit from the blender-film-making skill (filmkit / cinekit / kit).
- `src/mix_blender.py` — the effects, frame-timed (noise only).
- `src/overlays.mjs` — Arabic captions and the end card as transparent PNGs (Chrome + Cairo font).
- `src/post_style.py` — the final hard-style pass: cinematic grade, halation glow, grain, vignette, and on every hit a zoom punch + shake + colour split + flash, captions that pop in, then the sound.
- `src/finish_film.py` — a plain assembly without the style pass (the older version).
- `amir-news-02-blender.mp4` — the final video: 28.25 s, 1920×1080, 24 fps, −17.2 LUFS, peak −1.3 dBFS (after the style pass).

Workflow based on a prompt by @chetaslua - https://x.com/chetaslua (skill: blender-film-making).
