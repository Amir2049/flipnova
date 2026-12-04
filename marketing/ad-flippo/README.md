# إعلان FLIPPO — 21 ثانية طولي (1080×1920)

اتعمل بطريقة مهارات الموشن المنتشرة (HyperFrames من HeyGen + مهارات Remotion الرسمية + Motion Graphics Skill Pack):
تايملاين واحد متوقف، وكل فريم بيترسم من رقمه بس (نفس الرندر كل مرة)، ولقطات حقيقية من اللعبة
(محرك اللعبة نفسه + البوت بتاعها)، واللوجو الحقيقي (`#logo` من الشاشة الرئيسية)، وخط Cairo، ومؤثرات اللعبة بس (من غير موسيقى، حسب `marketing/brand`).

| الوقت | المشهد | الانتقال |
|---|---|---|
| 0–2.6 | الهوك: «ضغطة واحدة… والدنيا تتقلب» — العالم بيتقلب 180° مرتين | — |
| 2.6–6 | القاعدة: «الأزرق = أرض / البنفسجي = سقف» — الخلفية بتتلوّن مع كل قلبة حقيقية للبوت | Colour flood |
| 6–10.4 | «عالم ورا عالم»: 8 عوالم، قطع كل 0.55 ث، الاسم بيلف زي ماكينة القمار | Whip + channel split |
| 10.4–14.2 | «وفي الآخر…» الطاغية القرمزي — قتال حقيقي + Dimension Shift | Dip cut + slam/shake |
| 14.2–17.2 | «ببلاش. من غير إعلانات. ومن غير ما تشتري حاجة.» (نفس كلام `og:description` في اللعبة) | Blur swap |
| 17.2–21 | Flippo + اللوجو + «العب دلوقتي» + «على المتصفح والأندرويد» | Iris من مكان Flippo |

## إعادة الرندر

محتاج نسخة اللعبة الأخيرة (فرع `ccr-faa5b0cc-wpmkwy`) في فولدر، و Playwright و ffmpeg:

```bash
node render.js /path/to/game out/flippo-ad          # → out/flippo-ad.silent.mp4 + out/flippo-ad.sfx.json
python3 mix.py /path/to/game/marketing/sounds out/flippo-ad   # → out/flippo-ad.mp4
node render.js /path/to/game prev --at 0,6.5,11.3   # فريمات مراجعة بس
```

الكلام كله في `ad.js` (دوال `hookScene` … `endScene`)، والتوقيتات في `T`.
