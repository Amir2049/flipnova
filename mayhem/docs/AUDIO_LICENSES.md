# Audio sources and licences

**There is no music in the game.** Everything below is a sound effect or a non-musical ambience: wind, and crowd murmur or cheers.

The game's sounds are built by `tools/audio/build_audio.py`. It reads the original recordings in `assets_src/audio/src/<pack>/` and mixes, trims, fades and normalises them with ffmpeg into `public/audio/*.ogg` and `manifest.json`. Only the source files the game actually uses are kept in the repo.

Every pack was downloaded from OpenGameArt.org on 2026‑12‑14/15; the last five rows on 2026‑12‑18, after the user said the effects sounded bad; the voices on 2026‑12‑25. That rebuild also removed the mud layer from punches, landings and impacts, and added a limiter: the old explosion measured +0.9 dBFS after encoding, and every file is now under −1 dBFS. I checked the licence on each pack's page at download time. Where the archive itself shipped licence text (Kenney's `license.txt`, qubodup's `info.txt`, Baradari's `info.txt`), it agreed with the page.

| Folder in `assets_src/audio/src` | Pack (opengameart.org/content/…) | Author | Licence | Used for |
|---|---|---|---|---|
| `kenney_rpg` | `50-rpg-sound-effects` | Kenney (kenney.nl) | CC0 | footsteps, cloth (jump/grab), creaks; the ledge: cloth heave, leather, creaking fingers (`ledge_up`, `ledge_pull`, `ledge_slip`, 2026-12-22) |
| `kenney_ui` | `51-ui-sound-effects-buttons-switches-and-clicks` | Kenney (kenney.nl) | CC0 | UI click / hover / back, pickup accent |
| `rubberduck_100` | `100-cc0-sfx` | rubberduck | CC0 | ring bell (round start, countdown), gong, springs, plops, small hits |
| `rubberduck_bang` | `25-cc0-bang-firework-sfx` | rubberduck | CC0 | bomb fuse loop, explosion body layers |
| `rubberduck_mud` | `25-cc0-mud-sfx` | rubberduck | CC0 | the "clay squish" layer on landings, hits and impacts; fingers dragging through clay (`ledge_grab`, `ledge_slip`) |
| `rubberduck_bfh` | `75-cc0-breaking-falling-hit-sfx` | rubberduck | CC0 | crate break, heavy landing, falling |
| `rubberduck_slime` | `40-cc0-water-splash-slime-sfx` | rubberduck | CC0 | wet clay splats (Meltdown tiles, melts), the Clay Pit "gulp" |
| `artisticdude_swishes` | `swishes-sound-pack` | artisticdude | CC0 | punch swings and throws (real recorded swishes), the pull at the ledge (`ledge_pull`) |
| `qubodup_hits` | `37-hitspunches` | qubodup (Iwan Gabovitch) | CC0 | punch hits |
| `qubodup_splat` | `8-wet-squish-slurp-impacts` | qubodup | CC0 | heavy punches, explosions, eliminations |
| `qubodup_wood` | `35-wooden-crackshitsdestructions` | qubodup | CC0 | crate hits / breaks |
| `qubodup_towel` | `12-wet-towel-hittingfallingpunching-floor-sounds` | qubodup | CC0 (the archive's info.txt also offers MIT/zlib/BSD) | body thumps, landings, hands slapping onto the rim (`ledge_grab`, `ledge_pull`) |
| `qubodup_apricot` | `cartoony-jump-and-bounce` | YoFrankie! © 2008 Blender Foundation (posted by qubodup) | **CC-BY 3.0** | jump accent, bounce pad |
| `baradari_explosions` | `2-high-quality-explosions` | Michel Baradari (apollo-music.de) | **CC-BY 3.0** | explosions |
| `starninjas_ding` | `4-metal-dingsrings` | StarNinjas | CC0 | knock-out stars, heal |
| `bart_springs` | `spring-sounds` | bart | CC0 | bounce pad spring tail |
| `ezduzziteh_boings` | `boings` | EZduzziteh | CC0 | bounce pad |
| `pyrano_whoosh` | `air-whoosh` | pyranostudios | CC0 | punch swing, throw, fall whoosh |
| `quendel_crowd` | `free-crowd-cheering-sounds` | Gregor Quendel | **CC-BY 4.0** | crowd ambience, cheers on eliminations and wins |
| `sharm_breeze` | `breeze` | Sharm | **CC-BY 3.0 / OGA-BY 3.0** (the page offers several) | wind ambience |
| `snabisch_fleshy` | `fleshy-fight-sounds` | Snabisch | **OGA-BY 3.0** | punches and heavy punches (from 2026-12-18), the Mat Rush stamp |
| `starninjas_impact` | `10-impactshield-blocks` | StarNinjas (posted by Insaniscape_Micah) | CC0 | body impacts, heavy-landing and stamp low end |
| `kenney_fighter` | `voiceover-pack-fighter-40-taunts` | Kenney (kenney.nl); the archive's `License.txt` says CC0 | CC0 | the announcer: rounds, fight, combo, multi kill, sudden death, flawless victory, tie, winner (`say_*`, 2026-12-25). The four `kill_*` recordings are not used and were not copied. A person's voice, no music under it |
| `kenney_iface` | `interface-sounds` | Kenney (kenney.nl); the archive's `License.txt` says CC0 | CC0 | UI click/hover/back, countdown tick, power-ups, heal, gems |
| `megaboots_pops` | `3-pop-sounds` | megaboots | CC0 | Mat Rush mats springing up and being claimed |
| `balloon_sounds` | `balloon-sounds` | (OGA page) | CC0 | Balloon Brawl pops |
| `haeldb_yells` | `male-gruntyelling-sounds` | HaelDB | the page offers **CC0** or OGA-BY 3.0; used under CC0 | voices (2026-12-25): four men; hurt, effort and screams of Titan, Rayo, Buzo, Hongo, Tornillo, Gallo and others, pitched and filtered per fighter (WAV kept as lossless FLAC) |
| `qubodup_vocal` | `15-vocal-male-strainhurtpainjump-sounds` | qubodup | CC0 ("available under CC0 starting 2024-08-30") | voices: Cacto, Hueso, and the common grunts |
| `rubberduck_creature` | `80-cc0-creature-sfx`, `80-cc0-creture-sfx-2` | rubberduck | CC0 | voices: Yeti, Croco, Gallo, the bubbles of Buzo and Pulpo |
| `aura_female` | `female-hurt-grunts-groans` | Nocturnal_Vanguard (AuraVoice) | CC0 | voice of Calabaza |
| `emopreben_pain` | `pain-sounds-by-emopreben` | Lasse Bührmann, a.k.a. EmoPreben | CC0 | voices of Faraon and Pulpo |

## Required attribution (CC-BY / OGA-BY)

This text is also shown in-game under *How to play → Credits*:

- "Cartoony jump and bounce" — YoFrankie! © 2008 Blender Foundation, CC-BY 3.0
- "2 High Quality Explosions" — Michel Baradari (apollo-music.de), CC-BY 3.0
- "Free Crowd Cheering Sounds" — Gregor Quendel, CC-BY 4.0
- "Breeze" — Sharm, CC-BY 3.0
- "Fleshy Fight Sounds" — Snabisch, OGA-BY 3.0

All of these were modified: trimmed, pitched, filtered, layered with other sounds and normalised.

## Rejected
- `effort-sounds-male-audio-pack` and `damage-sounds-male-audio-pack` (voicebosch): these are CC-BY-SA, and a share-alike licence on the whole sound set wasn't wanted. The voices of 2026-12-25 come from the CC0 packs above instead.
- kenney.nl, freesound.org and sonniss.com were all unreachable from the build machine (HTTP 403 from the network proxy). Kenney's packs were taken from his own OpenGameArt uploads instead.
