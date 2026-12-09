# Measuring and automatically tuning football game feel and AI (for HARIX + SCOUT)

Scope: (a) measuring game feel, (b) automatic tuning of AI/physics parameters against real statistics, (c) learning football AI from data and how well it runs on a phone, (d) human playtesting for feel. Context: HARIX runs on the GameplayFootball C++ engine, simulates full matches headless on Linux in a few minutes each, and dumps 25 Hz tracking with facing and last-touch. SCOUT already compares that output with Metrica tracking and fits a conditional-logit pass-choice model.

Research budget note: about 20 tool calls. The GitHub API was blocked in this session, so licences were checked through PyPI package metadata (pypi.org/pypi/<pkg>/json) and one GitHub page fetch. Several primary PDFs (TiZero arXiv PDF over 10 MB, Le et al. 2017 Sloan PDF behind a signed redirect) could not be read in full, so some numbers come from ar5iv HTML renderings.

---

## Q1. Which approach has actually made simulated agents statistically match real players, and what errors were reported?

### Takeaway
No published football system reports a tight, multi-statistic match between a full-match simulator and real tracking data. The best evidence is narrow: imitation learning from tracking data reproduces short defensive trajectories with errors reported in metres (Le et al. 2017; numbers appear only in figures), and RL with demonstration supervision cuts trajectory distance to real data by about 15–60% in small 2v2 scenarios (Fujii et al. 2023). Outside football, the standard and proven recipe is black-box calibration of a hand-written simulator's parameters against summary statistics, used for crowd simulation (Wolinski et al. 2014) and traffic simulation (SUMO calibration work). That recipe is the one that fits HARIX + SCOUT directly.

### Cited Findings

**Football, data-driven agents**
- Le, Carr, Yue, Lucey, "Data-Driven Ghosting using Deep Imitation Learning" (MIT Sloan SSAC 2017) learned a "league-average" defender model from a season of professional soccer tracking data. The motivation is that plain deep learning drifts on continuous games ("as time progressed, the predictions tend to veer from ground truth"), so they used imitation-learning roll-out training — [Disney Research page](https://studios.disneyresearch.com/2017/03/03/data-driven-ghosting-using-deep-imitation-learning/); [Stats Perform summary](https://www.statsperform.com/resource/data-driven-ghosting-using-deep-imitation-learning/)
- The only number on the ghosting abstract page is an example chance: xG 69.1% with the real Swansea defence vs 71.8% with "league-average" ghosts. No trajectory error is given there — [Disney Research page](https://studios.disneyresearch.com/2017/03/03/data-driven-ghosting-using-deep-imitation-learning/)
- The companion ICML 2017 paper "Coordinated Multi-Agent Imitation Learning" (Le, Yue, Carr, Lucey) used 45 games from a European league at 10 Hz (about 1.3M frames, 7,500 defensive sequences of 10 defenders, mean length 176 steps), with one LSTM per role (2×512 hidden units). The roll-out horizon was grown from 1 to 10 steps during training — [ar5iv 1703.03121](https://ar5iv.labs.arxiv.org/html/1703.03121)
- The imitation loss is the mean distance in metres between roll-outs and ground truth. Learning latent roles "substantially" improved it over unstructured baselines, decentralized and centralized policies were about equal, and error grows sub-linearly with horizon. Exact values are only in Figure 5 and the appendix, not in the text — [ar5iv 1703.03121](https://ar5iv.labs.arxiv.org/html/1703.03121); [ICML poster](https://icml.cc/virtual/2017/poster/621)
- Fujii et al., "Adaptive action supervision in RL from real-world multi-agent demonstrations" (arXiv 2305.13030, v4 Dec 2023), used 54 games of the 2019 J1 League (tracking at 25 Hz, events at 30 Hz) and extracted 198 last-pass-and-goal sequences and 1,385 last-pass sequences. Agents were trained with DQN plus a DTW-matched supervised action loss — [arXiv 2305.13030](https://arxiv.org/abs/2305.13030)
- Fujii et al. 2v2 results (Table 2): their DQAS/DQAAS methods reached reward 8.00 and a DTW distance of 2.25 to real trajectories. Plain DQN reached a DTW distance of 2.69–3.15, and DQfD/DQfAD reached 4.58–5.29 with reward 0. The authors also say the learned agents passed and shot "without moving toward the goal", so reproduction was still only partial — [arXiv 2305.13030](https://arxiv.org/abs/2305.13030)
- Fujii et al. built their own Python "NFootball" environment instead of using GFootball because "the transition algorithms are difficult to customize and some commands (e.g., pass) did not work well within our intended timings". GFootball runs on the same GameplayFootball engine as HARIX — [arXiv 2305.13030](https://arxiv.org/abs/2305.13030)
- Scott, Fujii, Onishi, "How does AI play football? An analysis of RL and real-world football strategies" (arXiv 2111.12340) compared GRF RL agents with real footballers. They found that some aspects of the agents' style become more similar to real players as the agents become more competitive — [arXiv 2111.12340](https://arxiv.org/pdf/2111.12340)
- Agents trained in GRF have been observed to crowd around the ball and shoot too early. A GRF multi-agent survey lists "learning from real-world football data to make our agent akin to human" as a future direction — [search summary of arXiv 2309.12951 and related work](https://arxiv.org/pdf/2309.12951)
- A 2025 paper uses GRF to generate simulated player and ball tracking and shows that tracking-based analytics models can be developed on that simulated data — [arXiv 2503.19809](https://arxiv.org/pdf/2503.19809)
- TiZero gives behaviour statistics but compares them with the built-in AI, not with real football. Per match: passes 19.2 (SD 3.44) vs 11.5 for built-in Hard, pass success 0.73 vs 0.66, assists 1.30 vs 0.20, goals 3.42 vs 0.52 — [ar5iv 2302.07515](https://ar5iv.labs.arxiv.org/html/2302.07515)
- EA's GDC 2026 session on EA SPORTS FC 26 goalkeepers described a "designer-centered" RL pipeline that made keeper behaviour more human-like and cut training time compared with traditional methods, with designer feedback built into iterative loops. No error metrics were found — [EA GDC 2026](https://www.ea.com/news/ea-gdc-2026)

**Calibration of hand-written simulators (closest analogue to HARIX)**
- Wolinski et al., "Parameter Estimation and Comparative Evaluation of Crowd Simulations" (Computer Graphics Forum 2014), framed fitting any parameterised crowd model to recorded trajectories as an optimisation problem. They compared greedy random perturbation, simulated annealing and CMA-ES over several error metrics, including a per-timestep metric that re-initialises agents to the real data at each step — [paper PDF](https://gamma.cs.unc.edu/CParameter/eg2014-main.pdf); [appendix](https://gamma.cs.unc.edu/CParameter/eg2014-appendix.pdf)
- A Kinect-based crowd study warns that estimating parameters directly from trajectory accelerations can be biased towards zero (errors-in-variables, citing Rudloff et al. 2011). It instead simulates one pedestrian at a time while the others follow their recorded paths — [arXiv 1210.2838](https://arxiv.org/pdf/1210.2838)
- SUMO traffic calibration: Mahajan et al. (TUM 2023) used Bayesian optimisation plus bagging and SPSA-style variance reduction against real Munich data (code: "actrys"). Stang & Bogenberger (SUMO 2024) used ILP followed by an evolutionary algorithm against GPS speed and count data. MG-TuRBO (arXiv 2604.08569, 2026) reports that standard BO becomes less effective as dimension grows on SUMO calibration and proposes trust-region variants — [Mahajan 2023](https://mediatum.ub.tum.de/doc/1701188/document.pdf); [SUMO 2024](https://sumo.dlr.de/pdf/2024/1-3.pdf); [arXiv 2604.08569](https://arxiv.org/pdf/2604.08569)

### Inferences
- For HARIX, the realistic route is calibration rather than learning: keep the C++ AI and physics, expose 10–30 parameters, and minimise a SCOUT-computed distance to Metrica statistics with CMA-ES or BO. This is the crowd/traffic recipe, and it needs no neural network on the phone.
- Wolinski's per-timestep re-initialisation and the "one agent simulated, others replayed" trick map directly onto Metrica. Start HARIX from real Metrica frames, let one player (or one team) be controlled by the engine AI while the rest replay real data, then score short horizons of 1–5 s. This gives a ghosting-style loss in metres that can be compared with Le et al., and it is much less noisy and much cheaper than full matches. It needs a "set state from tracking" entry point in the headless engine.
- Fujii's complaint about pass timing in GFootball is a warning that action latency and animation commitment in the GameplayFootball engine can stop agents from reproducing real timing. This is a feel problem too, and it is worth measuring (see Q4a).

### Gaps
- Exact metre errors from Le et al. 2017 (Sloan and ICML) could not be extracted: they are only in figures, and the Sloan PDF was behind a signed redirect.
- No source was found that reports a game-engine football AI (FIFA/PES/GRF built-in) calibrated against real tracking with stated error on statistics such as pass-length distributions, team compactness or speeds.
- Wolinski's actual calibration error magnitudes were not extracted.
- The DTW distances in Fujii et al. are in normalised GFootball pitch units summed over aligned steps, not metres. The exact unit conversion was not checked.

---

## Q2. Which open-source tools are usable commercially (MIT/Apache/BSD)?

### Takeaway
Every major optimiser and SBI library needed for this pipeline uses a permissive licence: Optuna (MIT), optuna-dashboard (MIT), cmaes (MIT), pycma (BSD-3), BoTorch/Ax (MIT), Nevergrad (MIT), SMAC3 (BSD-3), HEBO (MIT), scikit-optimize (BSD-3), sbi (Apache-2.0) and pyABC (BSD-3). On the football-AI side, gfootball (Apache-2.0), TiZero (Apache-2.0), imitation (MIT) and PyTorch Geometric (MIT) are also permissive.

### Cited Findings
Licences below were read from PyPI metadata on 2026-12-09 (latest version in brackets):
- **optuna** [5.1.0] — MIT. Includes a CMA-ES sampler and TPE/GP samplers — [PyPI](https://pypi.org/project/optuna/)
- **optuna-dashboard** [0.21.0] — MIT. Web dashboard for studies, usable as a tuning-telemetry board — [PyPI](https://pypi.org/project/optuna-dashboard/)
- **cmaes** (CyberAgent) [0.13.1] — MIT. Described in "cmaes: A Simple yet Practical Python Library for CMA-ES" — [PyPI](https://pypi.org/project/cmaes/); [arXiv 2402.01373](https://arxiv.org/html/2402.01373v1)
- **cma** (pycma, Hansen) [4.6.0] — BSD-3-Clause. Supports uncertainty handling through a `Noise` option; the authors warn not to rely on it "without a rough understanding of what it does" — [PyPI](https://pypi.org/project/cma/); [CMA-ES source page](https://cma-es.github.io/cmaes_sourcecode_page.html)
- **botorch** [0.18.1] — MIT; **ax-platform** [1.3.1] — MIT — [PyPI botorch](https://pypi.org/project/botorch/); [PyPI ax-platform](https://pypi.org/project/ax-platform/)
- **nevergrad** (Meta) [1.0.12] — MIT — [PyPI](https://pypi.org/project/nevergrad/)
- **smac** (SMAC3) [2.4.1] — BSD-3-Clause — [PyPI](https://pypi.org/project/smac/)
- **hebo** (Huawei) [0.3.6] — MIT — [PyPI](https://pypi.org/project/hebo/)
- **scikit-optimize** [0.10.2] — BSD-3-Clause — [PyPI](https://pypi.org/project/scikit-optimize/)
- **sbi** (simulation-based inference, NPE/NLE/NRE) [0.28.0] — Apache-2.0 — [PyPI](https://pypi.org/project/sbi/)
- **pyabc** (ABC-SMC) [0.13.1] — BSD-3-Clause — [PyPI](https://pypi.org/project/pyabc/)
- **gfootball** (Google Research Football) [2.10.2] — Apache-2.0 — [PyPI](https://pypi.org/project/gfootball/)
- **TiZero** (github.com/openrl-lab/tizero) — Apache-2.0. Ships the final submission model under `submission/tizero`; the weight file size was not listed — [GitHub](https://github.com/openrl-lab/tizero)
- **imitation** (HumanCompatibleAI; BC, DAgger, GAIL, AIRL) [1.0.1] — MIT — [PyPI](https://pypi.org/project/imitation/)
- **torch-geometric** (GNNs) [2.8.1] — MIT — [PyPI](https://pypi.org/project/torch-geometric/)
- **Latency hardware:** OpenLDAT is an open-source display/input latency measurement system that runs automatically or interactively on any game — [OpenLDAT paper, J. Soc. Info. Display 2022](https://air.unimi.it/retrieve/e489ef62-c97e-4305-8947-f91b727779b8/J%20Soc%20Info%20Display%20-%202022%20-%20Dossena%20-%20OpenLDAT%20A%20system%20for%20the%20measurement%20of%20display%20latency%20metrics.pdf)

### Inferences
- Recommended stack: Optuna as the orchestration layer (study storage, pruning, dashboard), with `CmaEsSampler` (backed by the MIT `cmaes` library) for continuous parameters and `TPESampler`/GP for mixed or categorical ones. Use `sbi` or `pyabc` later if you want posterior uncertainty over parameters instead of a single best point. All of these are MIT, BSD or Apache, so they can ship in commercial tooling. None of them needs to ship inside the game, because they are server-side tools.
- Because GRF uses the same GameplayFootball engine and Apache-2.0, its scenario-file format and "academy" idea can be borrowed into HARIX directly.

### Gaps
- OpenLDAT's licence was not verified because the GitHub API was blocked.
- The maintenance status of scikit-optimize was not verified. It is believed to receive little maintenance; prefer Optuna or BoTorch.
- The ghosting code by Le et al. does not appear to have an official open-source release; none was found.

---

## Q3. What compute does CMA-ES / BO need for about 10–30 parameters with noisy objectives?

### Takeaway
Rough guidance from the literature: GP-based BO wins at small budgets (tens to a couple of hundred evaluations) in about 20 dimensions or fewer. CMA-ES wins once the budget reaches a few hundred evaluations or more, especially with parallel workers, and its overhead is far lower. Default CMA-ES population is λ = 4 + ⌊3 ln n⌋: 10 at n = 10, 12 at n = 20, 14 at n = 30. With noise, each "evaluation" must be an average over several matches or short scenarios. Plan for about 300–1,500 objective evaluations, which at 4–16 matches each comes to several thousand matches. That is only feasible headless on a multi-core server if per-match time stays at a few minutes, or if full matches are replaced with short Metrica-seeded scenarios.

### Cited Findings
- Loshchilov & Hutter, "CMA-ES for Hyperparameter Optimization of Deep Neural Networks" (arXiv 1604.07269), compared CMA-ES with Spearmint, SMAC and TPE. CMA-ES was competitive, especially with parallel evaluations. TPE with Gaussian priors was only overtaken by CMA-ES after about 200 evaluations. GP-BO overhead grew so much that 500 BO evaluations took longer in wall-clock time than 1,000 CMA-ES evaluations. The authors note the benchmark was probably too noisy and high-dimensional for Spearmint — [arXiv 1604.07269](https://arxiv.org/pdf/1604.07269)
- Martin & Collins (arXiv 2601.09594, 2026) cite the common view that BO has the advantage at about 20 dimensions or fewer. Their AS-CMA variant converged more efficiently and reliably than BO on complex noisy robot landscapes, but was less efficient on simpler ones — [arXiv 2601.09594](https://arxiv.org/html/2601.09594)
- A BBOB study at 10 and 60 dimensions found vanilla BO beat CMA-ES for small budgets, with results depending on the landscape and budget phase — [HAL hal-04184969](https://hal.sorbonne-universite.fr/hal-04184969v1/document)
- Student COCO studies with and without noise: BO was more sample-efficient at small budgets but less reliable and more computationally heavy, while CMA-ES did better with more evaluations — [VU paper 1](https://vu-business-analytics.github.io/internship-office/papers/paper-crebolder.pdf); [VU paper 2](https://vu-business-analytics.github.io/internship-office/papers/paper-zwienen.pdf)
- Noisy multi-objective case: Bayesian methods (qNEHVI) clearly beat a multi-objective CMA-ES under Gaussian noise — [arXiv 2105.08195](https://arxiv.org/pdf/2105.08195)
- The default CMA-ES population size is `popsize = 4 + floor(3*log(n))`. That package says the standard settings may work for noisy objectives and offers a noise-handling option with σ scaled by α_σ = 1 + 2/(n+10) — [CMAEvolutionStrategy.jl docs](https://docs.juliahub.com/General/CMAEvolutionStrategy/stable/autodocs); [Hansen CMA-ES tutorial](https://ar5iv.arxiv.org/html/1604.00772)
- CMA-ES with learning-rate adaptation targets multimodal and noisy problems while keeping the default population size — [arXiv 2304.03473](https://arxiv.org/pdf/2304.03473)
- In noise-handling schemes, the factor for increasing the sample (re-evaluation) size is usually a parameter tuned by hand — [Leiden thesis](https://scholarlypublications.universiteitleiden.nl/access/item%3A2956086/download)
- Scale reference from RL rather than calibration: TiZero trained for about 45 days on 800 CPUs and 2 A100 GPUs (the intro says "about 40 days"). GRF academy "empty goal" scenarios were solved by PPO and IMPALA in about 1M steps, other academy tasks took 5M–50M steps, and Corner was the hardest — [ar5iv 2302.07515](https://ar5iv.labs.arxiv.org/html/2302.07515); [arXiv 1907.11180](https://arxiv.org/pdf/1907.11180)

**Choosing a loss over many statistics and avoiding overfitting**
- In ABC for agent-based models, the standard distance is Euclidean between summary statistics weighted by the inverse of their variance or covariance. Success "hinges on the engineering of summary statistics that are close to sufficient" — [JASSS 23(1)7](https://www.jasss.org/23/1/7.html); [arXiv 1807.01579 "Indirect inference through prediction"](https://ar5iv.labs.arxiv.org/html/1807.01579)
- Squeezing ABM output into a few statistics can make parameters non-identifiable, and a cited study found about half of tested ABMs had at least one unidentifiable parameter — [search summary of ABM calibration literature, arXiv 2501.00616](https://arxiv.org/pdf/2501.00616)
- An alternative is regression or "indirect inference through prediction": run the model many times at random parameters, regress parameters on simulated statistics, then plug in the real statistics. This amortises the cost and gives a fit you can check — [arXiv 1807.01579](https://ar5iv.labs.arxiv.org/html/1807.01579)
- HPC ABC-SMC has been used to calibrate a large global-trade ABM — [White Rose eprint](https://eprints.whiterose.ac.uk/id/eprint/243473/1/5.pdf)
- Black-box Bayesian inference (neural SBI) for economic ABMs — [arXiv 2202.00625](https://arxiv.org/pdf/2202.00625)

### Inferences
- **Back-of-envelope compute (inference, not from a source).** Take n = 20 parameters with CMA-ES λ = 12. If each candidate is scored on K = 8 matches (to roughly halve the noise SD from per-match variation, since SE ∝ 1/√K), one generation is 96 matches. About 30–60 generations means 3,000–6,000 matches. At 3 min per match on 32 parallel cores, that is about 5–10 hours. BO with about 150–250 evaluations × 8 matches comes to 1,200–2,000 matches, about 2–3 hours on 32 cores, but GP overhead and poor parallelism grow with batch size.
- **Reduce noise and cost before buying compute.** (1) Use common random numbers: the same seeds for all candidates in a generation. (2) Score short Metrica-seeded scenarios (5–15 s roll-outs from real states) instead of whole matches, which gives hundreds of samples per minute of compute. (3) Use Optuna's pruners or successive halving to drop bad candidates after 2 matches.
- **Loss over many statistics.** Standardise each SCOUT statistic by its real-data between-match SD (or by the bootstrap SD of the simulated statistic), then use a weighted sum of squared z-scores. For distributions such as pass lengths, speeds, inter-player distances and turn rates, use distribution distances (Wasserstein-1 or KS) rather than means. Report each component separately in the dashboard so the weighting does not hide a single bad statistic. Include SCOUT's conditional-logit pass-choice model as a statistic: fit it to simulated passes and penalise the distance between simulated and real coefficient vectors (Mahalanobis using the real fit's covariance). This is indirect inference.
- **Avoiding overfitting.** Hold out Metrica matches: fit on some, report on the others. Keep a set of "untargeted" statistics that are never in the loss (for example possession sequence lengths and shots per match) and check that they also improve. Prefer fewer parameters (do a sensitivity screen first, such as one-at-a-time or Morris/Sobol over 50–100 runs, and freeze the insensitive ones). Re-evaluate the best candidate with a fresh seed set, because CMA-ES and BO "winners" are biased upward under noise. Note that Metrica's public sample is only a few matches, so the risk of overfitting to them is high.

### Gaps
- No source gives an authoritative evaluation budget for "noisy, 10–30-dim" problems. The figures above are extrapolations from benchmarks and default settings.
- Hansen's tutorial text on noise and budgets was not fetched. The 4 + 3 ln n default is cited from the Julia package docs, which follow the tutorial.
- Per-match variance of HARIX statistics is unknown. Measure it first (for example 30 matches at fixed parameters) because it sets K.

---

## Q4. Supporting areas: (a) measuring game feel, (c) phone practicality of learned models, (d) human playtesting

### Takeaway
Feel can be measured with (1) end-to-end latency, using a high-speed camera, an LED-instrumented input or an LDAT-style photodiode, and (2) engine-side kinematic metrics such as time-to-turn and time-to-max-speed, compared with the same metrics computed from Metrica. Swink's framework (input → response → context → polish) is the standard vocabulary but gives no numeric thresholds. Learned football policies such as TiZero (MLP encoders + 256-unit LSTM) are small enough for phone inference, but they are trained for GRF's 19-action interface and were not trained to look realistic. Data-driven imitation (Le et al., Fujii) is more realism-oriented but covers only short scenarios. No good source was found on blind A/B feel-testing protocols in sports games.

### Cited Findings

**(a) Latency and feel measurement**
- The basic method is to film the input device and screen with a high-speed camera and count frames between the input and the first on-screen change ("button-to-pixel"). A 240 fps phone camera gives only about 4 ms resolution, which the authors judge too coarse for reliable latency measurement. Analysis is manual, and about 100 usable measurements take "a couple of hours" — [Regensburg YALMD paper](https://epub.uni-regensburg.de/45570/1/yet-another-latency-measuring-device.pdf); [TechPowerUp LDAT v2 review](https://techpowerup.com/review/nvidia-reflex-review-test-ldat-v2/4.html)
- NVIDIA LDAT puts a photosensor on the screen and uses a mouse that also reports the mechanical click directly. With Auto Fire it collects the same data in under a minute — [Igor's Lab LDAT](https://www.igorslab.de/en/nvidia-ldat-latency-display-analysis-tool-presented-and-tested/); [TechPowerUp](https://techpowerup.com/review/nvidia-reflex-review-test-ldat-v2/4.html)
- An optocoupler plus photoresistor device validated against a 240 fps camera had a maximum error under 2.64 ms. Its limitation is that input devices must be opened and modified — [Regensburg project page](https://hci.uni-regensburg.de/projects/end-to-end-latency)
- EA holds patents on systems for testing command-execution latency inside a video game (automated input plus detection of the resulting game state) — [US 11020658](https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/11020658); [US 11517816](https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/11517816)
- Swink defines game feel as "real-time control of virtual objects in a simulated space, with interactions emphasized by polish" and breaks it into input, response, context and polish. The secondary sources found give no numeric responsiveness thresholds — [Game Developer excerpt](https://GamaSutra.com/design/game-feel-the-secret-ingredient); [Game Feel ch.1 PDF](https://puccjogos.github.io/balanceamento-2017-1s/materiais/GameFeel_Chap1.pdf); [Wikipedia](https://www.wikipedia.org/wiki/Game_feel)

**(c) Learned football AI and phone practicality**
- TiZero (AAMAS 2023) uses six MLP encoders (two fully connected layers each), an LSTM with 256 hidden units and a softmax over 19 actions. The observation is extended from 115 to 268 dimensions. TrueSkill ratings: TiZero 45.2, TiKick 37.2, JiDi_3rd 35.0, WeKick 30.9, rule-based agents 28.2/27.1, built-in Hard 24.9. TiZero had an 85.0% win rate in the evaluation pool and a 95.8% win rate on the public leaderboard (score 9.7). The parameter count is not stated — [ar5iv 2302.07515](https://ar5iv.labs.arxiv.org/html/2302.07515)
- WeKick won the 2020 Kaggle GRF competition, where each competitor controlled one player at a time. It combined imitation learning (GAIL-initialised opponent pool), a multi-head value trick and distributed league self-play. TiKick then used WeKick as a demonstrator to bootstrap full multi-agent play — [TiKick arXiv 2110.04507](https://arxiv.org/pdf/2110.04507); [self-play survey arXiv 2408.01072](https://arxiv.org/pdf/2408.01072)
- GRF academy scenarios work as RL "unit tests": empty-goal tasks are solved in about 1M steps, others take 5M–50M steps, and Corner is hardest — [arXiv 1907.11180](https://arxiv.org/pdf/1907.11180)
- Graph models for football trajectories: Dick, Tavakol & Brefeld (2021) used a graph recurrent network with players and ball as nodes in a fully connected graph, trained on 54 Bundesliga matches at 25 fps. Victor, Nibali & He (2021) proposed GraN-MA (graph networks plus multi-head attention). ADE values in metres were not extracted — [Leuphana thesis/paper](https://pubdata.leuphana.de/bitstream/20.500.14123/1581/1/Dick_Rating_Player_Actions_in_Soccer.pdf); [arXiv 2106.00173](https://ar5iv.labs.arxiv.org/html/2106.00173); [Machine Learning journal 2024](https://link.springer.com/10.1007/s10994-024-06648-2)
- Coordinated MAIL uses one 2-layer, 512-unit LSTM per defensive role (10 roles) at 10 Hz — [ar5iv 1703.03121](https://ar5iv.labs.arxiv.org/html/1703.03121)

**(d) Human-in-the-loop**
- TiZero rates agents with TrueSkill from many matches over a fixed pool — [ar5iv 2302.07515](https://ar5iv.labs.arxiv.org/html/2302.07515)
- EA's FC 26 goalkeeper RL work put designer feedback into iterative training loops — [EA GDC 2026](https://www.ea.com/news/ea-gdc-2026)

### Inferences
- **Phone cost (estimate, not sourced).** A TiZero-sized network (six small MLPs plus an LSTM with 256 units and about 268 inputs) is on the order of 0.5–1.5M parameters, a few MB in fp32 and under 1 MB in int8, with about 1–3 MFLOPs per agent-step. Ten outfield agents at 10 Hz is far below what phone CPUs handle. The coordinated-MAIL model (2×512 LSTM per role) is about 3M parameters per role, roughly 30M for 10 roles, which is still feasible but heavier. A GNN over 23 nodes with a few message-passing layers is similar in cost. The bigger obstacles are not FLOPs. They are (1) the mismatch in action interface between policy outputs and HARIX's animation and action system (see Fujii's pass-timing issue), and (2) RL policies optimise winning and exploit the engine, which is not realism (TiZero passes about 19 times per match, while real teams make hundreds).
- **Practical plan for HARIX.** (1) Calibrate the existing rule-based AI with CMA-ES against SCOUT statistics first. (2) Use learned models offline as references: train a small BC/ghosting model on Metrica to give target positions for off-ball players, and use its predictions as an extra loss term or as a lookup heuristic. (3) Ship a learned on-device policy only for one narrow sub-behaviour (for example defensive positioning targets) where output is a position the existing locomotion layer follows, which avoids action-interface mismatch.
- **Engine-side feel metrics, measurable headlessly with automated input injection (no camera needed).** Script stick inputs into the headless engine (for example a 90° and 180° stick flip at full speed, standing to full stick, or tap pass at t0) and log per-tick: (i) input-to-first-velocity-change latency in ticks, (ii) time to reach 90% of top speed, (iii) time and distance to complete a 90°/180° turn, (iv) input-to-ball-contact time for pass and shot. Compute the same kinematics (acceleration-to-top-speed, turn radius vs speed, deceleration) from Metrica tracking (SCOUT already has `movement_vs_real.py`) and add them to the calibration loss. On the phone, measure only the residual render and touch latency with a 240 fps camera (about 4 ms resolution is acceptable for 30–60 fps frame-level questions) or with on-device timestamps from touch event to frame present.
- **Playtesting protocol (inferred from standard psychophysics and rating practice, not from a found sports-game source).** Use blind paired comparisons. Give testers two builds labelled A and B in random order, play the same 2-minute scenario, and ask "which felt more responsive / more like real football?" (two-alternative forced choice). Aggregate with Bradley-Terry or TrueSkill across many parameter variants, the same way TiZero rates agents. Fix the scenario, controls and device. Use about 10+ testers × several pairs for a usable signal. Feed the human preference as a final filter on the top 3–5 CMA-ES candidates rather than inside the optimisation loop (a preference-based BO variant is possible but adds complexity).

### Gaps
- No primary source was found for telemetry dashboards used in commercial football games (EA/Konami) beyond general EA analytics pages ([EA data analytics](https://www.ea.com/en-us/news/data-analytics-at-ea)). No GDC talk on FC/PES gameplay telemetry or tuning was found.
- No published numbers were found for real-footballer time-to-turn or time-to-max-speed in this search. These should be computed directly from Metrica.
- No sports-game-specific source was found on blind A/B or paired-comparison feel tests. The protocol above is inferred.
- TiZero's parameter count and weight-file size were not confirmed. The phone-cost figures are estimates from the stated architecture.
- ADE/FDE in metres for GNN football trajectory models were not extracted.
