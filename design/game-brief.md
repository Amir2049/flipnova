# Game Brief: Wrong Floor 3D

## In your words
Two concept documents (PDF): "WRONG FLOOR 3D — The Building That Shouldn't Exist". Lines from them, as written:
- الشعار: Every floor has a rule. Every rule can be broken.
- أنت عامل توصيل عادي، تدخل مبنى غامض لإيصال طرد إلى طابق غير موجود. تكتشف أن المصعد ينقلك بين عوالم بقوانين مختلفة، وأنك تستطيع فهم القوانين واستعارة تأثيراتها لحل ألغاز جديدة.
- DELIVERY NOTE #000 · FLOOR: ??? · Recipient: Not Found · Do not open. Do not return. · YOU ARE ONE FLOOR EARLY.
- قلب اللعبة: Floor Laws (قوانين الطوابق) · Rule Imprints (بصمات القوانين) · Misdelivery (التوصيل الخاطئ) · Rule Bleed (تسرب القوانين).
- اللعبة منظور شخص ثالث، بكاميرا خلف الشخصية، مع حرية تدويرها وفحص البيئة. حركة الشخصية بسيطة ومريحة: مشي، ركض، قفز قصير، حمل أشياء، دفعها، تدوير أجهزة، والضغط على أزرار.
- Floor 00 — The Lobby That Lies · Floor 01 — Sideways Gravity (كل منطقة لها اتجاه جاذبية محدد، ويمكن تغيير اتجاه الجذب باستخدام مفاتيح موضوعة داخل البيئة) · Floor 02 — Shadow Echoes (تستطيع تسجيل آخر ست ثوانٍ من حركتك وإعادة تشغيلها بواسطة نسخة Echo) · Floor 03 — The Quiet Machine · Floor 04 — Borrowed Time · Floor 05 — Heavy Light · Floor 06 — The Backwards Hall · Floor 07 — Small Worlds · Floor 08 — Mirror Debt · Floor 09 — Under Construction · Floor 10 — Elevator Inside · Floor 11 — The Unnumbered Floor.
- The Attendant (المراقب): ذكاء اصطناعي، صوته رسمي للغاية، وأحيانًا كوميدي دون أن يحاول إضحاكك. «تم اكتشاف استخدام غير موصى به للجاذبية.» Rana (رنا): مهندسة تظهر من خلال التسجيلات. DOT: روبوت توصيل صغير.
- الجاذبية لا تتغير في المبنى كله بضغطة واحدة. كل جهاز له منطقة تأثير محددة. ده ضروري عشان الحلول تبقى ناتجة عن الفهم والتجربة، مش عن الحظ.
- لو سقطت، ترجع لآخر منصة آمنة فورًا، بدون إعادة المرحلة من البداية.
- ممكن تلعب وحدك أو مع صاحب أو ثلاثة أصحاب، لكن اللعبة كلها قابلة للعب الفردي.

Their message after reading the questions: "اعتقد انها لعبه صعبه وهندسيه محتاجه مهارات ممتازه ومناسبه وبعض البحوثات"
(The eight questions were not answered: each took its default, marked *(provisional)*.)

**Pitch:** A delivery worker rides an elevator that opens onto floors with their own laws of physics — walk up the wall, then let a ghost of yourself hold the door — to deliver a parcel to a floor that does not exist.

**Genre:** 3D third-person rule-bending puzzle game

**Controls:** WASD to walk, Shift to run, Space for a short jump, mouse drag to turn the camera, E to use a switch, R to record an echo *(provisional)*

**Question:** Do floors with their own physics rule, taught then twisted, make satisfying "aha" puzzles in a short session?

**Hooks:** Every floor has one law you learn by doing, then use, then see broken; gravity that belongs to zones, and echoes of your own last six seconds.

**Intent:** soft or no failure *(you said: fall, and you are back on the last safe platform at once)*

## Look and references
- Look: warm, soft-lit 3D with simple geometric shapes: an old grand hotel elevator in brass and dark wood, floors in their own colour (the gravity floor sky-blue and gold, the echo floor violet with stone platforms); each gravity zone tinted its own colour with arrows showing its pull, the way the Manifold Garden reviews say colour keeps players oriented; echoes are translucent violet copies of the player. The courier is drawn as a figure with a cap, jacket and a parcel, never a plain block *(provisional)*
- References: the concept documents' pictures (elevator in brass and teal glow, the clock hall, rooms with furniture on the walls); Manifold Garden (a colour per gravity, teaching by play); The Last Clockwinder and Time Echo (short recordings, solving by coordinating with yourself)
- View: 3D · Camera: third-person behind the character, the mouse turns it; it rolls smoothly to the new "up" when gravity changes

## First minute
The note on screen: FLOOR ???. You walk across a small lobby to the open elevator (moving taught by doing), press 3, and the display runs 1… 2… 17… 109… — YOU ARE ONE FLOOR EARLY. The doors open on Floor 01: a living room with a couch hanging on the wall and the exit door high up, out of reach. A sky-blue strip on the floor glows; step into it and the room turns round you: the wall becomes the floor, and the door is now in front of you. The Attendant: «تم اكتشاف استخدام غير موصى به للجاذبية.»

## Challenge
The first room is solved in under a minute; the first real puzzle is Floor 01's second room (a crate that must reach a ceiling sensor, two gravity switches in the right order), about minute three. Floor 02 asks you to plan a recording before you make it. Falling costs only the walk back from the last safe platform. After 90 seconds stuck in a room the Attendant gives a dry hint, then a plainer one *(provisional)*.

## Core loop
- Arrive on a floor and notice what is wrong with it
- Try the rule in a safe room until you understand it
- Use it to solve two rooms, the second with a twist
- Reach the elevator: the floor's imprint is yours and the next floor opens

## Goal & fail state
- Goal: get the parcel through the lobby, Floor 01 and Floor 02 to the elevator's last stop; the session ends on the floor that should not exist
- Fail: none hard: a fall puts you back on the last safe platform at once *(you said)*

## Features
- [ ] The lobby and the elevator between floors, with its display and the Attendant's lines
- [ ] Floor 01 — Sideways Gravity: zones with their own pull, switches that turn a zone, crates that fall with their zone; three rooms: learn, use, twist
- [ ] Floor 02 — Shadow Echoes: record up to six seconds, the echo replays your moves and presses plates and switches; three rooms: learn, use, twist
- [ ] Third-person camera that rolls to the new up when gravity turns
- [ ] Falls return you to the last safe platform; hints after you are stuck
- [ ] Results at the end: time, falls, echoes used

## Your systems
- Floor Laws · in the slice
- Rule Imprints · thin stand-in *(guessed)*
- Misdelivery · later
- Rule Bleed · later
- The Attendant · in the slice
- Co-op with friends · later

## Keep
-

## Avoid
-

## Out of scope
- Floors 03 to 11, Floor −1 and Floor ∞, and the two endings: grow it
- Misdelivery (sending objects through the shipping chute): add it as a feature
- Rule Bleed into the lobby: add it as a feature
- Playing with one to three friends: needs a server (this build is one player)
- Touch controls for phones: add it as a feature

## Build order
1. The slice: lobby, elevator, Floor 01 (three rooms) and Floor 02 (three rooms), ending on the floor that should not exist, with the fall-and-return rule

---
**Kill condition:** if players solve the gravity rooms by wandering rather than understanding after two tuning rounds.

**Who it's for / what they feel:** puzzle fans who like the click of finally seeing the room the other way up.

**Games you love / don't:** concept pictures point to Manifold Garden and Escher-like spaces *(guessed)*
