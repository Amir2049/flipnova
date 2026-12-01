# Video skills for FLIPNOVA

Third-party Claude Code skills for making videos in code. Each folder keeps its own MIT license.

| Folder | Source | What it does |
|---|---|---|
| `code-cartoon/` | [famfamfam/code-cartoon](https://github.com/famfamfam/code-cartoon) | Animated videos written as code (canvas, Three.js), rendered to MP4 with HyperFrames: cartoons, explainers, reels, many hand-drawn and neon styles. |
| `cartoon-shorts/` | [Matteoikarieth96/cartoon-shorts-skill](https://github.com/Matteoikarieth96/cartoon-shorts-skill) | Vertical (9:16) cartoon shorts for TikTok, Reels and Shorts, drawn in SVG/HTML and rendered locally. Starts with an interview about the story. |
| `cartoon-3d-short/` | [mromidev/claude-animated-shorts](https://github.com/mromidev/claude-animated-shorts) | ~60 s vertical story shorts: 2D cartoon characters in a painted 3D world (three.js inside Remotion). |

Notes:
- `cartoon-3d-short/references/frames` and `references/sheets` were left out on purpose: they are frames from another creator's videos that the skill itself says must never be published. The written reports in `references/reports/` are kept.
- `cartoon-shorts/tests` was left out (not needed to use the skill).
- FLIPNOVA videos use sound effects only, no music. When a skill adds a music track by default, turn it off.
