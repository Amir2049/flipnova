# AMIR NEWS · العدد ٢ — «العملية: الفكرة الجاية» (anime-cel, 20 shots)

Video: `amir-news-02-anime.mp4`, 32 s, 1920×1080, 24 fps.

Built with the **anime-cel** skill (edenfunf/reelmimic, MIT). The engine and this film's files are in `src/engine/`:
- `cast-amir.js`: the AMIR and Shadow designs, and the folder prop.
- `set-roofs.js`: the night rooftops set, with gaps between buildings.
- `scenes/amir20.js`: the 20 shots.

Sound is effects only, all synthesized from noise with no music (`src/mix_anime.py`), at −21 LUFS so there's room for AMIR's voice.

## Re-render
```bash
cd src/engine && npm install
node render.mjs --frames --workers=4
python3 ../mix_anime.py sfx.wav
node render.mjs --encode --audio=sfx.wav --out=out/video.mp4
```

## Shots

| # | Time | Shot | Caption / voice |
|---|------|------|-----------------|
| 1 | 0.0–1.8 | AMIR character intro: eyes open over three drawings, impact, "AMIR" name card | العميل · مطوّر ألعاب |
| 2 | 1.8–3.0 | Series title burst: crown + AMIR NEWS | العدد ٢ · العملية: الفكرة الجاية |
| 3 | 3.0–4.6 | Crane down over the night city; the Shadow lands on a roof with the file | ملف سري اتسرق… |
| 4 | 4.6–5.8 | Insert: the TOP SECRET folder spins | جوّاه… اللعبة الجاية |
| 5 | 5.8–7.0 | AMIR on his roof, wind, head turns | — |
| 6 | 7.0–7.8 | Extreme close-up on the eyes, impact | — |
| 7 | 7.8–9.4 | Side-tracking chase, first jump between roofs | footsteps |
| 8 | 9.4–10.6 | Low angle: the Shadow leaps the second gap, slow at the peak | — |
| 9 | 10.6–11.8 | AMIR leaps the same gap against the moon, impact | — |
| 10 | 11.8–12.8 | Magazine panels: legs / eyes / the file | — |
| 11 | 12.8–14.4 | The long run past the "3 YEARS OF GAMES" sign, third jump | بقاله أكتر من ٣ سنين بيعمل ألعاب |
| 12 | 14.4–15.4 | Last roof: the Shadow skids at the edge, shocked | — |
| 13 | 15.4–16.8 | AMIR's big leap, he snatches the file "!!" | ومسكه! |
| 14 | 16.8–18.0 | The Shadow flips off the roof and vanishes | — |
| 15 | 18.0–19.4 | He opens the folder | — |
| 16 | 19.4–20.4 | Insert: the page inside is empty (silence) | — |
| 17 | 20.4–21.8 | Shocked close-up "!?" | الملف… فاضي! |
| 18 | 21.8–24.0 | Stamp: NOT INVENTED YET | — |
| 19 | 24.0–27.4 | Alone on the roof under the moon, a smile | علشان اللعبة الجاية… لسه محدش اخترعها |
| 20 | 27.4–32.0 | Close-up to camera, star iris, end card | اكتبولي في الكومنتات: أعمل لعبة عن إيه؟ |

The facts used are the ones AMIR gave: 3+ years making games, and no new game yet. The Shadow is a fictional rival.
