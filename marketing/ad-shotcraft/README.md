# إعلان FLIPNOVA — نسخة Video Shotcraft

فيديو طولي **1080×1920، 30fps، مدته 23.7 ثانية**. اتعمل بـ **Remotion** وبلقطات سينمائية من مكتبة
[Video Shotcraft](https://github.com/Vincentwei1021/video-shotcraft) (رخصة Apache-2.0).
الكلام كله إنجليزي، والصوت مؤثرات بس من غير موسيقى.

| # | اللقطة | كارت Shotcraft | الفريمات |
|---|---|---|---|
| 1 | 3 قطعات سريعة من اللعبة ← ثانية سودا ← "WHICH WAY / IS DOWN?" والسطر التاني بيتقلب | `trailer-grammar-moves` (trailer-bumper) | 0–71 |
| 2 | بوستر FLIPNOVA بيتجمّع من 25 قطعة 3D وبعدين يتكسر | `fracture` | 72–203 |
| 3 | 3 كروت بتتقلب: 12 WORLDS / 40+ SKINS / FREE + NO ADS | `card-flip-reveal` | 204–335 |
| 4 | حيطة من صور العوالم، والكاميرا بتقفل على الزعيم وتضرب زووم بهزة | `crash-zoom-punch` (crash-impact) | 336–455 |
| 5 | دوّارة 3D فيها 8 سكنات | `carousel-3d` | 456–581 |
| 6 | كل العناصر بتطير وتتجمع حوالين اللوجو + زرار PLAY FREE | `outro-group-photo-launch` | 582–711 |

- الحروف والسكنات متاخدة بكسل بكسل من كود اللعبة نفسه (`tools/export.js` ← `src/data/pixels.json`).
- صور العوالم والزعماء لقطات حقيقية من اللعبة.
- كل الادعاءات صحيحة:
  - 12 عالم و2 زعماء.
  - أكتر من 40 سكن تقدر تفتحها (44 من غير سكن صاحب اللعبة، والسكنات اللي لسه جاية، وسكنات الأكواد).
  - مجاني، من غير إعلانات، على الويب وأندرويد.
- جدول المؤثرات `SFX` في `src/Main.tsx` متربط بجدول `SHOTS`، فلو غيّرت مدة أي لقطة الصوت هيتحرك معاها لوحده.

## التشغيل

```bash
npm install
npx remotion studio src/index.ts                 # معاينة
npx remotion render src/index.ts Flipnova out/flipnova-shotcraft.mp4
```

الصور اللي في `public/tex` والأصوات اللي في `public/sfx` اتنسخت من اللعبة ومن مكتبة الأصوات الريترو CC0.

## الرخصة

- الملفات `src/fx/Polish.tsx` و`src/fx/Look.tsx` و`src/fx/Motion.tsx` اتنسخت زي ما هي من Video Shotcraft (Apache-2.0، نص الرخصة في `LICENSE-video-shotcraft`).
- المشاهد اللي في `src/scenes` متعدّلة من ملفات الـ demo بتاعتها، وفوق كل ملف مكتوب إيه اللي اتغيّر.
- محرك Remotion مجاني للأفراد والفرق الصغيرة، والشركات ممكن تحتاج رخصة مدفوعة.
