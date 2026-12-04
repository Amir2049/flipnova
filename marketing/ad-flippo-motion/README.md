# FLIPPO ad: motion graphics, 25.2 s (1920×1080)

Built with skills from `.claude/skills/FLIPPO-MOTION-PACK.md`:

| Beats (100 BPM) | Shot (code-game-trailer role) | What's on screen | Skill / block |
|---|---|---|---|
| 0–5 (0–3 s) | **Hook** | A 3D corridor of the game's worlds that **flips 180°**: «ضغطة واحدة… والدنيا تتقلب» | hook-product-video-hooks (payoff first, 3 matching layers) · HyperFrames `gallery-tunnel` · kinetic-typography |
| 5–11 | **Mechanic** | Real gameplay (6× pixel-crisp) with flash-in from white; «الأزرق = أرض / البنفسجي = سقف» switches with every real flip | game-code-trailer · motion-beat-sync-editing |
| 11–20 | **Worlds** | Bevelled 3D cuboids, each carrying a real world + its Arabic name, then the hero card | HyperFrames `cuboid-carousel` (modified: `blocks-patched/`) |
| 20–24 | **Escalation** | 4 cuts, one per beat: «أسرع. أصعب. أخطر. أحلى.» + chromatic split | motion-seam-craft · beat sync |
| 24–30 | **Hero** | One beat of black and silence «وفي الآخر…» then the slam: the Crimson Tyrant, real fight in slow motion | sound-soundtrack ("use a break") |
| 30–35 | **Claim** | «ببلاش. من غير إعلانات. ومن غير ما تشتري حاجة.» (same claim as the game's `og:description`) | kinetic-typography mask reveal · ad-compliance-check |
| 35–42 | **End** | FLIPPO in extruded 3D gold + Flippo + «العب دلوقتي — ببلاش» (CTA matches the hook) | HyperFrames `extruded-logo` · ad-creative-video |

Sound: a score written in Web Audio code (A minor, i–VI–III–VII, 100 BPM; layers enter one at a time, risers, a break, and booms) plus the game's real SFX on the frames where they happen, then two-pass loudnorm → **-14.4 LUFS / -1.2 dBFS**.

## Re-rendering
```bash
# 1) HyperFrames blocks: copy gallery-tunnel / cuboid-carousel / extruded-logo from heygen-com/hyperframes/registry/blocks
#    into blocks/ (replace cuboid-carousel.html with the copy in blocks-patched/), and world-*.png into assets/
node capture-blocks.js tunnel && node capture-blocks.js cuboid && node capture-blocks.js tunnel2 && node capture-blocks.js logo
# 2) the film (needs the latest game in a folder)
node render2.js /path/to/game out/flippo-motion-ad
# 3) the score and the mix
node score.js out/flippo-motion-ad.cues.json out/score.wav
python3 mix2.py /path/to/game/marketing/sounds out/flippo-motion-ad
```

## النسخة 2 (`flippo-motion-ad-v2.mp4`، 28.2 ثانية)
- مشهد «إزاي تلعب» من Motion Canvas (VideoZero) بعد الهوك، والضغطات على البيت.
- وايب انتقال من Motion Canvas بين العوالم والمونتاج.
- كروت العوالم بقت 12 عالم بدل 8، وآخر كارت هو العالم الجديد «كثبان العاصفة»، والسطر بقى «12 عالم… منهم 3 جداد».
- الكود: `ad2b.js`، `render2b.js`، `score2b.js`، `mix2b.py`. الصوت ‎-14.2 LUFS.
