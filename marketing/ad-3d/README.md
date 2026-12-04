# FLIPNOVA — إعلان 3D (ستايل سينمائي)

فيديو طولي 1080×1920، 21 ثانية، 30 fps. مفيش فيه موسيقى، مؤثرات صوتية بس.

- الشخصيات واللوجو معمولين voxels (مكعبات 3D). كل مكعب جاي من بكسل حقيقي في رسومات اللعبة وخطها، والبكسلات بتتقري من كود اللعبة نفسه.
- الفكرة اللي ماشية من أول الفيديو لآخره: لما Flippo يقلب، الكاميرا بتلف معاه، فالعالم كله بيتقلب.
- اللقطات بالترتيب:
  1. "WHAT IF / UP / WAS DOWN?"
  2. القلبة الأولى، وبعدها نور الممر بيولّع.
  3. جري في الممر وشوك، مع "ONE TAP. FLIP GRAVITY.".
  4. 12 بوابة، لكل عالم بوابة باسمه ولونه، مع "12 WORLDS".
  5. "AND THEN..."، وبعدها بوس voxel أصلي، مع "2 BOSSES".
  6. حلقة شخصيات بتلف، مع "40+ SKINS".
  7. لوجو FLIPNOVA: كلمة FLIP بتنزل من السقف وكلمة NOVA بتطلع من الأرض، وبعدها "FREE. NO ADS." و"PLAY FREE" و"WEB + ANDROID".
- بيستخدم Three.js 0.170 مع UnrealBloom. كل فريم بيتحسب من الوقت بس، عن طريق `window.seek(t)`.

## إعادة البناء
```bash
npm i three@0.170.0
cp <game>/js/{core,font,sprites}.js .
node cap.js frames                      # 630 فريم
python3 sfx.py <game>/marketing/sounds <sfxretro>
ffmpeg -framerate 30 -i frames/%04d.jpg -i sfx.wav -c:v libx264 -crf 17 -pix_fmt yuv420p -c:a aac -shortest flipnova-3d.mp4
```
