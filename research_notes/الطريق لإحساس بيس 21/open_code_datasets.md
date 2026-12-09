# Open-source code and datasets that can push an open football game toward PES-level gameplay: licence-checked catalogue (checked 9 Dec 2026)

How the licences were checked: for GitHub repos, the LICENSE / COPYING file was downloaded from `raw.githubusercontent.com/<repo>/HEAD/` and its first lines were read. For datasets, the official README, Zenodo or Hugging Face metadata, or the publisher's terms were read. The GitHub REST API was blocked in this session, so star counts and last-push dates are **not** given. HARIX policy: shipped code and assets must be Apache-2.0, MIT, public domain or CC0. Anything else is marked **ANALYSIS-ONLY** (it may be used in offline tools that never ship) or **AVOID**.

## Catalogue: what each item provides, its licence, and how it plugs into a C++ engine or Python tooling

### Takeaway
Almost all analytics libraries, optimisers, pose and tracking code bases, and RL/AI code are MIT, BSD-3 or Apache-2.0, so they are safe. The licence trouble is in the **data and model weights**: StatsBomb, LAFAN1, SoccerNet video, PFF and Metrica cannot be shipped and some cannot be used commercially at all. The code exceptions are librcsc and rcssserver (LGPL-3), sn-gamestate (GPL-3), Ultralytics (AGPL-3) and unravelsports (MPL-2.0).

### Cited Findings

**(a) Tracking and event datasets**
- **SkillCorner Open Data**, github.com/SkillCorner/opendata. Licence: **MIT (verified, repo-level LICENSE: "The MIT License Copyright (c) 2020 SkillCorner")**. Contents: broadcast tracking for 10 A-League 2024/25 matches, plus SkillCorner "Dynamic Events" for those games and season-level aggregates (physical, off-ball runs, passing). The README asks users to credit SkillCorner. Tracking is at 10 fps — [LICENSE](https://github.com/SkillCorner/opendata/blob/master/LICENSE); [README](https://github.com/SkillCorner/opendata)
  - **Body pose add-on:** 3D body pose for 2 matches, 29 joints per player at 25 fps, each with a per-joint error radius. Files are about 3.3 GB of JSON per match. Z is accurate only relative to the player centroid, and only about a third of player-frames carry joints. The Hugging Face mirror is tagged `license:mit` — [bodypose README](https://github.com/SkillCorner/opendata/blob/master/data/bodypose/README.md); [HF SkillCorner/opendata-bodypose](https://huggingface.co/datasets/SkillCorner/opendata-bodypose)
  - Plugs into kloppy (`skillcorner` loader) for Python analysis. It can calibrate run speeds, off-ball run frequency, and body or hip orientation versus ball direction for the C++ AI or animation tuning.
- **IDSSE / Bassek et al. 2025, "An integrated dataset of spatiotemporal and event data in elite soccer"** (Scientific Data, DOI 10.1038/s41597-025-04505-y). Licence: **CC-BY 4.0 (verified on HF metadata `license:cc-by-4.0`; the authors state CC-BY 4.0)**. Contents: 7 full matches from Bundesliga 1 and 2 (2022/23), with TRACAB optical tracking at 25 fps for all players and the ball, plus official DFL/Sportec synchronized event data. The DFL is named as data owner. The original files are on Figshare (DOI 10.6084/m9.figshare.28196177) and load through kloppy `sportec.load_open_event_data` — [HF pysport/idsse-data](https://huggingface.co/datasets/pysport/idsse-data/blob/main/README.md); [PMC article](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC11787359/); [DSHS Köln press release](https://www.dshs-koeln.de/en/institut-fuer-trainingswissenschaft-und-sportinformatik/detail/meldung/official-game-data-in-the-journal-scientific-data). A FOOTPASS preprint notes that 7 matches is a small sample — [arXiv 2511.16183](https://arxiv.org/pdf/2511.16183)
  - Optical (not broadcast) tracking at 25 fps is the best open ground truth for accelerations, sprint profiles, defensive line height and compactness, and pass and shot speeds.
- **StatsBomb Open Data incl. 360 freeze frames**, github.com/statsbomb/open-data. Licence: **custom "StatsBomb Public Data User Agreement" (LICENSE.pdf, read in full)**. Clause 1.2 says the user may not "1.2.1. edit, distort, distribute, reproduce, sell or in any way provide the data to any external or third party" or "1.2.2. commercially exploit the data or any analysis derived from the use of the Service". Clause 1.4 requires the StatsBomb logo on published analysis. Clause 7 says all data "is the property of StatsBomb". The repo holds event JSON, lineups and `three-sixty` freeze frames for selected matches. It has no continuous tracking — [LICENSE.pdf](https://github.com/statsbomb/open-data/blob/master/LICENSE.pdf); [README](https://github.com/statsbomb/open-data)
- **Metrica Sports sample data**, github.com/metrica-sports/sample-data. Licence: **unverified, no LICENSE file found** (LICENSE, LICENSE.txt, LICENSE.md and COPYING all returned 404). The README's "Legal stuff" says only "Please be responsible with the use of this data" and "If you use it for anything public, please aknowledge the source." Contents: 3 anonymised games with synchronized tracking and events on a 105x68 m pitch. Games 1 and 2 are in Metrica CSV; game 3 is in EPTS FIFA format with JSON events — [README](https://github.com/metrica-sports/sample-data)
- **PFF FC World Cup 2022**. Licence: **unverified, no dataset licence published**. Contents: all 64 matches, broadcast tracking (one `{game_id}.jsonl.bz2` per game), a single `events.json`, PFF play-by-play grades, metadata, rosters and spec PDFs. Access is through a form. The only stated term is to tag @PFF_FC on social media — [PFF FC blog](https://www.blog.fc.pff.com/blog/pff-fc-release-2022-world-cup-data). PFF's general Terms of Use say data is "solely for your own personal, non-commercial use" (it is not clear they govern this release) — [PFF Terms](https://pff.com/terms)
- **SoccerNet** (soccer-net.org). The devkit `SoccerNet/SoccerNet` is **MIT (verified)**. Gated video datasets require a Hugging Face account and "acceptance of the SoccerNet Non-Disclosure Agreement (NDA)". No licence text for the annotations is published on the data page. Tasks: camera calibration, tracking, action spotting (500 games), ball action spotting, replay grounding, re-ID, jersey numbers, dense captioning, game-state reconstruction — [SoccerNet data](https://www.soccer-net.org/data); [devkit LICENSE](https://github.com/SoccerNet/SoccerNet/blob/main/LICENSE). SoccerNet-GSR has 200 30-second clips with 2.36M athlete positions — [arXiv 2404.11335](https://arxiv.org/html/2404.11335v1)
- **DFL**: the only open DFL tracking-and-event release found is the IDSSE dataset above, where the DFL is named as data owner — [HF pysport/idsse-data](https://huggingface.co/datasets/pysport/idsse-data/blob/main/README.md)

**(b) Football analytics libraries (Python, analysis tooling)**
- **kloppy** (PySport/kloppy): **BSD-3-Clause (verified)**. Loads and standardises tracking and event data from many providers (Metrica, SkillCorner, Sportec/IDSSE, StatsBomb and others), so it is the ingestion layer — [LICENSE](https://github.com/PySport/kloppy/blob/master/LICENSE)
- **floodlight** (floodlight-sports/floodlight): **MIT (verified)** — [LICENSE](https://github.com/floodlight-sports/floodlight/blob/main/LICENSE)
- **socceraction** (ML-KULeuven/socceraction, VAEP, atomic-VAEP, xT): **MIT (verified, LICENSE.rst, © 2019 KU Leuven)**. Its xT grid and VAEP action values can drive CPU decision scoring in C++ (export a 12x8 or 16x12 xT table as a constant array) — [LICENSE.rst](https://github.com/ML-KULeuven/socceraction/blob/master/LICENSE.rst)
- **mplsoccer**: **MIT (verified, © 2025 Anmol Durgapal, Andrew Rowlinson)**. Pitch plots for debugging AI positioning — [LICENSE](https://github.com/andrewRowlinson/mplsoccer/blob/main/LICENSE)
- **databallpy** (Alek050/databallpy): **MIT (verified)** — [LICENSE](https://github.com/Alek050/databallpy/blob/main/LICENSE)
- **unravelsports** (UnravelSports/unravelsports): **MPL-2.0 (verified)**. Weak, file-level copyleft — [LICENSE](https://github.com/UnravelSports/unravelsports/blob/main/LICENSE)
- **LaurieOnTracking** (Friends-of-Tracking-Data-FoTD): **MIT (verified, © 2021)**. Python tutorials on Metrica data, including a Spearman-style pitch-control implementation. The Metrica README calls it the recommended intro code — [LICENSE](https://github.com/Friends-of-Tracking-Data-FoTD/LaurieOnTracking/blob/master/LICENSE); [Metrica README](https://github.com/metrica-sports/sample-data)
- **SoccermaticsForPython** (FoTD): **MIT (verified)** — [LICENSE](https://github.com/Friends-of-Tracking-Data-FoTD/SoccermaticsForPython/blob/master/LICENSE)
- **Friends-of-Tracking Last-Row**: **no LICENSE file found (unverified)**. The Metrica README describes it as 19 Liverpool goals with player and ball tracking, no events — [Metrica README](https://github.com/metrica-sports/sample-data)
- **OpenSTARLab** (open-starlab org; Fujii lab). PreProcessing, Event (event modelling), RLearn and Event_Data_LabelTool are **all Apache-2.0 (verified, each repo's LICENSE)**. They unify event and tracking data into "Unified and Integrated Event Data" and state-action-reward formats for RL — [PreProcessing LICENSE](https://github.com/open-starlab/PreProcessing/blob/main/LICENSE.md); [RLearn LICENSE](https://github.com/open-starlab/RLearn/blob/main/LICENSE); [arXiv 2502.02785](https://arxiv.org/abs/2502.02785v1)

**(c) Football AI and simulation**
- **Google Research Football (gfootball)**: top-level **Apache-2.0 (verified)**. The C++ engine `third_party/gfootball_engine` and its `data/` assets are under the **Unlicense** (from the earlier HARIX/AFC note, which read that LICENSE). The repo was archived on 19 Aug 2026. Its data contains real FC Barcelona and Real Madrid logos and kits, which are a trademark issue — [LICENSE](https://github.com/google-research/football/blob/master/LICENSE); [engine LICENSE](https://github.com/google-research/football/blob/master/third_party/gfootball_engine/LICENSE) (via the repo note `docs/research_notes/أساسات مفتوحة للعبة كورة موبايل/open_source_football_engines.md`)
- **TiZero** (OpenRL-Lab/TiZero, AAMAS 2023 multi-agent GRF agent, curriculum plus self-play): **Apache-2.0 (verified LICENSE)**. The older TARTRL/TiZero repo points to it — [LICENSE](https://github.com/OpenRL-Lab/TiZero/blob/main/LICENSE); [arXiv 2302.07515](https://arxiv.org/abs/2302.07515)
- **HELIOS base** (helios-base/helios-base, RoboCup 2D base team): **MIT (verified)**, but it **requires librcsc** — [LICENSE](https://github.com/helios-base/helios-base/blob/master/LICENSE); [README](https://github.com/helios-base/helios-base)
- **librcsc** (helios-base/librcsc): **LGPL-3.0 (verified, COPYING.LESSER)** — [COPYING.LESSER](https://github.com/helios-base/librcsc/blob/master/COPYING.LESSER)
- **Cyrus2DBase** (Cyrus2D/Cyrus2DBase): **MIT (verified)**. It is derived from HELIOS base and also requires librcsc, per its README — [LICENSE](https://github.com/Cyrus2D/Cyrus2DBase/blob/master/LICENSE); [README](https://github.com/Cyrus2D/Cyrus2DBase)
- **rcssserver** (rcsoccersim/rcssserver, RoboCup 2D simulator): **LGPL-3.0 (verified, COPYING.LESSER)** — [COPYING.LESSER](https://github.com/rcsoccersim/rcssserver/blob/master/COPYING.LESSER)

**(d) Motion and animation**
- **100STYLE** (Ian Mason): **CC BY 4.0 (verified on the Zenodo licence field)**. Over 4 million frames of stylised locomotion mocap: BVH at 1.5 GB, plus 14.8 GB of phase-labelled processed data; 16.2 GB in total. The author asks for credit in commercial work — [Zenodo 8127870](https://zenodo.org/record/8127870); [project page](https://ianxmason.github.io/100style)
- **CMU Graphics Lab Motion Capture**: custom permissive terms. The homepage says "This dataset of motions is free for all uses", "You may include this data in commercially-sold products, but you may not resell this data directly, even in converted form", and asks for an acknowledgment ("The data used in this project was obtained from mocap.cs.cmu.edu"). The FAQ says "The motion capture data may be copied, modified, or redistributed without permission." — [CMU mocap homepage](http://mocap.cs.cmu.edu/); [CMU FAQ](http://mocap.cs.cmu.edu/faqs.php)
- **LAFAN1** (Ubisoft La Forge): **CC BY-NC-ND 4.0 (verified, README)**: "This dataset can be used under the Creative Commons Attribution-NonCommercial-NoDerivatives 4.0 International Public License". It contains 496,672 frames of BVH with no football content (per the earlier HARIX note) — [README](https://github.com/ubisoft/ubisoft-laforge-animation-dataset)
- **orangeduck/Motion-Matching** (Daniel Holden): code is **MIT (verified)**. It contains "basic example implementations of Motion Matching and Learned Motion Matching" in C++ with raylib: the search is in `database.h` and the logic in `controller.cpp`, and the networks (decompressor, stepper, projector) are retrained from `resources/`. The README warns that the animation data comes from LAFAN1 (CC BY-NC-ND), "unlike the code, which is licensed under MIT". `resources/database.bin` is checked into the repo (HTTP 200) — [README](https://github.com/orangeduck/Motion-Matching); [LICENSE](https://github.com/orangeduck/Motion-Matching/blob/main/LICENSE). Ubisoft's own Learned Motion Matching paper code was not found as a release; only Holden's re-implementation exists.
- **ozz-animation** (guillaumeblanc): **MIT (verified, LICENSE.md)**. A C++ runtime for skeletal animation: sampling, blending, IK and compression. It is a natural fit for a C++ engine — [LICENSE.md](https://github.com/guillaumeblanc/ozz-animation/blob/master/LICENSE.md)
- **godot-motion-matching** (GuilhermeGSousa): **MIT text (verified, LICENSE.md © 2024 Guilherme Sousa)** — [LICENSE.md](https://github.com/GuilhermeGSousa/godot-motion-matching/blob/main/LICENSE.md)
- **JLPM22/MotionMatching** (Unity, Jose Luis Ponton): **MIT (verified)** — [LICENSE](https://github.com/JLPM22/MotionMatching/blob/main/LICENSE)

**(e) Pose, tracking and orientation from video (Python analysis)**
- **DWPose** (IDEA-Research): code is **Apache-2.0 (verified)**. It has an ONNX path and an OpenCV-ONNX path that remove the mmcv dependency. Weights (`dw-ll_ucoco_384.onnx`, `yolox_l.onnx`) come from Baidu or Google Drive — [LICENSE](https://github.com/IDEA-Research/DWPose/blob/main/LICENSE); [README](https://github.com/IDEA-Research/DWPose)
- **MMPose / RTMPose** (open-mmlab/mmpose): **Apache-2.0 (verified)** — [LICENSE](https://github.com/open-mmlab/mmpose/blob/main/LICENSE)
- **rtmlib** (Tau-J/rtmlib): **Apache-2.0 (verified)**. Lightweight RTMPose, DWPose and YOLOX inference with onnxruntime, OpenCV, OpenVINO or TensorRT backends, without mmcv. It downloads YOLOX detectors "trained on HumanArt+COCO" and RTMPose "body7" models from download.openmmlab.com — [LICENSE](https://github.com/Tau-J/rtmlib/blob/main/LICENSE); [README](https://github.com/Tau-J/rtmlib)
- **YOLOX** (Megvii): **Apache-2.0 (verified)** — [LICENSE](https://github.com/Megvii-BaseDetection/YOLOX/blob/main/LICENSE)
- **ByteTrack** (ifzhang): **MIT (verified)** — [LICENSE](https://github.com/ifzhang/ByteTrack/blob/main/LICENSE)
- **Roboflow sports** (roboflow/sports): **MIT (verified)**. But `examples/soccer/requirements.txt` lists `ultralytics`, and its README says YOLOv8 "is distributed under the AGPL-3.0 license". The datasets (player, ball and pitch keypoints) are on Roboflow Universe under separate terms that were not checked — [LICENSE](https://github.com/roboflow/sports/blob/main/LICENSE); [soccer example README](https://github.com/roboflow/sports/tree/main/examples/soccer)
- **Ultralytics** (YOLOv8 and later): **AGPL-3.0 (verified)** — [LICENSE](https://github.com/ultralytics/ultralytics/blob/main/LICENSE)
- **sn-gamestate** (SoccerNet game-state reconstruction baseline, TrackLab): **GPL-3.0 (verified)**. It downloads the dataset and model weights automatically on first run — [LICENSE](https://github.com/SoccerNet/sn-gamestate/blob/main/LICENSE); [README](https://github.com/SoccerNet/sn-gamestate)
- **Football body-orientation models**: there are papers but no released code was found. Arbués-Sangüesa et al. use OpenPose with super-resolution and project shoulders and hips to the pitch (26° median error per player). A follow-up uses orientation-bin classification with a cyclic loss and reports a median error under 12° — [arXiv 2003.00943](https://arxiv.org/abs/2003.00943v1); [arXiv 2106.00359](https://arxiv.org/abs/2106.00359); [pass-feasibility paper arXiv 2004.07209](https://arxiv.org/pdf/2004.07209)

**(f) Game-feel and tuning optimisers (Python, offline)**
- **Optuna**: **MIT (verified)** — [LICENSE](https://github.com/optuna/optuna/blob/master/LICENSE)
- **Nevergrad** (Meta): **MIT (verified)** — [LICENSE](https://github.com/facebookresearch/nevergrad/blob/main/LICENSE)
- **pycma** (CMA-ES): **BSD-3-Clause (verified, © 2014 Inria / N. Hansen)** — [LICENSE](https://github.com/CMA-ES/pycma/blob/master/LICENSE)
- **BoTorch** (Meta): **MIT (verified)** — [LICENSE](https://github.com/pytorch/botorch/blob/main/LICENSE)

### Inferences
- **Suggested pipeline:** kloppy, then floodlight or databallpy, ingest SkillCorner and IDSSE. That produces target statistics: speed and acceleration distributions, pass speeds, line heights, pressing distances, run frequencies, and body orientation at reception (from SkillCorner bodypose). Headless gfootball or HARIX matches are then run, and Optuna, CMA-ES or BoTorch tune the engine's AI and physics parameters to match those distributions. Only the tuned numbers ship, never the data, so even CC-BY data needs no in-game attribution (a credits line is still courteous).
- In C++, ozz-animation (MIT) is the runtime. The motion-matching logic can be ported from Holden's MIT `database.h` and `controller.cpp`. The database must be rebuilt from commercially usable mocap (CMU, 100STYLE or own captures). Holden's bundled `database.bin` and any networks trained on it are LAFAN1-derived and must not ship.
- HELIOS-style action-chain ideas (MIT) can be re-implemented. Linking librcsc pulls in LGPL-3.
- TiZero (Apache-2.0) gives a trained-policy recipe for GRF that could serve as a CPU-opponent sparring partner or a benchmark for HARIX's scripted AI.
- **Policy notes:** 100STYLE and IDSSE are CC-BY 4.0, and CMU has custom terms. None of these is on the HARIX ship list (Apache/MIT/PD/CC0). Shipping 100STYLE-derived or CMU-derived animation clips would need a policy decision: CC-BY needs attribution, and CMU forbids reselling the data "even in converted form". Using them only to tune parameters avoids the question.

### Gaps
- Stars, activity and size numbers are missing because the GitHub API was blocked (403) in this session.
- No released code was found for Fernandez and Bornn's pitch-control model or for the FC Barcelona body-orientation models.
- Licences of model **weights** were not checked: RTMPose body7, DWPose UCOCO, YOLOX COCO/HumanArt, and sn-gamestate weights. Training sets such as COCO, AIC and HumanArt carry their own terms. The Apache-2.0 code licence does not automatically cover them.
- StatsBomb 360 match counts and the exact Metrica frame rate were not verified.
- The SoccerNet NDA text, and any licence on SoccerNet annotations, were not visible without signing in.
- Roboflow Universe dataset licences were not checked.

## Which datasets give tracking WITH events and are free for commercial use? Which only for research?

### Takeaway
Two datasets combine tracking and events under commercial-friendly licences:
- **SkillCorner Open Data** (MIT): 10 matches of broadcast tracking with SkillCorner Dynamic Events, plus 2 matches of 3D body pose.
- **IDSSE / Bassek et al. 2025** (CC-BY 4.0): 7 Bundesliga matches of optical tracking with official DFL events.

The rest are limited:
- **StatsBomb**: events and 360 freeze frames only, and the agreement explicitly bans commercial exploitation.
- **Metrica**: tracking and events, but no licence file.
- **PFF WC2022**: tracking and events for all 64 matches, but no published licence.
- **SoccerNet**: NDA-gated video.

### Cited Findings
- SkillCorner: tracking plus Dynamic Events for 10 matches, repo LICENSE is MIT, and the bodypose HF dataset is tagged MIT — [SkillCorner LICENSE](https://github.com/SkillCorner/opendata/blob/master/LICENSE); [README](https://github.com/SkillCorner/opendata); [HF bodypose](https://huggingface.co/datasets/SkillCorner/opendata-bodypose)
- IDSSE: 7 matches, 25 fps TRACAB tracking plus synchronized DFL events, CC-BY 4.0, DFL named as data owner — [HF pysport/idsse-data](https://huggingface.co/datasets/pysport/idsse-data/blob/main/README.md); [PMC](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC11787359/)
- StatsBomb: "may not ... commercially exploit the data or any analysis derived from the use of the Service" and may not "distribute, reproduce, sell or in any way provide the data to any external or third party" — [StatsBomb LICENSE.pdf](https://github.com/statsbomb/open-data/blob/master/LICENSE.pdf)
- Metrica: "Tracking and event data are synchronized". There is no licence file, only "be responsible" and "acknowledge the source" — [Metrica README](https://github.com/metrica-sports/sample-data)
- PFF WC2022: tracking and events for 64 games with no licence on the release page. PFF's general ToU says "personal, non-commercial use" — [PFF blog](https://www.blog.fc.pff.com/blog/pff-fc-release-2022-world-cup-data); [PFF Terms](https://pff.com/terms)
- SoccerNet: gated video needs NDA acceptance. Derived datasets SoccerChat and SoccerNet-Echoes bar commercial video use or need written permission (per the earlier HARIX note) — [SoccerNet data](https://www.soccer-net.org/data); [SoccerChat HF](https://huggingface.co/datasets/SimulaMet/SoccerChat); [SoccerNet-Echoes](https://datasets.simula.no/soccernet-echoes/)

### Inferences
| Dataset | Tracking | Events | Licence | Commercial game use |
|---|---|---|---|---|
| SkillCorner opendata (+bodypose) | Broadcast, 10 fps (pose 25 fps) | SkillCorner Dynamic Events | MIT | **Yes** (credit requested) |
| IDSSE (Bassek 2025, DFL) | Optical, 25 fps | Official DFL | CC-BY 4.0 | **Yes, with attribution**; fine for tuning |
| StatsBomb open data / 360 | Freeze frames only | Yes | Custom, non-commercial, no redistribution | **ANALYSIS-ONLY, and even that is risky**: "analysis derived" may not be commercially exploited, so do not tune shipped parameters from it |
| Metrica sample | Yes | Yes (synced) | None found, so all rights reserved by default | **ANALYSIS-ONLY / research**; ask Metrica before commercial use |
| PFF FC WC2022 | Broadcast | Yes + grades | No dataset licence; ToU non-commercial | **ANALYSIS-ONLY / research** |
| SoccerNet (GSR, tracking) | Clip-level | Action spotting | NDA-gated video; devkit MIT | **ANALYSIS-ONLY / research** |

- SkillCorner's MIT licence is a software licence applied to data. It grants commercial use clearly, but SkillCorner may still assert database rights. Third-party rights in A-League player identities are not addressed. This is an inference and not legal advice.
- For HARIX, the safest calibration set is SkillCorner (MIT) plus IDSSE (CC-BY, credited in docs). Both have kloppy loaders.

### Gaps
- No terms were found from the DFL itself beyond the CC-BY release.
- Whether StatsBomb's clause 1.2.2 would reach "game parameters tuned from public StatsBomb aggregates" was not tested. Treat it conservatively.
- The PFF download form's click-through terms could not be seen.

## Which items carry copyleft (GPL/LGPL/AGPL) or non-commercial terms that must stay out of a shipped game?

### Takeaway
The items that must not ship are:
- librcsc and rcssserver (LGPL-3)
- sn-gamestate (GPL-3)
- Ultralytics YOLO (AGPL-3), which also affects the Roboflow sports soccer example
- unravelsports (MPL-2.0, weak copyleft)
- LAFAN1 and anything derived from it, including Holden's bundled `database.bin` (CC BY-NC-ND)
- StatsBomb, PFF, Metrica and SoccerNet data

All of these are acceptable in offline analysis tools that are never distributed, except StatsBomb data, whose agreement limits even derived analysis.

### Cited Findings
- librcsc is LGPL-3.0. Both HELIOS base and Cyrus2DBase (both MIT) depend on it — [librcsc COPYING.LESSER](https://github.com/helios-base/librcsc/blob/master/COPYING.LESSER); [helios-base README](https://github.com/helios-base/helios-base); [Cyrus2DBase README](https://github.com/Cyrus2D/Cyrus2DBase)
- rcssserver is LGPL-3.0 — [COPYING.LESSER](https://github.com/rcsoccersim/rcssserver/blob/master/COPYING.LESSER)
- sn-gamestate is GPL-3.0 — [LICENSE](https://github.com/SoccerNet/sn-gamestate/blob/main/LICENSE)
- Ultralytics is AGPL-3.0. Roboflow's soccer example depends on it and says so — [Ultralytics LICENSE](https://github.com/ultralytics/ultralytics/blob/main/LICENSE); [roboflow/sports soccer README](https://github.com/roboflow/sports/tree/main/examples/soccer)
- unravelsports is MPL-2.0 — [LICENSE](https://github.com/UnravelSports/unravelsports/blob/main/LICENSE)
- LAFAN1 is CC BY-NC-ND 4.0, and Holden's MIT repo bundles a LAFAN1-derived database — [LAFAN1 README](https://github.com/ubisoft/ubisoft-laforge-animation-dataset); [Motion-Matching README](https://github.com/orangeduck/Motion-Matching)
- AMASS bans commercial use and training networks for commercial use (per the earlier HARIX note) — [AMASS license](https://amass.is.tue.mpg.de/license.html)
- StatsBomb bans commercial exploitation of the data and of analysis derived from it — [LICENSE.pdf](https://github.com/statsbomb/open-data/blob/master/LICENSE.pdf)

### Inferences
- **Safe to ship (MIT, BSD, Apache):** ozz-animation, Holden's motion-matching *code*, the gfootball wrapper and TiZero (Apache), the gfootball engine (Unlicense), and HELIOS-base *source ideas*. Any C++ port of xT or VAEP logic from socceraction (MIT) is also safe.
- **Analysis-only (never in the shipped binary):** rcssserver and librcsc (LGPL), sn-gamestate (GPL), Ultralytics (AGPL), unravelsports (MPL), and the SoccerNet, PFF and Metrica data. For pure internal use, GPL and LGPL obligations only start on distribution. AGPL also starts when users interact with the software over a network, so do not expose an Ultralytics-based service to the public.
- **Shippable detection stack:** use YOLOX + ByteTrack + rtmlib/RTMPose (Apache/MIT code) instead of Ultralytics. The weights' licences still need checking.
- **Avoid entirely for anything that informs the shipped game:** StatsBomb (its derived-analysis clause), LAFAN1-derived animation, and AMASS.
- **Policy decision needed, not copyleft:** CC-BY items (100STYLE, IDSSE) and CMU's custom terms are commercially usable but are outside the HARIX "Apache/MIT/PD/CC0" ship list.

### Gaps
- Weight and model licences for DWPose, RTMPose, YOLOX COCO and SigLIP were not verified.
- It was not checked whether librcsc could be dynamically linked in a way that meets LGPL-3 on mobile platforms. It is easier to re-implement.
