# Game Brief: Cloud Pirates: The Last Cloud Whale

## In your words
قراصنة السحاب: طاقم قراصنة حيوانات بأحجام مختلفة بيضرب بمدفع السفينة على قلاع طايرة للأميرال الحديدي اللي اصطاد آخر حوت سحاب، والأميرال طلعت أخت الكابتن المفقودة. فيها سكنات ولعب عادل من غير "ادفع لتفوز". لعبة موبايل زي angry birds بس امتع.
1. Stakes: عدد طلقات محدود
2. Feel: مش عارف ايه الأفضل
3. Camera: المعتاد
4. Look: الشكل عاوزك تجرب الاتنين (saturated 2.5D cartoon like Kingdom Rush, and storybook papercraft like Wildfrost)
5. Challenge: الصعبه المعتاد
After play: شكلها حلو بس محتاجه تحسين كبير اوي رسوميا وحلسس طابعها رسومي سيء قليلا وبرده شبه angry birds اوي وده سيء
After play: (picked) the castles shoot back and the ship has health · the ship sails while castles go past · art: rich lit cartoon and a paper diorama: «تكون نفس رسوم angry birds اوي رسوم افضل شوف» (read as: as polished as it, in art of our own)
After play: عاوز احلى الرسوميات مش عجباني برده · (picked) كرتون مرسوم فاتح: bright painted cartoon, cute big-eyed characters
After play: ماشي بس دي مش شبه angry birds حاسس الرسوم مش منطقيه تقدر تستخدم مهارات اكتر (read as: the art must hang together as one polished world)

**Pitch:** Fire your animal pirate crew from the ship's cannon to bring down the Iron Admiral's floating castles and free the last cloud whale.

**Genre:** physics-puzzle (launch and topple)

**Controls:** drag back anywhere to aim and set power (dotted arc), release to fire; a light tap uses the ability of the crew member in the air; two arrow buttons on the right (or W/S) climb and sink the ship. Touch and mouse.

**Question:** Do firing crew members of different sizes, plus castles that hang from balloons, feel more fun than plain tower toppling?

**Hooks:** Every castle floats on balloons; pop a balloon and the part it holds tilts and crashes down through the clouds. The crew are the ammo, each a different size, weight and power. *(guessed)*

**Intent:** payoff builds *(provisional)*

## Look and references
- Look: two looks to compare, switched by a button: (A) saturated 2.5D cartoon with thick dark outlines; (B) storybook papercraft: paper-cut shapes, paper grain, soft drop shadows, muted inks. Both: dusk sky in orange and violet over a sea of clouds; a wooden pirate ship on the left; iron-and-wood castles hanging from patched balloons on the right. Palette roles: sky violet/orange background, clouds cream, wood warm brown, iron slate blue, Admiral steel and red, crew bright. Signature: the chained cloud whale glowing soft teal behind the last castle. Every figure drawn, no emoji, no plain circles.
- References: the slingshot genre (launch and topple, stars); Kingdom Rush (saturated cartoon look); Wildfrost (picture-book papercraft look).
- After play: the cartoon look is lit from above with a soft gloss and blinking eyes; the paper look stands hills of cut paper one behind another like a diorama; sky, clouds and wind stream past while the ship sails.
- After play: every crew member, foe, the ship and the whale are bright painted cartoon sprites (AI-painted, cut out, in assets/); the cartoon look is a sunny day sky with grassy floating islands and white clouds; skins are tinted copies of the sprite; the paper look keeps its dusk diorama.
- After play: one rendering style: a painted sky panorama, painted wood/ice/iron blocks with cracks as they break, soft clouds with no ink line, warm wood HUD; foes drawn larger, the ship smaller.
- After play: castles are real rigid-body physics: posts topple, roofs fall, enemies crushed by falling planks are knocked out; every castle is taller, rooms stacked two storeys with enemies inside; hits stretch and squash the crew, punch the camera in, and the last enemy falls in slow motion.
- After play: enemies are alive: they breathe, pace their floor, turn at walls, hop in alarm when a crew member flies, and an enemy knocked flat is soon out cold; the physics is the game's own small solver (physics.js), no library.
- After play: harder, and every level adds one new thing: 1 taunting enemies, 2 bomb-throwing bots, 3 wind that changes each shot, 4 repair bots that rebuild what you break, 5 the Admiral throwing three bombs at once with repairers and wind; fewer crew and a shorter aiming guide; enemies are characters that pace, panic and duck, laugh at a miss, wind up and throw, hammer blocks back, wobble like jelly when hit, and talk in speech bubbles.
- View: 2D side view · Camera: follow2d, follows the shot then pans back.

## First minute
The ship rocks on the clouds. Captain Ray (a red panda) points at a small wooden fort hanging from one balloon; a ghost hand shows the drag once. The player fires Fitfit the mouse, who hits the balloon; the fort drops and crashes into the clouds with an iron bot: a star. Level 2 adds Hamoud the walrus, heavy enough to break iron. By level 3 the player picks which crew member to load, and sees the first big chain: balloon pops, fort tips, a steam barrel explodes.

## Challenge
Real trouble in level 3: a castle with iron walls where only the heavy walrus or a balloon hit works. A loss costs nothing: the level restarts at once, free. Levels grow to two and three balloons, shielded marines and a moving fortress. Level 5 is the Admiral's flagship-castle guarding the whale.

## Core loop
(after play) Castles sail in and fire back: pick a crew member, aim from the moving ship, fire, tap for the ability; climb or sink to dodge, or shoot the cannonball down; the castle falls, the Captain patches a plank, the next castle comes.
- Pick a crew member and load the cannon.
- Aim, fire, tap for the ability.
- Watch the castle tilt, fall and crash; enemies are knocked out.
- Clear all enemies within the shots to win stars, or run out and retry at once; next castle.

## Goal & fail state
- Win: clear all 5 castles and free the cloud whale; each level gives 1-3 stars by shots left.
- Fail: the ship sinks (no planks left), or the crew runs out with enemies still up; instant free retry.

## Features
- [x] Sailing battle: the ship sails on while castles drift at it; castle cannons glow, then fire; dodge by climbing or sinking, or shoot the cannonball down; a manned castle that reaches the ship rams it
- [x] Ship hull of 5 planks: a hit costs one, the Captain patches one when a castle falls, zero sinks the ship; stars by hull left
- [x] Cannon: drag-to-aim, dotted arc, power, fixed-step physics (same shot, same result)
- [x] 4 crew of different sizes: Fitfit mouse (S, splits into 3) · Shara flying squirrel (S, glides) · Barmil armadillo (M, rolls and bounces) · Hamoud walrus cook (XL, heavy ground slam)
- [x] Floating castles on balloons; popping a balloon drops what it holds. Materials: wood, cloud-ice, iron, steam barrels that explode
- [x] 4 enemy kinds, each different: brass bots (S, 1 hit) · iron marines (M, shield in front) · steam golems (L, only heavy hits) · the Iron Admiral (boss)
- [x] 5 levels + the whale ending, stars, level select
- [x] Story panels: opening, and the reveal after level 5 (the Admiral's locket matches the Captain's)
- [x] Look switch: cartoon and papercraft
- [x] Skins wardrobe: 2 skins per crew member (thin stand-in)

## Your systems
- crew of different sizes · in the slice
- story (the Admiral is the Captain's lost sister) · in the slice
- skins · thin stand-in
- fair play, no pay-to-win · in the slice

## Keep
-

## Avoid
- Angry Birds' name, art, characters and UI
- pay to win
- energy and waiting *(inferred (strong))*

## Out of scope
- Worlds of hand-made levels: grow it
- Best scores shared online: needs a server, not built yet
- A store or real purchases: grow it
- Platform: phone: it runs in a phone's browser, with no touch kit yet: touch controls are built from your words, and no check plays them.

## Build order
1. The slice: cannon, physics and balloon castles, 4 crew, 5 levels to the whale, with stars and instant retry.
2. Story panels and the reveal; look switch.
3. Skins wardrobe.

---
**Kill condition:** if popping balloons doesn't feel better than hitting walls after two tuning rounds.

**Who it's for / what they feel:** mobile players who love the slingshot genre and want a story and a fair game; the joy of a whole castle falling from the sky. *(guessed)*

**Games you love / don't:** love the slingshot genre ("زي angry birds بس امتع").
