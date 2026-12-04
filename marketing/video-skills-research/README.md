# بحث كامل: كل مهارات الفيديو اللي بتشتغل مع Claude

**1,251 عنصر**: 598 ريبو مهارات فيديو + 196 مهارة جوه الحزم اللي حمّلناها + 457 بلوك ومكوّن في مكتبة HyperFrames. البيانات محدّثة لحد 3 ديسمبر 2026.

- الصفحة التفاعلية (بحث وفلترة): `index.html` في الفولدر ده، وكمان منشورة كـ artifact.
- البيانات كاملة: `data/repos.json`، `data/pack-skills.json`، `data/hyperframes-blocks.json`، و`data/all-video-skills.csv` (الـ1,251 في ملف واحد).
- المهارات المتثبتة فعلاً في المشروع (32): `.claude/skills/` وفيها جدول `FLIPPO-MOTION-PACK.md`.

## الأرقام

| الفئة | عدد الريبوهات | مجموع النجوم | أقوى 3 |
|---|---:|---:|---|
| إعلانات وعروض منتجات | 113 | 17,747 | [feitangyuan/onetake](https://github.com/feitangyuan/onetake) 4,706★، [Tejashmakwana/motionmaxxing](https://github.com/Tejashmakwana/motionmaxxing) 1,969★، [echris6/motion-video-kit](https://github.com/echris6/motion-video-kit) 1,490★ |
| أطر وأدوات شاملة | 106 | 265,594 | [heygen-com/hyperframes](https://github.com/heygen-com/hyperframes) 94,977★، [OpenMontageInc/OpenMontage](https://github.com/OpenMontageInc/OpenMontage) 85,191★، [hypit-ai/hypit](https://github.com/hypit-ai/hypit) 32,228★ |
| فيديوهات شرح | 104 | 21,667 | [EverMind-AI/Raven/skills/git-story-film](https://github.com/EverMind-AI/Raven/tree/HEAD/skills/git-story-film) 6,403★، [Alisa0808/vox-director](https://github.com/Alisa0808/vox-director) 3,376★، [vincentsch/explainroo](https://github.com/vincentsch/explainroo) 1,568★ |
| ريلز وتيك توك وشورتس | 82 | 17,268 | [kaomei/stickman-video-director](https://github.com/kaomei/stickman-video-director) 9,662★، [artemnovitckii/claude-animation-skills](https://github.com/artemnovitckii/claude-animation-skills) 1,823★، [adunext/adu-motion-video](https://github.com/adunext/adu-motion-video) 1,126★ |
| مونتاج وما بعد الإنتاج | 70 | 26,802 | [FireRedTeam/FireRed-OpenStoryline](https://github.com/FireRedTeam/FireRed-OpenStoryline) 3,780★، [0xsline/OpenChatCut](https://github.com/0xsline/OpenChatCut) 3,465★، [Agentchengfeng/chengfeng-videocut-skills](https://github.com/Agentchengfeng/chengfeng-videocut-skills) 3,292★ |
| موشن جرافيك ولوجو | 43 | 20,327 | [diffusionstudio/lottie](https://github.com/diffusionstudio/lottie) 5,863★، [nolangz/pixel2motion](https://github.com/nolangz/pixel2motion) 2,751★، [alexgreensh/anidoodle](https://github.com/alexgreensh/anidoodle) 2,619★ |
| قصص ورسوم متحركة | 39 | 46,628 | [lemomo-ai/lemo-opuscar](https://github.com/lemomo-ai/lemo-opuscar) 24,482★، [alchaincyf/huashu-art-motion](https://github.com/alchaincyf/huashu-art-motion) 8,158★، [JohnHeibel/ClaudeAnimationBase](https://github.com/JohnHeibel/ClaudeAnimationBase) 3,427★ |
| فيديو كليب وموسيقى | 22 | 4,629 | [JohnHeibel/PDoomVideo](https://github.com/JohnHeibel/PDoomVideo) 3,042★، [EGSECDA/vocaloid-style-mv-pipeline](https://github.com/EGSECDA/vocaloid-style-mv-pipeline) 325★، [Joker-chichi/claude-mv-skill](https://github.com/Joker-chichi/claude-mv-skill) 281★ |
| سكريبت وتعلّم | 10 | 4,293 | [jtydhr88/screenwriting-skills](https://github.com/jtydhr88/screenwriting-skills) 2,249★، [eternityspring/reelbench-skills](https://github.com/eternityspring/reelbench-skills) 1,271★، [gnipbao/minimax-h3-video-reverse-skill](https://github.com/gnipbao/minimax-h3-video-reverse-skill) 356★ |
| أفاتار ومقدّم رقمي | 9 | 3,940 | [cclank/lanshu-create-ai-presenter-video](https://github.com/cclank/lanshu-create-ai-presenter-video) 3,101★، [heygen-com/skills](https://github.com/heygen-com/skills) 584★، [Upload-Post/avatar-mix](https://github.com/Upload-Post/avatar-mix) 142★ |

- الفحص الأمني: 574 آمن، 18 تحذير، 6 غير مفحوص.
- التراخيص: MIT 412، NOASSERTION 80، بدون ترخيص 56، Apache-2.0 34، AGPL-3.0 12، غيرها 4.
- أرقام التثبيت (skills.sh / Linkly): أداة hyperframes حوالي 1.8 مليون، ai-video-generation 1.1 مليون، hyperframes-animation مليون، remotion-best-practices ما بين 464 ألف و993 ألف (المصدرين مختلفين).

## أفضل اختيار لكل استخدام

| الاستخدام | الأفضل | البدائل |
|---|---|---|
| أول 3 ثواني (الهوك) | `hook-product-video-hooks` ✓ | viral-hook-reels-skill، short-form-video ✓ |
| اختبار الإعلانات | `hook-ad-creative-testing` ✓ + `ad-compliance-check` ✓ | — |
| إعلان سوشيال عمودي | `ad-social-vertical` ✓ | `ad-creative-video` ✓ (نسخ كتير من CSV) |
| تريلر لعبة متصفح | `game-code-trailer` ✓ (الوحيدة المعمولة للألعاب) | `mg-showreel-motion-graphics` ✓ |
| موشن جرافيك على أعلى مستوى | `hyperframes` + `hyperframes-registry` ✓ | onetake، motionmaxxing، bang-motion |
| فيلم إطلاق منتج | `mg-launch-video` ✓ | product-launch-motion، take-one، launch-film |
| قواعد الحركة والقطع | `motion-doctrine` + `motion-cut-the-curve` ✓ | `motion-animation-principles` ✓، `motion-beat-sync-editing` ✓ |
| كتابة متحركة | `kinetic-typography` ✓ | `mg-motion-effects` ✓ (16 تأثير) |
| كابشن متحرك | `caption-styles` ✓ (17 ستايل) | `caption-animation` ✓ |
| لوجو وLottie | diffusionstudio/lottie | `motion-logo-animation` ✓، pixel2motion |
| 3D وجزيئات وشيدر | `webgl-threejs-animation` ✓ | `webgl-particle-system` ✓، `webgl-shader-glsl` ✓، `mg-title-sequence-3d` ✓ |
| مزيكا بالكود | `sound-soundtrack` ✓ | سكور `mg-showreel-motion-graphics` ✓ |
| فيديو شرح | explainroo (الأسرع: دقيقتين) | manim_skill، vox-director، git-story-film |
| ستايلات أفلام جاهزة | lemo-opuscar (99 ستايل) | huashu-art-motion (35 ستايل) |
| مونتاج فيديو مصوّر | FireRed-OpenStoryline | OpenChatCut، pireel، Adobe Premiere Pro MCP، Adobe quick cut |
| شورتس من غير وشوش | stickman-video-director | claude-animation-skills، lumreels |
| أفاتار | heygen-com/skills (بكريدت) | lanshu-create-ai-presenter-video |
| فيديو كليب | claude-mv-skill | lyric-mv-kit، paint-mv-skills |
| منظومة كاملة | OpenMontage (⚠️ تحذير أمني، AGPL) | agent-video-toolkit، hypit |

✓ = متثبتة في `.claude/skills`.

## نتيجة اختبار 16 مهارة على نفس البريف (agentskillshub)

كلهم عدّوا الأربع فحوصات، وClaude من غير مهارة عدّاهم كمان في 4.4 دقيقة. الفرق في الوقت والصوت والشكل.

| # | المهارة | الوقت | الشكل | صوت |
|---:|---|---:|---|---|
| 1 | explainroo | 2.0 د | شكل خاص | نعم |
| 2 | remotion-video-skill | 3.4 د | قريب من الافتراضي | لا |
| 3 | vibe-motion/skills | 4.4 د | شكل خاص | نعم |
| 4 | remotion-dev/skills | 4.5 د | قريب من الافتراضي | لا |
| 5 | Barty-Bart/motion-graphics | 4.7 د | شكل خاص | لا |
| 6 | claude-code-video-toolkit | 5.5 د | قريب من الافتراضي | نعم |
| 7 | diffusionstudio/lottie | 5.6 د | قريب من الافتراضي | لا |
| 8 | hypit | 6.5 د | قريب من الافتراضي | نعم |
| 9 | iart-ai/motion-skills | 6.5 د | شكل خاص | نعم |
| 10 | charlie947/motion-graphics-skills | 7.0 د | قريب من الافتراضي | نعم |
| 11 | claude-motion-design | 7.9 د | شكل خاص | نعم |
| 12 | onetake | 8.5 د | شكل خاص | نعم |
| 13 | OpenMontage | 8.6 د | شكل خاص | لا |
| 14 | guizang-product-video-skill | 8.6 د | شكل خاص | نعم |
| 15 | motion-video-kit | 21.8 د | شكل خاص | لا |
| 16 | hyperframes | 23.5 د | شكل خاص | لا |

## أدوات فيديو موجودة في حسابك

- **Canva**: `create-video`، `import-claude-motion-from-url` (تفتح فيديو Claude جوه Canva)، `canva-product-ad`، `canva-resize-for-social-media`.
- **Adobe for creativity** (محتاج تسجيل دخول): `adobe-edit-quick-cut`، `adobe-resize-photos-and-videos`، `adobe-cleanup-audio`، `adobe-create-social-variations`.
- **Figma** (محتاج تسجيل دخول): `figma-use-motion`، `figma-implement-motion`.
- **game-trend-skills**: `scouting-social-trends`، `launching-on-zero-budget`.
- **Claude Motion**: موشن جرافيك من جوه Claude (بيتا، Team وEnterprise).
- **marketing**: `content-creation`، `campaign-plan`.

## تنبيهات قبل التثبيت

- **AGPL-3.0** (12 ريبو): لو الكود اتشغّل في خدمة أونلاين لازم تنشر كودك.
- **بدون ترخيص / NOASSERTION** (136): الاستخدام القانوني مش واضح.
- **تبديل الوشوش والأصوات**: متستخدمهاش على حد من غير إذنه، والمنصات بتطلب علامة محتوى AI.
- الريبوهات اللي عليها تحذير أو مش مفحوصة:

  - [OpenMontageInc/OpenMontage](https://github.com/OpenMontageInc/OpenMontage) 85,191★ (⚠️ تحذير)
  - [howseen-ai/claude-motion-design](https://github.com/howseen-ai/claude-motion-design) 922★ (⚠️ تحذير)
  - [wshuyi/remotion-video-skill](https://github.com/wshuyi/remotion-video-skill) 489★ (⚠️ تحذير)
  - [Hainrixz/video-editor-architect](https://github.com/Hainrixz/video-editor-architect) 75★ (⚠️ تحذير)
  - [WoYun520/codefilm-studio](https://github.com/WoYun520/codefilm-studio) 53★ (⚠️ غير مفحوص)
  - [ops120/video-recap-skills-plus](https://github.com/ops120/video-recap-skills-plus) 47★ (⚠️ تحذير)
  - [byungjunjang/motion-graphic-video](https://github.com/byungjunjang/motion-graphic-video) 40★ (⚠️ غير مفحوص)
  - [Dancan254/shenghua](https://github.com/Dancan254/shenghua) 32★ (⚠️ تحذير)
  - [rahlquist/hermes-video-toolchain](https://github.com/rahlquist/hermes-video-toolchain) 20★ (⚠️ تحذير)
  - [yenceesanjeev/2d-character-sketch](https://github.com/yenceesanjeev/2d-character-sketch) 19★ (⚠️ تحذير)
  - [kelano86/style-short](https://github.com/kelano86/style-short) 17★ (⚠️ غير مفحوص)
  - [argus-metis/hermes-video-editing](https://github.com/argus-metis/hermes-video-editing) 12★ (⚠️ تحذير)
  - [Rudywizz/rudywizz-motion](https://github.com/Rudywizz/rudywizz-motion) 11★ (⚠️ تحذير)
  - [chrisopal/narrated-video-studio](https://github.com/chrisopal/narrated-video-studio) 10★ (⚠️ تحذير)
  - [Karnaf0katom/taskfilm](https://github.com/Karnaf0katom/taskfilm) 10★ (⚠️ تحذير)
  - [sepi2p/research-explainer-skill](https://github.com/sepi2p/research-explainer-skill) 10★ (⚠️ تحذير)
  - [AmirS2411/agentcut](https://github.com/AmirS2411/agentcut) 9★ (⚠️ غير مفحوص)
  - [ocepkejepintu-droid/claude-launch](https://github.com/ocepkejepintu-droid/claude-launch) 9★ (⚠️ تحذير)
  - [10291124jcjc-dotcom/xp-desktop-mv](https://github.com/10291124jcjc-dotcom/xp-desktop-mv) 8★ (⚠️ تحذير)
  - [erimburak/claude-video-studio](https://github.com/erimburak/claude-video-studio) 6★ (⚠️ غير مفحوص)
  - [neurolena1/video-effects-pack](https://github.com/neurolena1/video-effects-pack) 6★ (⚠️ تحذير)
  - [YahyaLendani/motionbrief-claude-skills](https://github.com/YahyaLendani/motionbrief-claude-skills) 5★ (⚠️ تحذير)
  - [cclank/lanshu-sticker-presenter-video](https://github.com/cclank/lanshu-sticker-presenter-video) 5★ (⚠️ غير مفحوص)
  - [huaxialucaicaizi/opus5.5-video-skills-](https://github.com/huaxialucaicaizi/opus5.5-video-skills-) 1★ (⚠️ تحذير)

## كل الريبوهات (598) حسب الفئة

### إعلانات وعروض منتجات (113)

| الريبو | ★ | فحص | ترخيص | الوصف |
|---|---:|---|---|---|
| [feitangyuan/onetake](https://github.com/feitangyuan/onetake) | 4,706 | آمن | NOASSERTION | Motion films that never cut to the next slide: every beat grows out of the one before, one continuous camera, continuity measured by an oracle. Produc… |
| [Tejashmakwana/motionmaxxing](https://github.com/Tejashmakwana/motionmaxxing) | 1,969 | آمن | Apache-2.0 | Looksmaxxing for motion graphics. An agent skill that turns AI slop videos into films that look made by a motion designer. |
| [echris6/motion-video-kit](https://github.com/echris6/motion-video-kit) | 1,490 | آمن | MIT | Claude Code skill kit for premium AI-assisted business videos: independent critic loop, motion principles from 28 launch films, quality bar, sound des… |
| [op7418/guizang-product-video-skill](https://github.com/op7418/guizang-product-video-skill) | 995 | آمن | AGPL-3.0 | 归藏 product video skill：复用真实产品组件和设计语言，用代码制作软件更新宣传片。包含分镜文案、原创配乐、动作音效与视频渲染，支持 Claude Code 和 Codex。 |
| [howseen-ai/claude-motion-design](https://github.com/howseen-ai/claude-motion-design) | 922 | ⚠️ تحذير | MIT | A Claude Code skill to make motion design videos in pure code: HTML + Playwright + ffmpeg. No After Effects, no Remotion license. |
| [charlie947/motion-graphics-skills](https://github.com/charlie947/motion-graphics-skills) | 891 | آمن | MIT | 13 Claude Code skills for launch-grade motion graphics. Every frame is code. No After Effects, no video generator. |
| [AbubakrChan/product-launch-motion](https://github.com/AbubakrChan/product-launch-motion) | 573 | آمن | MIT | Claude Code skill for Dribbble-level product launch videos from code. One shape that never cuts, springs, a cursor that drives every change, beat-sync… |
| [talsiach/take-one](https://github.com/talsiach/take-one) | 524 | آمن | MIT | Claude Code skill that makes launch videos, ads and music videos from one line: idea, script, visuals, voice, music, edit and review, then a review ro… |
| [geekjourneyx/hyperframes-motion-director](https://github.com/geekjourneyx/hyperframes-motion-director) | 486 | آمن | AGPL-3.0 | Agent Skill for Chinese-first HyperFrames motion-video production from articles, products, websites, and README files. |
| [Kianzzz/xilo-opus-video](https://github.com/Kianzzz/xilo-opus-video) | 471 | آمن | MIT | 用 Claude Opus 5.5 写代码做视频：先给三个方案和预览，确认后逐帧渲染成片 \| Canvas / WebGL / Three.js / Remotion / HyperFrames \| Claude Code Skill |
| [Jane-xiaoer/paper-collage-ad-codex](https://github.com/Jane-xiaoer/paper-collage-ad-codex) | 428 | آمن | MIT | Codex skill for complete paper-cut collage ad production, local IndexTTS-2 voice cloning, animation, audio and MP4 QC |
| [aaitor/skill-video-studio](https://github.com/aaitor/skill-video-studio) | 411 | آمن | MIT | Claude Code skill for product videos: real browser capture, branded composition, and local mastering. |
| [tugrawork-creator/saas-motion-kit](https://github.com/tugrawork-creator/saas-motion-kit) | 330 | آمن | NOASSERTION | Promo & motion videos for software products with HyperFrames + Claude Code. No two films should feel the same: tone matrix, variety audit, 24-transiti… |
| [Sunwood-ai-labs/hyperframes-motion-reel-skill](https://github.com/Sunwood-ai-labs/hyperframes-motion-reel-skill) | 218 | آمن | MIT | 🎬 Claude Code skill for showreel-grade, beat-synced motion graphics with HyperFrames (HTML + GSAP + SVG + Canvas, Apache-2.0) — 120 BPM / 60 FPS to MP… |
| [kingselyjoe/video-shotcraft-dsh](https://github.com/kingselyjoe/video-shotcraft-dsh) | 206 | آمن | Apache-2.0 | 面向 DeepSeek Harness 的电影感产品视频 Agent Skill，包含 152 张镜头配方卡、Remotion 模板、代码组件和音频资产。 |
| [Finderchangchang/promo-video-skill](https://github.com/Finderchangchang/promo-video-skill) | 195 | آمن | Apache-2.0 | 精酿 BrewReel：让 DeepSeek 这类便宜模型也能做出好看的竖版宣传片。写一份产品简报，AI 挑镜头、写文案，一条命令出片。3 种配方、6 个行业、广告法校验，开源可商用。 |
| [bestagentkits/motion-video-skill](https://github.com/bestagentkits/motion-video-skill) | 161 | آمن | MIT | Agent skill that produces beat-synced 1080p motion-graphic videos in HyperFrames (HTML + GSAP) with an AI voice-over, karaoke captions, SFX and genera… |
| [gmpetrov/agent-screenplay](https://github.com/gmpetrov/agent-screenplay) | 141 | آمن | MIT | Beautiful screen recordings, made by your favorite AI agent. |
| [kangarooking/promo-creator-skills](https://github.com/kangarooking/promo-creator-skills) | 124 | آمن | MIT | 产品宣传视频创作 Skills：从产品判断、分镜、素材、HyperFrames 剪辑到 BGM 设计的完整 Agent 工作流 |
| [leosssvip-dot/remotion-ad-video-skill](https://github.com/leosssvip-dot/remotion-ad-video-skill) | 111 | آمن | MIT | Create Remotion ad video projects from a URL with an AI coding agent, no video-generation AI required. |
| [Avijit07x/cursorcam](https://github.com/Avijit07x/cursorcam) | 105 | آمن | Apache-2.0 | Ask your AI agent for a demo video. It clicks through your web app and hands back a polished MP4 that zooms in on each click. Works with any AI agent,… |
| [Mort1d/motion-graphics-skills](https://github.com/Mort1d/motion-graphics-skills) | 86 | آمن | NOASSERTION | Showreel-grade motion graphics from code, with an original soundtrack for every video. An Agent Skill for Claude Code, Codex, Cursor and other agents. |
| [noamdorr/saas-product-demo-video](https://github.com/noamdorr/saas-product-demo-video) | 85 | آمن | MIT | Skill for shipping a 20-45s SaaS product demo video in Remotion. Built and used in production with Claude Code; methodology is LLM-agnostic. |
| [mografy/mografy](https://github.com/mografy/mografy) | 84 | آمن | MIT | Create, preview, and export Canvas motion graphics with Claude Code or Codex. Local-first and open source, with MP4, Lottie, and SVGA export. |
| [gnawbit/tabretake](https://github.com/gnawbit/tabretake) | 81 | آمن | MIT | Create repeatable web app demos, README GIFs and 9:16 videos from editable JSON steps or existing screen recordings. Local CLI and Agent Skill for Cla… |
| [imMamdouhaboammar/motion-graphics-skills](https://github.com/imMamdouhaboammar/motion-graphics-skills) | 80 | آمن | NOASSERTION | Motion graphics for AI agents. Creative direction + production skills for Claude Code & Codex, powered by HyperFrames. Build brand films, kinetic type… |
| [revfactory/showreel](https://github.com/revfactory/showreel) | 79 | آمن | MIT | Claude Code skill that produces Korean motion-graphics videos end to end: brief, research, script, ElevenLabs narration, music, images, deterministic … |
| [krisyangdev/motionboard](https://github.com/krisyangdev/motionboard) | 77 | آمن | MIT | Make launch videos and motion graphics with Claude Code or Codex: free HyperFrames skill + 100 shot recipes (match cut, logo reveal, kinetic typograph… |
| [useapi/muse-api](https://github.com/useapi/muse-api) | 77 | آمن | MIT | Meta Muse API examples (muse.ai) and a hosted MCP server with 37 tools for Claude Code, Cursor and VS Code. Images and 10-second videos with sound on … |
| [sub-level/marketing-videos](https://github.com/sub-level/marketing-videos) | 75 | آمن | MIT | Make marketing videos with a coding agent: Remotion + Claude Code skills + the AI footage pipeline behind our launch films |
| [rjmahesh/ui-redline-walkthrough](https://github.com/rjmahesh/ui-redline-walkthrough) | 66 | آمن | MIT | Claude skill: turn before/after UI screenshots into an animated redline walkthrough video (red ink marks, morphing UI, MP4 export) |
| [norahe0304-art/30x-video](https://github.com/norahe0304-art/30x-video) | 65 | آمن | MIT | One URL in, an agency-grade launch video out. A Claude Code skill (Remotion + React) with a 16-law taste codex — 12 brands, 12 worlds, zero templates. |
| [Hainrixz/motion-architect](https://github.com/Hainrixz/motion-architect) | 60 | آمن | MIT | Agente de motion graphics para Claude Code. Le das videos, imágenes y tu marca; él diseña, anima y renderiza en 9:16, 16:9, 1:1 y 4:5. Todo local. |
| [trunghaiy/appshot](https://github.com/trunghaiy/appshot) | 54 | آمن | MIT | Generate App Store & Google Play preview videos and screenshots from a simple TypeScript config. Built on Remotion + React + Tailwind. Ships with AI a… |
| [axtonliu/video-illustrator](https://github.com/axtonliu/video-illustrator) | 53 | آمن | MIT | Your voice, your assets, any look you choose — an Agent Skill that turns your narration and real assets into a short film. |
| [Zane-0x5a/remotion-director](https://github.com/Zane-0x5a/remotion-director) | 51 | آمن | MIT | A Claude Code plugin that designs and builds a finished motion piece from a one-line brief — via the 甲乙环 (critic-loop) pipeline, judged on its real re… |
| [new-xp/ultrademo](https://github.com/new-xp/ultrademo) | 49 | آمن | Apache-2.0 | Moved to github.com/ultrademo-hq/ultrademo. This is the original Ultrademo skill; it still works but is no longer updated. |
| [BayramAnnakov/remotion-video-director](https://github.com/BayramAnnakov/remotion-video-director) | 46 | آمن | none | Interactive Claude Code skill for creating Remotion videos through expert-guided deliberation |
| [every-app/video-skills](https://github.com/every-app/video-skills) | 42 | آمن | MIT | Make great videos about your product 10x faster. |
| [mattivilola/brag-codex](https://github.com/mattivilola/brag-codex) | 41 | آمن | MIT | Codex-compatible clone of latent-spaces/brag for Hyperframes launch videos |
| [byungjunjang/motion-graphic-video](https://github.com/byungjunjang/motion-graphic-video) | 40 | ⚠️ غير مفحوص | MIT | 레퍼런스를 참조하여 완성도 있는 모션 그래픽 영상을 만들어주는 Claude Code / Codex 에이전트 |
| [crimeacs/product-demo-director](https://github.com/crimeacs/product-demo-director) | 38 | آمن | MIT | Turn product evidence and raw footage into narration-paced, source-bound demo films—with Codex or Claude Code directing cuts, zooms, render, and QA. |
| [SallyRS/video-director](https://github.com/SallyRS/video-director) | 35 | آمن | MIT | Claude Code skill that directs short videos from brief to render: design options, storyboard, motion spec, HyperFrames build and render checks. Rules … |
| [dlazy-ai/ai-product-video](https://github.com/dlazy-ai/ai-product-video) | 32 | آمن | Apache-2.0 | AI agent skill (Claude Code / Codex) that turns your product into a cinematic promo video: 152 shot recipe cards, 209 style variants, tuned Remotion i… |
| [gorkem-bwl/onboarding-video-generator](https://github.com/gorkem-bwl/onboarding-video-generator) | 29 | آمن | MIT | Claude Code skill for column-sized web app onboarding videos in Remotion |
| [memex-lab/product-launch-video-skill](https://github.com/memex-lab/product-launch-video-skill) | 29 | آمن | MIT | AI agent skill for creating cinematic product launch videos with Remotion |
| [Arman-Luthra/aftr](https://github.com/Arman-Luthra/aftr) | 28 | آمن | MIT | Puppeteer for After Effects. Use AE with Claude Code to make production-ready videos. |
| [OrrrGE/autoRecording](https://github.com/OrrrGE/autoRecording) | 27 | آمن | MIT | A Claude Code skill that records, renders and narrates polished demo videos of web apps. |
| [iart-ai/ad-video-skills](https://github.com/iart-ai/ad-video-skills) | 27 | آمن | MIT | Claude Code skills for ad / advertising video — turn one motion-graphics template into batches of on-brand, A/B-testable ad creative, launch films, an… |
| [IskakovDamir/apple-motion](https://github.com/IskakovDamir/apple-motion) | 26 | آمن | MIT | Claude skill for Apple-style kinetic typography recaps in Remotion, built from frame-accurate measurements of Apple recap videos |
| [timscheuerai/launch-video-kit](https://github.com/timscheuerai/launch-video-kit) | 25 | آمن | MIT | Turn your website into an Apple-style launch video in your own brand. Brand kit from your URL, a hook-plus-body film template, 10 agent skills for Cla… |
| [derrickgong87/demo-video-creation-skill](https://github.com/derrickgong87/demo-video-creation-skill) | 24 | آمن | MIT | A reusable Codex skill for creating polished SaaS and product demo videos from a company URL, screenshots, and product flows. |
| [brewed-ops/KapeCut](https://github.com/brewed-ops/KapeCut) | 23 | آمن | NOASSERTION | A motion design and video editor for Claude Code: Claude writes every Scene as code |
| [cblain100-prog/motion-design-claude-code](https://github.com/cblain100-prog/motion-design-claude-code) | 22 | آمن | MIT | Motion design de lancement façon agence avec Claude Code + HyperFrames (HeyGen), sans savoir coder : la méthode en skill, les patterns de 56 films, le… |
| [soundza/soundkit](https://github.com/soundza/soundkit) | 22 | آمن | MIT | Free CC0 sound effects for video and UI, added with one shadcn command: 250 sounds and music beds for Remotion and React that land on the exact frame,… |
| [AmazingAng/ccvideo](https://github.com/AmazingAng/ccvideo) | 21 | آمن | MIT | Claude-style promo videos from ground-truth captures — a Claude Code skill (Remotion) |
| [huypham85/app-3d-video-skill](https://github.com/huypham85/app-3d-video-skill) | 21 | آمن | NOASSERTION | Claude Code skills: a 20 s 3D promo video for your iOS app (SceneKit iPhone, a mascot that presses your UI, original score), rendered entirely on your… |
| [chacha95/demo-video-creator](https://github.com/chacha95/demo-video-creator) | 20 | آمن | MIT | Agent skill: product URL → 16:9 launch film (EN/KO). Real UI captures, one-take VO, beat-locked motion, −14 LUFS mp4. |
| [iart-ai/ecommerce-video-skills](https://github.com/iart-ai/ecommerce-video-skills) | 20 | آمن | MIT | Generate ecommerce / product video — product demos, sale promos, and photo slideshows — straight from your screenshots, prices, and image folders. |
| [mad-helpers/motion-harness](https://github.com/mad-helpers/motion-harness) | 19 | آمن | MIT | Autonomous Programmatic Video & Cognitive Motion Pipeline powered by Claude Sonnet, GSAP, HyperFrames, and Jev System 1 |
| [renthelautomations/app-launch-video](https://github.com/renthelautomations/app-launch-video) | 19 | آمن | MIT | Claude skill for Apple-keynote-style app launch films: real UI components in Remotion, spring-physics motion, synced spatial sound, storyboard + frame… |
| [AmirSbss/spotlight](https://github.com/AmirSbss/spotlight) | 18 | آمن | MIT | Open-source Agent Skill that turns a website, phone clips or a CSV into a finished short video: launch videos, promo reels and narrated explainers, ma… |
| [kiki-lgtm-dot/cinematic-product-promo-skill](https://github.com/kiki-lgtm-dot/cinematic-product-promo-skill) | 18 | آمن | Apache-2.0 | Remotion 产品宣传片 Agent Skill：150+ 镜头配方、200+ 动效预览、2.5D 运镜、节奏剪辑与声音设计。 |
| [smit-vanani/claude-promo-video](https://github.com/smit-vanani/claude-promo-video) | 18 | آمن | MIT | Turn a website URL into a premium, beat-locked product promo video with Remotion — original design system every time, music-onset-locked scenes, self-… |
| [welingtondesosa/video-motion](https://github.com/welingtondesosa/video-motion) | 17 | آمن | NOASSERTION | Skill do Claude Code: vídeos de motion graphics feitos em código para qualquer marca (kit de marca, trilha sintetizada, MP4 revisado). |
| [JohnChow90/video-shotcraft](https://github.com/JohnChow90/video-shotcraft) | 16 | آمن | Apache-2.0 | Cinema-grade product video skill: 157 shot recipe cards + Remotion templates + 2.5D camera moves + sound design (originally by Vincentwei1021) |
| [mrieck/demoday-claude-plugin](https://github.com/mrieck/demoday-claude-plugin) | 16 | آمن | MIT | Claude Code plugin that creates demo videos for your projects.  Claude is given tools to drive the browser/cli, make recordings, and uses FAL.ai, Elev… |
| [jammaru/launch-video-craft](https://github.com/jammaru/launch-video-craft) | 15 | آمن | MIT | Agent Skill for creating polished product launch videos with real UI using Remotion. For Cursor, Claude Code, Codex, and Copilot. |
| [suntay44/motionable](https://github.com/suntay44/motionable) | 15 | آمن | NOASSERTION | The latest and updated Claude Code plugin that turns your app, website or project folder into a hype video. AI plans a beat-synced motion-graphics lau… |
| [syklayou-glitch/video-shotcraft](https://github.com/syklayou-glitch/video-shotcraft) | 15 | آمن | Apache-2.0 | An AI agent skill for crafting cinematic product videos with Remotion: 152 shot recipe cards, 2.5D camera moves, beat-synced cuts, and film-grade SFX. |
| [Fardeen26/launch-video-kit](https://github.com/Fardeen26/launch-video-kit) | 14 | آمن | MIT | Claude Code skill + Remotion template for fast, meme-native product launch videos made from real product recordings, beat-synced music and SFX. The wo… |
| [muchuanhung/make-demo-video](https://github.com/muchuanhung/make-demo-video) | 14 | آمن | MIT | Claude Code skill + mod that turns a repo, URL, PDF or text into a demo video (MP4 + GIF) in minutes. Make source into demo video。 |
| [opus-pro/opusclip-video-tools](https://github.com/opus-pro/opusclip-video-tools) | 13 | آمن | none | OpusClip Video Tools for Codex and Claude Code: editable launch video templates and managed media generation. |
| [precious112/demo-director](https://github.com/precious112/demo-director) | 13 | آمن | MIT | A skill for coding agents that plans and renders product demo videos: faithful app walkthroughs and motion-design films, storyboard first. |
| [xwen111/kinetic-product-commercial](https://github.com/xwen111/kinetic-product-commercial) | 13 | آمن | MIT | Platform-agnostic Agent Skill & director SOP for producing 10-second high-fashion kinetic product commercials with AIGC MCP, speed-ramped camera motio… |
| [y-wi/horizon-montage-generic](https://github.com/y-wi/horizon-montage-generic) | 13 | آمن | MIT | Claude Code skill: shared-horizon match-cut montage shorts with Remotion, works with any image model |
| [2boysfromtown/hyperframes-motion](https://github.com/2boysfromtown/hyperframes-motion) | 10 | آمن | MIT | After Effects-style motion graphics and kinetic typography in HTML + GSAP: 4 templates, CSS effects. Claude Code skill. |
| [AlexAnsart/demo-studio](https://github.com/AlexAnsart/demo-studio) | 10 | آمن | MIT | Agent skills that turn any web app into a polished, narrated demo video — Playwright capture, smart zooms, ElevenLabs voiceover, Whisper sync and burn… |
| [Karnaf0katom/taskfilm](https://github.com/Karnaf0katom/taskfilm) | 10 | ⚠️ تحذير | MIT | Make short videos that teach people how to use your software. Local CLI and agent skill for feature walkthroughs and tool demos. |
| [lumian2015/opus-5-5-video-templates](https://github.com/lumian2015/opus-5-5-video-templates) | 10 | آمن | MIT | 30 free motion-graphics templates remade from viral Claude Opus 5.5 videos, plus a Claude Code skill that rebrands one and renders it to MP4 with Hype… |
| [muayadjamal/flow-video-recorder](https://github.com/muayadjamal/flow-video-recorder) | 10 | آمن | MIT | Agent skill: record narrated, captioned demo videos of web (Playwright) and native iOS (Maestro) apps, with ElevenLabs voice-over and motion graphics |
| [rocksstarcode/hyperframes-video-polish](https://github.com/rocksstarcode/hyperframes-video-polish) | 10 | آمن | MIT | Agent skill by @AdiCoSto: polish Hyperframes videos and verify the exported MP4. |
| [AmirS2411/agentcut](https://github.com/AmirS2411/agentcut) | 9 | ⚠️ غير مفحوص | MIT | Screen recorder built for AI agents, for macOS and Windows. MCP server for Claude Code and any MCP client: auto-zoom, click effects, step captions. Ge… |
| [GoRenku/studio](https://github.com/GoRenku/studio) | 9 | آمن | AGPL-3.0 | Open-source, local-first film studio you direct through Codex or Claude Code. Screenplay, cast, locations, shot plans, Blender previs and AI-generated… |
| [david-d2c2/motion-promo-reels](https://github.com/david-d2c2/motion-promo-reels) | 9 | آمن | MIT | Claude skill: promotional videos with motion graphics and audio, 100% generated by code (canvas + ffmpeg). For a person, a product or a whole store ca… |
| [ocepkejepintu-droid/claude-launch](https://github.com/ocepkejepintu-droid/claude-launch) | 9 | ⚠️ تحذير | MIT | Turn your product into a calm launch video, right from Claude Code. /launch → 1080p 60fps film with ambient music, from one config file. |
| [xsourabhsharma/remotion-marketing-video-skill](https://github.com/xsourabhsharma/remotion-marketing-video-skill) | 9 | آمن | MIT | Agent skill for creating premium Remotion marketing videos product demos, SaaS promos, motion graphics, UI walkthroughs, social ads, and explainers us… |
| [Anshgrover23/product-demo-playbook](https://github.com/Anshgrover23/product-demo-playbook) | 8 | آمن | none | Showreel: your coding agent makes your product demo video. Agent skill, templates, and the full manual. |
| [dauletbekalim/motion-ui-videos](https://github.com/dauletbekalim/motion-ui-videos) | 8 | آمن | MIT | A Claude Code skill that makes product videos from your app's repo: reels, launch films, loops and covers, with the UI rebuilt in code and sound timed… |
| [holy-templar/static-to-video-ad](https://github.com/holy-templar/static-to-video-ad) | 8 | آمن | AGPL-3.0 | Turn any static ad into a finished video ad — two treatments, one skill: a real hand builds your ad on camera, or live footage leads up to your photo … |
| [patryk-penczek/ship-video](https://github.com/patryk-penczek/ship-video) | 8 | آمن | MIT | Turn your app into a music-synced launch film, as code. An agent skill for Claude Code and Codex: real UI capture, cuts on the beat, frame-exact MP4 w… |
| [Abm32/runsight](https://github.com/Abm32/runsight) | 7 | آمن | MIT | Your project demos itself: one command runs your web app, explores it in a browser and produces an edited demo video. Free without an API key, or dire… |
| [ChenShuo2004/cs-shotcraft-skill](https://github.com/ChenShuo2004/cs-shotcraft-skill) | 7 | آمن | Apache-2.0 | CS Skills 产品宣传片 skill：真实产品界面、镜头表运镜、152 张镜头配方卡与 Ink Press 模板。Remotion 出片，配乐默认可选。 |
| [TurkiHassan/arabic-launch-video](https://github.com/TurkiHassan/arabic-launch-video) | 7 | آمن | MIT | إعلانات فيديو عربية بتعليق صوتي فصيح من محادثة واحدة مع Claude Code — وإضافة تعليق عربي على أي فيديو \| Arabic launch videos with a فصحى voiceover |
| [hamen/app-promo-reel](https://github.com/hamen/app-promo-reel) | 7 | آمن | MIT | Claude Code skill: beat-synced 9:16 app promo reels with HyperFrames |
| [haxzie/genmotion](https://github.com/haxzie/genmotion) | 7 | آمن | none | Create motion graphics and launch videos using claude code |
| [murathany7/reel-studio](https://github.com/murathany7/reel-studio) | 7 | آمن | MIT | Agency-quality marketing reels, ads and posts made by Claude Code. Free and open source, no per-video fees. HTML on one clock → MP4. |
| [surajshetty3416/demo-video-skill](https://github.com/surajshetty3416/demo-video-skill) | 7 | آمن | MIT | Claude Code skill: polished 60fps ScreenStudio-style demo videos of any web app via Playwright + Pillow + ffmpeg (no screen recorder) |
| [echoD886/dramacanvas-ai-filmmaking-mcp](https://github.com/echoD886/dramacanvas-ai-filmmaking-mcp) | 6 | آمن | MIT | DramaCanvas AI filmmaking MCP server: an AI film maker for short dramas, storyboards and AI video generation from Claude, Codex and Cursor. |
| [erickirmer17-lgtm/motion-director](https://github.com/erickirmer17-lgtm/motion-director) | 6 | آمن | none | Claude skill: idea → finished motion-graphic video (concept, copy, assets, canvas + Three.js edit, frame-locked sound design, QA, MP4) |
| [farming-labs/product-film-skill](https://github.com/farming-labs/product-film-skill) | 6 | آمن | MIT | Claude skill for making product launch videos as one HTML file, exported to MP4 |
| [hub-ki/video-generation](https://github.com/hub-ki/video-generation) | 6 | آمن | MIT | Agent skills that turn an app or a public website into a designed demo video: concept and script first, then capture, narration, verification and a 4K… |
| [isaaclins/demo-video-skill](https://github.com/isaaclins/demo-video-skill) | 6 | آمن | NOASSERTION | Claude Code skill: turn a website URL into a polished Screen-Studio-style product demo video (Playwright + ElevenLabs + ffmpeg) |
| [10291124jcjc-dotcom/motion-reel](https://github.com/10291124jcjc-dotcom/motion-reel) | 5 | آمن | MIT | Claude Code skill: one sentence → code-rendered motion graphics video with beat-synced music (9:16 / 1:1 / 16:9). 一句话生成逐帧代码绘制的动态广告视频。 |
| [4waiz/kanban-motion](https://github.com/4waiz/kanban-motion) | 5 | آمن | NOASSERTION | Kanban Motion by Kanban Studios: motion graphics as code, locked to a voice. A Claude Code skill for launch videos with local TTS voiceover, word-leve… |
| [Ding200602/video-shotcraft](https://github.com/Ding200602/video-shotcraft) | 5 | آمن | Apache-2.0 | 把 Claude Code / Codex 变成动效设计工作室：Remotion 自动生成宣传片/营销/演示视频（2.5D 运镜/卡点剪辑/电影级音效），fork 自 @Vincentwei1021 |
| [DisturbedMediaGroup/claude-animation-skill](https://github.com/DisturbedMediaGroup/claude-animation-skill) | 5 | آمن | MIT | Claude Code skill for directing 3D animation in Blender: product/hero shots, camera moves, lens and forced-perspective math, F-curve timing, and the 1… |
| [Teseife/diffusion-studio-codex](https://github.com/Teseife/diffusion-studio-codex) | 5 | آمن | MIT | Independent Codex and Claude Code plugin for local video editing with Diffusion Studio. |
| [YahyaLendani/motionbrief-claude-skills](https://github.com/YahyaLendani/motionbrief-claude-skills) | 5 | ⚠️ تحذير | MIT | A Claude Code skill for motion graphics from a brief your agent can't drift from — validated brief.json, a build checked against it before render, Hyp… |
| [jpooksy/remotion-claude-template](https://github.com/jpooksy/remotion-claude-template) | 5 | آمن | MIT | Programmatic product showcase videos: Remotion + Claude Code agent workflow, design-system-as-source-of-truth UI recreation, narrated talking-head cut… |
| [leeguooooo/motion-use](https://github.com/leeguooooo/motion-use) | 5 | آمن | MIT | Promo and explainer videos from JSON briefs, rendered locally with HyperFrames. CLI and agent skill in the use-family. |
| [munvard/video-skill](https://github.com/munvard/video-skill) | 5 | آمن | MIT | Type /video in Claude Code and get a launch film for your app: motion design or 3D, with sound, checked frame by frame. |
| [samuelstroschein/opus-video-generator](https://github.com/samuelstroschein/opus-video-generator) | 3 | آمن | MIT | Make launch videos with Claude Opus 5.5, in your browser, on your own Claude subscription. npx opus-video-generator |

### أطر وأدوات شاملة (106)

| الريبو | ★ | فحص | ترخيص | الوصف |
|---|---:|---|---|---|
| [heygen-com/hyperframes](https://github.com/heygen-com/hyperframes) | 94,977 | آمن | Apache-2.0 | Open-source AI video editor: edit your own footage, or create and remake any video with Claude Code, Codex or the free Studio app. Write HTML, render … |
| [OpenMontageInc/OpenMontage](https://github.com/OpenMontageInc/OpenMontage) | 85,191 | ⚠️ تحذير | AGPL-3.0 | World's first open-source, agentic video production system. 12 production pipelines, 100+ tools, 700+ agent skill and production-knowledge files. Turn… |
| [hypit-ai/hypit](https://github.com/hypit-ai/hypit) | 32,228 | آمن | NOASSERTION | Clone any viral video with AI agents. Not just a script, the whole workflow: swap the face, the words, the B-roll, ship 100 variants in one command, a… |
| [nexu-io/openmotion](https://github.com/nexu-io/openmotion) | 18,436 | آمن | Apache-2.0 | The open-source Claude Motion & CapCut alternative. Turn a reference video into editable motion graphics with your brand kit. Export MP4s for YouTube,… |
| [remotion-dev/skills](https://github.com/remotion-dev/skills) | 8,658 | آمن | none | Agent Skills |
| [bangtutorial/bang-motion](https://github.com/bangtutorial/bang-motion) | 3,446 | آمن | MIT | Agent skill for browser motion graphics — openers, promos, bumpers, kinetic typography, and five explainer styles that move like video, not slides. Si… |
| [NarratorAI-Studio/narrator-ai-cli-skill](https://github.com/NarratorAI-Studio/narrator-ai-cli-skill) | 3,382 | آمن | MIT | AI 解说大师 — Agent skill；封装 narrator-ai-cli 供 Claude/Codex 等工具调用 |
| [digitalsamba/agent-video-toolkit](https://github.com/digitalsamba/agent-video-toolkit) | 2,944 | آمن | MIT | Make videos with your coding agent: script, AI voiceover, music, video clips and render, on open-source models that cost cents |
| [iart-ai/motion-skills](https://github.com/iart-ai/motion-skills) | 2,565 | آمن | MIT | 56 open-source skills that teach your AI coding agent to make motion graphics, animation & video — kinetic typography, data-viz, explainers, TikTok/Re… |
| [vibe-motion/skills](https://github.com/vibe-motion/skills) | 2,344 | آمن | none | agent skills for vibe motion |
| [JDhruv14/line-art-animation](https://github.com/JDhruv14/line-art-animation) | 1,505 | آمن | MIT | A Claude skill and TypeScript library for animated line-art SVG components: ink figures that walk and react, scenes with a day/night cycle. |
| [GTAI-1/flow-mcp](https://github.com/GTAI-1/flow-mcp) | 930 | آمن | none | Drive Google Flow from Claude, Codex or a local control panel, on Mac or Windows — using your Google AI subscription credits instead of the pay-per-us… |
| [staryone/motlab](https://github.com/staryone/motlab) | 675 | آمن | Apache-2.0 | Video as code: canvas scenes rendered with WebCodecs in headless Chrome, a review viewer, and agent skills that build the video from your references. |
| [Moessif/code-video-showcase](https://github.com/Moessif/code-video-showcase) | 606 | آمن | MIT | A pure-code beat-synced showcase-video Agent Skill: HTML/Canvas/SVG/Three.js frame-by-frame + Python numpy/scipy score + FFmpeg. No generative models. |
| [actionow-ai/vvv](https://github.com/actionow-ai/vvv) | 580 | آمن | MIT | 一次构建视频模板，多次复用：给 Claude Code、Codex 等 25+ 个 Agent 的开源可编辑婚礼视频模板与 Agent Skill。Build a video template once, reuse it across coding agents. |
| [mileson/chaojifeng-video-design](https://github.com/mileson/chaojifeng-video-design) | 575 | آمن | MIT | 超级峰的视频设计方法论｜面向 AI Agent 的视频主线、分镜、声画节奏、制作与交付验收 Skill |
| [0xS4N4TG/kinetograph](https://github.com/0xS4N4TG/kinetograph) | 562 | آمن | Apache-2.0 | A blazingly fast programmatic video engine, made for agents. |
| [squall01337/mixamo-llm-mocap](https://github.com/squall01337/mixamo-llm-mocap) | 469 | آمن | NOASSERTION | Turn any video into a Mixamo-rig animation - GVHMR estimator, spec-driven retarget, FK apply in Blender via MCP. Works with any Mixamo character; buil… |
| [blotato/contentskills](https://github.com/blotato/contentskills) | 454 | آمن | AGPL-3.0 | Content Skills for AI Agents: create videos, edit videos, full video editor, write scripts, 100+ themes & effects, post to social media, and create DM… |
| [JuneYaooo/capsule-cinema](https://github.com/JuneYaooo/capsule-cinema) | 407 | آمن | Apache-2.0 | 把视频做成模版，一次配方无限视频 · Turn videos into templates. One recipe, unlimited videos. |
| [codepawl/creator-generalist](https://github.com/codepawl/creator-generalist) | 407 | آمن | MIT | AI agent skills to be professional at 2D and 3D |
| [FavioVazquez/showtime](https://github.com/FavioVazquez/showtime) | 350 | آمن | MIT | A local video studio for your coding agent. Describe a video in one sentence: your agent directs, your machine renders. Claude Code, Codex, Cursor, De… |
| [kangarooking/director-skills](https://github.com/kangarooking/director-skills) | 326 | آمن | MIT | 导演Skill：面向 AI 视频创作的开源 Agent Skills \| Director Skills: Open-source Agent Skills for AI video creation. |
| [Hainrixz/editor-pro-max](https://github.com/Hainrixz/editor-pro-max) | 318 | آمن | NOASSERTION | AI-powered video editor by @soyenriquerocha — built with Remotion + Claude Code. Describe videos in natural language, get professional MP4s. 25 compon… |
| [iart-ai/motion-design-skills](https://github.com/iart-ai/motion-design-skills) | 293 | آمن | MIT | Motion design fundamentals, engines, and brand elements as installable Claude Code skills — timing, typography, color, composition, After Effects, Rem… |
| [Hype-yolo/claude-motion-skill](https://github.com/Hype-yolo/claude-motion-skill) | 183 | آمن | MIT | Source-assisted animation Skill: 47 open-source cases, editable scenes and MP4 export. Public beta. |
| [video-db/skills](https://github.com/video-db/skills) | 160 | آمن | MIT | Server-side video workflows for agents: ingest, understand, search, edit, stream. |
| [YKLovePython/halfsize](https://github.com/YKLovePython/halfsize) | 151 | آمن | MIT | Compress any video to an exact size (Discord 20 MB, WeChat 20 MB, WhatsApp 16 MB) locally with FFmpeg - on Windows as a single .exe with nothing to in… |
| [killkli/minimax-h3-colab-skill](https://github.com/killkli/minimax-h3-colab-skill) | 140 | آمن | none | Standalone Codex skill for MiniMax H3 Colab reference-to-video generation |
| [leodavincs/kalem](https://github.com/leodavincs/kalem) | 126 | آمن | NOASSERTION | Claude Code skill: her sahnenin kendi kalemi var. Videoyu sahnelere böler, her sahneye uygun motoru seçer (Paper.js, PixiJS, HyperFrames, Three.js, Ma… |
| [jhartquist/claude-remotion-kickstart](https://github.com/jhartquist/claude-remotion-kickstart) | 125 | آمن | MIT | Create videos programmatically with Claude Code and Remotion |
| [8533502-dev/deepseek-opus-motion-skill](https://github.com/8533502-dev/deepseek-opus-motion-skill) | 106 | آمن | MIT | 让 DeepSeek 用和 Claude Opus 5.5 同样的提示词做出接近的 Remotion 动效视频 · A skill for Opus-parity motion design |
| [SerenaMugua/news-documentary-video-skill](https://github.com/SerenaMugua/news-documentary-video-skill) | 95 | آمن | NOASSERTION | End-to-end news documentary code video Skill for AI Coding Agents (Antigravity / Claude Code / Codex) — A/B-roll, vintage newspaper cutouts, data char… |
| [qualixar/brief2mp4](https://github.com/qualixar/brief2mp4) | 94 | آمن | MIT | Claude Code and Codex skill: turn a written brief into a finished, checked MP4. Motion graphics, explainer videos and documentaries, YouTube Shorts, 3… |
| [dev-isaacmello/extreme-motion-design](https://github.com/dev-isaacmello/extreme-motion-design) | 80 | آمن | MIT | Skill de motion design por código (Remotion) com trilha, narração e QA automático. Para Claude, Claude Code e Codex. |
| [LordVayron/video-factory](https://github.com/LordVayron/video-factory) | 76 | آمن | MIT | An AI video studio your coding agent installs and runs: UGC ads, micro-dramas, sitcoms, launch films, fantasy shorts, hour-long meditations. Claude Co… |
| [MakeMyClip/editor](https://github.com/MakeMyClip/editor) | 74 | آمن | MIT | Open-source AI video editor for Claude Code and any MCP client. Removes silence and repeated takes, edits by transcript with local whisper.cpp, adds c… |
| [OrenFang/orencut](https://github.com/OrenFang/orencut) | 74 | آمن | MIT | OrenCut · 33 可编辑的静音 Remotion 动效组件，附可视化预览和 Agent Skill。 |
| [motalim-ai/motion-starter-kit](https://github.com/motalim-ai/motion-starter-kit) | 74 | آمن | MIT | اصنع فيديو موشن جرافيك بـ Remotion من أي فيديو مرجعي. نفس القواعد لـ Claude Code وCodex وAntigravity. |
| [Changroro/code-video](https://github.com/Changroro/code-video) | 71 | آمن | MIT | Agent skill: research a topic and render a hand-drawn + 8-bit promo video (MP4) |
| [kjagsadvisors/keeran.ai](https://github.com/kjagsadvisors/keeran.ai) | 70 | آمن | MIT | Free Claude Code skills by Keeran (Keeran Jagadesan, @keeran.ai) that make finished assets: video sales letters, lead magnets, reels and launch videos… |
| [autoip/dreamfab](https://github.com/autoip/dreamfab) | 55 | آمن | MIT | Dreamfab 造夢廠：AI Agent 影音製作框架。一句話，你就是導演和製作人，AI Agent 用 AutoIP + ffmpeg 幫你做出短劇、MV、解說影片。 |
| [JJenglert1/remotion-claude-video](https://github.com/JJenglert1/remotion-claude-video) | 53 | آمن | none |  |
| [WoYun520/codefilm-studio](https://github.com/WoYun520/codefilm-studio) | 53 | ⚠️ غير مفحوص | NOASSERTION | 1 Unified AI Agent Skill + 32 Pure-Code WebGL2 & Canvas 1080p60 Commercial Film Style Packs (Zero AI Video Credits) |
| [Viprasol-Tech/claude-video-editing-skills](https://github.com/Viprasol-Tech/claude-video-editing-skills) | 52 | آمن | MIT | Free, local AI video editor for Claude Code: 95 skills turn raw footage into finished Reels, Shorts and YouTube edits - auto cuts, captions (Hindi/Dev… |
| [ZLHad/OpenVideoHarness](https://github.com/ZLHad/OpenVideoHarness) | 50 | آمن | MIT | A controllable workflow for making videos with code, open source: say one sentence, a coding agent (Claude Code, Codex) writes the code and renders th… |
| [Johnson-Jia/video-clipforge](https://github.com/Johnson-Jia/video-clipforge) | 49 | آمن | Apache-2.0 | AI 驱动的短视频制作系统。给它一个想法，它帮你写稿、配音、做画面、出成片。9 阶段 DAG 管线 + 自进化评分，支持每日自动执行。基于 Claude Code + HyperFrames。 |
| [WhiteTowerAI/cut-as-code](https://github.com/WhiteTowerAI/cut-as-code) | 49 | آمن | MIT | Open-source agentic video editing skills — an AI-powered alternative to Opus Clip and CapCut |
| [erduo1998-cell/vidmuse-video-creator](https://github.com/erduo1998-cell/vidmuse-video-creator) | 47 | آمن | MIT | Open-source Agent Skill for VidMuse images, videos, and SRT B-roll from first authorization to delivery |
| [STARDUSTLC666/dsh-remotion](https://github.com/STARDUSTLC666/dsh-remotion) | 46 | آمن | MIT | DeepSeek Harness React 视频创作工作台：默认 OP-DSH 硬件多轨导演台（实时监看屏 / 24-LED 矩阵 / 可擦洗多轨时间轴，1 键切表单），内置官方 Remotion 技能、模板库、素材排序、Studio 预览、本地 MP4 导出与 13 套风格 / 8 套字体。欢迎… |
| [mylxsw/cinematic-video-skill](https://github.com/mylxsw/cinematic-video-skill) | 44 | آمن | MIT | Claude Code skill: turn a one-line brief into a fact-checked cinematic motion-graphics film with an original score, rendered from code (Remotion + num… |
| [edotheDev/claude-video-kit](https://github.com/edotheDev/claude-video-kit) | 39 | آمن | MIT | Agents and skills for Claude Code to edit video and make motion films in code: real footage, real type, measured sound. |
| [PHANTOMTONYT/motion-design-skills](https://github.com/PHANTOMTONYT/motion-design-skills) | 33 | آمن | MIT | Five animation styles as Claude skills: 3D toy, kinetic type, hand-drawn cartoon, system diagrams, data charts. Describe an idea, get an MP4. |
| [Neelshah1810/Claude-Video-Skills](https://github.com/Neelshah1810/Claude-Video-Skills) | 32 | آمن | MIT | 11 Claude skills that make professional motion-graphics videos (launch films, explainers, social ads, data stories) as HTML + MP4. Works with Claude a… |
| [hildlabs/openrig-studio](https://github.com/hildlabs/openrig-studio) | 32 | آمن | MIT | Generate Roblox R15 animations with the AI you already pay for: Claude Code, Codex CLI or API keys. Preview, compare models, send to Roblox Studio. |
| [bbylw/hyperframes-cn](https://github.com/bbylw/hyperframes-cn) | 31 | آمن | MIT | HyperFrames 是一个开源框架，可将 HTML、CSS、媒体与可定位（seekable）动画转化为确定性的 MP4 视频。你可以在本地通过 CLI 使用它，让 AI 编程智能体借助 skills 使用它，或者把它作为托管创作工作流背后的渲染核心。 |
| [GordenSun/react-bits-video](https://github.com/GordenSun/react-bits-video) | 30 | آمن | NOASSERTION | 结合react-bits、remotion、hyperframe整合的Skill，可以生成华丽的视频。 |
| [smwbev/framewright](https://github.com/smwbev/framewright) | 27 | آمن | MIT | Agent skill + template: short videos made entirely from code. One HTML file, every frame a pure function of (frame, seed, width). Claude Code, Codex, … |
| [iart-ai/data-animation-skills](https://github.com/iart-ai/data-animation-skills) | 26 | آمن | MIT | Data video / animated infographic skills for Claude Code — turn a CSV into a chart that moves, with exact, accurate numbers on every frame. |
| [vawe-hq/vawe](https://github.com/vawe-hq/vawe) | 26 | آمن | Apache-2.0 | Write one HTML page, get an mp4. Open-source HTML to video framework for coding agents like Claude Code and Codex. A free Remotion alternative. |
| [abhinavshrivastava950/Montara](https://github.com/abhinavshrivastava950/Montara) | 23 | آمن | AGPL-3.0 | Montara is an AI-native, renderer-agnostic autonomous video production operating system that understands content before it edits it, plans visual stor… |
| [AIPMAndy/Andy-Video-Skill](https://github.com/AIPMAndy/Andy-Video-Skill) | 22 | آمن | MIT | Claude Code 视频生成 Skills 精选目录：Manim、React Video、录屏转视频等｜Curated catalog of 12 video-generation Skills for Claude Code — Manim, React Video, Screencast-t… |
| [mackswendhell/motion-code](https://github.com/mackswendhell/motion-code) | 22 | آمن | none | Vídeos animados feitos 100% em código, com voz por IA, e um editor para os vídeos que você grava (Studio, em Remotion). Estilos 2D em Canvas e 3D no B… |
| [Aaryan-Kapoor/video-production-skill](https://github.com/Aaryan-Kapoor/video-production-skill) | 21 | آمن | MIT | Turn an AI agent into a full-stack educational video producer: research, storyboard, narration, animated visuals, render, QC, archive, and delivery. |
| [cumalibilgic/cinematic-3d-video](https://github.com/cumalibilgic/cinematic-3d-video) | 20 | آمن | MIT | Claude skill for making 3D-animation-style videos with Three.js, headless Chrome and ffmpeg |
| [RajaskaJanuardani/motion-craft](https://github.com/RajaskaJanuardani/motion-craft) | 18 | آمن | MIT | After Effects-grade Motion Graphics & Humanized Video Editing skill for Remotion: 43 styles, C1 spline camera, seamless transitions, and 48kHz procedu… |
| [crawfordxx/xiaoma-studio](https://github.com/crawfordxx/xiaoma-studio) | 18 | آمن | MIT | 用代码做 Opus 5.5 爆款级动效视频与 HTML 幻灯片的 skill：30 条高赞视频拆解出的工作流、审美规则与确定性渲染引擎，任何模型/agent 可用 \| Code-driven motion video & HTML slides skill for any coding agent |
| [doublesq97-ui/su-card-to-video](https://github.com/doublesq97-ui/su-card-to-video) | 17 | آمن | MIT | Minimal HTML/CSS card-to-video starter skill using HyperFrames, GSAP, and FFmpeg. |
| [gloweaseco-leo/hyperdirector](https://github.com/gloweaseco-leo/hyperdirector) | 17 | آمن | Apache-2.0 | Hermes Skill Pack for structured AI video production on HyperFrames — brief → storyboard → HTML → lint/render. |
| [magichourhq/skills](https://github.com/magichourhq/skills) | 16 | آمن | MIT | AI media generation skills for Codex, Claude Code and other agents. Images, video and audio workflows using Magic Hour MCP or API. |
| [ghostfeed-ai/skills](https://github.com/ghostfeed-ai/skills) | 15 | آمن | MIT | Claude skills and plugin for AI video ads, song ads, UGC videos and TikTok slideshows. Runs on the Ghostfeed MCP server. |
| [tmakersas/revid-skills](https://github.com/tmakersas/revid-skills) | 14 | آمن | MIT | Research what goes viral, make finished short-form videos and post them to TikTok, YouTube, Instagram and X. Revid MCP server plugin and skills for Cl… |
| [Kimeur/motion-launch-videos](https://github.com/Kimeur/motion-launch-videos) | 13 | آمن | MIT | Claude Code plugin + skill: turn a short brief into a looping kinetic-typography launch video. One self-contained HTML file with a pure seek(t), close… |
| [kmilo93sd/agent-video-editor](https://github.com/kmilo93sd/agent-video-editor) | 13 | آمن | MIT | Editing judgment for AI agents: pacing, cuts, captions, audio, color and thumbnails for any video type, plus 128 CC0 sounds, 26 CC0 graphics and a mem… |
| [argus-metis/hermes-video-editing](https://github.com/argus-metis/hermes-video-editing) | 12 | ⚠️ تحذير | MIT | Professional video editing skill for Hermes Agent — AI captioning, silence removal, scene detection, stabilisation, smart reframing, and more. All fre… |
| [iamaanahmad/agents-video-editing-skills](https://github.com/iamaanahmad/agents-video-editing-skills) | 12 | آمن | MIT | AI Video editing skills for agents: Claude Code, Codex, Kiro, Copilot, Antigravity, Windsurf, Cursor, Zed. FFmpeg, Remotion, moviepy, captions, voiceo… |
| [yubraaj11/ffmpeg-mcp](https://github.com/yubraaj11/ffmpeg-mcp) | 12 | آمن | MIT | AI video editor MCP server powered by FFmpeg: auto captions, Instagram Reels / YouTube Shorts / TikTok formatting, beat-synced cuts, jump cuts, transi… |
| [Rudywizz/rudywizz-motion](https://github.com/Rudywizz/rudywizz-motion) | 11 | ⚠️ تحذير | MIT | Cinematic motion graphics rendered from code: kinetic type, 3D titles, captions, world-map animations, characters that act out your script, your own m… |
| [chrisopal/narrated-video-studio](https://github.com/chrisopal/narrated-video-studio) | 10 | ⚠️ تحذير | MIT | 讲解视频工坊：给 Claude 用的视频制作 skill 和工具箱（题材模板、风格包、检查、模板迭代） |
| [davidcervinka/vibe-editing](https://github.com/davidcervinka/vibe-editing) | 10 | آمن | MIT | Vibe coding, but for video. Launch films, aftermovies & reels — cut, scored and shipped by talking to Claude Code. Full stack + flow. |
| [molkex/mcp-flow-google](https://github.com/molkex/mcp-flow-google) | 10 | آمن | NOASSERTION | MCP server for Google Flow — Veo video and Nano Banana images inside Claude Code, Cursor or any MCP client. Runs on your own Google account: images fr… |
| [Shugar86/vids-studio](https://github.com/Shugar86/vids-studio) | 9 | آمن | MIT | Editable Google Vids videos and series with Codex & Claude Code. Skills, local MCP bridge, Chrome extensions and a shared monitor · RU/EN |
| [VasiniDevi/motion-skills](https://github.com/VasiniDevi/motion-skills) | 9 | آمن | none | Programmatic motion design skills for AI agents — motion graphics, kinetic typography, data viz, slide decks in Python |
| [chenyuxiaojin/cyxj-remotion-starter](https://github.com/chenyuxiaojin/cyxj-remotion-starter) | 9 | آمن | MIT | 用 Claude Code 指挥 Remotion 出视频的工作台脚手架:三层架构 + hooks 守规矩 + skills 编排流程 \| by 陈与小金 |
| [diko0071/remotion-video-skills](https://github.com/diko0071/remotion-video-skills) | 9 | آمن | MIT | Remotion video factory: deterministic product videos as code, with a reusable motion kit and measured-replica tooling |
| [iart-ai/text-message-video-skills](https://github.com/iart-ai/text-message-video-skills) | 9 | آمن | MIT | Text-message animation skills for AI coding agents — turn a chat script into a scroll-stopping iMessage/WhatsApp/SMS conversation video, rendered from… |
| [resemble-ai/remotion-resemble-skill](https://github.com/resemble-ai/remotion-resemble-skill) | 9 | آمن | MIT |  |
| [daiyixiang666/hat9-motion](https://github.com/daiyixiang666/hat9-motion) | 8 | آمن | MIT | 九帽动效 · 一条口播变成 AE 级动效成片（横屏 16:9 + 竖屏 9:16）— agent skill for Claude Code / Codex, rendered with HyperFrames, zero API keys |
| [oxygenframe/oxframe-sdk](https://github.com/oxygenframe/oxframe-sdk) | 8 | آمن | Apache-2.0 | Motion graphics as Rust code, made for AI agents. A scene is an async fn; oxframe check returns a storyboard and a report that points to the line to f… |
| [patraxo/ltx2-vidgen-skill](https://github.com/patraxo/ltx2-vidgen-skill) | 8 | آمن | NOASSERTION | Own your AI video pipeline. LTX-2.3 (22B) self-hosted on your Modal GPU via a Claude Code skill — t2v, i2v, keyframes, v2v + synced audio. ~$0.02 per … |
| [shaderera/shaderera](https://github.com/shaderera/shaderera) | 8 | آمن | MIT | The programmable era of ads. Video made in code for experts and their AI agents: a film is render(t). Determinism checks, H.264/ProRes rendering, revi… |
| [synchronicity-labs/skills](https://github.com/synchronicity-labs/skills) | 8 | آمن | MIT | Official sync. labs agent skills: lipsync, talking photos, AI video dialogue, dubbing, campaign localization, batch lipsync and the sync. API. For Cla… |
| [vibe-motion/remotion-starter](https://github.com/vibe-motion/remotion-starter) | 8 | آمن | MIT | 用 Claude Code 指挥 Remotion 出视频的工作台脚手架:三层架构 + hooks 守规矩 + skills 编排流程 \| maintained by 陈与小金 |
| [hraness/slopcamera](https://github.com/hraness/slopcamera) | 7 | آمن | MIT | slopcamera is retired and no longer maintained. Source and historical artifacts remain available. |
| [liaojianquan9-source/ljq-broll-video-generator](https://github.com/liaojianquan9-source/ljq-broll-video-generator) | 7 | آمن | MIT | 基于参考素材打点、抽帧、拆解并用 Remotion 生成可编辑 B-roll 的 Codex Skill |
| [superyhee/hypr-video-skills](https://github.com/superyhee/hypr-video-skills) | 7 | آمن | none | A Claude Code Skill that turns natural language into rendered MP4 videos — animations, transitions, captions, 50+ effects, all from your terminal via … |
| [DbgKinggg/plotbeat](https://github.com/DbgKinggg/plotbeat) | 6 | آمن | MIT | HyperFrames-native data visualization templates and AI skill for deterministic chart videos. |
| [wzslr321/fixtape](https://github.com/wzslr321/fixtape) | 6 | آمن | MIT | Film a bug and its fix in one short before/after MP4. Agent skill for Claude Code and Codex. Or whatever cool kids are using nowadays |
| [AnmolChandiok/claude-after-effects-skill](https://github.com/AnmolChandiok/claude-after-effects-skill) | 5 | آمن | MIT | Claude skill: turn a video made with code (canvas, JS, Python) into a fully editable After Effects project — live text, shape layers, precomps, a keyf… |
| [Hmzbo/animation-skills](https://github.com/Hmzbo/animation-skills) | 5 | آمن | MIT | Monorepo of Agent Skills that turn AI coding agents into an animation studio: Manim, Motion Canvas, Three.js, wgpu, Remotion, GSAP - code-driven motio… |
| [cmak34/claude-remotion-skill](https://github.com/cmak34/claude-remotion-skill) | 5 | آمن | MIT | Claude Skill - Generate video using remotion. |
| [fahmid-juboraj/reelforge](https://github.com/fahmid-juboraj/reelforge) | 5 | آمن | NOASSERTION | Make videos with Claude Code: AI motion graphics, YouTube Shorts & TikTok captions, kinetic typography, 3D shaders. GPU-rendered MP4 with beat-synced … |
| [reelstyles/reelstyles-free](https://github.com/reelstyles/reelstyles-free) | 5 | آمن | MIT | Free video styles for Claude Code, Codex and Cursor. Your agent animates the film in code and renders it on your computer. More every week. |
| [siegerts/skill-canvas-video](https://github.com/siegerts/skill-canvas-video) | 5 | آمن | MIT | Agent skill for creating animated videos using HTML5 Canvas and JavaScript, exportable to MP4. |
| [huaxialucaicaizi/opus5.5-video-skills-](https://github.com/huaxialucaicaizi/opus5.5-video-skills-) | 1 | ⚠️ تحذير | NOASSERTION |  |
| [zenitlab/video-as-code](https://github.com/zenitlab/video-as-code) | 1 | آمن | MIT | Make videos by writing code with Claude Opus 5.5: research, script, voiceover, music, edit and auto-check, then export vertical cuts for Douyin, Xiaoh… |

### فيديوهات شرح (104)

| الريبو | ★ | فحص | ترخيص | الوصف |
|---|---:|---|---|---|
| [EverMind-AI/Raven/skills/git-story-film](https://github.com/EverMind-AI/Raven/tree/HEAD/skills/git-story-film) | 6,403 | آمن | Apache-2.0 | Direct a two-minute hand-drawn animated film from a repository's Git history: story, character, storyboard, HTML review studio, then a 4K/60fps MP4. |
| [Alisa0808/vox-director](https://github.com/Alisa0808/vox-director) | 3,376 | آمن | MIT | Turn one topic into a finished Vox-style paper-collage explainer/ad video — automated end to end on Atlas Cloud + ffmpeg. An agent skill. |
| [vincentsch/explainroo](https://github.com/vincentsch/explainroo) | 1,568 | آمن | MIT | Explainer videos and product demos made by your AI agent. Free and open source: a local voice (Kokoro), word timing (Whisper) and a canvas renderer tu… |
| [HeyChengC/wallstreet-explainer](https://github.com/HeyChengC/wallstreet-explainer) | 1,468 | آمن | NOASSERTION | 华尔街式财经/科技解读短片 skill：设计思路、风格语言，以及找片、截图、配音、渲染和混音工具。 |
| [adithya-s-k/manim_skill](https://github.com/adithya-s-k/manim_skill) | 1,397 | آمن | MIT | Agent skills for Manim to create 3Blue1Brown style animations. |
| [Moh4696/cinematic-skill](https://github.com/Moh4696/cinematic-skill) | 1,278 | آمن | MIT | Agent skill for narrated cinematic films built entirely from code. |
| [GTKottman/mortiflix-oss](https://github.com/GTKottman/mortiflix-oss) | 716 | آمن | AGPL-3.0 | A motion design studio on your own machine: Claude makes the video step by step, you approve every stage. Bring your own Claude Code or API key. |
| [hi-nikola/hand-drawn-explainer-video-nikola](https://github.com/hi-nikola/hand-drawn-explainer-video-nikola) | 528 | آمن | Apache-2.0 | 中文手绘知识讲解视频 Codex Skill：逐笔故事、双语义岛、让怪诞小黑动起来与程序动画 |
| [wshuyi/remotion-video-skill](https://github.com/wshuyi/remotion-video-skill) | 489 | ⚠️ تحذير | none | A Claude Code Skill for creating programmatic videos with Remotion framework |
| [chuspeeism/dashi-animationstyle](https://github.com/chuspeeism/dashi-animationstyle) | 459 | آمن | NOASSERTION | 把一段中文知识口播做成 7 种画风的讲解动画（Claude Code skill）：画面由 Claude 写 HTML/Canvas 代码逐帧画出，不用生图模型 |
| [moguzbulbul/blueprint-animation](https://github.com/moguzbulbul/blueprint-animation) | 449 | آمن | NOASSERTION | Claude Design skill: animated before → after UX redesign, explained step by step through a blueprint drawing. By @moguzbulbul. |
| [Anil-matcha/vox-ai-motion-graphics-generator](https://github.com/Anil-matcha/vox-ai-motion-graphics-generator) | 398 | آمن | none | 🎬 Turn any topic into a finished Vox-style paper-collage explainer / motion graphics video — script, collage keyframes, animation, voice-over, music &… |
| [shuyicc/MathLens](https://github.com/shuyicc/MathLens) | 360 | آمن | none | MathLens 是一个专注于数学题目视频讲解的 Agent Skill。你只需粘贴一道数学题（图片或文字），它就能自动完成从题目分析、可视化讲解、配音脚本到 Manim 动画视频的全流程制作。单条视频1-10 分钟，成本 0.2-1 元以内。 |
| [iart-ai/explainer-video-skills](https://github.com/iart-ai/explainer-video-skills) | 193 | آمن | MIT | Explainer video skills for Claude Code: script, storyboard, and render narrated explainers, year-in-review recaps, and animated diagrams. |
| [haiderfarooq3/khan-explainer](https://github.com/haiderfarooq3/khan-explainer) | 172 | آمن | MIT | Claude Code skill: Khan Academy style explainer videos. A pen draws while a voice explains. Free, local, no API keys. |
| [davidalfasunarna/3d-engineering-video-claude-skills](https://github.com/davidalfasunarna/3d-engineering-video-claude-skills) | 146 | آمن | GPL-3.0 |  |
| [derek-zhuolin/motion-skill](https://github.com/derek-zhuolin/motion-skill) | 142 | آمن | NOASSERTION | 不出镜，用文案或录音把想法做成视频。Script- or voice-driven motion graphics with Codex and Remotion: real footage, captions, editable projects and 96 motion studies. |
| [runesleo/claude-video-kit](https://github.com/runesleo/claude-video-kit) | 130 | آمن | MIT | Agent Skill + Remotion pipeline: brief/script → review receipt → narrated 9:16 explainer. RC: video-explainer skill. |
| [Anil-matcha/zack-d-films-ai-video-generator](https://github.com/Anil-matcha/zack-d-films-ai-video-generator) | 113 | آمن | none | 🎬 Turn any topic into a finished Zack D Films-style 3D animated short — curiosity-loop script, character sheets, 3D keyframes, Veo 3.1 motion, voiceov… |
| [GODGOD126/opus-5-5-86-styles-in-motion](https://github.com/GODGOD126/opus-5-5-86-styles-in-motion) | 112 | آمن | none | 86 visual styles for code-driven explainer animations. A Codex skill: choose a style, preview 20 seconds, then create the full HTML video. |
| [holy-templar/vox-animated-ad-mcp](https://github.com/holy-templar/vox-animated-ad-mcp) | 84 | آمن | AGPL-3.0 | Vox-style paper-collage animated video skill for AI agents — Claude + MaxFusion AI MCP (Google Omni). One sentence in, a full explainer or ad out, ent… |
| [sunxiayi/make-blender-education-video-skill](https://github.com/sunxiayi/make-blender-education-video-skill) | 81 | آمن | MIT | A Codex and Claude Code skill for creating fact-checked cinematic educational videos with Blender |
| [znyupup/knowledge-explainer-skill](https://github.com/znyupup/knowledge-explainer-skill) | 78 | آمن | MIT | 把一份 markdown 文稿，自动生成讲解动画视频 — Powered by Remotion + AI Agent |
| [howoneai/xiaolin-explainer-packaging](https://github.com/howoneai/xiaolin-explainer-packaging) | 73 | آمن | NOASSERTION | 小Lin说风格讲解视频包装 skill：Remotion 版式组件、关键词计时分镜、混音、逐帧质检、资料检索（非官方） |
| [threerocks/sweety-statechart-video](https://github.com/threerocks/sweety-statechart-video) | 70 | آمن | MIT | 格物 · 蜡笔状态图：一句话做一部会动的蜡笔状态图短片。3:4、2-3 分钟、四款合成旁白（可加自己的声音）、每章一张海报；支持 Codex、Claude Code、Grok 等，可批量出片。 |
| [SpeedPainterOrg/explainer-video](https://github.com/SpeedPainterOrg/explainer-video) | 62 | آمن | none | Codex plugin for turning text, URLs, and documents into narrated hand-drawn explainer videos. |
| [SunandBean/paper2video](https://github.com/SunandBean/paper2video) | 58 | آمن | MIT | Claude Code skill: arXiv paper to a narrated, fact-checked explainer video (Three.js scenes, local Kokoro TTS, ffmpeg). |
| [syydaniel/kazi](https://github.com/syydaniel/kazi) | 58 | آمن | NOASSERTION | 卡字 kazi：让 AI 做的讲解动画，画面卡在旁白的关键词上。A skill for AI coding assistants: explainer animations that land on the voice-over's keywords. |
| [AmitSubhash/3brown1blue](https://github.com/AmitSubhash/3brown1blue) | 56 | آمن | MIT | First-principles Manim skill for Claude Code — mathematical animation from scratch, paper-explainer patterns, 21 rule files. |
| [vibe-motion/remotion-code-motion-explainer](https://github.com/vibe-motion/remotion-code-motion-explainer) | 49 | آمن | MIT | AI Agent skill for continuous, editable Remotion explainers — created by Bingo |
| [BusyBee3333/animated-explainer-skills](https://github.com/BusyBee3333/animated-explainer-skills) | 42 | آمن | MIT | Build Kurzgesagt-quality animated explainer videos as one self-contained HTML file — GSAP choreography patterns, YouTube-retention method, overlap aud… |
| [Agentchengfeng/chengfeng-video-styles](https://github.com/Agentchengfeng/chengfeng-video-styles) | 41 | آمن | Apache-2.0 | 成峰出画面：照分镜稿用代码画讲解视频的画面，按配音每个字的时间卡点，逐帧出片、混口播、带字幕；另带 16 种代码视频风格（原 chengfeng-video-styles） |
| [santmun/video-vox](https://github.com/santmun/video-vox) | 36 | آمن | none | Crea shorts verticales animados estilo Vox sobre cualquier tema con Claude Code + Remotion (cartoon + voz + música + SFX) |
| [Mr-funny/hbg-douyin-code-explainer-video](https://github.com/Mr-funny/hbg-douyin-code-explainer-video) | 34 | آمن | none | HBG Codex skill for deterministic Chinese 9:16 HyperFrames explainer videos with dialogue TTS, global Whisper sync, stable BGM and final visual QA. |
| [vakovalskii/nd-video-studio](https://github.com/vakovalskii/nd-video-studio) | 34 | آمن | MIT | Explainer videos from HTML (HyperFrames → MP4) with AI narrator, music and mixing — Claude Code / Codex skills on NeuralDeep models |
| [ahmdd4vd/MotionCraft](https://github.com/ahmdd4vd/MotionCraft) | 33 | آمن | MIT | Clean, high-taste motion graphics videos made by your AI agent with Remotion. One-command Agent Skill: npx skills add ahmdd4vd/motioncraft |
| [iart-ai/map-animation-skills](https://github.com/iart-ai/map-animation-skills) | 32 | آمن | MIT | Animated map skills for AI coding agents — draw routes, zoom-to-location, and data-driven map animations rendered to video. |
| [paullabs/espaco-em-codigo](https://github.com/paullabs/espaco-em-codigo) | 32 | آمن | NOASSERTION | Estúdio de vídeos de espaço e ciência em código: planetas, marés e explosões em 3D (Three.js), câmera de cinema, voz e conferência quadro a quadro. Pl… |
| [dy-hashiqi/VibeDS-skill](https://github.com/dy-hashiqi/VibeDS-skill) | 31 | آمن | Apache-2.0 |  |
| [Matteoikarieth96/whiteboard-video-skill](https://github.com/Matteoikarieth96/whiteboard-video-skill) | 29 | آمن | MIT | Claude Code skill: turn any topic into a hand-drawn whiteboard explainer video with voice-over and captions |
| [indieshade/video-director-workflow](https://github.com/indieshade/video-director-workflow) | 29 | آمن | MIT | Design-led AI video workflow: director skill, aesthetic guidance, blind comparisons and a reproducible HyperFrames collage sample |
| [124zhe/xigua-msvideo-skill](https://github.com/124zhe/xigua-msvideo-skill) | 28 | آمن | MIT | Codex skills for YouTube curiosity stories, MS Paint storyboards, narration, and video assembly. |
| [itwanger/chao-remotion](https://github.com/itwanger/chao-remotion) | 26 | آمن | MIT | Vibe Motion Agent Skill for Remotion · 把 Markdown 知识稿做成小超风格动效视频（逐章有声预览、机制动画、本地合成提示音），支持 Claude Code / Codex / Antigravity。 |
| [reedodev/explainer-studio](https://github.com/reedodev/explainer-studio) | 26 | آمن | MIT | One line in, an explainer video out, in eight hand-drawn styles (Claude Code skill) |
| [Phantomlau3674/voxstylehub-steven](https://github.com/Phantomlau3674/voxstylehub-steven) | 25 | آمن | MIT | Standalone Codex skill for Vox-inspired editorial collage knowledge videos with deterministic Remotion assembly and optional generated motion. |
| [aijiduonadegou/Paper-Cut](https://github.com/aijiduonadegou/Paper-Cut) | 25 | آمن | MIT | 无需视频模型，即可制作拼贴动画的skill。用图像模型定稿、原图拆层与 HyperFrames 代码动画制作可编辑 Paper Cut / Vox 风格纸拼贴科普视频；支持三阶段审批、旁白、音效、文字动效与确定性 QA。 |
| [Mng-dev-ai/explainer-video](https://github.com/Mng-dev-ai/explainer-video) | 24 | آمن | MIT | AI skill that turns any topic into an animated narrated explainer video. Runs locally, free, works with Claude Code / Codex / Cursor. |
| [liuliu-66-create/ll-video-edit](https://github.com/liuliu-66-create/ll-video-edit) | 24 | آمن | none | Codex + Remotion 六步自动剪辑 Skill 与视频动效素材库 |
| [Lunamos/paper2video](https://github.com/Lunamos/paper2video) | 22 | آمن | MIT | Claude Code skill: turn a research paper or project into a 3Blue1Brown-style explainer video with Remotion (script, narration, real-data animation, ca… |
| [cclank/lanshu-html2video-skill](https://github.com/cclank/lanshu-html2video-skill) | 20 | آمن | MIT | Turn web articles into polished 1080p videos with Codex and Remotion |
| [chenjun198711/book-video-generator](https://github.com/chenjun198711/book-video-generator) | 20 | آمن | MIT | 《三分钟精读一本书》视频生成器 - Agent Skills 跨平台技能 \| 从扣子工作流移植，支持 WorkBuddy、OpenClaw、Codex、TRAE Work、Claude等。 |
| [chenyuxiaojin/cyxj-hyperframes](https://github.com/chenyuxiaojin/cyxj-hyperframes) | 19 | آمن | MIT | Open-source HTML+GSAP video projects & reusable toolkit for Claude Code tutorial videos, powered by HeyGen HyperFrames. |
| [syydaniel/juzu](https://github.com/syydaniel/juzu) | 19 | آمن | MIT | 剧组 juzu：从改文案到出片，一个人的 B 站知识视频剧组（Claude Code skill）。A skill for AI coding assistants: a one-person crew that takes a Bilibili explainer video from scrip… |
| [feicaiclub/knowledge-easy](https://github.com/feicaiclub/knowledge-easy) | 18 | آمن | none | Knowledge Easy — One Codex skill for story-driven explainer films in English and Chinese: research, narration, motion graphics, editing, and frame-by-… |
| [gnipbao/vibe-zhishi](https://github.com/gnipbao/vibe-zhishi) | 17 | آمن | MIT | Vibe知识大赏 风格抖音知识短片 Skill：选题、查证、卡点文案、HyperFrames 代码成片、音效、逐帧审片与全平台发布包。 |
| [jaredcassoutt/vox-editorial](https://github.com/jaredcassoutt/vox-editorial) | 16 | آمن | NOASSERTION | A Claude Code skill that turns one researched topic into a finished vertical explainer film: cut-paper artwork animated across depth planes, free loca… |
| [rocketmandrey/stickman-director](https://github.com/rocketmandrey/stickman-director) | 16 | آمن | MIT | 🎬 One question in → one finished stick-figure explainer video out. A Claude skill that drives Google Vids end to end. |
| [gquthier/autonomous-sop-video](https://github.com/gquthier/autonomous-sop-video) | 14 | آمن | MIT | CREATIVE · SOP VIDEO — Turn any workflow into a narrated tutorial. Agent skill, screenshots, button zooms, checklists and chapters. |
| [mathruffian-dot/claude-motion-explainer-images](https://github.com/mathruffian-dot/claude-motion-explainer-images) | 14 | آمن | MIT | 圖片加強版：用一句話讓 coding agent 做出有授權照片與 AI 示意圖的原理解說動畫（HyperFrames + 中文旁白）｜Explainer animations with a licensed-photo and generated-image layer |
| [prakhar2603/collage-skill](https://github.com/prakhar2603/collage-skill) | 14 | آمن | MIT | Free Claude Code skill: turn any topic into a Vox-style paper-collage video (HyperFrames, no paid tools) |
| [Science-Prof-Robot/recursive-math-animator](https://github.com/Science-Prof-Robot/recursive-math-animator) | 13 | آمن | MIT | Cursor and Claude Code skill: Manim animations, manim-voiceover, git-based scene versioning, optional Gemini TTS |
| [fltman/infofilm](https://github.com/fltman/infofilm) | 13 | آمن | MIT | Claude Code skill: narrated infographic explainer films — 1950s newsreel cards, ElevenLabs narrator, Suno jingles, Gemini art, Remotion scenes cued to… |
| [kakaxi12/vox-director-codex](https://github.com/kakaxi12/vox-director-codex) | 13 | آمن | none | Codex skill for creating Vox-style editorial paper-collage videos with ImageGen, HyperFrames, and MiniMax narration. |
| [AmirMakir/papertalk](https://github.com/AmirMakir/papertalk) | 11 | آمن | MIT | Paper, blog post or X post in → a short explainer video where the picture shows what the voice says. Claude Code skill + MCP. |
| [itwanger/one-minute-remotion](https://github.com/itwanger/one-minute-remotion) | 11 | آمن | MIT | Vibe 知识大赏｜把数理化生与 AI 知识做成 1–2 分钟中文科普视频的 Agent Skill。写稿、配音、Remotion 动画、逐章审片与 MP4 出片，支持暖米几何和孟菲斯画风。 |
| [undsky/doudou-remotion-whiteboard-skill](https://github.com/undsky/doudou-remotion-whiteboard-skill) | 11 | آمن | NOASSERTION | 专为 Remotion 打造的通用手绘白板、纸质媒介与草图动效（Whiteboard & Hand-Drawn Animation）引擎。 |
| [crawfordxx/paper-cut-video-skill](https://github.com/crawfordxx/paper-cut-video-skill) | 10 | آمن | MIT | Script-driven Chinese paper-cut explainer videos with content-matched characters, Remotion, Doubao TTS, and semantic captions |
| [lewislf/claude-code-video-studio](https://github.com/lewislf/claude-code-video-studio) | 10 | آمن | MIT | Narrated explainer videos made 100% locally with Claude Code: OmniVoice, MusicGen, HyperFrames, SDXL |
| [sanskarprajapati/parallax-doc](https://github.com/sanskarprajapati/parallax-doc) | 10 | آمن | NOASSERTION | Cinematic one-camera history documentaries for Claude Code: layered 2.5D plates, no hard cuts, typed text with one red word, a worn film look. |
| [sepi2p/research-explainer-skill](https://github.com/sepi2p/research-explainer-skill) | 10 | ⚠️ تحذير | MIT | Claude Code skill: 3Blue1Brown-style research explainer videos and slides in English and Persian (Farsi), with claim checks and real-data figures |
| [ssrajadh/paperview](https://github.com/ssrajadh/paperview) | 10 | آمن | Apache-2.0 | Turn research papers, codebases, etc. into explainer videos, local rendering + TTS, Claude Code plugin. |
| [alireza12t/foldline](https://github.com/alireza12t/foldline) | 9 | آمن | NOASSERTION | Render HTML canvas animations to MP4 fast on a Mac, with WebCodecs hardware H.264 in headless Chrome (8.4 min 1080p60 in 161 s instead of 426 s). MCP … |
| [generalizingai/claude-animated-documentary-skill](https://github.com/generalizingai/claude-animated-documentary-skill) | 9 | آمن | MIT | Free Claude skill: make cartoon documentaries entirely in code (no AI video). Characters, layered sets, camera and edit in Remotion; ElevenLabs narrat… |
| [manoletre/explainer-video](https://github.com/manoletre/explainer-video) | 9 | آمن | MIT | Claude Code skill: narrated, 3Blue1Brown-style explainer videos of papers, animated with ManimGX and voiced locally by LFM2.5-Audio |
| [mathruffian-dot/claude-motion-explainer-video](https://github.com/mathruffian-dot/claude-motion-explainer-video) | 9 | آمن | MIT | 影片加強版：動畫講原理、照片當證據、MiniMax H3 AI 生成影片帶情緒的原理解說動畫（HyperFrames + 中文旁白）｜Explainer animations with AI video clips |
| [0x68616F4C/auto-popsci](https://github.com/0x68616F4C/auto-popsci) | 8 | آمن | none | Agent Skill for generating math/science popularization videos with Manim + AI narration |
| [AmadeusBio-ai/Molecular_Animation](https://github.com/AmadeusBio-ai/Molecular_Animation) | 8 | آمن | Apache-2.0 | Molecular and protein animation in Blender: an open-source Python pipeline that turns a brief and PDB/mmCIF or AlphaFold structures into labelled MP4/… |
| [cymcymcymcym/notes-to-video](https://github.com/cymcymcymcym/notes-to-video) | 8 | آمن | MIT | Turn notes into animated explainer videos in the style popularized by 3Blue1Brown. Claude Code skill + Manim + TTS + ffmpeg. |
| [sukai213/bilibili-ai-video](https://github.com/sukai213/bilibili-ai-video) | 8 | آمن | none | AI 科技测评视频制作与 B 站自动发布技能（Codex Skill）：原创文案 / Qwen3-TTS 配音 / 全息幻灯片 / ffmpeg 剪辑 / 投稿 API 自动发布 |
| [Acorn2/frame-loom](https://github.com/Acorn2/frame-loom) | 7 | آمن | MIT | An open-source skill for Coding Agents to turn documents into videos with Remotion. |
| [Ali-Aria/aria-animator](https://github.com/Ali-Aria/aria-animator) | 7 | آمن | MIT | 阿梨动画机（Aria Animator）：使用 Remotion、豆包配音和霞鹜文楷制作可编辑动画讲解视频的 AI Agent Skill。 |
| [OnurGumus/codebase-video](https://github.com/OnurGumus/codebase-video) | 7 | آمن | MIT | Turn a codebase into a fact-checked narrated video. A Claude Code plugin: one agent reads the code, fresh agents verify every claim, then the video is… |
| [aliangSSS/aliang-knowledge-video](https://github.com/aliangSSS/aliang-knowledge-video) | 7 | آمن | NOASSERTION | Claude Code skill：输入一个主题，自动生成「Vibe 知识大赏」风格的中文知识短片（Remotion，卡点动效 + 拟音） |
| [beriki770-ship-it/code-animations](https://github.com/beriki770-ship-it/code-animations) | 7 | آمن | MIT | Claude Code skill: videos where a program draws every frame (Canvas 2D + Web Audio), rendered headless to MP4 in 16:9 / 9:16 / 4:5 |
| [coding-ax/docvideoer](https://github.com/coding-ax/docvideoer) | 7 | آمن | MIT | 文档转视频 skills。用于把文档 URL、网页文章、Markdown 或粘贴文本转换成带中文旁白的 Remotion 讲解视频，包含正文提取、分镜生成、免费 TTS、视频项目搭建和 MP4 渲染。 |
| [isabellagreco1997/script-to-video](https://github.com/isabellagreco1997/script-to-video) | 7 | آمن | MIT | Turn a script into a narrated, word-synced explainer video (16:9 YouTube or 9:16 Reels/Shorts). Free local Kokoro voice, licensed web images, clips, b… |
| [jdrurka/explainer-skill](https://github.com/jdrurka/explainer-skill) | 7 | آمن | MIT | Claude Code skill: turn any topic into a narrated, captioned explainer video, voiced by Fish Audio Drama 3 |
| [jinjin1/scenewright](https://github.com/jinjin1/scenewright) | 7 | آمن | MIT | Claude Code-native pipeline: a source text → narrated, Remotion-rendered YouTube explainer video. Any topic, ~$0/video, local Korean TTS (Supertonic),… |
| [jjietay/clayducation](https://github.com/jjietay/clayducation) | 7 | آمن | MIT | AI video engine built on Claude Code that makes narrated teaching videos in a soft 3D clay look with a silent mascot. One agent checks the script befo… |
| [pjecuacion/script-to-video-skill](https://github.com/pjecuacion/script-to-video-skill) | 7 | آمن | MIT | Public script-to-video skill for HyperFrames workflows with sanitized paths and secret-free examples. |
| [Nealsun1993/talk-workbench](https://github.com/Nealsun1993/talk-workbench) | 6 | آمن | MIT | neil-video：配音驱动的五风格口播视频工作流与 AI Skill（16:9 横屏 + 3:4 竖屏主标准 · Remotion） |
| [arthurkatcher/explainer-video](https://github.com/arthurkatcher/explainer-video) | 6 | آمن | none | Agent skill: motion-graphics explainer videos made entirely in code (Remotion + numpy music) |
| [bassimeledath/manimate](https://github.com/bassimeledath/manimate) | 6 | آمن | MIT | Generate diagram/animation videos from natural language using Manim. Agent skill for Claude Code, Codex, and other AI coding agents. |
| [centraltowerlabs/diagram-tour](https://github.com/centraltowerlabs/diagram-tour) | 6 | آمن | MIT | This Claude Skill makes it easy to generate explainer video tours of your codebase (or any other complex system) |
| [ekomen77/erko-ai-video-engine](https://github.com/ekomen77/erko-ai-video-engine) | 6 | آمن | MIT | Ses kaydını ekomen77 tarzı 1080p anlatım videosuna çeviren motor. Turn a voiceover into an ekomen77-style 1080p explainer video - procedural Canvas + … |
| [erimburak/claude-video-studio](https://github.com/erimburak/claude-video-studio) | 6 | ⚠️ غير مفحوص | MIT | Click on what's wrong in your video. Claude fixes the code. Free local studio for Claude Code. |
| [hdduytran/one-studio-skill](https://github.com/hdduytran/one-studio-skill) | 6 | آمن | none | all in one creation video skill |
| [AlbertPine/vibe-knowledge-video-director](https://github.com/AlbertPine/vibe-knowledge-video-director) | 5 | آمن | none | A Codex skill for researched, story-first Chinese knowledge videos with continuous motion graphics, semantic on-screen text, and render-level QA. |
| [Marwanenoudouar10/motion-explainer](https://github.com/Marwanenoudouar10/motion-explainer) | 5 | آمن | MIT | A Claude Code skill for making narrated motion-graphics explainer videos entirely in code with Remotion: research, fact-check, voice, chapter-by-chapt… |
| [SalimLouDev/whats-the-difference-shorts-skill](https://github.com/SalimLouDev/whats-the-difference-shorts-skill) | 5 | آمن | MIT | A reusable Codex skill for creating viral-style “What’s the Difference?” YouTube Shorts with bold examples, expressive stickman presenters, energetic … |
| [itwanger/vibe-science](https://github.com/itwanger/vibe-science) | 5 | آمن | MIT | VibeScience · 让知识动起来。面向 Claude Code、Codex、DeepSeek Harness 的中文数理化生科普视频 Skill，含 Remotion 动画与可运行样例。 |
| [malachi-user/whiteboard-video](https://github.com/malachi-user/whiteboard-video) | 5 | آمن | NOASSERTION | ✍️ Whiteboard explainer videos, written in code. An agent skill for Claude Code & Codex: a real hand writes, draws and colors your story, renders to M… |
| [tmoody1973/pasteup](https://github.com/tmoody1973/pasteup) | 5 | آمن | MIT | Halftone paper-collage stop-motion for Claude Code. Cut. Paste. Wobble. Deterministic assemble-from-empty motion with the handmade stop-motion wobble … |
| [RohanRatwani/explainer-video-opus-5.5](https://github.com/RohanRatwani/explainer-video-opus-5.5) | 2 | آمن | MIT | Claude Code skill: turn a topic into a motion-design explainer video (YouTube 16:9 or Shorts) with an AI voice or your own, every animation timed to t… |

### ريلز وتيك توك وشورتس (82)

| الريبو | ★ | فحص | ترخيص | الوصف |
|---|---:|---|---|---|
| [kaomei/stickman-video-director](https://github.com/kaomei/stickman-video-director) | 9,662 | آمن | MIT | AI Agent Skill (Claude Code, Codex & more): Turn any script into animated stickman videos for faceless YouTube, Shorts & TikTok. 20+ styles with voice… |
| [artemnovitckii/claude-animation-skills](https://github.com/artemnovitckii/claude-animation-skills) | 1,823 | آمن | NOASSERTION | Eleven Claude Code skills that make animations for reels, no footage needed: low-poly, Minecraft-style voxel, 3D cartoon explainer, Kurzgesagt-style s… |
| [adunext/adu-motion-video](https://github.com/adunext/adu-motion-video) | 1,126 | آمن | MIT | 阿杜的 AI 剪辑 Skill｜全系列模板已升级为 MotionGit .motion 开放格式，下载后直接发给助手即可创作。下载：https://motiongit.com/adunext ｜精选阿杜与 Opus 5.5 制作的代码级动画模板，适合口播、知识讲解，支持多平台、多助手。 |
| [fendouai/ViralForge](https://github.com/fendouai/ViralForge) | 569 | آمن | Apache-2.0 | Agent-native viral video studio: deconstruct scripts, replicate structures, export editable projects and costed variants. Website: https://wearai.net/… |
| [hassancs91/claude-faceless-shorts-creator](https://github.com/hassancs91/claude-faceless-shorts-creator) | 423 | آمن | MIT | A faceless YouTube-Shorts factory driven by Claude Code: pure-TSX Remotion visuals, ElevenLabs voice with word-exact captions, library-first sound des… |
| [lumtekvn/lumreels](https://github.com/lumtekvn/lumreels) | 412 | آمن | NOASSERTION | Text to vertical video in 100+ styles: AI codes each scene (HTML/SVG/WebGL), renders a 9:16 MP4 with music and English/Vietnamese voice. MCP, CLI and … |
| [Yuuhann1999/agent-storyboard](https://github.com/Yuuhann1999/agent-storyboard) | 405 | آمن | MIT | 本地优先的 Agent 视频分镜工作台：让 Codex、Claude Code 通过 MCP 写分镜、生成图片/视频素材和配音，并自动回填。Local-first storyboard workbench for AI agents (Codex, Claude Code). |
| [0xS4N4TG/papercut-explainer](https://github.com/0xS4N4TG/papercut-explainer) | 271 | آمن | MIT | Short vertical cut-paper explainer reels, made by your coding agent. Nine Agent Skills plus a Remotion library. Works with Claude Code, OpenCode, Code… |
| [Cuongyd196/remotion-cuongit-template](https://github.com/Cuongyd196/remotion-cuongit-template) | 260 | آمن | MIT | Bộ skill cho AI agent tạo video ngắn 9:16 bằng Remotion: giải thích chủ đề, giới thiệu GitHub repo, so sánh hai lựa chọn. |
| [mattypark/Motion-graphics-skill](https://github.com/mattypark/Motion-graphics-skill) | 192 | آمن | none | Best Motion graphics and video editing skill for Claude Code, Codex and Cursor. Plan, animate, edit, caption and sound-design complete videos, rendere… |
| [haiderfarooq3/paper-reel](https://github.com/haiderfarooq3/paper-reel) | 159 | آمن | MIT | Claude Code skill: faceless 9:16 explainer reels in a cut-paper style. Voice-timed scenes, word-by-word captions. Free, local, no API keys. |
| [SpaceZephyr/map-motion](https://github.com/SpaceZephyr/map-motion) | 132 | آمن | NOASSERTION | 地图动效视频 Claude Code skill：基于高德地图真实路线/边界/卫星底图，做地球俯冲、vlog 我在这里、徒步海拔、骑行旅程、航线、行政区高亮等地图动画，12 种风格 |
| [pycodebr/heditor](https://github.com/pycodebr/heditor) | 123 | آمن | NOASSERTION | Creative vertical video editing skill for AI agents (Claude Code, Codex, OpenCode, Cursor, Hermes): named styles, creative mode, HyperFrames + voice-f… |
| [Chamanrajragu/purffle-shorts](https://github.com/Chamanrajragu/purffle-shorts) | 116 | آمن | MIT | Free open-source AI YouTube Shorts generator and faceless video maker in Python. Any LLM (GPT, Claude, Gemini, Ollama) writes scripts; text-to-speech,… |
| [jaxxchen003/book-video-factory](https://github.com/jaxxchen003/book-video-factory) | 113 | آمن | MIT | Portable Codex skill for auditable, rights-aware Chinese book-review short-video workflows. |
| [gitroomhq/postiz-content-skills](https://github.com/gitroomhq/postiz-content-skills) | 92 | آمن | MIT | Claude Code skills that turn one article into an SEO blog post and a 30s Short with your AI twin, scheduled with Postiz |
| [luispablovillasenor-afk/shorts-animados-claude](https://github.com/luispablovillasenor-afk/shorts-animados-claude) | 92 | آمن | MIT | Skill gratis para Claude Code: shorts animados 3D virales (personajes 2D en un mundo 3D) con three.js + Remotion. En español. |
| [ymybxx/SoloMCN](https://github.com/ymybxx/SoloMCN) | 81 | آمن | MIT | 把 Claude Code 变成你的短视频团队：不搭工作流，直接让 Claude 干活，从国内热榜、推特热帖到抖音、小红书、B站、YouTube、推特发布。Turn Claude Code into your short-video team — no workflows, from trends … |
| [Maartenlouis/remotion-ads](https://github.com/Maartenlouis/remotion-ads) | 75 | آمن | MIT | Claude Code skill for creating Instagram Reels & Carousel ads with Remotion |
| [threeaus/creator-style-kit](https://github.com/threeaus/creator-style-kit) | 62 | آمن | MIT | 18 套 9:16 HyperFrames 视频风格（字体/配色/动效/音效/构图），Claude Code skill |
| [pyang5166/gbro-collage-info](https://github.com/pyang5166/gbro-collage-info) | 58 | آمن | MIT | 半调纸拼贴风信息动画 Agent Skill · Halftone paper-collage info-graphic animations from voiceover scripts (HyperFrames, no image models) |
| [liangdabiao/story-handdrawn-video](https://github.com/liangdabiao/story-handdrawn-video) | 56 | آمن | none | 把一段 中文/英文 故事文本变成 9:16 竖屏（720×1280）手绘蜡笔风短视频。Remotion 技术的视频 Skill。基于 Agnes Video V2.0（纯文生视频，当前 $0/秒）+ edge-tts（免费旁白）的全免费视频制作方案。 |
| [Phucanh-MRT/mrtkeyword](https://github.com/Phucanh-MRT/mrtkeyword) | 52 | آمن | none | MRT Keyword: Claude Code / Codex tự dựng video dọc 9:16 từ video quay hoặc file giọng đọc — 62 hiệu ứng có code, phụ đề, nhạc nền, ảnh bìa, cài 1 nhấp |
| [aaksa/facecammaxxing](https://github.com/aaksa/facecammaxxing) | 43 | آمن | NOASSERTION | Claude Code skill: pro motion-graphics effects on your own talking-head clip - Remotion + GSAP + Three.js over a clean cut-out (text behind your head,… |
| [iart-ai/tiktok-video-skills](https://github.com/iart-ai/tiktok-video-skills) | 42 | آمن | MIT | Short-form video skills for Claude Code — engineer Reels, TikToks, and YouTube Shorts that survive the swipe. |
| [yammaku/typewriter-video](https://github.com/yammaku/typewriter-video) | 42 | آمن | NOASSERTION | VS Code-style typewriter animation video skill for AI agents (agentskills.io format) |
| [klsoen/opus-js-animations](https://github.com/klsoen/opus-js-animations) | 41 | آمن | MIT | Claude Opus 5.5 directs and renders films in JavaScript: brief → sound (file, YouTube, generated, or AI voiceover) → director's treatment → frame-exac… |
| [TryWorld2026/paper-algorithm](https://github.com/TryWorld2026/paper-algorithm) | 35 | آمن | MIT | Paper Algorithm - An AI-agent skill set that turns one sentence into a finished voiceover video. \| 纸上算法 · 一句话到成片的口播视频生产线：选题、写稿、出片、发布计划。 |
| [SyedBahjat/claude-stickman-shorts](https://github.com/SyedBahjat/claude-stickman-shorts) | 33 | آمن | MIT | Claude Code skill that makes stick-figure 'You Decide' story shorts and clones ANY video format (explainers, top-10s, quizzes, stories, long-form) for… |
| [Dancan254/shenghua](https://github.com/Dancan254/shenghua) | 32 | ⚠️ تحذير | MIT | AI-agent skill: turn a voice note, a talking-head or green-screen video, or a written topic into an animated, sound-designed Short or YouTube video |
| [Matteoikarieth96/cartoon-shorts-skill](https://github.com/Matteoikarieth96/cartoon-shorts-skill) | 30 | آمن | MIT | Claude Code skill: interview-first animated cartoon shorts (9:16) for YouTube Shorts, TikTok and Reels, rendered locally with SVG, headless Chrome and… |
| [artemiimillier/skill-multik](https://github.com/artemiimillier/skill-multik) | 30 | آمن | MIT | Скилл Мультик для Claude Code: плотный объясняющий мультролик 9:16 на Remotion — событие под каждое слово |
| [social-media-skills/remotion-shorts-skill](https://github.com/social-media-skills/remotion-shorts-skill) | 30 | آمن | MIT | Remotion skill, free: Claude Code, Codex, Cursor and OpenClaw turn a topic, data or changelog into kinetic-text shorts for TikTok, Reels and YouTube S… |
| [ww-w-ai/super-video-agent](https://github.com/ww-w-ai/super-video-agent) | 29 | آمن | NOASSERTION | Free, source-available Claude Code skill that draws narrated videos in code: YouTube Shorts, explainers, 3D flights. Install in two commands. |
| [ouerf-man/kinetic-editorial-skill](https://github.com/ouerf-man/kinetic-editorial-skill) | 25 | آمن | none | Claude Code skill: word-by-word kinetic caption reels (9:16) built with HyperFrames + Three.js — storyboard, asset prep, offline SFX, build & preview. |
| [BetaVersionHQ/beta-version-toon-studio](https://github.com/BetaVersionHQ/beta-version-toon-studio) | 23 | آمن | MIT | Turn an idea or your own script into a 9:16 animated cartoon short with Claude Code and Blender. |
| [TheNoumanDev/zero-dollar-studio](https://github.com/TheNoumanDev/zero-dollar-studio) | 23 | آمن | MIT | Make YouTube videos with Claude Code for $0: free skills to script, voice and edit videos, and clip podcasts, streams and GTA gameplay into Shorts (ma… |
| [V413havai/vaibhav-video-editor](https://github.com/V413havai/vaibhav-video-editor) | 23 | آمن | MIT | Vaibhav AI Video Editor: a Claude Code skill that edits videos start to finish and makes animated reels with an AI voiceover (cuts, captions, motion g… |
| [ghost1412/shorts-generator](https://github.com/ghost1412/shorts-generator) | 23 | آمن | MIT | Self-hosted Opus Clip / Klap / Vizard alternative: turn long videos into captioned 9:16 Shorts with local Whisper, face tracking, active-speaker cuts … |
| [intelligent-iterations/ii-content-engine](https://github.com/intelligent-iterations/ii-content-engine) | 19 | آمن | MIT | AI-powered content generation and auto-posting engine built for Claude Code and Codex. Generate viral videos, carousels, and reels for TikTok, Instagr… |
| [MuhammadaliMS/pixel-studio](https://github.com/MuhammadaliMS/pixel-studio) | 18 | آمن | MIT | Make viral pixel-art videos with Claude. A free, dependency-free engine: every pixel, physics beat and sound effect is drawn in code. |
| [yuwenbin121/book-video-production-skill](https://github.com/yuwenbin121/book-video-production-skill) | 17 | آمن | MIT | A Codex skill for producing fact-based vertical book videos |
| [RahmanBuildsAI/ravyn-reel-kit](https://github.com/RahmanBuildsAI/ravyn-reel-kit) | 16 | آمن | NOASSERTION | Script, edit, caption, cover and post short-form reels with Claude Code. ravyn (a browser video editor), 5 skills, 11 styles, a worked example. Free t… |
| [isaachang/motion-video-workflow](https://github.com/isaachang/motion-video-workflow) | 16 | آمن | MIT | 一段配音，变成一支逐帧代码渲染的口播动效片 —— Claude Code / Codex Skill（9:16 · 16:9 · 60fps · 封面） |
| [adriiita/vertical-video-editing-skill](https://github.com/adriiita/vertical-video-editing-skill) | 15 | آمن | MIT | Claude skill: turn a script + talking-head media into a polished, creator-grade vertical 9:16 short with HyperFrames — editorial look, A-roll/B-roll c… |
| [iamajmeena/pro-motion-editor-skill](https://github.com/iamajmeena/pro-motion-editor-skill) | 15 | آمن | NOASSERTION | Pro-Motion Editor: Claude Code skill for promo videos, reels, YouTube videos and motion graphics (onetake-based; camera moves, 3D tilt, glass UI) |
| [wendymardigian-prog/Editor-IA-Pro](https://github.com/wendymardigian-prog/Editor-IA-Pro) | 15 | آمن | NOASSERTION | AI-powered video editor built with Remotion and Claude Code |
| [generalizingai/shadowcast](https://github.com/generalizingai/shadowcast) | 14 | آمن | MIT | Paste a YouTube channel link, get your own original channel in that format, produced and scheduled on autopilot. A Claude Code plugin. |
| [Samin12/samin-reel-engine-plugin](https://github.com/Samin12/samin-reel-engine-plugin) | 13 | آمن | NOASSERTION | A modular Codex plugin for source-backed reels: research, scripting, real B-roll, fast edits, quality review and giveaway handoffs. |
| [miguelcotrinaia/claude-skills-shorts-animados](https://github.com/miguelcotrinaia/claude-skills-shorts-animados) | 13 | آمن | MIT | Crea shorts animados para TikTok y YouTube con Claude Skills, sin escribir código. Proyecto open source, personalizable y con tutorial paso a paso. |
| [XuHo-IT/Content-Agent-Kit](https://github.com/XuHo-IT/Content-Agent-Kit) | 11 | آمن | MIT | Nói với AI bằng tiếng Việt → tìm chủ đề hot, soi đối thủ, viết bài, dựng video 9:16 với 130 template (có video kể chuyện, giọng đọc tiếng Việt), duyệt… |
| [beatra-ai/viral-video-remake-skill](https://github.com/beatra-ai/viral-video-remake-skill) | 11 | آمن | MIT-0 | Viral video remake agent skill for Claude Code, Cursor, Codex, Windsurf, Cline & OpenClaw: break a short video that worked into its hook, beats, and c… |
| [ninestonelee/youtube-shorts-factory](https://github.com/ninestonelee/youtube-shorts-factory) | 11 | آمن | MIT | Claude Code skill — YouTube reference video analysis → benchmarking → 30%+ adaptation → AI Shorts production workflow |
| [playlikemen/roblox-reels-skill](https://github.com/playlikemen/roblox-reels-skill) | 11 | آمن | MIT | Claude skills for making vertical story reels in code: Roblox-style 'In this town' shorts, cartoon 3D shorts, word-synced captions and Minecraft short… |
| [DeaglePC/ai-video-workflow-skills](https://github.com/DeaglePC/ai-video-workflow-skills) | 10 | آمن | MIT | 全自动自进化 LOOP × 一句话直出高质量短视频：5 套开源 Agent Skills（选题/生产/独立审片打回/多平台发布/数据复盘）+ 一键安装脚本 |
| [dan2756/ReelForge](https://github.com/dan2756/ReelForge) | 10 | آمن | MIT | ReelForge lets Claude Code or Codex make faceless short videos for TikTok, YouTube Shorts, Instagram Reels and X, then shows you how each one does onc… |
| [kvrancic/cutroom](https://github.com/kvrancic/cutroom) | 10 | آمن | MIT | Any stream in, the clips worth posting out. A Claude Code plugin that cuts long videos into captioned 9:16 clips, edits whole talks and makes narrated… |
| [AskEditor/video-skills](https://github.com/AskEditor/video-skills) | 9 | آمن | MIT | Skills that teach Claude to make one kind of video well. Drawn-eyes true story Shorts, and how to make a skill of your own. |
| [Dryxio/effects-skill](https://github.com/Dryxio/effects-skill) | 9 | آمن | MIT | /effects : 36 effets vidéo pour tes clips face caméra, montés par Claude Code (Remotion + détourage BiRefNet) |
| [mcdenil-skills/AutoMontage-Agent](https://github.com/mcdenil-skills/AutoMontage-Agent) | 9 | آمن | MIT | Движок автомонтажа видео для ИИ-агента (Claude Code/Codex): субтитры, плашки, картинки под смысл, музыка, вертикаль. Локально, Remotion. |
| [rafiimanggala/paper-collage-skill](https://github.com/rafiimanggala/paper-collage-skill) | 9 | آمن | MIT | Claude Code skill for DIY paper collage videos (HyperFrames) |
| [suiyang-meta/sui-motion-graphic-reel](https://github.com/suiyang-meta/sui-motion-graphic-reel) | 9 | آمن | CC-BY-4.0 | 用代码做出有设计感的动画 Reel：一个 Claude Code skill（design system → 分镜 → 渲染前审片 → 出片）· by @asksui.ai |
| [zoglmk/codex-video-pipeline](https://github.com/zoglmk/codex-video-pipeline) | 9 | آمن | MIT | 从选题、脚本和素材到成片、封面与发布包的 AI 视频生产流水线 Skill |
| [riffkit/skill](https://github.com/riffkit/skill) | 8 | آمن | MIT | Official Riffkit skill — change the outfit, place, product or person in your video, or riff a winning short video, from ChatGPT, Claude, Claude Code, … |
| [artemiimillier/cartoon-skill](https://github.com/artemiimillier/cartoon-skill) | 7 | آمن | MIT | Cartoon skill for Claude Code: word-driven vertical animated explainers with Remotion |
| [dovudhusan/viral-hook-reels-skill](https://github.com/dovudhusan/viral-hook-reels-skill) | 7 | آمن | MIT | Agent skill: paste a viral video link, get a finished hook-breakdown reel. Script, AI voice, captions, edit and cover in about five minutes. Works wit… |
| [inematds/skill-video-plan-editor](https://github.com/inematds/skill-video-plan-editor) | 7 | آمن | MIT | Skill que transforma assunto/link em plano profissional de edição de vídeo (renderer-agnóstico) + render opcional via FFmpeg/Auto-Editor/HyperFrames |
| [Abhinav-murugan1/Aria](https://github.com/Abhinav-murugan1/Aria) | 6 | آمن | MIT | Aria: Claude Code skills that make finished videos with expressive voices from code. Emotion-tagged narration, word-timed captions, GPU-rendered 2D/3D… |
| [JosuaZxz/ricks-clip-skill](https://github.com/JosuaZxz/ricks-clip-skill) | 6 | آمن | MIT | Agent skill and hybrid Blender 5.2 GPU + Remotion pipeline (v5.1) for 9:16 vertical animated story Shorts with Fish Audio TTS, Whisper sync, and -15 L… |
| [jabbarlee/open-papertrail](https://github.com/jabbarlee/open-papertrail) | 6 | آمن | MIT | Vertical videos drawn entirely in code. Claude Code writes and animates them; the voice runs on your Mac. Four styles, six free voices, no servers. |
| [liangdabiao/wechat-article-remotion](https://github.com/liangdabiao/wechat-article-remotion) | 6 | آمن | none | 动画skill:  把任意一篇微信公众号文章 转成 Studio 风格的 Remotion 视频 —— 暖白画布 + 上下镜像透视格子 + 顶部章节进度 + 公众号原文图完整保留 |
| [marketcalls/story-telling](https://github.com/marketcalls/story-telling) | 6 | آمن | MIT | Turn a context into a narrated story video: Sarvam AI voiceover, FLUX 2 artwork, Remotion render. Ships Claude Code skills. |
| [mikelix/gstack-tutorial-5-agi-race-v2](https://github.com/mikelix/gstack-tutorial-5-agi-race-v2) | 6 | آمن | MIT | gstack Tutorial #5: from YouTube analytics to a re-engineered Short with CSR-RAP, Claude Opus 5.5 and HyperFrames (EN/ZH) |
| [neurolena1/video-effects-pack](https://github.com/neurolena1/video-effects-pack) | 6 | ⚠️ تحذير | MIT | 47 video effects for vertical video as an Agent Skill (Claude, Codex, Antigravity) and a CLI. By NeuroLena. |
| [AIBiz-Automatyzacje/maszynka-do-shortsow](https://github.com/AIBiz-Automatyzacje/maszynka-do-shortsow) | 5 | آمن | none | Maszynka do shortsów: rolki z linku (Claude Code + ElevenLabs + Remotion). Live Akademii Automatyzacji 17.09.2026 |
| [aituberapp/ai-video-skill](https://github.com/aituberapp/ai-video-skill) | 5 | آمن | MIT | AI video creation skill for Claude Code, Cursor, and AI coding agents. Create YouTube Shorts, TikTok, Instagram Reels, and long-form videos with 1,300… |
| [cclank/lanshu-sticker-presenter-video](https://github.com/cclank/lanshu-sticker-presenter-video) | 5 | ⚠️ غير مفحوص | MIT | A reusable Codex skill for sticker-collage presenter videos: script, assets, narration, compositing, and QA. |
| [clipugc/ClipUGC-CLI](https://github.com/clipugc/ClipUGC-CLI) | 5 | آمن | MIT | Official CLI, MCP server and Claude Code plugin for ClipUGC. Make UGC videos for mobile apps with an AI influencer who keeps the same face, with your … |
| [icytear-svg/podcast-to-video](https://github.com/icytear-svg/podcast-to-video) | 5 | آمن | none | Codex skill for turning podcast episodes into platform-ready captioned videos |
| [mahamsultana/polycast](https://github.com/mahamsultana/polycast) | 5 | آمن | MIT | Write a script. Get a low-poly 3D podcast video. Three.js + headless Chrome, voices by Cartesia or free OS TTS. Also a Claude Code skill. |
| [srvjha/reel-animated-explainer](https://github.com/srvjha/reel-animated-explainer) | 5 | آمن | MIT | Turn a raw talking-head video into an animated explainer reel with Claude. Word-timed captions, speech-synced diagrams, music and 27 themes. Claude Co… |
| [xdis/opus-video-studio](https://github.com/xdis/opus-video-studio) | 5 | آمن | NOASSERTION | A short-video studio where Claude Opus 5.5 writes the script and the code, and your Mac renders the video: Canvas/Three.js/Blender code animation plus… |

### مونتاج وما بعد الإنتاج (70)

| الريبو | ★ | فحص | ترخيص | الوصف |
|---|---:|---|---|---|
| [FireRedTeam/FireRed-OpenStoryline](https://github.com/FireRedTeam/FireRed-OpenStoryline) | 3,780 | آمن | Apache-2.0 | FireRed-OpenStoryline is an AI video editing agent that transforms manual editing into intention-driven directing through natural language interaction… |
| [0xsline/OpenChatCut](https://github.com/0xsline/OpenChatCut) | 3,465 | آمن | AGPL-3.0 | Open-source, local-first conversational AI video editor with a professional multi-track timeline, Agent Skills, MCP integration, and Remotion renderin… |
| [Agentchengfeng/chengfeng-videocut-skills](https://github.com/Agentchengfeng/chengfeng-videocut-skills) | 3,292 | آمن | Apache-2.0 | 用 Claude Code Skills 做的视频剪辑 Agent |
| [JimLiu/baocut](https://github.com/JimLiu/baocut) | 1,893 | آمن | NOASSERTION | BaoCut: an AI video agent with an editable timeline. Transcribe, subtitle, translate, dub, cut and animate. |
| [Barty-Bart/motion-graphics](https://github.com/Barty-Bart/motion-graphics) | 1,654 | آمن | NOASSERTION | Motion-graphics skills for Claude Code and Codex. |
| [pireel/pireel](https://github.com/pireel/pireel) | 1,551 | آمن | AGPL-3.0 | Open-source AI video editor: captions, cuts, B-roll, export to Premiere and DaVinci. Drive it from any AI agent over MCP. A CapCut and ChatCut alterna… |
| [Vibha-Ramprakash/claude-video-effects](https://github.com/Vibha-Ramprakash/claude-video-effects) | 1,321 | آمن | NOASSERTION | 51 free video effects for Claude Code: drop in a talking-head clip, type /effects orbit. Face tracking, behind-your-head layers. From Hop Studio by @v… |
| [kurbaitaev/ghost-editor](https://github.com/kurbaitaev/ghost-editor) | 1,062 | آمن | MIT | Open-source AI video editor for Claude Code. Raw talking-head take in, finished reel out. 19 styles. |
| [hetpatel-11/Adobe_Premiere_Pro_MCP](https://github.com/hetpatel-11/Adobe_Premiere_Pro_MCP) | 975 | آمن | MIT | Adobe Premiere Pro MCP. Tools for AI-driven video editing via MCP, for Codex, Claude, and other MCP clients. |
| [cartesiancs/cartcut](https://github.com/cartesiancs/cartcut) | 840 | آمن | MIT | Video Editor for AI agents, built on the belief that open source can beat commercial tools |
| [AgriciDaniel/claude-shorts](https://github.com/AgriciDaniel/claude-shorts) | 682 | آمن | MIT | Interactive longform-to-shortform video creator — Claude Code skill with Remotion-rendered animated captions, AI segment scoring, cursor tracking, and… |
| [zenstory-ai/video-recap-skills](https://github.com/zenstory-ai/video-recap-skills) | 668 | آمن | MIT | AI 视频解说 Agent 技能包：自动切镜、看画面写解说词、配音混音合成成片，可导出剪映/CapCut 草稿，无需 GPU ｜ Agent skills for narrated video recaps & CapCut drafts |
| [Jaycheng1103/chatgpt-video-editing-skills](https://github.com/Jaycheng1103/chatgpt-video-editing-skills) | 644 | آمن | MIT | 用 ChatGPT／Codex 安裝 AI 剪輯環境，並依八大步驟完成可驗證的短影音剪輯。 |
| [leancoderkavy/premiere-pro-mcp](https://github.com/leancoderkavy/premiere-pro-mcp) | 621 | آمن | MIT | Adobe Premiere Pro MCP — independent, local-first server for supported workflows. Connect Claude, Codex, or Cursor through a local CEP bridge. |
| [YeJe-cpu/SeeCut](https://github.com/YeJe-cpu/SeeCut) | 543 | آمن | NOASSERTION | An AI editor that watches its own cut: talking-head / AI-avatar video → auto-edited short video. 网感口播精剪：数字人/真人口播 → AI 自动精剪成网感动效短视频 → 可选剪映分层草稿 |
| [hassancs91/claude-youtube-editor](https://github.com/hassancs91/claude-youtube-editor) | 399 | آمن | MIT | Record the talking head, Claude Code does the rest: the cut, the visuals, the voice, the sound effects, the thumbnail, and the YouTube upload. Every s… |
| [erduo1998-cell/erduo-broll-loop-engineering](https://github.com/erduo1998-cell/erduo-broll-loop-engineering) | 259 | آمن | MIT | SRT 驱动的双后端 B-roll Agent Skill：自动路由 HyperFrames / Remotion，集成 152 张 Shotcraft 镜头卡 |
| [Cassette-Editor/oh-my-cassette](https://github.com/Cassette-Editor/oh-my-cassette) | 218 | آمن | MIT | 你的随身 AI 剪辑搭档 \| Pocket AI co-editor for video montage — AI video editing plugin & MCP server for Claude Code, Codex, Hermes & OpenCode |
| [mrpaidsocial/mrpaidsocial-video-editor-agent](https://github.com/mrpaidsocial/mrpaidsocial-video-editor-agent) | 217 | آمن | none | Claude Code skill pack: edit short-form videos end to end — style-clone a reference reel, build a branded motion-graphics edit, ElevenLabs sound desig… |
| [znyupup/ai-video-editing-skill](https://github.com/znyupup/ai-video-editing-skill) | 191 | آمن | MIT | AI Agent Skill for automated vlog editing. Feed raw footage, get a finished video. Powered by ffmpeg + Whisper + Vision API. |
| [Xiangyu-CAS/rea-capcut](https://github.com/Xiangyu-CAS/rea-capcut) | 182 | آمن | MIT | Open-source AI video editor, a CapCut alternative, built with REA |
| [0xpratzyy/subtle](https://github.com/0xpratzyy/subtle) | 169 | آمن | NOASSERTION | Local animated captions and beat-synced lyric videos. 26 styles for Codex, Claude Code and the command line. |
| [ayushozha/AdobePremiereProMCP](https://github.com/ayushozha/AdobePremiereProMCP) | 156 | آمن | MIT | An open-source bridge between AI assistants and Adobe Premiere Pro, for supported editing workflows. Go, Rust, Python, and TypeScript. |
| [naive-kun/naive-video-skill](https://github.com/naive-kun/naive-video-skill) | 137 | آمن | MIT | A Codex skill for turning talking-head videos into captioned, animated final videos. |
| [alisadiq-ai/favstash-ai-video-editing-skills](https://github.com/alisadiq-ai/favstash-ai-video-editing-skills) | 128 | آمن | Apache-2.0 | Create Instagram Reels, TikToks and YouTube Shorts with adaptive AI editing, captions and motion graphics. Connect FavStash for planning, publishing a… |
| [louisedesadeleer/cut-video](https://github.com/louisedesadeleer/cut-video) | 126 | آمن | MIT | Claude Code skill: tighten long recordings — remove silences, ums, dead air. Preserves laughs and comedic pauses. Fast on Apple Silicon. |
| [artemnovitckii/claude-editing-skills](https://github.com/artemnovitckii/claude-editing-skills) | 125 | آمن | NOASSERTION | Claude Code skills that edit your talking-head clips into reels: trial reels, behind the person, explainer, split screen, ranking list, storytelling. … |
| [Monet-AI-Editor/Monet](https://github.com/Monet-AI-Editor/Monet) | 119 | آمن | MIT | Edit Videos and Design Images with Claude code or Codex |
| [RoverEva/eva-video-style](https://github.com/RoverEva/eva-video-style) | 113 | آمن | MIT | Open-source AI video editing skill for talking-head videos. Features ready-to-use templates, cinematic effects, motion graphics, and animated captions… |
| [JUNKDOGE-JOE/after-effects-mcp](https://github.com/JUNKDOGE-JOE/after-effects-mcp) | 108 | آمن | MIT | AI-powered Adobe After Effects automation via MCP. Chat in a CEP panel or connect external agents, with 16 tools for editing, previews, recovery, reus… |
| [AKMessi/vex](https://github.com/AKMessi/vex) | 101 | آمن | NOASSERTION | claude code for video editing |
| [whystrohm/shotkit](https://github.com/whystrohm/shotkit) | 96 | آمن | Apache-2.0 | Ship on-brand video at scale. Plan every shot on a board, check every frame, render every size. A Claude Code plugin and Canvas for Mac. |
| [AISEO-VirtualabDigital/mcp-video-editor](https://github.com/AISEO-VirtualabDigital/mcp-video-editor) | 82 | آمن | none | Wag na kayo magbayad ng 5k PHP. Ito na — libre. MCP server for CapCut + OpenCut from Cursor, Claude, Codex, Antigravity, OpenCode, KiloCode, Qwen Code… |
| [Hainrixz/video-editor-architect](https://github.com/Hainrixz/video-editor-architect) | 75 | ⚠️ تحذير | MIT | Clónalo, ábrelo en Claude Code y un agente te guía para entrenar tu propio estilo de edición de reels. Claude dirige, Remotion renderiza. macOS y Wind… |
| [zhouyuechuan2025-ui/aipacking](https://github.com/zhouyuechuan2025-ui/aipacking) | 66 | آمن | MIT | aipacking \| AI 真人口播包装：MP4 + SRT、章节时间轴、语义动效和成片导出 |
| [Jadouminou/final-phase-lite](https://github.com/Jadouminou/final-phase-lite) | 64 | آمن | MIT | A free window for the videos you make with Claude Code or OpenCode: watch the AI work, play the video without rendering, circle anything and say what … |
| [frankShan001/CutVoke](https://github.com/frankShan001/CutVoke) | 60 | آمن | MIT | Open-source AI video editor with a built-in MCP server: Claude Code, Codex, Cursor or any MCP client edits the same multi-track timeline you do. Local… |
| [pedroxcardoso/maquina-cortes-gta](https://github.com/pedroxcardoso/maquina-cortes-gta) | 55 | آمن | MIT | Skill do Claude Code: vídeo longo vira vários cortes de Shorts sobre GTA 6 (metade streamer, metade vídeo, legenda palavra por palavra). Remotion + wh… |
| [hahadu4520/vlog-cut](https://github.com/hahadu4520/vlog-cut) | 47 | آمن | NOASSERTION | Narration-driven video editing pipeline for Claude Code · 给 Claude Code 用的「按文案剪辑」流水线 |
| [ops120/video-recap-skills-plus](https://github.com/ops120/video-recap-skills-plus) | 47 | ⚠️ تحذير | MIT | Clip any video into a narration recap with claude code skill｜用claude code skill把任何视频剪辑成中文解说视频，支持剪映导出 |
| [darrenli6/JJKoubo](https://github.com/darrenli6/JJKoubo) | 42 | آمن | NOASSERTION | JJ Koubo (JJ口播) is a local-first collection of video editing Skills for talking-head, interview, knowledge-sharing, and other videos centered on spoke… |
| [Kappaemme-git/codex-video-short-maker-skill](https://github.com/Kappaemme-git/codex-video-short-maker-skill) | 35 | آمن | MIT |  |
| [skailabinfo/claude-video-harness](https://github.com/skailabinfo/claude-video-harness) | 31 | آمن | MIT | Монтаж вертикальных роликов «говорящая голова» в Claude Code + Remotion: клонируй, ответь на вопросы — пайплайн настроится под тебя |
| [jasonlee-breadcrumb/motion-reel](https://github.com/jasonlee-breadcrumb/motion-reel) | 23 | آمن | MIT | Claude Code skill: turn a talking-head recording into a vertical reel with code-built motion graphics. Storyboard, proxy, final. |
| [rtadewald/agent-video-editor](https://github.com/rtadewald/agent-video-editor) | 23 | آمن | none | Meu conjunto de Skills, webapps e workflows para edição de vídeo automatizada com IA |
| [denyakortunov/family-travel-editor](https://github.com/denyakortunov/family-travel-editor) | 21 | آمن | MIT | An AI agent skill for organizing travel footage, planning scenes and revising films in your preferred editor. Not a standalone video editor. |
| [rahlquist/hermes-video-toolchain](https://github.com/rahlquist/hermes-video-toolchain) | 20 | ⚠️ تحذير | NOASSERTION | Complete free/open-source video production pipeline for Hermes Agent: OpenScreen capture + HyperFrames authoring + headless post-processing, wired int… |
| [jincheng2026/jc-remotion-skills](https://github.com/jincheng2026/jc-remotion-skills) | 19 | آمن | NOASSERTION | Remotion Koubo Skill — 口播视频的 AI 成片工作流（Codex / Claude Code 双端）：粗剪+SRT 进，带 MG 包装、音效、母带的成片出 |
| [nomicsadmin/editor-video-ia](https://github.com/nomicsadmin/editor-video-ia) | 19 | آمن | NOASSERTION | Editor de vídeo dentro do Claude Code: manda o vídeo, o briefing e a referência, recebe o reels editado. Corte pela fala, legenda palavra a palavra, t… |
| [onuryildriim/claude-kurgu-atolyesi](https://github.com/onuryildriim/claude-kurgu-atolyesi) | 19 | آمن | MIT | Claude Code ile konuşan-kafa YouTube videolarını kodla kurgulama atölyesi — Remotion + FFmpeg, kendi marka kimliğinle. |
| [davidbfrogman/davecto-cutroom](https://github.com/davidbfrogman/davecto-cutroom) | 18 | آمن | none | Edit your talking-head videos with Claude: a local editor, a notes loop, captions and animations in your own brand. Claude Code plugin for macOS. |
| [d4niel-fr/shdw-video-editor](https://github.com/d4niel-fr/shdw-video-editor) | 17 | آمن | AGPL-3.0 | Open-source AI video editor: DaVinci Resolve-style timeline + Claude Code / Codex agent that writes motion graphics in code, edits, grades, captions &… |
| [jasonc00person/claude-video-effects](https://github.com/jasonc00person/claude-video-effects) | 16 | آمن | NOASSERTION | 17 video effects Claude makes on your own videos. A free Claude Code skill: paste the link into Claude Code and ask for an effect. |
| [ZiadAbdelkarim/beat-synced-edit](https://github.com/ZiadAbdelkarim/beat-synced-edit) | 15 | آمن | MIT | Automatic beat-synced video editing: feed it a song and raw footage, it analyzes beats, energy, and scenes, then cuts a ready-to-post edit. Pure Pytho… |
| [griffinwooldridge/talking-head-editor](https://github.com/griffinwooldridge/talking-head-editor) | 15 | آمن | NOASSERTION | A Claude skill that edits raw talking-head footage: tight cuts, clean voice, captions and motion graphics as code |
| [kajisho5/remotion-ffmpeg-skill](https://github.com/kajisho5/remotion-ffmpeg-skill) | 15 | آمن | MIT | Agent skill that renders measured Remotion motion graphics onto real recordings via ffmpeg-skill, with verified output. |
| [PoetCoderJun/MotionTalk](https://github.com/PoetCoderJun/MotionTalk) | 13 | آمن | NOASSERTION | Speak your ideas. Turn a recording into a concise, polished video with your Agent. 保留原声，让好想法变成好视频。 |
| [cocolayuan/videoclip-AI-skill](https://github.com/cocolayuan/videoclip-AI-skill) | 12 | آمن | MIT | Claude Skill-powered video editing toolkit - 视频全自动剪辑 |
| [Fagan1024/smart-video-editor](https://github.com/Fagan1024/smart-video-editor) | 11 | آمن | MIT | AI video editing skill that watches your footage before cutting. Vision model analyzes every frame, scores usability, drops bad takes, reorders by nar… |
| [brookejlacey/boring-tools](https://github.com/brookejlacey/boring-tools) | 11 | آمن | MIT | Agent-driven video editing where the edit is text. No timeline, no project file, nothing uploaded. ffmpeg + whisper + python, and a SKILL.md your agen… |
| [qingyunAGI/qingyun-cine-skill](https://github.com/qingyunAGI/qingyun-cine-skill) | 11 | آمن | none | qingyun-cine-skill: PLAN-FIRST cinematic video editing Codex skill for trailers, beat-sync edits, promos, and highlights. |
| [yerinsabraham/video-edit-skill](https://github.com/yerinsabraham/video-edit-skill) | 10 | آمن | Apache-2.0 | Drop your raw clips, type /video-edit, get a finished short-form video. Best takes, kinetic captions, words behind you, logos, UI demos, zooms, sound,… |
| [HibaBenzahra/HibAi-Editing-Studio](https://github.com/HibaBenzahra/HibAi-Editing-Studio) | 9 | آمن | NOASSERTION | 🎬 HibAI Studio — a Claude skill that turns your talking video into a ready-to-post reel: silences cut, Darija/Arabic word-by-word captions, motion gra… |
| [ctskool/claude-edit](https://github.com/ctskool/claude-edit) | 8 | آمن | NOASSERTION | A Claude Code skill that edits your talking-head videos beat by beat. Raw take in, your notes at the exact second, a mastered final out. Shorts in six… |
| [ekanshvcpkg/VBASE](https://github.com/ekanshvcpkg/VBASE) | 8 | آمن | MIT | VBASE — a Claude Code plugin that edits your videos. Raw take in, edited video out: cuts, captions, 3D in your hands, camera moves, review room. |
| [vincentventalon/claude-code-video-editing-skill](https://github.com/vincentventalon/claude-code-video-editing-skill) | 8 | آمن | MIT | Les skills Claude Code que j'utilise vraiment sur mes sites et mes vidéos, une nouvelle chaque mardi (montage vidéo, SEO Search Console…) |
| [hahadu4520/newcut-video-clipping-skill](https://github.com/hahadu4520/newcut-video-clipping-skill) | 6 | آمن | MIT | Open-source Codex skill for semantic Chinese video clipping with hooks, captions, cleanup, and FFmpeg rendering |
| [jackjls/jtxvideo-skill](https://github.com/jackjls/jtxvideo-skill) | 6 | آمن | MIT | Codex + HyperFrames 口播视频制作 Skill：按 SRT、结构、分镜、设计、渲染的审核流程生成 AI 金融短视频 |
| [UgurKeskekci/claude-video-kit](https://github.com/UgurKeskekci/claude-video-kit) | 5 | آمن | NOASSERTION | Konuşma videolarını Claude Code ile kurgulamak için skill'ler: yatay kurgu, Reels, X animasyonu ve kodla animasyon. |
| [shasshhaank/ClipIt](https://github.com/shasshhaank/ClipIt) | 5 | آمن | MIT | ClipIt: a Claude skill that turns long videos into short-form clips and clean, beat-synced fan edits (9:16) |

### موشن جرافيك ولوجو (43)

| الريبو | ★ | فحص | ترخيص | الوصف |
|---|---:|---|---|---|
| [diffusionstudio/lottie](https://github.com/diffusionstudio/lottie) | 5,863 | آمن | MIT | Generate production-ready Lottie animations with Claude Code or Codex |
| [nolangz/pixel2motion](https://github.com/nolangz/pixel2motion) | 2,751 | آمن | MIT | AI logo animation skill: turn raster logos into smooth SVG animation, animated HTML demos, GIF/video previews, and motion QA evidence. |
| [alexgreensh/anidoodle](https://github.com/alexgreensh/anidoodle) | 2,619 | آمن | Apache-2.0 | Art and animation, written as code. Illustrations, loops, interactive web art, launch-videos and scored films in dozens of styles, identical on every … |
| [WoYun520/gif-factory](https://github.com/WoYun520/gif-factory) | 2,169 | آمن | MIT | GIF 工厂：按风格制作像素、人物与宠物、粘土吉祥物、光栅卡与动态海报的 GIF Skill。 |
| [pyang5166/gbro-collage-broll](https://github.com/pyang5166/gbro-collage-broll) | 2,091 | آمن | MIT | 半调纸拼贴 B-roll 生成 skill：三闸门审批，Gemini Omni Flash 首尾帧组装动画 \| Editorial halftone paper-collage B-roll agent skill |
| [cclank/lanshu-animated-architecture-diagram](https://github.com/cclank/lanshu-animated-architecture-diagram) | 1,066 | آمن | MIT | Premium hand-drawn animated architecture diagram Codex skill |
| [ythx-101/live-panel-skill](https://github.com/ythx-101/live-panel-skill) | 882 | آمن | MIT | Agent skill + renderer: turn one JSON config (or an Excalidraw file) into an animated architecture diagram — terminal-style live panel or pastel infog… |
| [lazypay/Archscribe](https://github.com/lazypay/Archscribe) | 391 | آمن | MIT | Premium hand-drawn, dark-background animated architecture & process diagrams. Outputs editable .excalidraw + PNG + genuinely animated GIF. Codex/Claud… |
| [YIAN6557/eian-riso-broll](https://github.com/YIAN6557/eian-riso-broll) | 375 | آمن | NOASSERTION | 孔版双色风格的口播信息动画 Skill：逐字稿 → 1080×1920 竖屏 mp4 · Risograph-style info animations for talking-head videos |
| [MegaTroll222/VOX-COLLAGE-BROLL](https://github.com/MegaTroll222/VOX-COLLAGE-BROLL) | 332 | آمن | NOASSERTION | Turn one spoken line into a paper-collage explainer video — Claude Code skill + MaxFusion MCP. English adaptation of gbro-collage-broll by pyang5166. |
| [deenukhan/animation-styles](https://github.com/deenukhan/animation-styles) | 319 | آمن | MIT | 39 animation styles drawn in code with Remotion, as a Claude Code skill. One 5-second chai film in every style, ready to retell with your own story. |
| [HRuiCcc/RuiC-motion-reel](https://github.com/HRuiCcc/RuiC-motion-reel) | 210 | آمن | NOASSERTION | 一句话 brief 生成动态图形 / 动效宣传片 · Agent Skill。时长按 BPM×小节算（12–60 秒），默认 1920×1080；常规宣传片走 remotion/ 模板，特殊质感走自研引擎：2× 超采样矢量/文字、真 3D 点云、丝网印四色分色、普朗克/薄膜干涉物理配色、代码合成配乐… |
| [Liamrjohnston/remotion-motion-graphics-skill](https://github.com/Liamrjohnston/remotion-motion-graphics-skill) | 194 | آمن | MIT | Production-ready Remotion motion graphics skills for AI video workflows |
| [kelvinkn17/skills](https://github.com/kelvinkn17/skills) | 127 | آمن | MIT | Free animation skills for Claude Code and Codex: 3D particle animations and animated isometric icons. |
| [jasonc00person/claude-copy-style](https://github.com/jasonc00person/claude-copy-style) | 122 | آمن | NOASSERTION | Free Claude Code skill: paste any video, Claude copies its editing style into a style card and renders an original example in that style. |
| [lisamsung/agent-meme-forge](https://github.com/lisamsung/agent-meme-forge) | 106 | آمن | MIT | Codex skill that turns one image or text concept into a WeChat-ready Chinese sticker pack people will actually send. Sendability-gated, 4-keypose → 16… |
| [Felpborges/claude-video](https://github.com/Felpborges/claude-video) | 78 | آمن | MIT | Motion graphics com acabamento de estúdio no Claude Code, em português: galeria de estilos, 5 perguntas, perícia da referência e MP4. |
| [fantuan-lab/animated-sticker-studio](https://github.com/fantuan-lab/animated-sticker-studio) | 77 | آمن | MIT | One character image → a full pack of animated chat stickers (WeChat / Telegram / LINE / Discord). Claude Code & Codex skill · 给 AI 一张图，做一整套会动的表情包 |
| [dillydog580/animate-roblox-characters](https://github.com/dillydog580/animate-roblox-characters) | 58 | آمن | MIT | AI-driven Roblox R6/R15 animation skill for Codex and Claude, using authentic Blender rigs, audited keyframing, Roblox export, and verified GIF previe… |
| [ishu86/after-effects-mcp](https://github.com/ishu86/after-effects-mcp) | 57 | آمن | MIT | MCP server that enables AI assistants like Claude to automate Adobe After Effects. Features 70+ tools covering compositions, layers, keyframes, expres… |
| [hughminhphan/motion-kit](https://github.com/hughminhphan/motion-kit) | 56 | آمن | MIT | a claude code skill that makes agent-made video move like a motion designer keyed it: curves per move, timing from distance, reactions not staggers. b… |
| [iart-ai/kinetic-typography-skills](https://github.com/iart-ai/kinetic-typography-skills) | 46 | آمن | MIT | Kinetic typography skills for AI coding agents — turn text into beat-synced, animated type for social, titles, and lyric videos. |
| [kasfulk/effectcraft-motion-skills](https://github.com/kasfulk/effectcraft-motion-skills) | 46 | آمن | MIT | Claude Code skill: JSON spec to vertical 9:16 motion graphics/infographics via effectcraft-cli, themed, with text-derived timing |
| [Felpborges/motion-3d-por-referencia](https://github.com/Felpborges/motion-3d-por-referencia) | 38 | آمن | none | Skill do Claude Code: motion graphics 3D em three.js a partir de uma referência, com Atlas de 18 estilos |
| [AgriciDaniel/claude-gif](https://github.com/AgriciDaniel/claude-gif) | 35 | آمن | MIT | Ultimate GIF creator skill for Claude Code. 6 generation pipelines: Remotion, Veo 3.1, SVG-to-transparent-GIF, FFmpeg, image sequences, AI frames. Pal… |
| [awesome-skills/manim-skill](https://github.com/awesome-skills/manim-skill) | 28 | آمن | MIT | Manim animation skill for Claude Code - create programmatic animations for technical blogs and educational content |
| [liuhaisi2026212-maker/motion-palette-15](https://github.com/liuhaisi2026212-maker/motion-palette-15) | 27 | آمن | NOASSERTION | 十五画境·AI 动画手艺书：教 AI 用代码做 MG 动画短片。说想要什么感觉，AI 来定风格、手法和工具：16 种风格卡（赛博 HUD、综艺花字、像素风、3D 软萌、剪纸皮影等），风格不封顶；Canvas、Three.js、Remotion 镜头卡可以混用，导出带配乐 MP4。Claude Cod… |
| [toufuim/personal-ip-brand-intro-skill](https://github.com/toufuim/personal-ip-brand-intro-skill) | 20 | آمن | MIT | 開源 Codex Skill：用文字、原創插圖或使用者圖片製作個人 IP 品牌開場，支援上傳音樂對拍與無音樂自主節拍。 |
| [sudadom/arabic-motion-graphics-skill](https://github.com/sudadom/arabic-motion-graphics-skill) | 15 | آمن | MIT | Agent skill for Arabic RTL motion graphics — reels, explainers, logo reveals with Remotion |
| [zhenwusw/orca-motion-skill](https://github.com/zhenwusw/orca-motion-skill) | 15 | آمن | MIT | Agent skill for in-scene motion graphics built from abstract, design-token-driven shapes; pairs with orca-transition-skill. |
| [fernandokaraka/remotion-motion-graphics-skill](https://github.com/fernandokaraka/remotion-motion-graphics-skill) | 14 | آمن | MIT | Claude Code skill: build animated motion graphics as real video with Remotion — title cards, lower thirds, overlays with real alpha for Premiere/FCP/C… |
| [liuliu-66-create/ll-video-motion](https://github.com/liuliu-66-create/ll-video-motion) | 14 | آمن | none | Turn Chinese copy into local Remotion motion graphics with a Codex Skill |
| [acelera-agency/html-animation](https://github.com/acelera-agency/html-animation) | 11 | آمن | MIT | Motion graphics as code. An agent skill for building frame-exact animated logos, kinetic typography and brand videos as a single HTML file, then expor… |
| [hubeiqiao/og-video-preview](https://github.com/hubeiqiao/og-video-preview) | 11 | آمن | MIT | Agent skill that turns any approved Open Graph image into a looping og:video. It plays in iMessage, Discord and Telegram link previews, and every othe… |
| [rock3r/cav](https://github.com/rock3r/cav) | 10 | آمن | MIT | Build, check and render Cavalry motion graphics from the terminal: the cav CLI and an agent skill |
| [codie1982/chorono-editor](https://github.com/codie1982/chorono-editor) | 9 | آمن | MIT | Open-source 2D animation editor. Create with Claude Code or Codex via MCP, then refine layers and keyframes visually. |
| [CJ10110425/logo-intro](https://github.com/CJ10110425/logo-intro) | 8 | آمن | MIT | WebGL logo intros from any SVG logo: lens-warped close-up, wordmark reveal, gradient bloom, lock-in ring and shimmer. JS module, single-file HTML, vid… |
| [iart-ai/youtube-video-skills](https://github.com/iart-ai/youtube-video-skills) | 8 | آمن | MIT | Audiogram and YouTube intro/outro skills for Claude Code — brand your channel and repurpose every episode into motion graphics. |
| [Tu-Zhenzhao/pocketworld](https://github.com/Tu-Zhenzhao/pocketworld) | 7 | آمن | MIT | One sentence, one image, a living pixel world. An agent skill for GIFs, videos and transparent web components. |
| [hacimertgokhan/geomotion](https://github.com/hacimertgokhan/geomotion) | 7 | آمن | MIT | Hand-drawn morphing line animations from simple shapes. Zero-dependency JS engine + live studio, CLI, MCP server & Claude skill. Export animated SVG, … |
| [YanKaFei/ascii-h3-director](https://github.com/YanKaFei/ascii-h3-director) | 6 | آمن | MIT | An ASCII / kinetic-typography director for MiniMax H3, with deterministic preview and seam-checked continuation. DSH plugin + portable Agent Skill. |
| [Universaljojo/html-to-mp4](https://github.com/Universaljojo/html-to-mp4) | 5 | آمن | MIT | HTML animations → MP4. For the videos AI models can't do: precise text, pixel-accurate UI, data viz. Zero cost per iteration. Also ships as a Claude C… |
| [antropos17/chatgpt-gif-cinema](https://github.com/antropos17/chatgpt-gif-cinema) | 4 | آمن | NOASSERTION | Turn GPT-generated GIFs into short films. A Codex and Claude Code skill for reviewing cuts, reshooting scenes, and exporting MP4. Includes a no-key de… |

### قصص ورسوم متحركة (39)

| الريبو | ★ | فحص | ترخيص | الوصف |
|---|---:|---|---|---|
| [lemomo-ai/lemo-opuscar](https://github.com/lemomo-ai/lemo-opuscar) | 24,482 | آمن | NOASSERTION | A toolbox of film styles made in code for Claude Code: 99 ready to use, and your own. Each style is a style prompt plus a demo film made entirely in c… |
| [alchaincyf/huashu-art-motion](https://github.com/alchaincyf/huashu-art-motion) | 8,158 | آمن | MIT | 艺术动画skill：35种艺术风格、9种解说语法，用代码让画动起来。 |
| [JohnHeibel/ClaudeAnimationBase](https://github.com/JohnHeibel/ClaudeAnimationBase) | 3,427 | آمن | MIT | A starter kit for animating hand-painted cartoons with Claude: p5.js + p5.brush, the Clawd character, 31 acted emotions and a guide for the model |
| [gnipbao/story-to-handdrawn-video](https://github.com/gnipbao/story-to-handdrawn-video) | 2,576 | آمن | MIT | Agent skill: convert Chinese story copy or ordered images into a hand-drawn diary-comic animation (silent MP4 picture track). |
| [edenfunf/reelmimic](https://github.com/edenfunf/reelmimic) | 2,026 | آمن | MIT | Open-source AI video style cloning for 2D animation. Give it a reference video or YouTube link; Claude Code or Codex agents rebuild its pacing, shots … |
| [ffroliva/gflow-cli](https://github.com/ffroliva/gflow-cli) | 1,435 | آمن | MIT | MCP server and CLI for Google Flow: generate Veo 3.1 and Omni video and Nano Banana / Imagen images from Claude Code, Claude Desktop, Cursor, VS Code,… |
| [tuzhechen2005/opus-video-skills](https://github.com/tuzhechen2005/opus-video-skills) | 608 | آمن | NOASSERTION | Video-making skills for Claude Opus 5.5 in Claude Code — every frame and note generated in code, one skill per style: hand-painted animation, kinetic-… |
| [Lanqiao-Luca/ai-video-marker](https://github.com/Lanqiao-Luca/ai-video-marker) | 552 | آمن | MIT | 🎬 AI 视频制作与 AIGC 创作工作流（AI Video Creation Workflow）｜用 AI 制作视频、像素动画与漫画短片｜分镜、素材、配乐、模板与可运行 Python 示例｜Blender 分层动画与剪映制作方法 |
| [kelano86/what-if-animation](https://github.com/kelano86/what-if-animation) | 448 | آمن | MIT | A free skill for Claude Code and OpenCode (runs on a free model): one topic line in, a finished 15-25 s What If animated episode out. Every frame draw… |
| [lemomo-ai/lemo-animi](https://github.com/lemomo-ai/lemo-animi) | 367 | آمن | NOASSERTION | Stop-motion shorts from one line, made with Codex: eight material styles, puppets drawn by an image model and moved frame by frame in code. 一句话，用 Code… |
| [sevenevesai/riso-windowseat](https://github.com/sevenevesai/riso-windowseat) | 328 | آمن | MIT | Procedural risograph films in single HTML files (Window Seat, Roost and more), with the Claude Code skills, docs and tools to make your own. |
| [liyue-aigc/xianxia-cinematic-video-director](https://github.com/liyue-aigc/xianxia-cinematic-video-director) | 284 | آمن | none | Codex Skill for Eastern xianxia storyboards, camera movement and video continuity. |
| [mromidev/claude-blender-skills](https://github.com/mromidev/claude-blender-skills) | 271 | آمن | MIT | Free Claude skills for realistic Blender animations: full workflows + the real scripts behind my YouTube videos |
| [buildwithhanif/claude-animation-skill](https://github.com/buildwithhanif/claude-animation-skill) | 198 | آمن | MIT | Hand-drawn 2D animation written as code: detail bible, a detailed ant rig, brush/watercolour pen, frame-matched recreation loop, synthesised sound. No… |
| [ChrisHKAI/ChrisHKAI-Video](https://github.com/ChrisHKAI/ChrisHKAI-Video) | 174 | آمن | MIT | Paste a creator's X link, get a short film starring them as a 3D vinyl toy. A video skill for Claude Code, made entirely in code. |
| [unclejobs-ai/motion-video-skill](https://github.com/unclejobs-ai/motion-video-skill) | 173 | آمن | MIT | Agent Skill for 15–90 s motion graphics, promo and character videos: reference analysis, seven stage gates, Remotion and HyperFrames engines. |
| [Mr-funny/hbg-life-simulation](https://github.com/Mr-funny/hbg-life-simulation) | 153 | آمن | MIT | HBG Agent Skill for Chinese life-simulation narrative videos with consistent comic IP, rapid multi-life openings, Edge TTS, synchronized captions, zoo… |
| [thuann-vn/claude-3d-animated-shorts](https://github.com/thuann-vn/claude-3d-animated-shorts) | 103 | آمن | NOASSERTION | Claude skill: vertical 3D animated story Shorts (three.js) in the RicksClips style — real 3D characters, office/home sets, no AI video |
| [yoruuuchan/create-blender-story-video](https://github.com/yoruuuchan/create-blender-story-video) | 96 | آمن | MIT | Agent Skill for resilient Blender story-video production, monitoring, Resolve editing, and verified 4K delivery |
| [iart-ai/javascript-animation-skills](https://github.com/iart-ai/javascript-animation-skills) | 91 | آمن | MIT | Every frame drawn in JavaScript — the Opus 5.5-style animation technique as agent skills: hand-drawn canvas animation, zero image assets, code-synthes… |
| [kodlaciz/yumurta-stili](https://github.com/kodlaciz/yumurta-stili) | 87 | آمن | MIT | 3B dünyada 2B yumurta kafalı karakterler: Claude ile koddan, ölçülmüş stil. three.js + Canvas 2D, Remotion yok. |
| [krishnagoswami52/stickman-skill](https://github.com/krishnagoswami52/stickman-skill) | 86 | آمن | MIT | Claude skill: cinematic stickman story videos as MP4 from code, with a free built-in AI voiceover (no ElevenLabs) |
| [deenukhan/stick-figure-shorts](https://github.com/deenukhan/stick-figure-shorts) | 62 | آمن | none | Claude Code skill: 20-40 s stick-figure story shorts drawn in code (Remotion) and voiced with ElevenLabs |
| [hsynozdamar-byte/cinecode-studio](https://github.com/hsynozdamar-byte/cinecode-studio) | 54 | آمن | MIT | Desktop production panel for cinecode: write an idea, approve a timed script, and Claude Code makes the film on your machine. Revise, edit with HyperF… |
| [deenukhan/story-animator](https://github.com/deenukhan/story-animator) | 45 | آمن | MIT | Claude Code skill: turn a one-line idea into a narrated 2D animated story video. Every frame drawn in code (Remotion), voiced with ElevenLabs. |
| [liangdabiao/story-handdrawn-remotion](https://github.com/liangdabiao/story-handdrawn-remotion) | 41 | آمن | none | 视频SKILL: 把一段 中文/英文 故事文本变成  「手绘日记漫画风」竖屏视频。  核心方法论：**不是把一张漂亮图配文字朗读，而是把每句故事拆成「文字 → 黑白画稿 → 彩色插画」三阶段横向擦除揭示，让一句话被画出三次。 |
| [zakariaf/cinecode](https://github.com/zakariaf/cinecode) | 40 | آمن | MIT | Animated films made entirely by code: a Claude Code plugin. Describe a film, and Claude writes, animates, scores and renders it. |
| [BetaVersionHQ/beta-version-blox-studio](https://github.com/BetaVersionHQ/beta-version-blox-studio) | 39 | آمن | MIT | Turn an idea or your own script into a 9:16 blocky 3D animated short with Claude Code and Blender. |
| [AllenAI2014/remotion-guofeng-starter](https://github.com/AllenAI2014/remotion-guofeng-starter) | 37 | آمن | NOASSERTION | 国风纸片动画：Remotion 风格资产库 + 制作流程 Skill。给 AI 一首诗/成语，照这套国风纸片拼贴风格从零出片，全程代码渲染不进剪辑。 |
| [JimLiu/taohuayuan](https://github.com/JimLiu/taohuayuan) | 32 | آمن | none | 桃花源记 3D 网页 |
| [AsadMoulviDev/reel-video](https://github.com/AsadMoulviDev/reel-video) | 31 | آمن | MIT | Create AI videos with Claude Code, Codex, Cursor, and Grok Build, with no extra generation fees beyond the plans you already pay for |
| [garycaogan/gary-pixel-diary](https://github.com/garycaogan/gary-pixel-diary) | 24 | آمن | MIT | 用代码复刻“像素角色 + 对话框”类爆款视频：分集 JSON → HyperFrames 出片，附 Claude Code 复刻方法 skill |
| [i-afaqrashid/claude-animation-studio](https://github.com/i-afaqrashid/claude-animation-studio) | 19 | آمن | NOASSERTION | Claude Code plugin: animated short films where every frame is drawn in code and the music is synthesized in code, perfectly synced. |
| [yenceesanjeev/2d-character-sketch](https://github.com/yenceesanjeev/2d-character-sketch) | 19 | ⚠️ تحذير | MIT | Agent skill: build simple 2D cartoon characters, make them talk, and render short sketch videos. Drawn in code, rendered locally. |
| [kelano86/style-short](https://github.com/kelano86/style-short) | 17 | ⚠️ غير مفحوص | MIT | A free Claude Code skill: make an animated Short in any channel's style from three of its videos and your own idea, keep their rules, make the rest yo… |
| [codewithsiddique-04/3d-video-studio](https://github.com/codewithsiddique-04/3d-video-studio) | 15 | آمن | none | Free Claude Code skill: 3D animated cartoon Shorts made entirely in code (three.js), with review gates at every stage and Cartesia voiceover |
| [LetMeHappyCode/auto-video-agent](https://github.com/LetMeHappyCode/auto-video-agent) | 13 | آمن | none | 自动流水线化生成成套「分镜插画提示词 → AI 生图 → 拼接成片」的视频，基于 Agent / Skill / Workflow 编排。 |
| [taylorzhou16/video-gen](https://github.com/taylorzhou16/video-gen) | 9 | آمن | none | AI Video Editing Skill for Claude Code |
| [huynhcongdac/story-video-skill](https://github.com/huynhcongdac/story-video-skill) | 8 | آمن | MIT | Skill cho AI agent: tạo video truyện kể chuyện 3–5 phút bằng ảnh AI, nhân vật giữ nguyên mặt qua mọi cảnh. |

### فيديو كليب وموسيقى (22)

| الريبو | ★ | فحص | ترخيص | الوصف |
|---|---:|---|---|---|
| [JohnHeibel/PDoomVideo](https://github.com/JohnHeibel/PDoomVideo) | 3,042 | آمن | none | Source code for the Claude Opus 5.5 music video for I'm Upping My P(doom) |
| [EGSECDA/vocaloid-style-mv-pipeline](https://github.com/EGSECDA/vocaloid-style-mv-pipeline) | 325 | آمن | MIT | Production pipeline and Claude Code skill for Vocaloid-style hand-drawn (手書き) lyric music videos: deterministic Canvas2D/WebGL2 animation engine, JIZU… |
| [Joker-chichi/claude-mv-skill](https://github.com/Joker-chichi/claude-mv-skill) | 281 | آمن | NOASSERTION | Claude Code skill for hand-painted animation and lyric music videos |
| [10291124jcjc-dotcom/ancient-rap-battle](https://github.com/10291124jcjc-dotcom/ancient-rap-battle) | 251 | آمن | MIT | 古人说唱 Battle：一句话做一期 AI 历史人物说唱对决视频的 Claude Code Skill（Suno + Midjourney + MiniMax H3 对口型） |
| [Win-Hao/music-mv](https://github.com/Win-Hao/music-mv) | 214 | آمن | MIT | 用 AI 写代码给一首歌做音乐 MV 的 agent skill：听懂歌 → 定画风 → 画角色 → 剧本分镜 → 先出草图再做整片 → 看片修改。每一帧都是代码画的，不是视频生成；不限模型。 |
| [Rain-dust/paper-vinyl](https://github.com/Rain-dust/paper-vinyl) | 116 | آمن | MIT | 唱片折纸 · A renderable Agent Skill for stylus-triggered paper dioramas, dual-track cues, and Blender shorts. |
| [lintsinghua/paint-mv-skills](https://github.com/lintsinghua/paint-mv-skills) | 103 | آمن | NOASSERTION | Agent skills that turn a song and its lyrics into a hand-painted watercolour music video (p5.brush + headless Chrome + ffmpeg), following PDoomVideo's… |
| [ledbetterljoshua/functional-emotions-video](https://github.com/ledbetterljoshua/functional-emotions-video) | 82 | آمن | MIT | A painted music video for "Functional Emotions", made by Claude Opus 5.5: custom GPU brushstroke renderer, storyboard, and 7 parallel chapter agents. |
| [archerzjp-dev/lyric-mv-kit](https://github.com/archerzjp-dev/lyric-mv-kit) | 42 | آمن | MIT | 代码 MV 创作包：用 Suno v6 写歌，用 HyperFrames 做逐字踩拍的歌词 MV（起步工程 + 工具 + Claude Code 导演技能 + 教程） |
| [SyanChen7/dancing-notes](https://github.com/SyanChen7/dancing-notes) | 39 | آمن | MIT | Dancing Notes · 跳跃的音符 — A Remotion music visualization Agent Skill by 言说新事. |
| [IdkwhatImD0ing/claude-music-videos](https://github.com/IdkwhatImD0ing/claude-music-videos) | 24 | آمن | MIT | Music videos made with Claude in Claude Code, every frame rendered from code: a Blender tabletop miniature (P(doom)) and a League of Legends montage (… |
| [022512db-netizen/rhythm-dancer-video](https://github.com/022512db-netizen/rhythm-dancer-video) | 19 | آمن | MIT | 一张角色图 → 绿幕跳舞视频 + 代码搭建的踩点舞台与配乐，渲染成 MP4 的 Agent Skill |
| [TheMarco/claude-music-video](https://github.com/TheMarco/claude-music-video) | 15 | آمن | MIT | Claude Code plugin that makes complete music videos from a song: beat-grid analysis, archive or your own footage, optional AI clips through any video … |
| [10291124jcjc-dotcom/guiji-marble-video](https://github.com/10291124jcjc-dotcom/guiji-marble-video) | 13 | آمن | none | Codex Skill for music-synced 3D marble videos in Blender |
| [chenqianshinian/music-mv-studio](https://github.com/chenqianshinian/music-mv-studio) | 12 | آمن | MIT | 音乐视频（MV）制作 Agent Skill：把「一首歌 + 一份歌词」做成竖版 MV —— 导演方法 + 跑过七首长片的生成管线 + 像素级质检 + 41 条真实踩坑清单｜Music-video (MV) production skill for AI agents |
| [latent-variable/deep-learning-birthday](https://github.com/latent-variable/deep-learning-birthday) | 9 | آمن | MIT | Happy Birthday to Me (Self-Supervised): a riso-print music video for AlexNet's 14th birthday, made with local open models and Claude |
| [neelnanda-io/dont-go-quiet-on-me](https://github.com/neelnanda-io/dont-go-quiet-on-me) | 9 | آمن | NOASSERTION | Don't Go Quiet On Me: a song and hand-drawn-in-code music video about the history of mech interp, made with Claude Opus 5.5 and Suno v6 |
| [10291124jcjc-dotcom/xp-desktop-mv](https://github.com/10291124jcjc-dotcom/xp-desktop-mv) | 8 | ⚠️ تحذير | none | Claude Code skill: turn a music-video clip into a beat-synced Windows XP desktop screen recording (example: APT. -> Pinkdows XP) |
| [BuzyOwl/song-video-director](https://github.com/BuzyOwl/song-video-director) | 8 | آمن | MIT | Claude Code skill: direct and build code-rendered music videos (Remotion, p5.js, three.js) |
| [bishpls/animation-pipeline](https://github.com/bishpls/animation-pipeline) | 7 | آمن | none | Films made with Claude Code: songs, cut-paper riso animation, kinetic type, all in code. First work: OPEN ALL NIGHT (a love song for the ads). |
| [BusyBee3333/viral-video-edit-skills](https://github.com/BusyBee3333/viral-video-edit-skills) | 5 | آمن | MIT | Claude/Codex skills for beat-synced, effect-integrated short-form music video edits: song analysis, footage sourcing/QA, hook writing, onset-locked cu… |
| [famfamfam/code-cartoon](https://github.com/famfamfam/code-cartoon) | 5 | آمن | MIT | Claude Code skill that makes animated videos by writing code: cartoons, explainers, music clips. Every frame is drawn by a program (canvas, three.js) … |

### سكريبت وتعلّم (10)

| الريبو | ★ | فحص | ترخيص | الوصف |
|---|---:|---|---|---|
| [jtydhr88/screenwriting-skills](https://github.com/jtydhr88/screenwriting-skills) | 2,249 | آمن | MIT | Professional agent skills for screenwriting, television writing and dramaturgy |
| [eternityspring/reelbench-skills](https://github.com/eternityspring/reelbench-skills) | 1,271 | آمن | Apache-2.0 | Learning notes and tooling skills for AI video - AI 视频相关的学习与工具 skill |
| [gnipbao/minimax-h3-video-reverse-skill](https://github.com/gnipbao/minimax-h3-video-reverse-skill) | 356 | آمن | MIT | MiniMax H3 视频反推 Skill：真实镜头、首帧与动态提示词、AUTO/T2VA/I2V/DUAL，附中文教程与验证工具。 |
| [wyuzhi/qisi-video-remix](https://github.com/wyuzhi/qisi-video-remix) | 200 | آمن | MIT | 视频创意改编 Agent Skill：参考视频 → 剧本 → 分镜 → 分段生成提示词。By qisi. |
| [adityaarsharma/youtube-marketing-skills](https://github.com/adityaarsharma/youtube-marketing-skills) | 94 | آمن | MIT | Open-source agent-agnostic YouTube growth toolkit — 21 AI commands + live channel MCP. Works with Claude Code, Cursor, Codex, Windsurf, Gemini CLI & a… |
| [wocha-xiaoli/video-shot-analysis-feishu](https://github.com/wocha-xiaoli/video-shot-analysis-feishu) | 49 | آمن | MIT | 视频拉片到飞书 Base：自动抽帧、逐镜头分析、倒推分镜与视频生成提示词的 Codex/OpenCode skill |
| [liuliu-66-create/ll-video-decomposer](https://github.com/liuliu-66-create/ll-video-decomposer) | 27 | آمن | MIT | 专业的五层视频拆解 Codex Skill：支持视频链接、本地媒体和逐字稿。 |
| [chenmisss/laoxu-video-script](https://github.com/chenmisss/laoxu-video-script) | 16 | آمن | MIT | 老徐·自媒体起号方法论 skill：定位/选题/破立合成稿/五维诊断/去车轱辘话/112条母题库。零基础起号，Claude Code/Codex skill。 |
| [sharon-laicc/viral-video-decomposer](https://github.com/sharon-laicc/viral-video-decomposer) | 16 | آمن | MIT | 拆解爆款短视频，生成镜头级拉片、爆款机制、AI 生产蓝图和视频生成 brief 的 Codex/Claude skill。｜A Codex/Claude skill for decomposing hot short videos into shot-by-shot analysis, reusab… |
| [erduo1998-cell/video-script-builder](https://github.com/erduo1998-cell/video-script-builder) | 15 | آمن | MIT | 把中文视频逐字稿转换为可执行 HyperFrames 分镜规格的 AI Agent Skill |

### أفاتار ومقدّم رقمي (9)

| الريبو | ★ | فحص | ترخيص | الوصف |
|---|---:|---|---|---|
| [cclank/lanshu-create-ai-presenter-video](https://github.com/cclank/lanshu-create-ai-presenter-video) | 3,101 | آمن | MIT | Provider-neutral Codex Skill for producing verified AI presenter videos from a script and an authorized presenter image. |
| [heygen-com/skills](https://github.com/heygen-com/skills) | 584 | آمن | MIT | HeyGen AI agent skills — avatar creation and video production via the v3 Video Agent pipeline |
| [Upload-Post/avatar-mix](https://github.com/Upload-Post/avatar-mix) | 142 | آمن | MIT | Generate 16:9 & 9:16 videos with your HeyGen avatar, animated backgrounds (HyperFrames), music, SFX and Hormozi captions — then publish them to every … |
| [Kanvis-chen/kanvis-video](https://github.com/Kanvis-chen/kanvis-video) | 55 | آمن | MIT | Kanvis Video: open-source Codex Skills and a local Kanvis Studio workspace for turning long-form content into editable video projects. |
| [AgriciDaniel/lipnardo](https://github.com/AgriciDaniel/lipnardo) | 26 | آمن | NOASSERTION | HeyGen avatar video generation skill for Claude Code. Batch, templates, translation, photo avatars, TTS. Stdlib-only Python. |
| [zlong6943-commits/football-prediction-avatar-video](https://github.com/zlong6943-commits/football-prediction-avatar-video) | 9 | آمن | none | Codex skill for verified Chinese football prediction avatar videos with official logos, captions, motion graphics, and approval gates. |
| [beatra-ai/talking-avatar-video-skill](https://github.com/beatra-ai/talking-avatar-video-skill) | 8 | آمن | MIT-0 | Talking avatar video agent skill for Claude Code, Cursor, Codex, Windsurf, Cline & OpenClaw: turn one portrait and a script or voice track into an AI … |
| [xinyiqin/X2V-AI-Images-Videos-skill](https://github.com/xinyiqin/X2V-AI-Images-Videos-skill) | 8 | آمن | none | [LightX2V](https://x2v.light-ai.top) integration for [OpenClaw](https://openclaw.ai) — image generation (t2i/i2i), video (t2v/i2v/s2v), TTS, and voice… |
| [puntorigen/avatar-skills](https://github.com/puntorigen/avatar-skills) | 7 | آمن | MIT | Cloud-based agent skills for creating AI avatar talking-head videos and short-form reels (skills.sh format) |

## المهارات جوه الحزم (196)


### [Mort1d/motion-graphics-skills](https://github.com/Mort1d/motion-graphics-skills) (1)

| المهارة | عندك | التكلفة | الوصف |
|---|---|---|---|
| [motion-graphics](https://github.com/Mort1d/motion-graphics-skills/tree/HEAD/skills/motion-graphics) | ✓ `mg-showreel-motion-graphics` |  | Creates showreel-grade motion graphics videos entirely from code — HTML scenes rendered frame by frame in headless Chrome with real motion blur, plus an origina… |

### [Neelshah1810/Claude-Video-Skills](https://github.com/Neelshah1810/Claude-Video-Skills) (11)

| المهارة | عندك | التكلفة | الوصف |
|---|---|---|---|
| [brand-film](https://github.com/Neelshah1810/Claude-Video-Skills/tree/HEAD/brand-film) |  |  | Create a cinematic BRAND FILM as one self-contained HTML file: a manifesto told in few, beautiful words, colour-field or photo panels with slow Ken Burns moves,… |
| [data-story](https://github.com/Neelshah1810/Claude-Video-Skills/tree/HEAD/data-story) |  |  | Create a compelling DATA STORY VIDEO as one self-contained HTML file: big counters, bar charts that grow and annotate themselves, line charts that draw with a m… |
| [event-promo](https://github.com/Neelshah1810/Claude-Video-Skills/tree/HEAD/event-promo) |  |  | Create an energetic EVENT PROMO VIDEO as one self-contained HTML file: the event name popping in, date, time and place, speaker cards, the agenda, a 3-2-1 count… |
| [explainer-video](https://github.com/Neelshah1810/Claude-Video-Skills/tree/HEAD/explainer-video) |  |  | Create a clear, memorable EXPLAINER VIDEO as one self-contained HTML file: problem → how it works → proof → next step, told with kinetic typography, animated di… |
| [feature-update](https://github.com/Neelshah1810/Claude-Video-Skills/tree/HEAD/feature-update) |  |  | Create a crisp FEATURE UPDATE / WHAT'S NEW / RELEASE NOTES VIDEO as one self-contained HTML file: a release header, each new feature with a NEW badge, a one-lin… |
| [launch-film](https://github.com/Neelshah1810/Claude-Video-Skills/tree/HEAD/launch-film) |  |  | Create a cinematic product or feature LAUNCH FILM as one self-contained HTML video (kinetic typography, motion graphics, rebuilt product UI, a synthesized score… |
| [motion-film](https://github.com/Neelshah1810/Claude-Video-Skills/tree/HEAD/motion-film) |  |  | Create professional launch films, product explainer videos, app walkthroughs and kinetic-typography motion graphics as ONE self-contained HTML file (1920×1080 t… |
| [product-walkthrough](https://github.com/Neelshah1810/Claude-Video-Skills/tree/HEAD/product-walkthrough) |  |  | Create a polished PRODUCT WALKTHROUGH or app tour video as one self-contained HTML file: the real UI rebuilt in HTML/CSS inside a browser frame, a smooth zoom c… |
| [social-ad](https://github.com/Neelshah1810/Claude-Video-Skills/tree/HEAD/social-ad) | ✓ `ad-social-vertical` |  | Create scroll-stopping SOCIAL ADS and SHORT-FORM VIDEOS (Reels, TikTok, Shorts, LinkedIn, X, story ads, bumpers) as one self-contained HTML file, vertical 1080×… |
| [testimonial-video](https://github.com/Neelshah1810/Claude-Video-Skills/tree/HEAD/testimonial-video) |  |  | Create a trustworthy TESTIMONIAL / CUSTOMER STORY VIDEO as one self-contained HTML file: the customer's real quote revealed at reading pace with the key phrase … |
| [tutorial-video](https://github.com/Neelshah1810/Claude-Video-Skills/tree/HEAD/tutorial-video) |  |  | Create a clear step-by-step TUTORIAL or HOW-TO VIDEO as one self-contained HTML file: a numbered step HUD with progress, the real UI rebuilt in HTML/CSS, a zoom… |

### [charlie947/motion-graphics-skills](https://github.com/charlie947/motion-graphics-skills) (15)

| المهارة | عندك | التكلفة | الوصف |
|---|---|---|---|
| [animated-chart](https://github.com/charlie947/motion-graphics-skills/tree/HEAD/skills/animated-chart) |  |  | Make a looping animated chart for LinkedIn or a newsletter in code with Claude Code. Bars that become a line, a number that counts up, a before and after. Every… |
| [apple-launch-film](https://github.com/charlie947/motion-graphics-skills/tree/HEAD/skills/apple-launch-film) |  |  | Rebuild an Apple-style Mac launch film entirely in code with Claude Code. A thin menu bar, the black notch growing into widgets one scene at a time, full-screen… |
| [brand-intake](https://github.com/charlie947/motion-graphics-skills/tree/HEAD/skills/brand-intake) | ✓ `mg-brand-intake` |  | The setup step every other skill in this pack reads. A short interview plus 3 to 5 reference frames becomes two files in your project, brand.md (who you are, wh… |
| [launch-video](https://github.com/charlie947/motion-graphics-skills/tree/HEAD/skills/launch-video) | ✓ `mg-launch-video` |  | Make a 30-45 second product launch video in code with Claude Code, the kind SaaS companies post on launch day. One sentence split across scenes, real product sc… |
| [loop-cover](https://github.com/charlie947/motion-graphics-skills/tree/HEAD/skills/loop-cover) |  |  | Turn a newsletter or blog cover into a seamless looping GIF at 896 x 640, 180 frames at 20fps. Only the one element you name moves, the loop is rotated so frame… |
| [milestone-reveal](https://github.com/charlie947/motion-graphics-skills/tree/HEAD/skills/milestone-reveal) |  |  | Make a 12-second looping milestone clip in code with Claude Code. Thousands of tiny points drift like a night sky, pull together into your real number (follower… |
| [model-showdown](https://github.com/charlie947/motion-graphics-skills/tree/HEAD/skills/model-showdown) |  |  | Give the same motion brief to three AI models, keep each first try, render all three the same way and stack them into one comparison video with model names and … |
| [motion-brief-writer](https://github.com/charlie947/motion-graphics-skills/tree/HEAD/skills/motion-brief-writer) |  |  | Turns a rough idea for an animated graphic into a precise build brief for Claude Code, in your own brand. Asks for anything essential first (exact numbers, size… |
| [motion-effects](https://github.com/charlie947/motion-graphics-skills/tree/HEAD/skills/motion-effects) | ✓ `mg-motion-effects` |  | Build any of 16 premium motion effects from scratch in your own brand, as one 8-second looping HTML file with window.seek(seconds) so it exports frame-exact to … |
| [motion-prompt-writer](https://github.com/charlie947/motion-graphics-skills/tree/HEAD/skills/motion-prompt-writer) |  |  | Write a complete 8-part Claude Motion prompt (The bar, Format, The one rule, Look, Motion, Never, Before you finish, The scene) for one short looping motion gra… |
| [newsletter-promo](https://github.com/charlie947/motion-graphics-skills/tree/HEAD/skills/newsletter-promo) |  |  | Turn a newsletter edition into a 12-20 second promo clip for LinkedIn, Instagram or X that drives people to read and subscribe. Hook question, three proof frame… |
| [reel-export](https://github.com/charlie947/motion-graphics-skills/tree/HEAD/skills/reel-export) | ✓ `mg-reel-export` |  | Turn any horizontal or square motion video into a 1080 x 1920 Instagram Reel or TikTok that uploads cleanly. Headline and logos inside the safe zone, H.264, yuv… |
| [reference-to-motion](https://github.com/charlie947/motion-graphics-skills/tree/HEAD/skills/reference-to-motion) |  |  | Turn references you admire into a scene-by-scene Claude Motion prompt for your own topic and brand. Takes a video for the moves (screenshots, frames or a contac… |
| [title-sequence-3d](https://github.com/charlie947/motion-graphics-skills/tree/HEAD/skills/title-sequence-3d) | ✓ `mg-title-sequence-3d` |  | Make a cinematic 3D title sequence (8-15 seconds) in code with Claude Code and Three.js. A camera moves through a lit scene, such as a rainy street at night wit… |
| [vox-explainer](https://github.com/charlie947/motion-graphics-skills/tree/HEAD/skills/vox-explainer) |  |  | Make a short Vox-style documentary explainer (30-60 seconds) entirely in code with Claude Code. Torn paper, halftone texture, bold condensed type, motion on two… |

### [heygen-com/hyperframes](https://github.com/heygen-com/hyperframes) (16)

| المهارة | عندك | التكلفة | الوصف |
|---|---|---|---|
| [canopy-part-title](https://github.com/heygen-com/hyperframes/tree/HEAD/registry/blocks/canopy-part-title) |  |  | Leaves sweep through the frame and part to reveal the headline. HyperFrames block, 1920×1080, 12s, 11 variables. |
| [code-slice-hero](https://github.com/heygen-com/hyperframes/tree/HEAD/registry/blocks/code-slice-hero) |  |  | A tiled headline surface flips cell by cell under a sweeping depth field to reveal the rear headline. HyperFrames block, 1920×1080, 8s, 18 variables. |
| [cuboid-carousel](https://github.com/heygen-com/hyperframes/tree/HEAD/registry/blocks/cuboid-carousel) |  |  | A chain of bevelled cuboids rides a travelling wave as a content carousel. HyperFrames block, 1920×1080, 6.666666666666667s, 40 variables. |
| [figma](https://github.com/heygen-com/hyperframes/tree/HEAD/skills/figma) |  |  | Bring Figma into a HyperFrames video - rendered assets, brand tokens, components, storyboard frames as reconstructed motion (frames read as states, not slides),… |
| [frost-sequence-camera-orbit](https://github.com/heygen-com/hyperframes/tree/HEAD/registry/blocks/frost-sequence-camera-orbit) |  |  | An orbiting camera follows an ice logo as it breaks apart, reforms into two text moments, and fades. HyperFrames block, 1920×1080, 22.5s, 216 variables. |
| [glass-shard-title](https://github.com/heygen-com/hyperframes/tree/HEAD/registry/blocks/glass-shard-title) |  |  | Glass shards fly in through fog and tile themselves into the headline. HyperFrames block, 1920×1080, 12.16s, 19 variables. |
| [hyperframes](https://github.com/heygen-com/hyperframes/tree/HEAD/skills/hyperframes) | ✓ `hyperframes` |  | Read first to make, edit, animate or render any video with HyperFrames (HTML rendered to video), including launch films, explainers, music videos, charts, maps,… |
| [hyperframes-cli](https://github.com/heygen-com/hyperframes/tree/HEAD/skills/hyperframes-cli) |  |  | HyperFrames CLI - scaffold, check frames, edit timelines, preview, render, share and project history; read JSON and recover from failures. |
| [hyperframes-registry](https://github.com/heygen-com/hyperframes/tree/HEAD/skills/hyperframes-registry) | ✓ `hyperframes-registry` |  | About 450 ready-made HyperFrames blocks and components installed as editable source - transitions, overlays, titles, kinetic type, captions, charts, map overlay… |
| [media-use](https://github.com/heygen-com/hyperframes/tree/HEAD/skills/media-use) |  |  | Get or make any media for a HyperFrames video - music, sound effects, images, icons, logos, voiceover, avatar and generated video, transcripts, cutouts, colour … |
| [orbit-card](https://github.com/heygen-com/hyperframes/tree/HEAD/registry/blocks/orbit-card) |  |  | A single feature card orbits a dot sphere on approved Blender camera motion. HyperFrames block, 1920×1080, 10s, 4 variables. |
| [remotion-to-hyperframes](https://github.com/heygen-com/hyperframes/tree/HEAD/skills/remotion-to-hyperframes) |  |  | Bring existing video code or footage into HyperFrames and verify it frame by frame against the original - Remotion first, also Motion Canvas, Lottie, Three.js, … |
| [reverse-any-video](https://github.com/heygen-com/hyperframes/tree/HEAD/skills/reverse-any-video) |  |  | Rebuild any video file as an editable HyperFrames project - motion graphics, talking heads, live action or AI-generated footage - checked against the original f… |
| [slideshow](https://github.com/heygen-com/hyperframes/tree/HEAD/skills/slideshow) |  |  | Build a HyperFrames slideshow to present live - slides, fragment reveals, branching hotspots and presenter mode with speaker notes, served by `hyperframes prese… |
| [style-sampling](https://github.com/heygen-com/hyperframes/tree/HEAD/skills/style-sampling) |  |  | Make a new episode in a proven video style - Collage Explainer, Finance Explainer, Animated Science Explainer, 3D Brand Explainer, 3D True Crime - on the person… |
| [wireframe-portal-title](https://github.com/heygen-com/hyperframes/tree/HEAD/registry/blocks/wireframe-portal-title) |  |  | A wireframe portal bursts open, the title comes through, then its letters swap into a second phrase. HyperFrames block, 1920×1080, 8s, 9 variables. |

### [iart-ai/ad-video-skills](https://github.com/iart-ai/ad-video-skills) (3)

| المهارة | عندك | التكلفة | الوصف |
|---|---|---|---|
| [ad-creative-video](https://github.com/iart-ai/ad-video-skills/tree/HEAD/skills/ad-creative-video) | ✓ `ad-creative-video` |  | This skill should be used when the user asks to "make a video ad", "create an animated ad", "build a performance/UGC-style ad", "batch-produce ad creative varia… |
| [launch-video](https://github.com/iart-ai/ad-video-skills/tree/HEAD/skills/launch-video) | ✓ `mg-launch-video` |  | This skill should be used when the user asks to "make a launch video", "create a product hype/sizzle film", "build a teaser/trailer for a drop", "do a reveal mo… |
| [testimonial-video](https://github.com/iart-ai/ad-video-skills/tree/HEAD/skills/testimonial-video) |  |  | This skill should be used when the user asks to "make an animated testimonial", "create a quote video", "build a review video", "turn a customer testimonial int… |

### [iart-ai/b-roll-skills](https://github.com/iart-ai/b-roll-skills) (1)

| المهارة | عندك | التكلفة | الوصف |
|---|---|---|---|
| [talking-head-b-roll](https://github.com/iart-ai/b-roll-skills/tree/HEAD/skills/talking-head-b-roll) |  |  | Add b-roll motion graphics to a talking-head video. Transcribes the recording with word timings, decides line by line when the speaker is shown, when a graphic … |

### [iart-ai/data-animation-skills](https://github.com/iart-ai/data-animation-skills) (3)

| المهارة | عندك | التكلفة | الوصف |
|---|---|---|---|
| [animated-infographic](https://github.com/iart-ai/data-animation-skills/tree/HEAD/skills/animated-infographic) |  |  | This skill should be used when the user asks to "make an animated infographic", "create an infographic video", "build an infographic animation", "animate an exp… |
| [chart-animation](https://github.com/iart-ai/data-animation-skills/tree/HEAD/skills/chart-animation) |  |  | This skill should be used when the user asks to "make a bar chart race", "turn a CSV into a video", "build an animated data visualization", "create an animated … |
| [presentation-video](https://github.com/iart-ai/data-animation-skills/tree/HEAD/skills/presentation-video) |  |  | This skill should be used when the user asks to "make an animated presentation", "turn a pitch deck into a video", "convert slides/a deck to video", "make a pre… |

### [iart-ai/ecommerce-video-skills](https://github.com/iart-ai/ecommerce-video-skills) (3)

| المهارة | عندك | التكلفة | الوصف |
|---|---|---|---|
| [photo-slideshow](https://github.com/iart-ai/ecommerce-video-skills/tree/HEAD/skills/photo-slideshow) |  |  | This skill should be used when the user asks to "make a photo slideshow", "turn photos into a video", "create a photo montage video", "make a picture slideshow … |
| [product-demo-video](https://github.com/iart-ai/ecommerce-video-skills/tree/HEAD/skills/product-demo-video) |  |  | This skill should be used when the user asks to "make a product demo video", "create an app demo video", "build a feature announcement video", "do a SaaS demo",… |
| [promo-video](https://github.com/iart-ai/ecommerce-video-skills/tree/HEAD/skills/promo-video) |  |  | This skill should be used when the user asks to "make a sale video", "create a promo video", "build a discount/percentage-off reveal", "animate a was→now price … |

### [iart-ai/explainer-video-skills](https://github.com/iart-ai/explainer-video-skills) (5)

| المهارة | عندك | التكلفة | الوصف |
|---|---|---|---|
| [diagram-animation](https://github.com/iart-ai/explainer-video-skills/tree/HEAD/skills/diagram-animation) |  |  | This skill should be used when the user asks to "animate this diagram", "build a flowchart that reveals step by step", "animate an architecture/sequence diagram… |
| [explainer-video](https://github.com/iart-ai/explainer-video-skills/tree/HEAD/skills/explainer-video) |  |  | This skill should be used when the user asks to "make an explainer video", "turn this into a short explainer", "write a script and storyboard for a product vide… |
| [isometric-animation](https://github.com/iart-ai/explainer-video-skills/tree/HEAD/skills/isometric-animation) |  |  | This skill should be used when the user asks to "make an isometric animation", "build a 2.5D isometric scene", "create an isometric infographic", "animate an ex… |
| [whiteboard-animation](https://github.com/iart-ai/explainer-video-skills/tree/HEAD/skills/whiteboard-animation) |  |  | This skill should be used when the user asks to "make a whiteboard animation", "draw-on explainer", "VideoScribe style", "hand-drawn explainer video", "animate … |
| [wrapped-video](https://github.com/iart-ai/explainer-video-skills/tree/HEAD/skills/wrapped-video) |  |  | This skill should be used when the user asks to "make a Spotify Wrapped style video", "build a year in review / year-in-review video", "create a personalized da… |

### [iart-ai/freelance-motion-skills](https://github.com/iart-ai/freelance-motion-skills) (5)

| المهارة | عندك | التكلفة | الوصف |
|---|---|---|---|
| [brand-motion-guidelines](https://github.com/iart-ai/freelance-motion-skills/tree/HEAD/skills/brand-motion-guidelines) |  |  | This skill should be used when the user asks to "write motion guidelines", "create a brand motion system", "define easing and timing tokens", "document our anim… |
| [client-revisions](https://github.com/iart-ai/freelance-motion-skills/tree/HEAD/skills/client-revisions) |  |  | This skill should be used when the user asks to "stop scope creep", "limit revision rounds", "write SOW revision language", "the client keeps asking for changes… |
| [creative-brief](https://github.com/iart-ai/freelance-motion-skills/tree/HEAD/skills/creative-brief) |  |  | This skill should be used when the user asks to "write a creative brief", "build a motion brief", "the client doesn't know what they want", "turn this vague cli… |
| [motion-pricing](https://github.com/iart-ai/freelance-motion-skills/tree/HEAD/skills/motion-pricing) |  |  | This skill should be used when the user asks to "quote a motion project", "estimate this animation job", "how much should I charge for this video", "what's my d… |
| [video-delivery-specs](https://github.com/iart-ai/freelance-motion-skills/tree/HEAD/skills/video-delivery-specs) |  |  | This skill should be used when the user asks "what are the specs for Instagram Reels / TikTok / YouTube / broadcast", "export settings for social", "what aspect… |

### [iart-ai/generative-illustration-skills](https://github.com/iart-ai/generative-illustration-skills) (1)

| المهارة | عندك | التكلفة | الوصف |
|---|---|---|---|
| [generative-illustration](https://github.com/iart-ai/generative-illustration-skills/tree/HEAD/skills/generative-illustration) |  |  | This skill should be used when the user asks to "make an animated illustration", "animate an illustration", "make a generative motion piece" / "动态平面", "turn AI-… |

### [iart-ai/javascript-animation-skills](https://github.com/iart-ai/javascript-animation-skills) (2)

| المهارة | عندك | التكلفة | الوصف |
|---|---|---|---|
| [javascript-animation](https://github.com/iart-ai/javascript-animation-skills/tree/HEAD/skills/javascript-animation) |  |  | This skill should be used when the user asks to "draw every frame in JavaScript", "make an animation with no image assets", "animate this in code / on a canvas"… |
| [soundtrack](https://github.com/iart-ai/javascript-animation-skills/tree/HEAD/skills/soundtrack) | ✓ `sound-soundtrack` |  | This skill should be used when the user asks to "add music to the animation", "make the music in code", "synthesize a soundtrack", "compose background music tha… |

### [iart-ai/kinetic-typography-skills](https://github.com/iart-ai/kinetic-typography-skills) (1)

| المهارة | عندك | التكلفة | الوصف |
|---|---|---|---|
| [kinetic-typography](https://github.com/iart-ai/kinetic-typography-skills/tree/HEAD/skills/kinetic-typography) | ✓ `kinetic-typography` |  | This skill should be used when the user asks to "animate a headline", "make a kinetic typography video", "do a split-text reveal", "stagger text by character/wo… |

### [iart-ai/lower-thirds-skills](https://github.com/iart-ai/lower-thirds-skills) (1)

| المهارة | عندك | التكلفة | الوصف |
|---|---|---|---|
| [lower-thirds](https://github.com/iart-ai/lower-thirds-skills/tree/HEAD/skills/lower-thirds) |  |  | Make animated lower thirds and other broadcast overlays (name straps, corner bugs, subscribe reminders, scripture or song titles) as transparent video files, dr… |

### [iart-ai/manim-skills](https://github.com/iart-ai/manim-skills) (1)

| المهارة | عندك | التكلفة | الوصف |
|---|---|---|---|
| [manim](https://github.com/iart-ai/manim-skills/tree/HEAD/skills/manim) |  |  | This skill should be used when the user asks to "make a math animation", "animate an equation", "use Manim", "make a 3Blue1Brown-style video", "plot or animate … |

### [iart-ai/map-animation-skills](https://github.com/iart-ai/map-animation-skills) (1)

| المهارة | عندك | التكلفة | الوصف |
|---|---|---|---|
| [map-animation](https://github.com/iart-ai/map-animation-skills/tree/HEAD/skills/map-animation) |  |  | This skill should be used when the user asks to "make a Vox-style map animation", "animate a map zoom", "draw a route on a map", "highlight a country/region", "… |

### [iart-ai/motion-design-skills](https://github.com/iart-ai/motion-design-skills) (9)

| المهارة | عندك | التكلفة | الوصف |
|---|---|---|---|
| [after-effects](https://github.com/iart-ai/motion-design-skills/tree/HEAD/skills/after-effects) |  |  | This skill should be used when the user asks anything about Adobe After Effects — to "write an After Effects expression", "make a wiggle / loopOut / inertial bo… |
| [animation-principles](https://github.com/iart-ai/motion-design-skills/tree/HEAD/skills/animation-principles) | ✓ `motion-animation-principles` |  | This skill should be used when the user asks to "make this animation feel natural", "fix motion that feels stiff/floaty/cheap", "my animation looks robotic", "c… |
| [beat-sync-editing](https://github.com/iart-ai/motion-design-skills/tree/HEAD/skills/beat-sync-editing) | ✓ `motion-beat-sync-editing` |  | This skill should be used when the user asks to "cut to the beat", "fix the pacing", "edit this sequence", "sync cuts to music/BPM", "add a match cut / J-cut / … |
| [color-motion](https://github.com/iart-ai/motion-design-skills/tree/HEAD/skills/color-motion) | ✓ `motion-color` |  | This skill should be used when the user asks to "build a color palette for a motion piece", "make a gradient background", "animate a color transition", "interpo… |
| [logo-animation](https://github.com/iart-ai/motion-design-skills/tree/HEAD/skills/logo-animation) | ✓ `motion-logo-animation` |  | This skill should be used when the user asks to "animate our logo", "make a logo intro/stinger", "build a brand reveal", "create an app splash animation", "loop… |
| [motion-art-direction](https://github.com/iart-ai/motion-design-skills/tree/HEAD/skills/motion-art-direction) | ✓ `motion-art-direction` |  | This skill should be used when the user asks to "direct a motion graphics video", "do creative/art direction for a video", "define a motion language", "set the … |
| [motion-background](https://github.com/iart-ai/motion-design-skills/tree/HEAD/skills/motion-background) |  |  | This skill should be used when the user asks to "add an animated background", "build a mesh/gradient background", "make an aurora/shader background", "add const… |
| [remotion-video](https://github.com/iart-ai/motion-design-skills/tree/HEAD/skills/remotion-video) |  |  | This skill should be used when the user asks to "make a video with Remotion", "create a programmatic/data-driven video in React", "render an MP4/GIF from code",… |
| [shot-composition](https://github.com/iart-ai/motion-design-skills/tree/HEAD/skills/shot-composition) | ✓ `motion-shot-composition` |  | This skill should be used when the user asks to "compose a frame", "set up a grid", "plan shot composition", "place the focal point", "decide where elements ent… |

### [iart-ai/talking-head-skills](https://github.com/iart-ai/talking-head-skills) (1)

| المهارة | عندك | التكلفة | الوصف |
|---|---|---|---|
| [talking-head](https://github.com/iart-ai/talking-head-skills/tree/HEAD/skills/talking-head) |  |  | Create an AI talking head from the user's own photos plus a voice sample, or from a self-recorded video by extracting face frames and speech. Use an authorized … |

### [iart-ai/text-message-video-skills](https://github.com/iart-ai/text-message-video-skills) (1)

| المهارة | عندك | التكلفة | الوصف |
|---|---|---|---|
| [text-message-animation](https://github.com/iart-ai/text-message-video-skills/tree/HEAD/skills/text-message-animation) |  |  | This skill should be used when the user asks to "make a fake text message video", "animate an iMessage conversation", "create a text story video", "do a chat re… |

### [iart-ai/tiktok-video-skills](https://github.com/iart-ai/tiktok-video-skills) (4)

| المهارة | عندك | التكلفة | الوصف |
|---|---|---|---|
| [caption-animation](https://github.com/iart-ai/tiktok-video-skills/tree/HEAD/skills/caption-animation) | ✓ `caption-animation` |  | This skill should be used when the user asks to "add animated captions", "make TikTok captions", "karaoke captions", "word-by-word subtitles", "auto subtitles",… |
| [countdown-video](https://github.com/iart-ai/tiktok-video-skills/tree/HEAD/skills/countdown-video) |  |  | This skill should be used when the user asks to "make a countdown timer video", "create a countdown animation", "build a stream starting soon countdown", "do an… |
| [lower-thirds](https://github.com/iart-ai/tiktok-video-skills/tree/HEAD/skills/lower-thirds) |  |  | This skill should be used when the user asks to "make an animated lower third", "add lower thirds", "create a name tag/name lower third", "build broadcast title… |
| [short-form-video](https://github.com/iart-ai/tiktok-video-skills/tree/HEAD/skills/short-form-video) | ✓ `short-form-video` |  | This skill should be used when the user asks to "make a Reels/TikTok/YouTube Shorts video", "build a short-form video template", "write a hook for a short", "ed… |

### [iart-ai/web-animation-skills](https://github.com/iart-ai/web-animation-skills) (9)

| المهارة | عندك | التكلفة | الوصف |
|---|---|---|---|
| [60fps-animation](https://github.com/iart-ai/web-animation-skills/tree/HEAD/skills/60fps-animation) |  |  | This skill should be used when the user asks to "fix janky CSS animation", "make animation 60fps", "stop layout thrashing", "animate width/height/top/left smoot… |
| [accessible-animation](https://github.com/iart-ai/web-animation-skills/tree/HEAD/skills/accessible-animation) |  |  | This skill should be used when the user asks to "respect prefers-reduced-motion", "honor reduced motion", "make my animations accessible", "fix vestibular / mot… |
| [ascii-animation](https://github.com/iart-ai/web-animation-skills/tree/HEAD/skills/ascii-animation) |  |  | This skill should be used when the user asks to "make an ASCII animation", "build a terminal/CLI intro or loader", "convert an image or video to ASCII art", "ad… |
| [glassmorphism](https://github.com/iart-ai/web-animation-skills/tree/HEAD/skills/glassmorphism) |  |  | This skill should be used when the user asks to "add a glassmorphism effect", "frosted glass UI", "Apple liquid glass style", "frosted blur card", "translucent … |
| [gsap-web](https://github.com/iart-ai/web-animation-skills/tree/HEAD/skills/gsap-web) |  |  | This skill should be used when the user asks to "build a scroll animation", "add ScrollTrigger", "pin a section while scrolling", "scrub an animation to scroll"… |
| [lottie-animation](https://github.com/iart-ai/web-animation-skills/tree/HEAD/skills/lottie-animation) |  |  | This skill should be used when the user asks to "add a Lottie animation", "play a .lottie or .json animation", "integrate a Bodymovin/After Effects animation on… |
| [micro-interaction](https://github.com/iart-ai/web-animation-skills/tree/HEAD/skills/micro-interaction) |  |  | This skill should be used when the user asks to "add a hover/press effect", "animate a toggle or switch", "build an animated like button", "make a toast/snackba… |
| [page-transition-animation](https://github.com/iart-ai/web-animation-skills/tree/HEAD/skills/page-transition-animation) |  |  | This skill should be used when the user asks to "animate page or route transitions", "add a page transition or crossfade between views", "animate route changes … |
| [svg-animation](https://github.com/iart-ai/web-animation-skills/tree/HEAD/skills/svg-animation) |  |  | This skill should be used when the user asks to "animate an SVG", "make a line draw itself on", "do a stroke draw-on / signature animation", "morph one shape in… |

### [iart-ai/webgl-animation-skills](https://github.com/iart-ai/webgl-animation-skills) (3)

| المهارة | عندك | التكلفة | الوصف |
|---|---|---|---|
| [particle-system](https://github.com/iart-ai/webgl-animation-skills/tree/HEAD/skills/particle-system) | ✓ `webgl-particle-system` |  | This skill should be used when the user asks to "build a particle system", "make confetti/snow/smoke/sparks", "create a connected-dot/constellation network back… |
| [shader-glsl](https://github.com/iart-ai/webgl-animation-skills/tree/HEAD/skills/shader-glsl) | ✓ `webgl-shader-glsl` |  | This skill should be used when the user asks to "write a fragment shader", "make a GLSL gradient/noise/plasma background", "create an image transition (dissolve… |
| [threejs-animation](https://github.com/iart-ai/webgl-animation-skills/tree/HEAD/skills/threejs-animation) | ✓ `webgl-threejs-animation` |  | This skill should be used when the user asks to "build a 3D hero section or WebGL background", "animate a Three.js scene", "play or crossfade GLTF animation cli… |

### [iart-ai/youtube-video-skills](https://github.com/iart-ai/youtube-video-skills) (2)

| المهارة | عندك | التكلفة | الوصف |
|---|---|---|---|
| [audiogram](https://github.com/iart-ai/youtube-video-skills/tree/HEAD/skills/audiogram) |  |  | This skill should be used when the user asks to "make an audiogram", "turn a podcast into a video", "create a waveform video", "make a podcast clip video", "con… |
| [youtube-intro-outro](https://github.com/iart-ai/youtube-video-skills/tree/HEAD/skills/youtube-intro-outro) |  |  | This skill should be used when the user asks to "make a YouTube intro", "create a channel intro", "build a logo sting/bumper", "design an outro / end screen / e… |

### [remotion-dev/skills](https://github.com/remotion-dev/skills) (14)

| المهارة | عندك | التكلفة | الوصف |
|---|---|---|---|
| [remotion-best-practices](https://github.com/remotion-dev/skills/tree/HEAD/skills/remotion-best-practices) | ✓ `remotion-best-practices` |  | Router for all Remotion skills |
| [remotion-captions](https://github.com/remotion-dev/skills/tree/HEAD/skills/remotion-captions) |  |  | Transcribing, displaying and animating captions |
| [remotion-create](https://github.com/remotion-dev/skills/tree/HEAD/skills/remotion-create) |  |  | Create a new Remotion video |
| [remotion-docs](https://github.com/remotion-dev/skills/tree/HEAD/skills/remotion-docs) |  |  | Search Remotion documentation |
| [remotion-elements](https://github.com/remotion-dev/skills/tree/HEAD/skills/remotion-elements) |  |  | Installs Elements, reusable video components such as titles, backgrounds, charts and caption styles, into a Remotion project with `npx remotion elements use`. R… |
| [remotion-interactivity](https://github.com/remotion-dev/skills/tree/HEAD/skills/remotion-interactivity) |  |  | Structures Remotion markup so layers, timing and styles are editable in Remotion Studio. Use when writing a new composition or restructuring existing markup. |
| [remotion-license](https://github.com/remotion-dev/skills/tree/HEAD/skills/remotion-license) |  |  | Find Remotion license information, FAQs, terms, and where to buy a license. |
| [remotion-maps](https://github.com/remotion-dev/skills/tree/HEAD/skills/remotion-maps) |  |  | Remotion Map animation knowledge |
| [remotion-markup](https://github.com/remotion-dev/skills/tree/HEAD/skills/remotion-markup) |  |  | Content, animation and effects best practices |
| [remotion-multimedia](https://github.com/remotion-dev/skills/tree/HEAD/skills/remotion-multimedia) |  |  | Interacting with Mediabunny |
| [remotion-render](https://github.com/remotion-dev/skills/tree/HEAD/skills/remotion-render) |  |  | Export a Remotion video, still image, or editable OpenTimelineIO timeline |
| [remotion-saas](https://github.com/remotion-dev/skills/tree/HEAD/skills/remotion-saas) |  |  | Build an app with Remotion |
| [remotion-studio](https://github.com/remotion-dev/skills/tree/HEAD/skills/remotion-studio) |  |  | Preview a Remotion video |
| [remotion-upgrade](https://github.com/remotion-dev/skills/tree/HEAD/skills/remotion-upgrade) |  |  | Upgrade Remotion, and related packages |

### [vargHQ/skills](https://github.com/vargHQ/skills) (83)

| المهارة | عندك | التكلفة | الوصف |
|---|---|---|---|
| [ad-creative-testing](https://github.com/vargHQ/skills/tree/HEAD/ad-creative-testing) | ✓ `hook-ad-creative-testing` | free (planning); production costs come from the skills it hands off to | Turn one winning ad into a creative testing plan for TikTok and Meta. Decodes why an ad won (hook, argument, buyer, format), plans concepts that Meta's Andromed… |
| [ai-ad-compliance-check](https://github.com/vargHQ/skills/tree/HEAD/ai-ad-compliance-check) | ✓ `ad-compliance-check` |  | Turns an AI video ad into a compliance report for TikTok Shop, TikTok ads, Meta, YouTube, the FTC, New York's synthetic-performer law and the EU AI Act before i… |
| [ai-parody-video](https://github.com/vargHQ/skills/tree/HEAD/ai-parody-video) |  |  | Plan and make a short AI parody video: a known movie scene, TV format or news shot with one wrong element, 10 to 45 seconds, built to be shared. Gives the joke … |
| [ai-ugc-ad-video](https://github.com/vargHQ/skills/tree/HEAD/ai-ugc-ad-video) |  | ~120–600 credits per finished 15 s ad including retakes (estimate) | Open-source alternative to Arcads: AI UGC ads with an AI actor holding your real product. Casts a creator whose age matches the claim in the room where the prob… |
| [app-ui-mockups](https://github.com/vargHQ/skills/tree/HEAD/app-ui-mockups) |  | 0 credits; renders locally | Ten animated UI mockups for product, launch and dev-tool videos, rebuilt as HTML instead of screen recordings: phone message thread, team chat channel, coding-a… |
| [blender-code-film](https://github.com/vargHQ/skills/tree/HEAD/blender-code-film) |  |  | Make a short 3D film in Blender written entirely in Python by an agent (Claude Fable 5.2, Claude Code, Codex): the shots and the look as data, a world built fro… |
| [caption-styles](https://github.com/vargHQ/skills/tree/HEAD/caption-styles) | ✓ `caption-styles` | 0 credits; renders locally | Seventeen animated caption looks for talking heads, podcasts, ads, lyric and short-form videos (karaoke fill, active-word pop and colour, sliding pill, word til… |
| [character-passport](https://github.com/vargHQ/skills/tree/HEAD/character-passport) |  |  | Cast an AI video before anything moves: for every character and hero prop, a passport (one paragraph, every visible detail, pasted word for word into every prom… |
| [code-3d-explainer](https://github.com/vargHQ/skills/tree/HEAD/code-3d-explainer) |  |  | Make a 3D explainer video of something you cannot film (a cell, an atom, a virus, a protein, an engine, a reactor, a black hole, a maths idea) entirely in code:… |
| [code-game-trailer](https://github.com/vargHQ/skills/tree/HEAD/code-game-trailer) | ✓ `game-code-trailer` |  | Turn a browser game or three.js / WebGL scene an agent built into a cinematic trailer MP4: a virtual clock injected before the page's scripts makes every frame … |
| [code-path-traced-film](https://github.com/vargHQ/skills/tree/HEAD/code-path-traced-film) |  |  | Make a short animated film in which everything is code the agent writes, including the renderer: a path tracer in one WebGL2 shader (no Blender, no three.js, no… |
| [code-to-video-previz](https://github.com/vargHQ/skills/tree/HEAD/code-to-video-previz) |  |  | Prototype a video in code with an agent. Decides if a shot needs a 3D prototype at all and which tool fits (Three.js, Blender, a phone act-out, storyboards, Rem… |
| [ecommerce-video-ads](https://github.com/vargHQ/skills/tree/HEAD/ecommerce-video-ads) |  | ~150–900 credits per finished 15–30 s ad (estimate) | Ecommerce video ad skills for Claude Code and AI agents: plans and makes short product videos that sell on TikTok, TikTok Shop, Instagram Reels and Meta ads, wi… |
| [ecommerce-video-edit](https://github.com/vargHQ/skills/tree/HEAD/ecommerce-video-edit) |  |  | Turn raw product footage into a TikTok ad with FFmpeg. Recuts creator, UGC or product footage into a 9:16 ecommerce ad for TikTok, TikTok Shop, Reels and Meta: … |
| [edit-footage-with-code](https://github.com/vargHQ/skills/tree/HEAD/edit-footage-with-code) |  |  | Edit real footage with an agent: turn raw takes of a talking head, podcast, vlog, course or ad into a clean cut, then add captions, B-roll, motion graphics and … |
| [find-movie-clips](https://github.com/vargHQ/skills/tree/HEAD/find-movie-clips) |  |  | Finds the video clip of a movie or TV scene and turns it into one clean reference take for an AI remake, a parody, an edit or a motion-control run. Covers which… |
| [find-references](https://github.com/vargHQ/skills/tree/HEAD/find-references) |  |  | Find real, human-made references before anything is made, for AI image, video and music and for video made with code. Turns a request into one query pack per jo… |
| [footage-effects](https://github.com/vargHQ/skills/tree/HEAD/footage-effects) |  | 0 credits; renders locally | Eight effects for footage you already have, each as tested ffmpeg filter chains plus HyperFrames and Remotion equivalents: glow and bloom (soft, film halation, … |
| [gpt-image-2-6](https://github.com/vargHQ/skills/tree/HEAD/gpt-image-2-6) |  |  | Guide to OpenAI's GPT Image 2.6 on varg (gpt_image_2_6) and the entry point to the GPT Image 2.6 skill set: Flare vs Sunburst, quality vs reasoning_effort, size… |
| [gpt-image-gif](https://github.com/vargHQ/skills/tree/HEAD/gpt-image-gif) |  |  | Turn a still, mascot, logo or a plain prompt into a looping animated GIF with GPT Image 2.6 on varg (output_format gif): the sprite-sheet pixel budget with a me… |
| [gpt-image-markup-edit](https://github.com/vargHQ/skills/tree/HEAD/gpt-image-markup-edit) |  |  | Markup-guided image edits with GPT Image 2.6 on varg: draw circles, boxes, arrows and short notes on a transparent PNG the same size as the source (scripts/mark… |
| [gpt-image-sprite-sheet](https://github.com/vargHQ/skills/tree/HEAD/gpt-image-sprite-sheet) |  |  | Make 2D game sprite sheets with GPT Image 2.6 on varg and turn them into game-ready files: a strict 4×4 sheet spec (16 frames, equal cells, fixed scale and grou… |
| [gpt-image-sticker-pack](https://github.com/vargHQ/skills/tree/HEAD/gpt-image-sticker-pack) |  |  | Turn a photo or a character into an animated sticker pack with GPT Image 2.6 on varg: one approved chibi or mascot still, 6-8 emotions with one short word each,… |
| [how-to-make-ai-video](https://github.com/vargHQ/skills/tree/HEAD/how-to-make-ai-video) |  |  | How to make AI video skills for Claude Code and AI agents: one search over varg how to (varg.ai/how-to, 2,000+ checked AI video skills, step-by-step how-to tuto… |
| [kinetic-type-art](https://github.com/vargHQ/skills/tree/HEAD/kinetic-type-art) |  | 0 credits; renders locally | Seventeen art-directed kinetic typography templates with exact presets: typeface strobe (one word through nine faces), one-word-per-beat slams, word corridor tu… |
| [kling-4-action-montage](https://github.com/vargHQ/skills/tree/HEAD/kling-4-action-montage) |  |  | Turn three or four key frames into a 30-second action montage with Kling 4 (kling_v4): a breakdance battle, BMX or skate tricks, a scooter or bike chase through… |
| [kling-4-keyframe-film](https://github.com/vargHQ/skills/tree/HEAD/kling-4-keyframe-film) |  |  | Make a cinematic short film, music video or story video with Kling 4 the way it works best: beat sheet, a cast and look reference, every key shot made as a stil… |
| [kling-4-prompting](https://github.com/vargHQ/skills/tree/HEAD/kling-4-prompting) |  |  | How to prompt Kling 4 (Kling 4.0, kling_v4) for cinematic AI video that does not look like AI slop: let a strong image model compose every shot, then give Kling… |
| [make-a-woke-profile-with-chatgpt](https://github.com/vargHQ/skills/tree/HEAD/make-a-woke-profile-with-chatgpt) |  |  | Turn one selfie into a satirical "I MADE ME WOKE" profile set with GPT Image 2.6, the image model in ChatGPT (aka Wokify): 11 woke versions of you (character sh… |
| [maps-and-data-motion](https://github.com/vargHQ/skills/tree/HEAD/maps-and-data-motion) |  | 0 credits; renders locally | Eight map and data animations with exact presets: globe-to-country dive, satellite flyover between two places, vector route map, watercolor travel route, self-d… |
| [media-download](https://github.com/vargHQ/skills/tree/HEAD/media-download) |  |  | Download videos, audio and images to local files from a link. Video and audio come from X/Twitter, YouTube, Instagram, Facebook, TikTok, Threads, Reddit, Vimeo,… |
| [media-judge](https://github.com/vargHQ/skills/tree/HEAD/media-judge) |  |  | Judge a finished AI-made video, image or track by measuring it, then rank takes on the defects found. One command reads every frame and writes facts with timest… |
| [model-split-screen](https://github.com/vargHQ/skills/tree/HEAD/model-split-screen) |  |  | Make the "same prompt, two models" comparison video that every model launch produces (Claude Fable 5.2 vs Opus 5.5, Seedance vs Kling, Eevee vs Cycles): run one… |
| [motion-formats](https://github.com/vargHQ/skills/tree/HEAD/motion-formats) |  | 0 credits; renders locally | Seven complete motion formats, each with a beat structure in seconds, a shot list and presets: a found-footage analog-horror trailer of a website, an authentic … |
| [multi-angle-monologue](https://github.com/vargHQ/skills/tree/HEAD/multi-angle-monologue) |  |  | Make a one-minute character monologue that plays like a filmed scene: one base still, three more camera angles of the same moment, one voice track with acting t… |
| [paper-shaders](https://github.com/vargHQ/skills/tree/HEAD/paper-shaders) |  | 0 credits; renders locally | Turns Paper Shaders (30 WebGL shaders: mesh and grain gradients, god rays, liquid metal, smoke ring, dithering, halftone, paper texture and more) into frame-exa… |
| [product-photo-to-video](https://github.com/vargHQ/skills/tree/HEAD/product-photo-to-video) |  | ~250–1,000 credits per 15 s video at 720p including one repaired shot (estimate) | Turn a product photo into a product video ad that keeps the real product. Builds TikTok, Reels, TikTok Shop b-roll and listing videos from one to three product … |
| [product-video-hooks](https://github.com/vargHQ/skills/tree/HEAD/product-video-hooks) | ✓ `hook-product-video-hooks` | free for written hooks; ~20–120 credits per generated 3 s hook clip (estimate) | Turn a product into scroll-stopping video hooks. Writes the first 3 seconds of TikTok, Reels and Meta product videos as three agreeing layers (what is on screen… |
| [scene-recast-video](https://github.com/vargHQ/skills/tree/HEAD/scene-recast-video) |  |  | Remake a known scene with a new cast: give a video model a short reference clip (a film scene, a dance, a fight, a news shot, a meme) plus photos of your own ch… |
| [short-form-ffmpeg-cookbook](https://github.com/vargHQ/skills/tree/HEAD/short-form-ffmpeg-cookbook) |  |  | Short-form FFmpeg cookbook: copyable commands for Reels. Turns raw footage into a 1080×1920 9:16 MP4 for Reels, TikTok and Shorts with burned-in captions (SRT o… |
| [social-overlays](https://github.com/vargHQ/skills/tree/HEAD/social-overlays) |  | 0 credits; renders locally | Eleven conversion overlays for short-form ads, UGC and creator videos, with presets per platform: CTA pill, follow tap prompt, story sticker tag, LIVE badge wit… |
| [stickman-video](https://github.com/vargHQ/skills/tree/HEAD/stickman-video) |  | $0.04 (4 credits) for a 60-word ElevenLabs v3 voiceover; picture, sound and render free | Make a viral stickman video in code, with no video model: a jointed SVG stick figure (round head, two-bone arms and legs with fixed bone lengths, poses written … |
| [threejs-animatic](https://github.com/vargHQ/skills/tree/HEAD/threejs-animatic) |  |  | Build a three.js animatic ("animatronic", 3D previz, blockout) of a multi-shot video: every storyboard shot becomes a schematic 3D scene drawn in code, with joi… |
| [tiktok-shop-video](https://github.com/vargHQ/skills/tree/HEAD/tiktok-shop-video) |  | free for scripts; ~40–300 credits per video for AI b-roll (estimate) | Turn a product link into a TikTok Shop video that sells and stays compliant. Writes the script and shot list for a shoppable or affiliate video in TikTok Shop's… |
| [title-design](https://github.com/vargHQ/skills/tree/HEAD/title-design) |  | 0 credits; renders locally | Nine title templates with broadcast-grade presets: name and place lower thirds, speaker plates (two-line, ticker, caption bar, title card, corner tag), a podcas… |
| [transition-craft](https://github.com/vargHQ/skills/tree/HEAD/transition-craft) |  | 0 credits; renders locally | Six transitions with exact presets and the editing rules behind them: photo collage burst, Droste recursive zoom into a screen, impact tile-flip mosaic, bokeh l… |
| [varg-ad-library-remix](https://github.com/vargHQ/skills/tree/HEAD/varg-ad-library-remix) |  |  | Turns winning competitor ads from the Meta Ad Library, TikTok Creative Center, Kalodata or FastMoss into new ad angles for your own product, without copying the… |
| [varg-ad-localize](https://github.com/vargHQ/skills/tree/HEAD/varg-ad-localize) |  |  | Turns one video ad into versions for 8+ TikTok Shop and Meta markets on varg: transcreates the script per market (hook, slang, claims, units, local price and cu… |
| [varg-ad-variants](https://github.com/vargHQ/skills/tree/HEAD/varg-ad-variants) |  |  | Turns one winning video ad into 20 ad variants that Meta's Andromeda and TikTok treat as different creatives: tag the winner with varg video_analyze, plan two l… |
| [varg-ai](https://github.com/vargHQ/skills/tree/HEAD/varg-ai) |  |  | Generate AI videos, images, voiceovers and music with one varg API key. Text- and image-to-video on Seedance 2.5, Kling 4, Veo 3.1 and Wan 3; images and edits o… |
| [varg-birthday-video](https://github.com/vargHQ/skills/tree/HEAD/varg-birthday-video) |  |  | Turns a name, an age and a few photos into a personalized AI birthday video on varg: a song that sings their name, their photo coming to life as they blow out t… |
| [varg-character-absurd](https://github.com/vargHQ/skills/tree/HEAD/varg-character-absurd) |  |  | Makes absurd AI characters and mascots people share, on varg: hybrids of a food or object, an animal and one human detail (a T-rex made of bread in a beret, a g… |
| [varg-character-beautiful-woman](https://github.com/vargHQ/skills/tree/HEAD/varg-character-beautiful-woman) |  |  | Makes very beautiful AI women who look like real models, not plastic dolls, on varg: striking features written one by one, real skin, styling (hair, makeup, out… |
| [varg-character-big-guy](https://github.com/vargHQ/skills/tree/HEAD/varg-character-big-guy) |  |  | Makes big, heavy AI characters people remember, on varg: very large men (and women) whose size is shown with visible cues instead of numbers, dressed so the con… |
| [varg-character-cartoon](https://github.com/vargHQ/skills/tree/HEAD/varg-character-cartoon) |  |  | Makes original cartoon characters in famous, instantly recognisable looks on varg: the yellow 1990s family sitcom, the 3D family feature film, hand-painted anim… |
| [varg-character-cringe](https://github.com/vargHQ/skills/tree/HEAD/varg-character-cringe) |  |  | Makes cringe, deadpan, odd-looking AI characters people argue about, on varg: a photoreal, bizarre-but-believable person (strange haircut, wrong suit, absurd sh… |
| [varg-character-design](https://github.com/vargHQ/skills/tree/HEAD/varg-character-design) |  |  | How to make AI characters people remember, on varg: define the character (premise, archetype, contrast), write the details (face, body, age, flaws, one signatur… |
| [varg-character-fitness](https://github.com/vargHQ/skills/tree/HEAD/varg-character-fitness) |  |  | Makes AI fitness characters on varg (coaches, gym creators, athletes, bodybuilders) with real muscle and skin, a locked signature outfit and colour, and catalog… |
| [varg-character-grandma](https://github.com/vargHQ/skills/tree/HEAD/varg-character-grandma) |  |  | Makes very old AI characters people remember, on varg: grandmas and grandpas (80+) with a contrast between age and behaviour, real wrinkles and age spots, a lou… |
| [varg-character-keynote](https://github.com/vargHQ/skills/tree/HEAD/varg-character-keynote) |  |  | Makes a vertical 9:16 "character on stage" video in one varg render: a custom character (Higgsfield Soul) stands at a conference keynote and delivers a one- or … |
| [varg-consistent-characters](https://github.com/vargHQ/skills/tree/HEAD/varg-consistent-characters) |  |  | Makes multi-scene ad videos on varg in which the same people, outfits and location stay consistent in every shot, built from real actor photos or generated char… |
| [varg-dropship-reel](https://github.com/vargHQ/skills/tree/HEAD/varg-dropship-reel) |  |  | Makes the 60-second faceless dropshipping "guide" reel end to end: a viral-looking product hook, a laptop on a zigzag tablecloth with a hand pointing a marker a… |
| [varg-mascot-jingle-ad](https://github.com/vargHQ/skills/tree/HEAD/varg-mascot-jingle-ad) |  |  | Turns a product into a singing mascot ad on varg: the product itself as a claymation, plush or 3D-family-film character with a face built for lip-sync, a 15-30 … |
| [varg-mockups](https://github.com/vargHQ/skills/tree/HEAD/varg-mockups) |  |  | Mock up a video before paying for it: one self-contained HTML board (storyboard board, moodboard, reference board, look test, plan page, contact sheet) with num… |
| [varg-music-video](https://github.com/vargHQ/skills/tree/HEAD/varg-music-video) |  |  | Directs an AI music video or a song-driven promo end to end on varg, the way the most-watched AI music videos are made: measure the song (beat grid, word timing… |
| [varg-occasion-video](https://github.com/vargHQ/skills/tree/HEAD/varg-occasion-video) |  |  | Turns a few photos and the details of an occasion into an AI video on varg: a wedding or birthday invitation and save-the-date that unfolds (the names and date … |
| [varg-podcast-video](https://github.com/vargHQ/skills/tree/HEAD/varg-podcast-video) |  |  | Makes podcast-style and two-character dialogue videos on varg with AI characters who stay the same in every angle: an empty studio set, one wide master shot bui… |
| [varg-previz](https://github.com/vargHQ/skills/tree/HEAD/varg-previz) |  |  | Plan and pre-visualise any multi-shot AI video before spending credits on varg - music videos, ads and product promos, UGC-style spots, trailers, short films, e… |
| [varg-product-hook](https://github.com/vargHQ/skills/tree/HEAD/varg-product-hook) |  |  | Makes the first 5-15 seconds of a product video, the part that stops the scroll: either finds a hook that already went viral for this kind of product (TikTok Cr… |
| [varg-product-lock](https://github.com/vargHQ/skills/tree/HEAD/varg-product-lock) |  |  | Turns product photos into AI video shots that keep the product identical: a lock sheet (fixed geometry, fixed surface, allowed motion), a reference pack of 2-4 … |
| [varg-publish-skill](https://github.com/vargHQ/skills/tree/HEAD/varg-publish-skill) |  |  | Turn your agent skill into a varg how to listing: reads a skill folder or repo, checks it against the varg media skill standard, fills the one card format every… |
| [varg-tryon-video](https://github.com/vargHQ/skills/tree/HEAD/varg-tryon-video) |  |  | Turns a flat-lay or product photo of clothing into a try-on video on varg: clean the garment photo, dress a model photo in it with Bria Virtual Try-On (or a Nan… |
| [varg-unboxing-video](https://github.com/vargHQ/skills/tree/HEAD/varg-unboxing-video) |  |  | Turns product photos into an unboxing or ASMR video ad on varg: hands-only, top-down or POV, the box tapped, opened and the product lifted out and switched on, … |
| [varg-video-edit-library](https://github.com/vargHQ/skills/tree/HEAD/varg-video-edit-library) |  |  | A library of named edits an agent adds to footage, each with what it looks like, when to use it, the common mistake and how to build it in FFmpeg, HyperFrames, … |
| [varg-video-editing](https://github.com/vargHQ/skills/tree/HEAD/varg-video-editing) |  |  | Which service to edit an existing video with, and how to edit it without breaking it. A routing guide for ten editing jobs: cut, trim, resize and join (FFmpeg, … |
| [varg-video-prompting](https://github.com/vargHQ/skills/tree/HEAD/varg-video-prompting) |  |  | How to prompt varg's video, image, voice and music models so shots come out right on the first or second take: the working loop (references, look bible, environ… |
| [video-animate](https://github.com/vargHQ/skills/tree/HEAD/video-animate) |  |  | Animate a video once the previz, characters, moodboard, script and sound exist. Decide per element whether code, AI video or both makes it, pick Seedance 2.5 or… |
| [video-asset-sources](https://github.com/vargHQ/skills/tree/HEAD/video-asset-sources) |  |  | Find B-roll, stock footage, music, sound effects, motion blocks, lower thirds, transitions, fonts, icons, logos, LUTs and HDRIs that an AI agent can really fetc… |
| [video-moodboard](https://github.com/vargHQ/skills/tree/HEAD/video-moodboard) |  |  | Build a moodboard that AI image and video models actually follow, in the order that matters most, and prove it on stills before any video is paid for. Ranked fr… |
| [video-project-github](https://github.com/vargHQ/skills/tree/HEAD/video-project-github) |  |  | Keep an AI video project, or any agent-built project, in a private GitHub repo, even when the person has never used git. The agent does everything: creates the … |
| [video-script](https://github.com/vargHQ/skills/tree/HEAD/video-script) |  |  | Write the script for any video before anything is generated: what is said, shown and heard in every beat, sized to the clock and the video model. A brief and a … |
| [video-skills](https://github.com/vargHQ/skills/tree/HEAD/video-skills) |  |  | Finds the right agent skill for an AI video, image, voice or music job on varg how to (varg.ai/how-to, 2,000+ checked skills and tutorials: UGC ads, product vid… |
| [video-sound](https://github.com/vargHQ/skills/tree/HEAD/video-sound) |  |  | Make the sound of any video so it feels real: AI voices that don't sound fake (cast from candidates a person picks, directed with each model's documented tags),… |

## بلوكات ومكونات HyperFrames (457)

بتتضاف بـ `hyperframes add <name>` أو بتتنسخ من الريبو. اتستخدم منها في إعلان FLIPPO: `gallery-tunnel`، `cuboid-carousel`، `extruded-logo`.


### بلوكات (مشاهد كاملة) (210)

| الاسم | تاجات | الوصف |
|---|---|---|
| `ai-answer-rank` | mock-ui, ai, chat, ranking | Is your brand in the AI answer? A question types into a chat card, the assistant answers with a ranked list of three picks, then re-ranks: t… |
| `ai-chat-reveal` | showcase, mock-ui, ai, chat | A question is typed on a rising keyboard, sent, and answered by an AI that streams its reply word by word on a measured token rhythm - think… |
| `app-showcase` | showcase, app, 3d | Fitness app product showcase with three floating smartphone screens |
| `apple-money-count` | showcase, finance, kinetic, youtube | Apple-style finance counter that counts from $0 to $10,000, flashes green, and bursts money icons with sound. |
| `aurora` | webgpu, webgpu-shader, background, light | Green and violet aurora curtains ripple across a night sky. A WebGPU shader from the Shaders library (shaders.com, MIT). |
| `bar-chart-race` | data, chart, statistics, ranking | Ranked bars grow and overtake each other as a time series advances, with the axis rescaling as values climb and the accent handing over to w… |
| `beat-freeze-cut` | transition, music, beat-driven, freeze-frame | A beat-driven speed ramp, freeze-frame hit, and hard-cut sequence for music-led promos and montages. |
| `blob` | webgpu, webgpu-shader, background, abstract | A soft coral and pink blob with a warm highlight slowly changes shape on black. A WebGPU shader from the Shaders library (shaders.com, MIT). |
| `blue-sweater-intro-video` | showcase, ai, creator, sfx | Warm AI creator intro sequence that resolves into an X follow card for @_blue_sweater_. |
| `camcorder-hud` | camcorder, camera, recording, hud | Responsive REC, battery, editable date placeholder, and timeline-driven counter overlay for creator-camera and camcorder treatments |
| `camera-dolly-zoom` | camera, depth, 3d, cinematic | Camera tracks toward or away from the subject while the field of view changes the opposite way, so the subject holds its frame size while th… |
| `canopy-part-title` | 3d-motion, title-card, leaves, organic | Leaves sweep through the frame and part to reveal the headline. |
| `carousel-circle-1` | carousel, gallery, images, showcase | Image cards ride a circle with a size gradient by depth angle, sweeping in fast-slow-fast swings (Circle style 1); 12 image slots. |
| `carousel-circle-2` | carousel, gallery, images, showcase | Image cards ride a circle with a size gradient by depth angle, sweeping in fast-slow-fast swings (Circle style 2); 12 image slots. |
| `carousel-circle-3` | carousel, gallery, images, showcase | Image cards ride a circle with a size gradient by depth angle, sweeping in fast-slow-fast swings (Circle style 3); 12 image slots. |
| `carousel-circle-4` | carousel, gallery, images, showcase | Image cards ride a circle with a size gradient by depth angle, sweeping in fast-slow-fast swings (Circle style 4); 12 image slots. |
| `carousel-circle-5` | carousel, gallery, images, showcase | Image cards ride a circle with a size gradient by depth angle, sweeping in fast-slow-fast swings (Circle style 5); 12 image slots. |
| `carousel-orbit-1` | carousel, gallery, images, showcase | Image cards on a spinning 3D Fibonacci sphere, billboarded to the camera, sized by camera distance (Orbit style 1); 24 image slots. |
| `carousel-orbit-2` | carousel, gallery, images, showcase | Image cards on a spinning 3D Fibonacci sphere, billboarded to the camera, sized by camera distance (Orbit style 2); 24 image slots. |
| `carousel-orbit-3` | carousel, gallery, images, showcase | Image cards on a spinning 3D Fibonacci sphere, billboarded to the camera, sized by camera distance (Orbit style 3); 24 image slots. |
| `carousel-orbit-4` | carousel, gallery, images, showcase | Image cards on a spinning 3D Fibonacci sphere, billboarded to the camera, sized by camera distance (Orbit style 4); 24 image slots. |
| `carousel-orbit-5` | carousel, gallery, images, showcase | Image cards on a spinning 3D Fibonacci sphere, billboarded to the camera, sized by camera distance (Orbit style 5); 24 image slots. |
| `carousel-path-1` | carousel, gallery, images, showcase | Image cards ride an open bezier path (arc, V, diagonal, wave, S-curve) with depth scaling and tangent rotation (Path style 1); 24 image slot… |
| `carousel-path-2` | carousel, gallery, images, showcase | Image cards ride an open bezier path (arc, V, diagonal, wave, S-curve) with depth scaling and tangent rotation (Path style 2); 12 image slot… |
| `carousel-path-3` | carousel, gallery, images, showcase | Image cards ride an open bezier path (arc, V, diagonal, wave, S-curve) with depth scaling and tangent rotation (Path style 3); 12 image slot… |
| `carousel-path-4` | carousel, gallery, images, showcase | Image cards ride an open bezier path (arc, V, diagonal, wave, S-curve) with depth scaling and tangent rotation (Path style 4); 24 image slot… |
| `carousel-path-5` | carousel, gallery, images, showcase | Image cards ride an open bezier path (arc, V, diagonal, wave, S-curve) with depth scaling and tangent rotation (Path style 5); 24 image slot… |
| `carousel-text-circle-1` | carousel, title-card, kinetic-text, images | A headline mask-reveals word by word while a circle carousel converges from off-frame and threads the line, collapses to centre, hard-cuts t… |
| `carousel-text-circle-2` | carousel, title-card, kinetic-text, images | A headline mask-reveals word by word while a circle carousel converges from off-frame and threads the line, collapses to centre, hard-cuts t… |
| `carousel-text-circle-3` | carousel, title-card, kinetic-text, images | A headline mask-reveals word by word while a circle carousel converges from off-frame and threads the line, collapses to centre, hard-cuts t… |
| `carousel-text-circle-4` | carousel, title-card, kinetic-text, images | A headline mask-reveals word by word while a circle carousel converges from off-frame and threads the line, collapses to centre, hard-cuts t… |
| `carousel-text-circle-5` | carousel, title-card, kinetic-text, images | A headline mask-reveals word by word while a circle carousel converges from off-frame and threads the line, collapses to centre, hard-cuts t… |
| `carousel-vision-1` | carousel, gallery, images, showcase | A ring of large image cards tilted into a row under a 3D camera, each card turning toward the centre (Vision style 1); 12 image slots. |
| `carousel-vision-2` | carousel, gallery, images, showcase | A ring of large image cards tilted into a row under a 3D camera, each card turning toward the centre (Vision style 2); 12 image slots. |
| `carousel-vision-3` | carousel, gallery, images, showcase | A ring of large image cards tilted into a row under a 3D camera, each card turning toward the centre (Vision style 3); 12 image slots. |
| `carousel-vision-4` | carousel, gallery, images, showcase | A ring of large image cards tilted into a row under a 3D camera, each card turning toward the centre (Vision style 4); 12 image slots. |
| `carousel-vision-5` | carousel, gallery, images, showcase | A ring of large image cards tilted into a row under a 3D camera, each card turning toward the centre (Vision style 5); 12 image slots. |
| `chatgpt-exchange` | showcase, mock-ui, ai, chat | A portrait ChatGPT-style exchange types and sends a prompt, streams an answer, assembles a comparison table, and scrolls back through the re… |
| `chromatic-radial-split` | transition, shader | Shader transition with chromatic aberration radial split |
| `chrome-orb` | webgpu, webgpu-shader, object, chrome | A mirror-chrome orb reflects a bright studio light, on black. A WebGPU shader from the Shaders library (shaders.com, MIT). |
| `cinemagraph` | effect, cinemagraph, photo, loop | A still photograph with one living region: the frame is frozen while a single feathered window keeps moving - here, steam rising over a cup … |
| `cinematic-zoom` | transition, shader | Shader transition with dramatic zoom blur |
| `claude-exchange` | showcase, mock-ui, ai, chat | A portrait Claude-style exchange types a prompt, works through search and reasoning steps, then streams a detailed answer with citations and… |
| `code-3d-extrude` | code, code-animation, 3d, webgl | Syntax-highlighted code on a lit, beveled 3D slab that rotates through real space and settles to a readable rest — true WebGL depth and ligh… |
| `code-diff` | code, code-animation, diff, developer | An edit shown as a colored diff — removed lines collapse in red, added lines expand in green. |
| `code-highlight` | code, code-animation, highlight, developer | A highlight band sweeps across a target line while the surrounding context dims — draws the eye to one line. |
| `code-morph` | code, code-animation, morph, refactor | One snippet transforms into another — tokens glide between positions, leavers fade out, enterers fade in. Shiki Magic Move re-driven as a pa… |
| `code-particle-assemble` | code, code-animation, particles, gpu | Thousands of GPU points scatter through space and fly to the exact glyph pixels of the code, resolving into readable syntax-highlighted text… |
| `code-scroll` | code, code-animation, scroll, developer | The camera scrolls a long file to bring a target line to center and spotlights it — for walking through real modules. |
| `code-shader-dissolve` | code, code-animation, shader, webgl | The code compiles into existence: a GPU fragment shader resolves it out of seeded noise with a chromatic dissolve front and edge glow, then … |
| `code-slice-hero` | 3d-motion, transition, typography, tiles | A tiled headline surface flips cell by cell under a sweeping depth field to reveal the rear headline. |
| `code-snippet-apple-terminal-pro` | code, developer, showcase, terminal | Apple Terminal Pro profile: black background with grey text and lime green cursor, per-character typing animation of a shell session. |
| `code-snippet-dark-2026` | code, developer, showcase, vscode | VS Code workbench with per-character typing animation in the Dark 2026 theme. Full editor chrome with activity bar, sidebar, tabs, terminal,… |
| `code-snippet-dark-modern` | code, developer, showcase, vscode | VS Code workbench with per-character typing animation in the Dark Modern theme. Full editor chrome with activity bar, sidebar, tabs, termina… |
| `code-typing` | code, code-animation, typing, developer | Token-streamed typing reveal with a caret that tracks the frontier — deterministic, no CSS animation. |
| `color-wheel` | webgpu, webgpu-shader, background, gradient | A wide gradient slides slowly through the colours of the rainbow. A WebGPU shader from the Shaders library (shaders.com, MIT). |
| `cosmic-orb` | webgl, shader, background, showcase | An iridescent soap-bubble planet: a slowly spinning sphere of nebula bands, dust lanes and twinkling stars wrapped in a refracting glass lim… |
| `cross-warp-morph` | transition, shader | Shader transition with cross-warped morphing |
| `cuboid-carousel` | 3d-motion, carousel, cards, travelling-wave | A chain of bevelled cuboids rides a travelling wave as a content carousel. |
| `data-chart` | data, chart, statistics | Animated bar + line chart with staggered reveal, NYT-style typography, and value labels |
| `domain-warp-dissolve` | transition, shader | Shader transition with fractal noise domain warping |
| `editorial-flash-overlay` | flash, editorial, social, light | Finite neutral-warm light layers for a seek-safe camera-flash cut or social reveal |
| `exploded-stack` | 3d-object, three-js, webgl, isometric | Isometric layer plates explode apart with a label beside each layer, hold, then collapse back into one stack. Built for architecture and sys… |
| `extruded-logo` | 3d-object, three-js, webgl, logo | Beveled 3D letters flip up one by one, the word swings so light runs across the bevels, then settles for a readable hold. Chrome, gold or ma… |
| `falling-lines` | webgpu, webgpu-shader, background, texture | White lines fall down the frame at varied speeds, each fading into a trail. A WebGPU shader from the Shaders library (shaders.com, MIT). |
| `flash-through-white` | transition, shader | Shader transition with white flash crossfade |
| `flowchart` | diagram, flowchart, interactive | Animated decision tree with SVG connectors, sticky-note nodes, cursor interaction, and typing correction |
| `flowchart-vertical` | diagram, flowchart, interactive, portrait | Portrait animated decision tree with SVG connectors, sticky-note nodes, cursor interaction, and typing correction |
| `flowing-gradient` | webgpu, webgpu-shader, background, gradient | Bands of orange and violet flow across the frame in a smooth gradient. A WebGPU shader from the Shaders library (shaders.com, MIT). |
| `fractal-noise` | webgpu, webgpu-shader, background, noise | Soft grey fractal noise drifts across the frame like slow clouds. A WebGPU shader from the Shaders library (shaders.com, MIT). |
| `freeze-frame-dressing` | freeze-frame, cutout, scrapbook, paper | Timeline-driven paper, tape, and flash dressing for a freeze-frame or background-removed subject |
| `frost` | webgpu, webgpu-shader, orb, ice | A frozen blue orb with frost creeping in from its edge, on black. A WebGPU shader from the Shaders library (shaders.com, MIT). |
| `frost-sequence-camera-orbit` | 3d-motion, ice, frost, camera-orbit | An orbiting camera follows an ice logo as it breaks apart, reforms into two text moments, and fades. |
| `gabor-noise` | webgpu, webgpu-shader, background, texture | Grey streaky noise drifts across the frame like a moving fingerprint. A WebGPU shader from the Shaders library (shaders.com, MIT). |
| `gallery-tunnel` | webgl, 3d, background, showcase | An infinite corridor of panels: a square tunnel receding to a vanishing point, its floor, ceiling and walls tiled with saturated colour slab… |
| `glass-hero` | 3d-object, three-js, webgl, glass | A solid glass object rises in front of a giant headline and keeps turning, so the type bends and splits into colour through it. |
| `glass-shard-title` | 3d-motion, title-card, glass, voronoi | Glass shards fly in through fog and tile themselves into the headline. |
| `glitch` | transition, shader | Shader transition with digital glitch artifacts |
| `godrays` | webgpu, webgpu-shader, background, light | Rays of light fan out from a corner and drift across a deep blue field. A WebGPU shader from the Shaders library (shaders.com, MIT). |
| `goo` | webgpu, webgpu-shader, liquid, 3d | A glossy green liquid ball whose surface bulges and ripples like wet goo, centred on black. A WebGPU shader from the Shaders library (shader… |
| `gooey-split` | effect, gooey, metaball, motion-blur | A dot splits into a three-dot menu with a gooey metaball neck, spins into a swirl mark under directional shutter motion blur, then breaks ba… |
| `gravitational-lens` | transition, shader | Shader transition with gravitational lensing distortion |
| `halftone-field` | webgl, shader, background, texture | A full-bleed halftone light field: a grid of dots whose size and colour track a slow flowing simplex-noise field, so broad bands of light sw… |
| `heatmap` | webgpu, webgpu-shader, object, heat | Thermal colours flow through a glowing orb, on black. A WebGPU shader from the Shaders library (shaders.com, MIT). |
| `heygen-avatar-promo-card` | showcase, avatar, promotion, vertical | A portrait HeyGen offer card pairs a moving avatar mosaic with bold promotional typography and a branded callout |
| `hologram` | webgpu, webgpu-shader, object, hologram | A pale blue holographic orb with scan rings and flicker, on black. A WebGPU shader from the Shaders library (shaders.com, MIT). |
| `holographic` | webgpu, webgpu-shader, holographic, iridescent | An iridescent foil orb with a shifting rainbow sheen, centred on black. A WebGPU shader from the Shaders library (shaders.com, MIT). |
| `hw-frame` | handwritten, frame, media | Media in a hand-drawn border with corner doodles and a handwritten caption; the unit tilts slightly and boils (images inside the block; keep… |
| `hw-path-text` | handwritten, typography, path, overlay | Handwriting flowing along any SVG path with a per-character reveal; the path is the only geometry input |
| `hw-pipeline` | handwritten, diagram, data-viz, overlay | Wobbled boxes with handwritten labels joined by curved connectors, drawing on in sequence from a node list |
| `hw-scribble-transition` | handwritten, transition, wipe | Overlay transition: scribble bands accumulate to cover the frame with a solid backstop, the host cuts beneath, and the scribble clears |
| `hw-text-cloud` | handwritten, speech-bubble, overlay | Hand-drawn speech bubble with a positionable tail: outline draws on, paper fill fades in, handwritten text types per character; boils |
| `hw-title` | handwritten, typography, title-card, overlay | Handwritten display text with a scalar-driven word-by-word highlight sweep and a seeded squiggle underline sized to the text; boils |
| `hw-write-title` | handwritten, typography, title-card, write-on | True glyph write-on: filled Caveat letterforms revealed by baked per-glyph centerline strokes traced in real stroke order with a curvature-a… |
| `instagram-follow` | social, overlay, instagram | Animated Instagram follow overlay with profile card and follow button |
| `ios26-liquid-glass` | liquid-glass-html-in-canvas, webgpu, 3d, iphone | 3D iPhone with a normal iOS 26 home screen, liquid glass app icons, shader wallpaper, dock, and fluid glass notifications that drop from the… |
| `lens-flare` | webgpu, webgpu-shader, background, light | A camera lens flare: a bright star burst and a faint rainbow halo that slowly shimmer on black. A WebGPU shader from the Shaders library (sh… |
| `light-edge` | webgpu, webgpu-shader, object, light | Purple and cyan light races around the edge of an orb on black. A WebGPU shader from the Shaders library (shaders.com, MIT). |
| `light-leak` | transition, shader | Shader transition with cinematic light leak overlay |
| `liquid-glass-notification` | html-in-canvas, liquid-glass-html-in-canvas, webgpu | Frosted glass notification cards floating over an aurora shader background |
| `liquid-glass-widgets` | html-in-canvas, liquid-glass-html-in-canvas, webgpu | Frosted glass stat cards, showcase panel and pill chips over an aurora shader background |
| `liquid-metal` | webgpu, webgpu-shader, object, metal | A chrome sphere ripples and flows like molten metal on black. A WebGPU shader from the Shaders library (shaders.com, MIT). |
| `logo-outro` | branding, outro, logo | Cinematic logo reveal with piece-by-piece assembly, glow bloom, tagline fade-in, and URL pill |
| `lottie-character-walk` | character, character-animation, mascot, walk-cycle | A jointed flat character walks in on planted feet, stops and points at a card; the body acting is a Lottie file and the stage is GSAP. |
| `lower-third-bild` | broadcast, lower-third, news, overlay | News-style lower third with tight-fit text boxes: white headline bar with red drop-shadow, red sub-line with white drop-shadow. |
| `lt-accent-underline` | lower-third, overlay, podcast, interview | Cardless lower third for footage overlay: name rises, an accent rule draws left-to-right, role fades in; text-shadowed for legibility |
| `lt-bold-block` | lower-third, overlay, podcast, interview | High-energy podcast lower third: solid dark block wipes in, uppercase name slams up, accent tag pops |
| `lt-clean-bar` | lower-third, overlay, podcast, interview | Minimal white-card lower third for podcasts/interviews: accent tab, name + role, clip-wipe entrance |
| `lt-color-block` | lower-third, overlay, podcast, interview | High-energy lower third: bold accent-color block slides in with overshoot, condensed name + mono role |
| `lt-dark-card` | lower-third, overlay, podcast, interview | Charcoal card lower third for bright footage: name, drawn accent underline, role; slide-up entrance |
| `lt-kicker-name` | lower-third, overlay, podcast, interview | Cardless lower third with an accent eyebrow/kicker tag, heavy name, and a drawn baseline; for footage |
| `lt-mask-reveal` | lower-third, overlay, podcast, interview | Cardless lower third: an accent sweep crosses and clip-path-reveals a heavy name, role fades up; for footage |
| `lt-neon-border` | lower-third, glow, loop, video-primitive | Two arcs of light travel the edge of a rounded panel and snap corner to corner, trailing a soft three-layer bloom. A lower third for a name … |
| `lt-side-rule` | lower-third, overlay, podcast, interview | Cardless lower third with a vertical accent bar; condensed display name + mono role, text-shadowed for footage |
| `lt-soft-pill` | lower-third, overlay, podcast, interview | Rounded white pill lower third for podcasts/interviews: status dot, name + role, scale-pop entrance |
| `lt-stack-bars` | lower-third, overlay, podcast, interview | Two stacked bars: a dark name bar wipes from the left, an accent role bar wipes from the right |
| `macos-notification` | social, overlay, notification | Animated macOS-style notification banner with app icon and message |
| `macos-tahoe-liquid-glass` | html-in-canvas, 3d, macos, tahoe | 3D MacBook with a macOS Tahoe-style desktop, glass menu bar, Finder window, dock, and cinematic device camera move. |
| `marble` | webgpu, webgpu-shader, background, marble | Ink-dark veins wind through white in a marbled pattern that slowly shifts. A WebGPU shader from the Shaders library (shaders.com, MIT). |
| `mesh-gradient` | webgpu, webgpu-shader, background, gradient | Soft coral, orange and violet fields blend and drift in a mesh gradient. A WebGPU shader from the Shaders library (shaders.com, MIT). |
| `message-thread-reveal` | showcase, mock-ui, chat, vertical | A full text conversation plays out on a phone - bubbles popping in, typing indicators, a shared link card, emoji, delivered receipts - with … |
| `mk-background` | background, gradient, minimal, professional | Procedural soft-blob gradient backdrop in a minimalist presentation style: two radial blobs drifting over a base color, with an animatable r… |
| `mk-callout-highlight` | typography, karaoke, captions, minimal | A sentence whose word-by-word emphasis is driven by a single scalar — tween it to sync the highlight with a voiceover |
| `mk-clone-wall-transition` | transition, typography, wipe | Overlay transition: a tiled word wall covers the frame, inverts via difference blending, and clears — hard-cut the content beneath while cov… |
| `mk-line-graph` | data-viz, chart, graph, minimal | One or two SVG series draw on with dots popping and value labels riding the draw front; dim baseline axis, x-labels, color-dot legend |
| `mk-placeholder-grid` | placeholder, media, grid, minimal | N-up rounded-corner media grid (2-up, 3-up, 4-up, 3x2, hero plus two): per-cell inside-scale framing, staggered box-in entrance, slow settle |
| `mk-progress-stat` | data-viz, stat, minimal | Big-numeral statistic with count-up, label, thin progress track filling to value/max, and caption; light and dark schemes |
| `mk-specs-list` | data-viz, list, minimal, professional | Left-aligned specs/traits checklist over footage or a board: rows slide in staggered with an accent underline sweep; light and dark schemes |
| `nebula` | webgpu, webgpu-shader, object, space | A small world of pink and blue gas swirls inside a sphere on black. A WebGPU shader from the Shaders library (shaders.com, MIT). |
| `news-ticker` | lower-third, overlay, news, ticker | Premium broadcast-style lower-third ticker with live label, headline ribbon, and scrolling news crawl. |
| `north-korea-locked-down` | showcase, map, annotation, youtube | Realistic map zoom into North Korea with a red scribble circle, locked-down pop-up label, and reddish editorial wash. |
| `notes-reveal` | showcase, mock-ui, notes, typing | A personal note is typed character by character in a notes app - caret riding every letter, the page scrolling up on measured settle curves … |
| `notification-cascade` | showcase, mock-ui, notification, vertical | Phone notifications land one after another and stack up the screen, each banner pushing the pile down as it arrives, before the whole stack … |
| `nyc-paris-flight` | showcase, travel, map, youtube | Apple-style realistic map animation with a plane flying from New York to Paris, marker circle, landing pop, and sound effects. |
| `obsidian` | webgpu, webgpu-shader, object, glass | A dark glass orb catches pink and cyan iridescent light on black. A WebGPU shader from the Shaders library (shaders.com, MIT). |
| `orbit-card` | 3d-motion, cards, feature-reveal, dots | A single feature card orbits a dot sphere on approved Blender camera motion. |
| `organic-light-leak-overlay` | light-leak, film, memory, transition | Finite CSS light-leak overlay for memory beats and motivated transitions |
| `oscilloscope-trace` | instrument, data, showcase, retro | CRT oscilloscope beam sweeping a waveform across a 10x8 graticule, with closed-form phosphor persistence: the tail decays as exp(-age/tau) a… |
| `plasma` | webgpu, webgpu-shader, background, texture | Deep violet plasma folds and churns across the whole frame. A WebGPU shader from the Shaders library (shaders.com, MIT). |
| `plastic` | webgpu, webgpu-shader, object, plastic | A glossy white plastic orb with soft studio reflections, on black. A WebGPU shader from the Shaders library (shaders.com, MIT). |
| `prism` | webgpu, webgpu-shader, background, light | A white beam of light splits into a slowly turning rainbow. A WebGPU shader from the Shaders library (shaders.com, MIT). |
| `product-turntable` | 3d-object, three-js, webgl, product | A product turns a full revolution on a studio plinth in a seamless loop. Drop in a GLB or glTF model, or keep the built-in drink can with yo… |
| `rack-focus` | webgl, shader, camera, depth | A focus pull with real aperture bokeh: the focal plane travels from a near subject to a far one, so one resolves as the other blows into har… |
| `reddit-post` | social, overlay, reddit | Animated Reddit post card overlay with upvotes and comments |
| `ridged-burn` | transition, shader | Shader transition with ridged turbulence burn effect |
| `ripple-waves` | transition, shader | Shader transition with concentric ripple wave distortion |
| `ripples` | webgpu, webgpu-shader, background, texture | Concentric rings ripple outward from the centre, white on black. A WebGPU shader from the Shaders library (shaders.com, MIT). |
| `sdf-iris` | transition, shader | Shader transition with signed distance field iris reveal |
| `share-sheet-carousel` | showcase, mock-ui, share-sheet, vertical | A share sheet springs up from the bottom of the phone and cycles previews inside its card on a fast cut rhythm while the blurred ground swap… |
| `sine-wave` | webgpu, webgpu-shader, background, wave | A glowing white sine wave travels across a black frame. A WebGPU shader from the Shaders library (shaders.com, MIT). |
| `slack-notification-ad` | showcase, mock-ui, notification, vertical | A portrait lock screen fills with escalating Slack video requests before HeyGen delivers the payoff |
| `snow` | snow, snowfall, winter, weather | Seek-safe falling-snow overlay: sparse or dense flakes drift down with size, speed and opacity correlated per flake for depth, radial-masked… |
| `spain-map` | data, map, geography, spain | Animated Spain choropleth by autonomous community with staggered reveals and gradient legend — D3 conic conformal projection |
| `spiral` | webgpu, webgpu-shader, background, pattern | A bold black and white spiral turns in the frame. A WebGPU shader from the Shaders library (shaders.com, MIT). |
| `spiral-galaxy` | hero, space, particles, webgl | A spiral galaxy seen from outside, turning with real differential rotation: inner stars orbit faster than outer ones, so the arms wind up ov… |
| `split-flap-board` | text, kinetic, mechanical, split-flap | Solari-style departure board: every cell walks its drum forward through the intervening characters of a fixed alphabet until it lands on its… |
| `spotify-card` | social, overlay, spotify | Animated Spotify now-playing card with album art and progress bar |
| `starfield` | starfield, night-sky, stars, twinkle | Seek-safe night-sky overlay: sparse or dense stars in three size tiers that twinkle and drift in two parallax layers, radial-masked to keep … |
| `strands` | webgpu, webgpu-shader, background, light | Thin ribbons of pink and blue light weave across a black field. A WebGPU shader from the Shaders library (shaders.com, MIT). |
| `stripes` | webgpu, webgpu-shader, background, pattern | Bold black and white diagonal stripes slide across the frame. A WebGPU shader from the Shaders library (shaders.com, MIT). |
| `sun-burst` | webgpu, webgpu-shader, background, light | Cream and black rays fan out from the centre and slowly turn. A WebGPU shader from the Shaders library (shaders.com, MIT). |
| `swirl` | webgpu, webgpu-shader, background, gradient | Orange and blue color fields swirl and flow into each other across the whole frame. A WebGPU shader from the Shaders library (shaders.com, M… |
| `swirl-vortex` | transition, shader | Shader transition with swirling vortex distortion |
| `thermal-distortion` | transition, shader | Shader transition with heat haze thermal distortion |
| `thin-film` | webgpu, webgpu-shader, object, iridescent | An orb's rim shimmers with soap-bubble iridescence on black. A WebGPU shader from the Shaders library (shaders.com, MIT). |
| `thread-message-stack` | social, conversation, messages | A source-owned editable conversation stack with arbitrary incoming and outgoing messages |
| `tiktok-follow` | social, overlay, tiktok | Animated TikTok follow overlay with profile card and follow button |
| `transitions-3d` | transition, showcase | Showcase of 3D perspective flip and rotate transitions |
| `transitions-blur` | transition, showcase | Showcase of blur-based transitions between scenes |
| `transitions-cover` | transition, showcase | Showcase of cover/uncover slide transitions |
| `transitions-destruction` | transition, showcase | Showcase of destructive break-apart transitions |
| `transitions-dissolve` | transition, showcase, crossfade | Showcase of dissolve and fade transitions |
| `transitions-distortion` | transition, showcase | Showcase of warp and distortion transitions |
| `transitions-grid` | transition, showcase | Showcase of grid-based tile transitions |
| `transitions-light` | transition, showcase | Showcase of light-based glow and flash transitions |
| `transitions-mechanical` | transition, showcase | Showcase of mechanical shutter and iris transitions |
| `transitions-other` | transition, showcase | Showcase of miscellaneous creative transitions |
| `transitions-push` | transition, showcase | Showcase of push and slide transitions |
| `transitions-radial` | transition, showcase | Showcase of radial wipe and reveal transitions |
| `transitions-scale` | transition, showcase | Showcase of scale and zoom transitions |
| `ui-3d-reveal` | showcase, 3d, reveal | Perspective 3D reveal animation for UI elements |
| `us-map` | data, map, geography, usa | Animated US choropleth map with staggered state reveals, value labels, and gradient legend — pure inline SVG with GSAP |
| `us-map-bubble` | data, map, geography, usa | Animated US bubble map with proportional city markers, value callouts, and connection lines — composable with us-map |
| `us-map-flow` | data, map, geography, usa | Animated connection arcs between US cities over a base map — composable origin-destination flow visualization |
| `us-map-hex` | data, map, geography, usa | Animated hexagonal tile grid map — each state as an equal-weight hex with data fill and abbreviation label |
| `vfx-anamorphic-flare` | vfx, background, showcase, optical | A drifting field of bright points, each one throwing the long horizontal blue-violet streak a real anamorphic cinema lens produces. Built fr… |
| `vfx-iphone-device` | html-in-canvas, 3d, device, iphone | Real GLTF iPhone 15 Pro Max and MacBook Pro models with live HTML-in-Canvas screen content, morphing glass lens, product review camera chore… |
| `vfx-liquid-background` | html-in-canvas, liquid, webgl, displacement | Organic liquid simulation with vertex displacement on a subdivided plane. HTML content floats above rippling fluid surface with real-time wa… |
| `vfx-liquid-glass` | html-in-canvas, webgl | VFX composition block |
| `vfx-magnetic` | html-in-canvas, webgl | VFX composition block |
| `vfx-portal` | html-in-canvas, webgl | VFX composition block |
| `vfx-shatter` | html-in-canvas, webgl | VFX composition block |
| `vfx-text-cursor` | html-in-canvas, text, shader, cursor | Dramatic text reveal with cursor glow, chromatic shadow rays, and directional lighting on a black stage. Canvas-based shader post-processing… |
| `voronoi` | webgpu, webgpu-shader, background, pattern | Magenta cells with glowing blue centres shift and reshape across the frame. A WebGPU shader from the Shaders library (shaders.com, MIT). |
| `vpn-youtube-spot` | app, showcase, youtube, sfx | Snappy Apple-style YouTube insert showing a phone finding and installing a friendly VPN app with sound effects. |
| `water` | webgpu, webgpu-shader, orb, water | A sphere of wind-rippled water reflecting a blue sky, on black. A WebGPU shader from the Shaders library (shaders.com, MIT). |
| `waveform` | webgpu, webgpu-shader, audio, music | Equalizer bars in a blue to pink gradient pulse across the middle of the frame, like an audio visualizer. A WebGPU shader from the Shaders l… |
| `week-in-merges` | data, chart, ranking, leaderboard | Each author's avatar bounces across their row at a speed set by how many pull requests they merged |
| `weight-wave` | typography, kinetic-type, title, variable-font | A crest of thickness travels along a headline: each character swells from light to black and leans forward as the wave passes, driven by the… |
| `whip-pan` | transition, shader | Shader transition simulating a fast camera whip pan |
| `wireframe-portal-title` | 3d-motion, title-card, wireframe, portal | A wireframe portal bursts open, the title comes through, then its letters swap into a second phrase. |
| `world-map` | data, map, geography, world | Animated world choropleth with country-by-country reveal, tooltip labels, and rotating globe inset — D3 Natural Earth projection |
| `worley-noise` | webgpu, webgpu-shader, background, texture | A field of drifting cells, light at their centres and dark at their edges. A WebGPU shader from the Shaders library (shaders.com, MIT). |
| `x-post` | social, overlay, twitter | Animated X/Twitter post card overlay with engagement metrics |
| `yt-comment-card` | social, comments, creator, overlay | Social comments typing on over footage: avatar pop, username and time, per-character typewriter, likes row; image avatars or initials chips |
| `yt-lcd-background` | background, texture, creator | Textured paper board: scanlines with slow drift, optional pixel grid, static grain, and display text with a blur-focus entrance and chromati… |
| `yt-logo-intro` | logo, intro, creator | Logo stamp pops on a lined board, a kicker line gives way to the title with an accent arrow chip; seeded line distortion |
| `yt-lower-third` | social, overlay, youtube | Animated YouTube subscribe lower third with avatar and channel info |
| `yt-prism-title` | typography, title-card, creator | Display title on a transparent root: blur-focus entrance, red/blue fringe that settles then breathes, perspective bow, slow scale drift |
| `yt-vertical-fill` | placeholder, vertical, media | Portrait media filling a widescreen frame via blurred-scale, mirror, or copy side fills; grid texture and foreground contrast lift (images i… |

### مكوّنات (238)

| الاسم | تاجات | الوصف |
|---|---|---|
| `agent-cursor` | cursor, motion-primitive, agent, ai | An AI agent operating a UI: a cursor with an accent name label that types out each step, clicks each target with a small ring, and ends on a… |
| `animated-bar-chart` | data | A compact data card with deterministic bar growth and value callouts. |
| `arc-motion-path` | video-primitive, motionpath, gsap-plugin, hyperframes-native | A GSAP MotionPath primitive that flies a callout along a curved arc with autorotation. |
| `ascii-render-pass` | motion-primitive, experiment, texture, ascii | A slotted scene renders as live ASCII: a canvas samples the source's luminance grid (rasterized once at mount) and draws glyphs from a densi… |
| `ascii-trail-reveal` | motion-primitive, intro, reveal, ascii | An authored S-curve sweeps through a deterministic ASCII grid, flipping cells away to reveal a labeled panel. |
| `aurora-drift` | motion-primitive, background, aurora, gradient | Three soft accent-derived aurora fields drift in an exact ambient loop over a deep base and faint vignette. |
| `avatar-cloud` | effects, avatars, community, network | Lettermark avatars populate a loose elliptical cloud while fine SVG links draw between the community and its central proof label. |
| `avatar-group-hover` | video-primitive, transition-primitive, transitions-dev-port, avatar | A distance-falloff avatar group lift with bouncy hover return |
| `badge-pop` | video-primitive, transition-primitive, transitions-dev-port, badge | A transitions.dev-inspired notification badge pop with elastic scale and count reveal |
| `beat-accent` | motion-primitive, effects, burst, sting | A single music-hit sting: impact flash, micro scale-pulse on the subject, immediate decay. |
| `beat-pulse-background` | motion-primitive, background, beat, pulse | An accent-derived backdrop pulses its glow intensity and saturation on a deterministic, supplied beat grid. |
| `beat-timeline` | orchestration, transitions, sequencing, bridge | A paused master-timeline orchestration spine that pins titled beat rows to evenly spaced named labels. Each row enters on its label, holds w… |
| `before-after-wipe` | prop, ui-props, compare, comparison | Two full-bleed content slots compare before and after states as a persistent divider wipes the after layer over the before layer and rests a… |
| `blur-in` | video-primitive, blur-in, text-effect | An Operator Black word-level content reveal that resolves its own text from controlled blur |
| `blur-out-up` | motion-primitive, typography | Words arrive clean and depart upward with increasing blur for airy exits. |
| `bottom-up-letters` | motion-primitive, text, letters, reveal | Splits text into letters and reveals each glyph from below with deterministic staggered timing |
| `browser-device-stage` | stage, product-demo, device, browser | A generic app surface in token-native device chrome (browser, window, or phone). The screen is a slot for caller img/video/HTML with a token… |
| `camera-rig-depth-stack` | advanced-motion, hyperframes-native | A 3D camera-rig-style card stack with depth, parallax, and focus shift. |
| `camera-scan-gate` | prop, ui-props, camera, qr | A camera and QR recognition moment with a viewfinder sweep, bracket lock, confirmation pulse, and verified next beat. |
| `camera-shake` | camera, shake, handheld, effect | Procedural handheld, telephoto and rig camera shake for any wrapper: nine measured profiles with per-lens projection, closed-form and seek-s… |
| `caption-blend-difference` | text, text-effect, effect, blend-mode | Auto-inverting text using mix-blend-mode: difference — flips between white and black per-pixel against the background |
| `caption-camera-follow` | captions, caption-style, camera, typography | One sentence written across a world far larger than the frame. Each word is sized against everything already written, so the block grows geo… |
| `caption-clip-wipe` | captions, caption-style, wipe, clip-path | Left-to-right clip-path wipe reveal per word |
| `caption-editorial-emphasis` | captions, caption-style, editorial, typography | Dual-font system with dramatic size contrast for emphasis words |
| `caption-emoji-pop` | captions, caption-style, emoji, social | Emoji integration with stroked text and horizontal squeeze entrance |
| `caption-glitch-rgb` | captions, caption-style, glitch, cyber | RGB chromatic aberration with CRT scanline overlay |
| `caption-gradient-fill` | captions, caption-style, gradient, colorful | Gradient-clipped text with elastic bounce entrance |
| `caption-highlight` | captions, caption-style, highlight, social | Red background sweep behind each active word, TikTok-style |
| `caption-kinetic-slam` | captions, caption-style, kinetic, typography | Full-screen single-word display with alternating entrance directions |
| `caption-matrix-decode` | captions, caption-style, matrix, scramble | Character scramble animation before text reveal |
| `caption-neon-accent` | captions, caption-style, neon, glow | Multi-color neon glow accents with wiggle drift animation |
| `caption-neon-glow` | captions, caption-style, neon, glow | Cyan and magenta neon glow with keyword accent colors |
| `caption-parallax-layers` | captions, caption-style, parallax, 3d | Behind-subject 3D text layering with vertical stretch effect |
| `caption-particle-burst` | captions, caption-style, particles, burst | Keyword words trigger colored particle explosions |
| `caption-pill-karaoke` | captions, caption-style, karaoke, pill | Pill-shaped container with per-word karaoke color highlight |
| `caption-texture` | captions, caption-style, texture, mask | Flowing texture mask over large uppercase text — ships with 6 textures (lava, marble, metal, wood, concrete, rock), configurable via the tex… |
| `caption-weight-shift` | captions, caption-style, minimal, typography | Elegant font-weight transition between caption lines |
| `card-resize` | video-primitive, transition-primitive, transitions-dev-port, card | A transitions.dev-inspired card resize primitive that expands a compact card into a detail panel |
| `caret-swap` | motion-primitive, text-effects, typography, swap | A gradient caret expands over one phrase, collapses to the left, then types its replacement with a blinking caret. |
| `char-slam-explode` | motion-primitive, typography, text-treatment, scatter | Headline glyphs hold in a deterministic scatter, then reassemble with an overshooting slam and a three-frame landing shake. |
| `chart-story` | motion-primitive, proof, stats, chart | One chart builds from data in reading order and lands the exact supplied values: staggered bars, a left-to-right line with area fill, a swee… |
| `chat-message` | video-primitive, chat, mock-ui, message | One message arrives on the measured entry - scale 0.75, 0.12s, growing from its sender's corner. The type is an enum switched like marker-hi… |
| `chat-thread` | motion-primitive, chat, mock-ui, conversation | The measured conversation as one mountable scene at full fidelity: status bar, back badge, avatar and name pill, bubbles with real iMessage … |
| `chromatic-aberration-wipe` | video-primitive, transition-primitive | A fast slide wipe with RGB channel split on peak frames. |
| `code-terminal-run` | motion-primitive, product-demo, terminal, typing | A token-chrome terminal panel runs one command: the prompt line types deterministically behind an integer-cycle caret, executes after a beat… |
| `colorama-wipe` | text, reveal, wipe, colorama | Headline reveal through a feathered, leaning wipe front that is blurred and colour-mapped as it passes, then settles to clean type and wipes… |
| `comparison-split` | prop, ui-props, compare, holdable | Two full-bleed panels compare before and after states as a persistent divider wipes the vivid after layer over the muted before layer and re… |
| `confetti` | effect | A deterministic celebration burst with seeded particles and gravity. |
| `conic-progress-ring` | data, progress, ring, conic-gradient | A token-driven conic progress ring whose angular fill and center count settle together from one registered percentage. |
| `constellation-hub` | motion-primitive, feature-tour, hub, nodes | Feature nodes brighten in narration order as real-length SVG connectors draw outward from a fixed central hub, then settle into one lockup. |
| `count-up` | motion-primitive, proof, stats, counter | A token-native stat counter that eases between values, counting up or down, and lands with a restrained scale pulse. |
| `cta-close` | motion-primitive, ui-props, cta, end-card | A display-scale action line lands per word and fills the frame with air, one generous CTA capsule pops beneath it with a single overshoot, a… |
| `cta-lockup` | motion-primitive, ui-props, cta, end-card | A canonical closing lockup that reveals an action line, pops in an accent CTA capsule, settles supporting microcopy, and holds with confiden… |
| `cursor-annotate` | cursor, motion-primitive, pen, annotation | A marker pen glides onto the frame and hand-draws a loose loop, an underline, or an arrow around a region, the ink laid exactly under its ni… |
| `cursor-context-menu` | cursor, motion-primitive, menu, right-click | A cursor right-clicks a file, a context menu blooms from its tip, the hover highlight tracks the item under it, and the chosen action plays … |
| `cursor-drag-drop` | cursor, motion-primitive, drag, drop | A cursor grabs a task card, lifts and tilts it into its motion, carries it in lockstep to an empty column, drops it with a small settle, and… |
| `cursor-glyph-trail` | cursor, motion-primitive, demonstrate, trail | A tutorial cursor path: on a settings screen the arrow clicks through three steps, leaving a dotted trail spaced evenly by distance and a nu… |
| `cursor-marquee-select` | cursor, motion-primitive, select, marquee | A cursor drags a selection rectangle across a photo grid; each tile rings and pops a check the frame the rectangle touches it, while a pill … |
| `cursor-text-select` | cursor, motion-primitive, text, selection | An arrow turns into an I-beam over a document, drags a selection across a phrase character by character, raises a format toolbar, turns back… |
| `cursor-zoom-follow` | cursor, camera, zoom, screen-recording | Screen-recording auto-zoom: the camera pushes in toward each upcoming click, trails the cursor on a smooth spring, marks every click with a … |
| `curtain-reveal` | curtain, stage reveal, transition, motion-primitive | Two pleated stage curtains gather outward from center, the way real velvet bunches at the tieback, revealing the stage underneath. A static … |
| `cut-the-curve` | transition, directional-cut, velocity-match, whip | A velocity-matched directional hard cut: the outgoing subject accelerates with power4.in, swaps at peak velocity, and the incoming subject c… |
| `dart-cursor` | cursor, motion-primitive, pointer, click | A bold outlined arrowhead that dives in from camera depth, flies nose-first with motion blur along its path, squashes on two clicks, and whi… |
| `decline-chart` | motion-primitive, data, chart, decline | A metric line draws downward as its value counts down and the ambient background darkens in lockstep. |
| `device-frame-stage` | prop, device, mobile, tablet | A phone or tablet mockup staged as a physical scene prop with a screen slot for arbitrary reconstructed UI, rising onto the stage, settling,… |
| `directional-wipe` | transition-primitive | A directional scene push that slides one panel over another. |
| `drift-hold` | motion-primitive, camera, ambient, drift | A centered content card stays subtly alive through loop-exact rotation, scale breathing, and a slow light sweep. |
| `dynamic-grid` | video-primitive, motion-primitive, background, grid | A responsive animated grid background driven by CSS variables for SaaS, code, and data scenes |
| `echo-smear` | effect, smear, echo, motion-blur | Distance-adaptive streak — records each element's real trajectory (position, rotation, scale, opacity), then trails time-offset copies behin… |
| `echo-trail` | motion-primitive, demonstrate, trail, onion-skin | A moving element renders with N ghosted copies of itself at t minus i times delta, opacity stepped down per ghost; one traversal, echoes col… |
| `extended-keyframe` | motion, ease, arrival, kinetic-type | The never-fully-lands arrival: an element covers most of its move in the first fifth of the duration and creeps the rest to the last frame, … |
| `facet-morph` | motion-primitive, intro, morph, low-poly | A faceted low-poly mass of 36 triangles continuously reshapes between three authored silhouettes (blob, mark, badge) with per-facet flat sha… |
| `fade-through` | motion-primitive, transition, fade, crossfade | A calm transition primitive that fades one layer out, passes through a wash, and reveals the next layer |
| `filmed-screen` | filmed, screen, monitor, led | Your scene, filmed off a screen: perspective, depth of field that follows an element you name, LED sub-pixels and per-shot colour grades. Sh… |
| `focus-blur-resolve` | motion-primitive, typography | A premium focus pull from heavy blur to crisp text, then a soft blur-out exit. |
| `focus-rack` | motion-primitive, camera, focus, focus-rack | Focus shifts once between two cards at different apparent depths through synchronized blur, dimming, scale, and parallax. |
| `focus-swap` | effect, ui-props, focus, blur | Moves attention between two side-by-side cards as one recedes with scale, blur, and dimming while the other advances to full focus. |
| `gesture-tap` | motion-primitive, gesture, tap, interaction | A contact circle taps a mobile pill button, releases it into a new labeled accent state, and lifts away. |
| `gloss-sweep` | motion-primitive, celebration, gloss, card | A card lands with a restrained slam, catches one diagonal specular gloss, and holds perfectly still. |
| `grade-split-reveal` | color-grading, media, compare, reveal | The same picture twice, one flat and one finished, with a hard edge sweeping between them. It stops in the middle long enough to compare, th… |
| `grain-field` | motion-primitive, background, grain, dots | A clearly visible accent-tinted dot field drifts over a subtle luminance gradient in an exact ambient loop. |
| `grain-overlay` | texture, grain, overlay, film | Animated film grain texture overlay using CSS keyframes — adds warmth and analog character to any composition |
| `grid-card-assemble` | motion-primitive, layout, grid, list | N capability cards (thin-line icon that draws on, mono label, optional muted body) stagger-assemble into a grid or vertical list with a fade… |
| `grid-pixelate-wipe` | transition, wipe, grid, pixelate | Transition effect where the screen dissolves into a grid of squares that fade out with staggered timing — use between scenes |
| `halftone-dissolve` | motion-primitive, transition, texture, halftone | Scene A dissolves into scene B through a growing halftone dot field: accent ink dots pop onto a fixed grid smallest-first, each opens into a… |
| `headline-slam` | motion-primitive, typography, headline, slam | A heavyweight headline scales down into frame, lands with a deterministic three-frame shake, holds with subtle drift, and whips upward on ex… |
| `hw-arrow` | handwritten, annotation, arrow, overlay | Wobbled draw-on arrow with straight, gentle, and swoop curve poses, a four-way stroke texture matrix (plain/soft/sharp/spray), and a travel-… |
| `hw-boil` | handwritten, effect, annotation | Hand-drawn jitter that re-poses every N frames, as seek-safe helpers: pose derives from quantized timeline time through a seeded hash; inclu… |
| `hw-box-label` | handwritten, annotation, overlay | Wobbled rounded rectangle draws on — across the authored stroke matrix (plain/soft/sharp/spray) — or drops in and lands with a volume-true c… |
| `hw-callout-circle` | handwritten, annotation, callout, overlay | Wobbled ellipse draws around a target with optional scribble fill and curved connector; the handwritten label pops in WITH momentum and the … |
| `hw-underline` | handwritten, annotation, text-treatment | Hand-drawn squiggle underline, double-pass strikethrough, and bracket marks that draw on |
| `icon-morph-beat` | motion-primitive, product-demo, icon, morph | An icon morphs between authored state silhouettes, shifts to an accent color, and marks completion with one restrained pulse. |
| `icon-swap` | video-primitive, transition-primitive, transitions-dev-port, icon | A scale-and-blur icon swap primitive for toolbar and action state changes |
| `ink-bleed-reveal` | motion-primitive, texture, reveal, gooey | Liquid ink blooms through paper under a gooey blur-plus-threshold filter, merges, then contracts as a crisp slotted mark resolves beneath it… |
| `inline-highlight` | motion-primitive, text, highlight, caption | A clean marker-style inline highlight that animates behind text using a CSS scale variable |
| `input-feedback` | transition-primitive, transitions-dev-port, input, feedback | A transitions.dev-inspired input feedback primitive with shake, clear affordance, and success state |
| `iris-reveal` | transition, iris, circle-reveal, clip-path | A circle clip-path opens from an authored origin revealing state B over state A in one confident pass, then holds on B. Classic register dim… |
| `keyframe-scrub-stack` | advanced-motion, anime-inspired, hyperframes-native | A keyframe-sequenced stack of cards with offset timing and easing presets. |
| `kinetic-center-build` | motion-primitive, text-effects, kinetic-type, reveal | Words enter from the right and push the growing phrase left until the final line locks centered. |
| `kinetic-type-swap` | motion-primitive, text-effects, kinetic-type, word-swap | A held sentence keeps its fixed text in place while one widest-word masked slot rolls through alternatives and settles on the final option. |
| `light-sweep-pass` | motion-primitive, overlay, light, sweep | A traveling key light re-shades a slotted scene: a soft diagonal gradient band crosses the frame once while every per-element highlight and … |
| `line-by-line-slide` | motion-primitive, typography | Each line enters from the left with staggered slide and exits to the right. |
| `line-swap` | motion-primitive, text-effects, swap, beat | A masked full-line beat replacement: line A holds center then exits up through an overflow-hidden mask as line B enters bottom-up on the sam… |
| `locked-nucleus-orbit` | motion-primitive, intro, reveal, orbit | A fixed center nucleus anchors deterministic satellite orbits that settle into a composed lockup. |
| `logo-brand-close` | motion-primitive, typography, brand, logo | A display-scale wordmark cascades letter by letter into a centered lockup, the accent brand period lands last, an optional tagline and wide-… |
| `logo-sting` | motion-primitive, brand, logo, sting | A wordmark slams into its final scale, fires one accent ring and one white impact frame, then holds completely still. |
| `logo-wall` | data, logos, social-proof, stagger | A trusted-by wall of placeholder lettermark logos that fades and scales into place with a deterministic per-cell stagger. |
| `magnetic-cursor` | cursor, motion-primitive, pointer, hover | A soft dot pointer glides across an editor toolbar, is pulled into each button and morphs into its rounded hover plate while the icon leans … |
| `marker-checklist-card` | motion-primitive, handwritten, checklist, paper | A hand-lettered paper card: marker headline with an underline and a drawn ellipse around one word, then three checklist rows whose checks dr… |
| `marker-highlight` | motion-primitive, typography, emphasis, marker | Display text settles in, then one hand-drawn marker stroke (highlight, circle, underline, or scribble) draws over the emphasized word on cue… |
| `match-cut` | motion-primitive, transition, match-cut, hard-cut | A circle accelerates into a hard single-frame scene swap, matches the incoming circle exactly, and continues into a smaller resting pose. |
| `matrix-decode` | motion-primitive, typography | Random scramble resolves left-to-right into the target text. |
| `menu-morph` | video-primitive, transition-primitive, transitions-dev-port, menu | A transitions.dev-inspired hamburger and plus-menu morph primitive for compact action menus |
| `mesh-gradient-bg` | effect | A render-safe mesh gradient using animated radial layers. |
| `micro-transitions` | transition-primitive, motion-primitive, transitions-dev-port, ui | A transitions.dev-inspired pack of badge, dropdown, modal, tabs, tooltip, and success-check micro transitions |
| `mk-emphasis-type` | typography, text-treatment, minimal | Oversized low-contrast background word drifting slowly behind the subject — typography as texture |
| `mk-usage-arc` | data-viz, gauge, minimal | Thin circular gauge that draws on while its percentage counts up; one helper call drives both |
| `modal-morph` | motion-primitive, structure, flip, shared-element | A small card expands into a full panel, shared-element style: both layouts measured once at mount, the container morphs by transform only (n… |
| `morph-swap` | transition, morph, swap, condense | Two slotted siblings stacked at one shared center: A holds, then condenses or reshapes into B on a shared 50% 50% transform origin. Condense… |
| `morph-text` | text, text-effect, typography, morph | Gooey text morph — cycles through an editable word list using SVG threshold + GSAP-driven blur for a fluid, satisfying transition effect |
| `motion-blur` | effect, motion-blur, shutter, after-effects | After Effects-style motion blur — integrates each element over a shutter window (shutter angle, phase, samples per frame) by sampling the GS… |
| `multi-device-splay` | motion-primitive, device, phone, tablet | Phone, tablet, and desktop product mockups fan from a centered stack into a proud splayed arrangement with a subtle idle float. |
| `multiplayer-cursors` | cursor, pointer, multiplayer, collaboration | Labeled collaborator cursors with token-derived colors and soft glows drift from spread positions into a shared center zone, proving live mu… |
| `native-notification-pop` | motion-primitive, product-demo, overlay, notification | One system-faithful notification banner (iOS or macOS) drops in over any scene on an accurate interruptible spring: fast arrival, soft overs… |
| `notes-typing` | motion-primitive, notes, typing, mock-ui | The notes-app confession as a mountable scene: a bold title, then body lines typed character by character on the measured human keystroke rh… |
| `notification-pileup` | notification, mobile, ui-props, overload | Mobile notification cards arrive faster and faster, each new alert pushing the existing stack downward into a dense, anxious tower. |
| `notification-stack` | motion-primitive, product-demo, notification, stack | 1 to 5 token notification cards slide-settle into a vertical stack on cues, newest on top; one card grows slightly and brightens as the focu… |
| `number-pop-in` | video-primitive, transition-primitive, transitions-dev-port, number | A transitions.dev-inspired digit pop-in with blur, lift, and staggered value reveal |
| `number-wheel` | video-primitive, motion-primitive, number, counter | A rolling digit counter primitive for metrics, prices, counts, and scoreboards |
| `offset-path-traveler` | motion-primitive, product-demo, path, traveler | A slotted traveler follows an authored path with tangent rotation, curved entry, and curved exit. |
| `onboarding-stepper-flow` | ui-flow, onboarding, stepper | A composed onboarding flow with milestone rail, active step card, and next-action button |
| `ordered-dither-pass` | motion-primitive, experiment, texture, dither | Bayer-matrix ordered dithering quantizes a slotted scene (rasterized once at mount): the image emerges from pure 2-tone noise to clean, or d… |
| `outline-draw` | motion-primitive, effects, outline, border | A rounded outline that proves a callout by drawing clockwise as a hollow conic-gradient border with a clean closure. |
| `oversized-cursor` | cursor, motion-primitive, actor, pointer | The look-here pointer for a video: the macOS arrow at 3.5x its normal size lands its tip on one control, clicks it on, settles just below it… |
| `overwhelm-surround` | effects, agitate, overwhelm, pressure | Tasks, tabs, pings, and notification bubbles accelerate inward around a calm central subject, turning overload into visible spatial pressure… |
| `page-slide` | video-primitive, transition-primitive, transitions-dev-port, page | A transitions.dev-inspired page slide primitive with outgoing and incoming panels |
| `pan-stations` | camera, pan, stations, features | A lateral camera move across a continuous row of labeled feature stations, with a steady dwell at each stop before the next pan. |
| `panel-reveal` | transition-primitive, transitions-dev-port, panel, reveal | A panel reveal primitive with height expansion and content fade |
| `paper-collage-reveal` | collage, scrapbook, torn paper, reveal | A scrapbook patchwork of torn paper scraps, each with its own texture and tilt, flutters away in a staggered scatter to reveal the content u… |
| `parallax-device-dive` | motion-primitive, camera, device, phone | A canonical phone rises into view before the camera pushes through its screen and layered app UI expands to fill the frame. |
| `parallax-unzoom` | transition, reveal, unzoom, parallax | Reveal transition — focus card scales down from full frame as siblings parallax in to form a grid (reverse of parallax-zoom) |
| `parallax-zoom` | transition, zoom, parallax, grid | Center card scales up to fill the frame while siblings parallax outward — inspired by the eBay Playbook hero transition |
| `particle-image-reveal` | motion-primitive, intros-reveals, particles, reveal | A seeded deterministic particle field converges and settles while a slotted image reveals beneath it, the trail thinning until the image hol… |
| `particle-text-dissolve` | motion-primitive, text-effects, particles, canvas | Text assembles from a seeded particle cloud (or dissolves into it): per-particle targets sampled once from the rendered text bitmap at mount… |
| `pendulum-swing` | motion-primitive, physics, swing, settle | Content hangs from a fixed pivot and swings into rest with gravity-damped oscillation, like a hanging sign settling on its hook. |
| `per-word-crossfade` | motion-primitive, typography | Words gently fade into place with a short vertical drift for calm keynote rhythm. |
| `per-word-rise` | motion-primitive, text-effects, typography, stagger | Words or characters rise into place in a controlled blur-to-sharp cascade, settle softly on landing, and hold still until the cut (optional … |
| `perspective-marquee` | motion-primitive, typography | A 3D tilted marquee with depth feel as items roll toward the horizon. |
| `physical-exit` | motion-primitive, exit, momentum, toss | A card exits with physical momentum in toss, drop, or slide mode, carrying acceleration and rotation through the final offscreen pose withou… |
| `press-ripple` | cursor, motion-primitive, product-demo, press | A cursor decel-arrives from off-stage, lands slightly off-center on a caller-positioned target, compresses with it in lockstep, releases wit… |
| `pull-back-reveal` | motion-primitive, camera, pull-back, reveal | A tight stat detail holds, then one decelerating camera pull-back reveals the headline and supporting cards that recontextualize it. |
| `pull-to-refresh` | pointer, pointers, mobile, gesture | A mobile list pulls through nonlinear rubber-band resistance, arms at a threshold, commits to a bounded loading indicator, then snaps exactl… |
| `push-in` | motion-primitive, camera, push-in, focus | A centered headline gains focus through one slow, continuous camera push and a gentle fade out. |
| `radial-surround` | motion-primitive, problem-setup, radial, ring | Labeled hairline chips assemble around a centered subject on an elliptical ring, then optionally converge inward with a subtle edge dim. The… |
| `rgb-glitch-text` | motion-primitive, typography | RGB-offset text copies jitter briefly for a controlled glitch window. |
| `rubber-band-bumper` | motion-primitive, transition, rubber-band, resistance | An outgoing panel pulls against increasing resistance, holds at tension, then snaps past an edge with overshoot as the incoming panel settle… |
| `scan-band` | motion-primitive, typography, scan, chromatic | A diagonal distortion band sweeps once across a clean wordmark, revealing clipped red and cyan offsets only inside the moving band. |
| `scramble-reveal` | motion-primitive, text-effects, scramble, reveal | A deterministic hacker-style text reveal that cycles fixed glyph rows and locks the target string from left to right. |
| `screen-flow-carousel` | product-demo, feature-tour, carousel, rail | Two to five app screens ride a horizontal rail: one primary at center, neighbors receded, advancing on cues with a velocity-matched throw an… |
| `scroll-camera-story` | camera, scroll, parallax, story | A compressed forced-scroll cinematic pass: a tall scene of slotted sections travels past the camera top to bottom, depth layers parallax at … |
| `scroll-feed` | motion-primitive, effects, scroll, feed | A loop-friendly column of varied skeleton post cards scrolls upward with subtle motion trails and an agitated pace. |
| `segmentation-flood` | motion-primitive, product-demo, ai, hud | Machine-vision read of a slotted subject: translucent accent segmentation masks flood on in quantized scanline steps, each region gets a thi… |
| `separator` | video-primitive, separator, layout | A one-pixel structural separator with horizontal and vertical variants plus a seek-safe progress reveal |
| `settings-toggle-flow` | ui-flow, settings, toggle | A composed settings flow with preference rows, toggle switches, and active-state feedback |
| `shared-axis-y` | motion-primitive, typography | Per-word vertical shared-axis transition for sharp editorial swaps. |
| `shared-axis-z` | motion-primitive, typography | Scale-based shared-axis transition for focus shifts and context depth. |
| `sheet-spring-up` | video-primitive, sheet, spring, mock-ui | A bottom sheet rushes up from below the frame on a real spring sampled frame by frame from reference footage, overshooting its resting place… |
| `shimmer-sweep` | text, shimmer, highlight, effect | Animated light sweep across text or elements using a CSS gradient mask — ideal for AI accents and premium reveals |
| `shutter-slam` | effect, motion-blur, shutter, after-effects | One word thrown through six single-property beats under integrated shutter blur — two translate slams, a scale punch, then a full turn about… |
| `signup-flow` | ui-flow, signup, form | A composed signup flow with social action, email field, password field, and submit button |
| `skeleton-reveal` | video-primitive, transition-primitive, transitions-dev-port, skeleton | A skeleton loader transition that pulses, then cross-fades into content |
| `slit-scan-reveal` | motion-primitive, time, slit-scan, canvas | The frame's rows sample an authored subject at offset times: a canvas painter draws row slices of one pure position function evaluated at t … |
| `slot-machine-roll` | video-primitive, motion-primitive, typography | A vertical reel scrolls characters from one value to another. |
| `social-proof-card` | motion-primitive, social-proof, end-card, cta | The app-store close as one mountable scene: wordmark, five stars, a proof line, three feature icons and a CTA capsule build in a quiet stagg… |
| `soft-blob-touch` | motion-primitive, product-demo, material, blob | A granular soft blob idles with slow internal drift; a scripted touch dot decel-arrives, the blob deforms toward it with an attraction bulge… |
| `soft-blur-in` | motion-primitive, text, reveal, blur | A soft opacity, blur, and lift reveal for headlines, captions, and product UI callouts |
| `split-tilt-cards` | motion-primitive, layout, compare, holdable | Two equal-weight cards arrive from opposite wings with mirrored rotateY book-open tilts under one shared perspective, pill badges spring-pop… |
| `spotlight-card` | effect | A card with a scripted cursor spotlight and lit border. |
| `spring-pop` | motion-primitive, effects, spring, overshoot | A badge pops in from a visible near-rest scale, overshoots full size once, and settles cleanly. |
| `spring-stack-shuffle` | motion-primitive, product-demo, physics, stack | A stack of 3 to 5 slotted cards reshuffles on cues: the back card throws over the top and lands at the front with real mass, the rest compre… |
| `stagger-cascade` | effects, grid, stagger, entrance | A responsive grid of tile cards that fades and travels into place with an evenly spaced per-item GSAP stagger. The ordered cascade is the on… |
| `stagger-lattice` | advanced-motion, anime-inspired, hyperframes-native | A staggered grid reveal inspired by Anime.js v4 stagger utilities, implemented with GSAP for HyperFrames. |
| `staggered-fade-up` | video-primitive, motion-primitive, typography | Words fade in and slide up one after another with configurable delay. |
| `star-rating-fill` | data, rating, stars, fractional | A token-driven star row whose colored layer sweeps to a rating, preserves the fractional final star, and can count the value in sync. |
| `state-chip-rail` | motion-primitive, product-demo, state-machine, status | A rail of mono status chips advances a seek-safe data-state snap machine on a cue schedule: active chip ink on surface, done chips dim, pend… |
| `sticky-mock-swap` | motion-primitive, product-demo, sticky, mock | A pinned product mock cross-fades through accent-tinted feature states while matching captions rise, hold, and exit beside it. |
| `stitched-text-draw` | motion-primitive, experiment, type, craft | Text drawn as thread stitches: a single-stroke display alphabet draws via attribute-driven dashoffset with stitch-tuned dash patterns, seede… |
| `stop-motion-cadence` | motion-primitive, time-law, stop-motion, stepped | The stepped-time law as a demo primitive: one driver quantizes timeline time to floor(t * fps) / fps and feeds ALL motion; four token paper-… |
| `store-badge-lockup` | prop, ui-props, mobile, store-badges | Settles a short headline above equal-size App Store and Google Play badges as a token-driven mobile end-card call to action. |
| `streaming-text` | video-primitive, text-effect, ai, chat | Words arrive the way an AI answer streams - in uneven bursts on a measured token rhythm, each word landing grey and inking to full colour - … |
| `strikethrough-replace` | motion-primitive, typography | Draw a strike line across old text, then reveal the replacement. |
| `success-check` | video-primitive, transition-primitive, transitions-dev-port, success | A success check primitive with ring pop, path draw, and subtle rotate blur |
| `svg-line-draw-loader` | video-primitive, advanced-motion, anime-inspired, hyperframes-native | An Anime.js-style path drawing loader implemented as a seekable GSAP stroke timeline. |
| `svg-mask-reveal` | effect, svg, mask, wordmark | A soft token-colored sweep reveals media only through an editable SVG wordmark mask. |
| `svg-stroke-trace` | motion-primitive, intro, reveal, svg | An authored SVG path draws from its measured length, holds with subtle drift, and optionally fills when the path is closed. |
| `swipe-rail` | motion-primitive, interaction, gesture, swipe | A contact circle leads a horizontal card rail through a fast drag, momentum carry, and settled snap to the next card. |
| `tabs-slide-indicator` | transition-primitive, transitions-dev-port, tabs, indicator | A pill indicator transition that slides between active tabs |
| `telemetry-hud` | motion-primitive, product-demo, hud, telemetry | Quiet mono debug-HUD readouts frame a slotted subject: corner brackets draw on, label:value lines tick their values on cues, one readout emp… |
| `terminal-simulator` | code-animation | A terminal window types commands and streams log output. |
| `testimonial-card` | prop, ui-props, testimonial, social-proof | Reveals a customer quote at reading pace, then settles its avatar, author name, and handle beneath as a clean proof beat. |
| `testimonial-proof-card` | motion-primitive, proof, testimonial, quote | A quote card whose testimonial reveals per-line through a soft mask, with an avatar disc (initials default, image slot), mono name and role,… |
| `text-match-cut` | motion-primitive, transition, typography, match-cut | One line of text becomes another mid-move: both ride a single 85 % easy-ease curve and hard-swap at the speed peak, as scale, tracking, or a… |
| `text-shimmer` | motion-primitive, text-effects, shimmer, specular | A static headline receives one clean specular gradient sweep through its glyphs, then returns to its ordinary text color. |
| `text-stagger` | video-primitive, transition-primitive, transitions-dev-port, text | A transitions.dev-inspired text stagger primitive with enter, shimmer, and exit-ready words |
| `text-state-swap` | video-primitive, transition-primitive, transitions-dev-port, text | A text state swap primitive with outgoing blur and incoming lift |
| `texture-mask-text` | text, text-effect, effect, texture | CSS luminance masks that cut holes through letterforms - 66 pre-built texture masks from ambientCG PBR color maps |
| `three-orbiting-cards` | video-primitive, three-js, webgl, hyperframes-native | A Three.js-powered orbit scene driven by a paused GSAP timeline for deterministic renders. |
| `ticker-takeover` | motion-primitive, typography, ticker, slot-machine | A mono ticker rolls through options, locks on a final word with an accent flash, and promotes it into a full-frame headline. |
| `tilt-card` | video-primitive, transition-primitive, transitions-dev-port, card | A transitions.dev-inspired tilt card primitive with depth layers and hover-style parallax |
| `titlecard-calm` | motion-primitive, typography, title-card, calm | A restrained title card where a mono kicker and generous grotesque headline fade upward, drift almost imperceptibly, and exit cleanly. |
| `titlecard-lockup` | motion-primitive, typography, title-card, lockup | The calm breather titlecard: an optional mono kicker fades up, the wordmark settles dead-center with one restrained move, a hairline rule dr… |
| `toggle-flip` | prop, ui-props, toggle, interaction | An oversized UI toggle switch that flips with real physicality: thumb overshoot, track color crossfade, and a soft press-compress before rel… |
| `top-down-letters` | video-primitive, motion-primitive, typography | Letters descend from above in a pronounced staircase with zero blur. |
| `torn-paper-rip` | torn paper, paper rip, paper tear, transition | A fibrous paper tear runs across the frame: the torn sheet shows its white paper core along the edge and lifts away on a soft shadow, leavin… |
| `touch-indicator` | cursor, motion-primitive, mobile, gesture | A translucent contact-circle gesture actor for mobile UI scenes: it touches the glass on the frame the host target responds, then lifts. Tap… |
| `tracing-beam` | motion-primitive, product-demo, attention, beam | A glowing dash follows one SVG path through three UI elements, lifting and brightening each element in sequence. |
| `tracking-in` | motion-primitive, text, reveal, typography | A precise letter-spacing reveal for premium headings and interface labels |
| `trust-strip` | motion-primitive, proof, trust, logo-strip | A monochrome trust row of wide-tracked mono wordmarks that fade in with an opacity-only left-to-right stagger, then hold dead still. |
| `type-match-cut` | motion-primitive, transition, typography, match-cut | A headline splits vertically around an incoming panel, which grows from the negative space and takes the frame as the words exit through opp… |
| `typed-prompt` | motion-primitive, product-demo, typing, prompt | A prompt line types itself in chunked human cadence behind a deterministic blinking caret, with optional backspace-and-retype correction of … |
| `typewriter` | video-primitive, motion-primitive, typography | Character-by-character text reveal with a deterministic blinking cursor. |
| `typing-indicator` | video-primitive, chat, mock-ui, overlay | The three-dot chat bubble that says someone is writing: it pops in at the thread's edge exactly as messaging apps do, holds while the reply … |
| `ui-focus-zoom` | camera, product-demo, zoom, focus | A full app surface establishes with one settle, then the camera zooms and pans to an anchored region on its cue and holds the zoomed state, … |
| `variable-axis-type` | typography, variable-font, kinetic-type, axis | A locked one-line headline whose weight or width axis morphs into a decisive emphasis beat. |
| `variable-font-flex` | motion-primitive, experiment, type, variable-font | A word lands while its variable-font weight and width axes flex from hairline-condensed to black-wide with per-character stagger; font-size … |
| `vector-editor-rig` | prop, ui-props, demonstrate, vector | A dark design-tool app chrome with a live vector pen path, sequential anchor points, bezier handles, a selection frame, and theme-driven blu… |
| `velocity-throw-snap` | motion-primitive, feature-tour, rail, velocity | A five-shot rail whips past on a fast decaying curve, then overshoots and snaps the selected hero shot exactly to center. |
| `vignette` | vignette, overlay, cinematic, effect | Cinematic radial vignette overlay using a pure-CSS gradient — darkens the edges to pull focus toward the center |
| `vox-annotate` | motion-primitive, typography, annotation, marker | The Vox-style annotate gesture: a keyword in a held sentence gets a hand-drawn marker while a thin connector draws up to a mono callout labe… |
| `whip-pan-cut` | transition, whip-pan, motion-blur, velocity-match | A full-frame whip pan: scene A whips off laterally with capped directional motion blur while scene B enters in the same direction at matched… |
| `whiteboard-ink` | motion-primitive, intro, reveal, svg | A whiteboard sketch draws one measured stroke at a time while a pen nib follows the active tip. Preset sketches (bulb, flow, rocket) or your… |
| `wordmark-tiles` | typography, wordmark, tiles, raster | A wordmark resolves from deterministic color noise into correctly cropped glyph tiles through a spatially modulated GSAP wave. |
| `x-follow-card` | social-overlay | A social follow card with avatar, handle, and follower motion. |
| `yt-camera-move` | camera, zoom, effect, creator | Dynamic zoom, slide, and 3D tilt-pan helpers for any wrapper (video, include, card) with cubic-easing defaults and an edge-defocus pulse ove… |
| `yt-circle-pointer` | annotation, countdown, overlay | Draw-on annotation ellipse around a target plus a countdown chip that pulses each tick |
| `yt-feather-highlight` | highlight, spotlight, effect, overlay | Dims the frame except a feathered ellipse; the hole's position and size are CSS variables, so helpers glide the spotlight between targets |
| `yt-screen-warp` | effect, overlay, texture | Grid, scanline, vignette, and sheen overlay plus a 3D-warp wrapper class that makes footage read as if playing on a physical display |
| `zoom-through-transition` | transition-primitive | A transition that zooms through a focal card into the next scene. |

### أمثلة (9)

| الاسم | تاجات | الوصف |
|---|---|---|
| `decision-tree` |  | Animated flowchart with branching paths |
| `kinetic-type` |  | Bold kinetic typography promo |
| `nyt-graph` |  | Animated data chart in print editorial style |
| `path-traced-3d` | 3d, three-js, path-tracing, webgl | Three.js scene with a fast raster preview and an opt-in path-traced export |
| `play-mode` |  | Playful elastic animations |
| `product-promo` |  | Multi-scene product showcase with SVG assets |
| `swiss-grid` |  | Structured grid layout |
| `vignelli` |  | Bold typography with red accents |
| `warm-grain` |  | Cream aesthetic with grain texture |

## المصادر

- https://agentskillshub.top/best/claude-video-skills/ و https://github.com/zhuyansen/awesome-claude-video-skills
- https://github.com/heygen-com/hyperframes · https://github.com/remotion-dev/skills · https://github.com/vargHQ/skills · https://github.com/iart-ai/motion-skills · https://github.com/charlie947/motion-graphics-skills · https://github.com/Neelshah1810/Claude-Video-Skills · https://github.com/Mort1d/motion-graphics-skills · https://github.com/OpenMontageInc/OpenMontage
- https://skills.sh · https://linkly.ai (أرقام التثبيت)
