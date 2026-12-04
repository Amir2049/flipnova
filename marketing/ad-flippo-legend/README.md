# FLIPPO: الإعلان الأسطوري (33.6 ثانية)

- `flipnova-legend.mp4`: 1920×1080، 30fps، ‎-14.2 LUFS، والذروة ‎-1.2 dBFS
- `flipnova-legend-reel.mp4`: 1080×1920 لريلز وتيك توك وشورتس (H.264، yuv420p، bt709، النص جوه المنطقة الآمنة)

## اللقطات (100 BPM، كل بيت 18 فريم)

| # | اللقطة | بيتات | اتعملت بإيه |
|---|---|---:|---|
| 1 | الهوك: «ضغطة واحدة… والدنيا تتقلب» | 5 | HyperFrames `gallery-tunnel` بيلف 180°، وقبلها anticipation، وانفجار جزيئات على الفليب |
| 2 | عنوان FLIPPO → FLIP THE WORLD | 6 | HyperFrames `wireframe-portal-title`، ملوّن بألوان البراند، وزووم داخل في البداية |
| 3 | إزاي تلعب | 5 | **Motion Canvas (VideoZero)**: الأرضية والسقف بيترسموا، Flippo بفيزيا السبرينج وsquash & stretch، وتموّجات الضغطة، وسهم الجاذبية. الريندر بالـagent API |
| 4 | الميكانيك في اللعبة الحقيقية | 5 | محرّك اللعبة نفسه + بوت |
| 5 | «12 عالم + بوسين» | 5 | HyperFrames `carousel-orbit-2` بـ24 لقطة حقيقية، وعدّاد من 1 لـ12 |
| 6 | عالم ورا عالم + «جديد» | 5 | HyperFrames `cuboid-carousel` بالـ12 عالم، والكارت الأخير «كثبان العاصفة» عليه شارة «جديد» |
| ↔ | وايب انتقال | — | **Motion Canvas**: شرايط البراند على خلفية شفافة، والقطع في نصها |
| 7 | أسرع. أصعب. أخطر. أحلى. | 4 | 4 عوالم منهم 3 جداد، speed ramp، وفريز فريم على آخر ضربة |
| 8 | سكون، وبعده الطاغية القرمزي | 5 | بيت أسود ساكت، وبعده slam بالسلو موشن |
| 9 | Boss rush: نيرو الباهت | 4 | 4 أبعاد، بُعد على كل بيت |
| 10 | ببلاش / من غير إعلانات / ومن غير ما تشتري حاجة | 5 | انتقال إزاز بيتكسر (shards) من آخر فريم للبوس |
| 11 | اللوجو والـCTA | 7 | HyperFrames `extruded-logo`، وFlippo بينزل بالجاذبية بـsquash، ولمعة على زرار CTA |

## المهارات اللي اتستخدمت
hook-product-video-hooks · game-code-trailer · hyperframes + hyperframes-registry · motion-doctrine · motion-cut-the-curve (zoom-through / inverse zoom) · motion-beat-sync-editing · kinetic-typography · motion-art-direction · motion-color · webgl-particle-system · mg-motion-effects (count-up، glass shatter) · sound-soundtrack (مزيكا Web Audio على نفس البيت) · mg-reel-export · ad-compliance-check · **vz-motion-canvas · vz-motion-canvas-agent · vz-animation-basics** (VideoZero).

## التحقق من الادعاءات (ad-compliance-check)
- 12 عالم: `FF.WORLDS.length = 12`
- بوسين: `tyrant` و`niro`
- ببلاش ومن غير إعلانات ومن غير شراء: من دليل البراند
- على المتصفح والأندرويد: موجود في الإعلانات السابقة

## إعادة البناء
1. `node stills.js`: لقطات العوالم والبوسات من اللعبة.
2. `node capture.js portal|orbit|cuboid`: بلوكات HyperFrames.
3. ريندر Motion Canvas:
   ```bash
   cd motion-canvas
   npm i @motion-canvas/core @motion-canvas/2d @motion-canvas/vite-plugin @motion-canvas/ui vite@5 typescript
   npx vite
   node browser.js
   curl -X POST 127.0.0.1:9000/__agent/render -d '{"fps":30,"name":"flippo"}'
   ```
   ملحوظة: `agent-client.ts` فيه إصلاح لخطأ في الـagent client الأصلي، كان بيبعت اسم المشروع `null` للـexporter فالحفظ بيقع.
4. `node render3.js <game> out/flippo-legend`، وبعده `node sfx3.js out/flippo-legend.cues.json out/score.wav`، وبعده `python3 mix3.py`، وفي الآخر `bash reel.sh`.

## v3 — هوك جديد + لوجو اللعبة الحقيقي + جيمبلاي أقوى (اسم اللعبة FLIPNOVA)
- **الهوك (0–3 ث):** "الجاذبية باظت." مشهد Motion Canvas (`motion-canvas/src/scenes/hook.tsx`): الدنيا كلها بتقع لفوق من أول فريم، ترتطم بالسقف على الضربة 1، ضغطة على الضربة 2، وتقع تاني على الضربة 3، وبعدها "ضغطة واحدة… والدنيا تتقلب". ده هوك من نوع absurd / payoff-first، والصورة والصوت والكلام كلهم بيقولوا نفس الحاجة.
- **التايتل:** اتشالت البوابة الـ wireframe. مكانها اللوجو مرسوم بخط البكسل بتاع اللعبة نفسه زي main.js: FLIP بالأبيض، وNOVA بالدهبي، وحواف داكنة، والشرطتين الأزرق والبنفسجي، والتوهج البنفسجي. الحروف بتقع من فوق، وNOVA بتطلع مقلوبة من تحت (الجاذبية اتقلبت)، وتحتها زرار PLAY بنفس شكل القائمة، وفي الخلفية عالم مختبر التروس الحقيقي.
- **الجيمبلاي:** لقطة حقيقية من عالم البركان (seed 11)، والكاميرا قريبة وماشية مع اللاعب. 4 قلبات قريبة من الشوك اتظبطت على الضربات، وفيها slow-mo قبل كل قلبة، ولفة كاميرا، وموجة صدمة، وRGB split، وعدّاد "FLIP xN" بخط اللعبة.
- **النهاية:** اللوجو البكسل نفسه فوق خلفية القائمة الحقيقية، بدل اللوجو الـ 3D.

## v4 — من غير لقطة الشرح، ومن غير كلام كتير، ونهاية بطابور الشخصيات (29.4 ث)
- شلت لقطة "ضغطة = الجاذبية تتقلب"؛ الهوك بقى بيشرح الفكرة لوحده.
- شلت زرار "العب مجانًا" من أول الإعلان (الناس لسه ماشافوش اللعبة). مكانه فليبو بيجري تحت اللوجو.
- لقطة "ببلاش" بقت سطرين بس، والريلز من غير أي كلام فوق أو تحت.
- **النهاية الجديدة:** فليبو ووراه طابور من 18 شخصية من سكنات اللعبة الحقيقية (NEON وROBO وMEOWPO وCANDY وBOO وGLOOP وZORP وSHINOBI وBAMBOO وBUZZ وPENGU وPUMPKO وASTRO وREXY وFROSTY وPHOENIX وGOLDEN وCLOUD). الطابور كله بيتقلب للسقف واحد ورا التاني (دومينو) وبعدين يرجع. على الضربة 3 لوجو FLIPNOVA بيقع، وبعده موجة نطّات واحتفال بكونفيتي.

## v5 — من غير موسيقى (تصميم صوتي بس)
- شلت الموسيقى كلها: مفيش آلات ولا طبول ولا لحن. `score3.js` اتشال، ومكانه `sfx3.js`.
- الصوت كله مؤثرات:
  - هدير منخفض وريح في الخلفية، بيعلوا مع حماس كل لقطة.
  - whoosh قبل كل قطع.
  - صدمات طبقات على كل ضربة في الصورة: sub-drop وطقّة وحطام وصدى.
  - رايزرات ضوضاء قبل اللحظات الكبيرة.
  - ثانية سكوت تام قبل الزعيم، وبعدها أكبر صدمة في الإعلان.
  - صوت خطوات الطابور في النهاية، وبريق مع الكونفيتي.
- من مؤثرات اللعبة استخدمت اللي مالوش لحن بس: flip وglitch وcrash وnear وlock وui وline وcoin. شلت perfect وworld وuiGo لأن فيهم نغمة.
- الصوت ‎-14 LUFS، وأعلى قمة ‎-2.2 dBTP.
