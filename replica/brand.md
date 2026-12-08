# Gravibang: The Stolen Sun — brand (v2)

> v2 (2026-12-08): world, heroes and enemies replaced after feedback that v1 had no story, looked too close to the genre leader, and had no skins or sizes. Story, cast, sizes, skins and worlds: see `story.md`. The sections below that mention Novas / Moonjacks / floating islands are superseded by story.md.

Angle (from fixes.md): **fair**. Every star is earned by skill, never bought. Signature mechanic: **gravity**.

## What stays close to the genre vs what is ours
| keep (the genre feel players love) | ours (nothing from the original) |
|---|---|
| Slingshot pull-and-release, trajectory dots | Launcher is a crystal-tipped fork on a floating island |
| Round, angry-faced heroes with one ability each | Heroes are **Novas**: little stars, with a point on top |
| Smug villains hiding in forts that collapse | Villains are **Moonjacks**: moon-bandit raccoons with coral masks and pot helmets |
| Wood / glass / stone materials | Wood, ice crystal, moon rock, junk metal, bounce-mushroom, star TNT |
| 3 stars per level, comic sounds, big collapses | Night sky, aurora, floating islands; **gravity powers** (flip, zero-g, black hole) |
| Cartoon 2D, thick outlines | Purple/amber/teal palette, not daytime blue sky, not a red/green hero/villain pair |

Story hook: the Moonjacks stole the stars' light to power their moon junkyard. The Novas fling themselves back to take it.

## Name: candidates and checks
Cut from 20 candidates to 5. Checks run 2026-12-08; everything else **to run**.

| name | App Store search (US) | .com (RDAP) | notes |
|---|---|---|---|
| **Gravibang** ← pick | no app by that name | not registered | says gravity + destruction |
| Moonjacks | no app by that name | not registered | villain name, good for a sequel or the store subtitle |
| Bonkstar | no app by that name | registered | |
| Starfling | **taken**: "STARFLING: One-Tap Space Game" | to run | cut |
| Flipnova | **taken**: "Flipnova", memory game by another developer (2025) | to run | cut: cannot ship under this name |

To run for Gravibang: USPTO (class 9 and 41), EUIPO / TMview, WIPO Global Brand DB, Google Play search, handles on X / Instagram / TikTok. These are screening checks, not legal clearance.

## Palette
Night `#1C1230` · Surface `#2A1D47` · Star amber `#FFB224` (primary) · Aurora teal `#2EC4B6` · Bandit coral `#FF7A6B` · Moon lilac `#9C8FB3` · Cream `#FFF6E6`.
`contrast.py`: 10 pairs, 0 failing AA. Tokens in `design/tokens.json`.

Fonts (open licence): Lilita One (display), Nunito (UI), Baloo Bhaijaan 2 (Arabic).

## Art direction
- 2D cartoon vector, thick dark outline (#1A1020), flat fills with one soft highlight, squash-and-stretch on launch and impact.
- Readable at thumbnail size: one silhouette per hero, one colour per hero.
- Particles: star sparks, ice shards, dust puffs; screen shake on big collapses; slow-mo on the last Moonjack.
- Built procedurally in code (Canvas / SVG) for the MVP, no bought or copied assets.
- Concept sheet: `concept/index.html`, `concept/concept.png`.

## Logo brief
- Idea: the word GRAVIBANG with the letter V drawn as the launcher fork, and an amber Nova bursting from the I.
- Mark type: symbol (a Nova face) + wordmark.
- Works at 16px (Nova face alone) and 1024px app icon (Nova mid-flip on night background, aurora ring).
- Deliverables: SVG, 1024×1024 icon no transparency, favicon set, 1200×630 social image.
- Must not resemble the original's mark: no bird, no red round face as the main icon, no wooden slingshot as the icon.

## Voice
Cheeky, not mean · Punchy, not loud · Fair, not preachy.
| do | don't |
|---|---|
| "Nice shot. That tower had it coming." | "AMAZING!!! YOU'RE A LEGEND!!!" |
| "Free retry. No ads, no catch." | "Watch an ad to continue!" (forced) |
| "Out of ideas? Here's a hint." | "Buy gems for hints" |
| "Gravity: flipped." | technical jargon |
| Short words a 10-year-old reads | Long sentences on the play screen |

## Key strings (EN / AR)
| place | EN | AR |
|---|---|---|
| main button | Fling! | اقذف! |
| level clear | Fort flattened! | الحصن اتسوّى بالأرض! |
| 3 stars | Pure skill. ★★★ | مهارة خالصة ★★★ |
| fail | So close. Again? | قربت جداً. تاني؟ |
| retry | Retry (free, always) | إعادة (مجانية دائماً) |
| optional reward | Want a bonus Nova? Watch a short ad. | عايز نوفا إضافي؟ شوف إعلان قصير |
| remove ads | Remove ads forever — one price | شيل الإعلانات للأبد — مرة واحدة |
| flip ability | Tap to flip gravity | المس لقلب الجاذبية |
| empty editor | Build a fort. Dare a friend. | ابنِ حصن. وتحدّى صاحبك. |
| boss intro | The Moon King wants his junk back. | ملك القمر عاوز خردته ترجع! |

## Sweep
`sweep.py . --config replica/brand.json` → **Clean** (2026-12-08).
