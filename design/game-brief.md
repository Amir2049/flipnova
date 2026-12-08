# Game Brief: Cloud Pirates: The Last Cloud Whale

## In your words
قراصنة السحاب: طاقم قراصنة حيوانات بأحجام مختلفة بيضرب بمدفع السفينة على قلاع طايرة للأميرال الحديدي اللي اصطاد آخر حوت سحاب، والأميرال طلعت أخت الكابتن المفقودة. فيها سكنات ولعب عادل من غير "ادفع لتفوز". لعبة موبايل زي angry birds بس امتع.
1. Stakes: عدد طلقات محدود
2. Feel: مش عارف ايه الأفضل
3. Camera: المعتاد
4. Look: الشكل عاوزك تجرب الاتنين (saturated 2.5D cartoon like Kingdom Rush, and storybook papercraft like Wildfrost)
5. Challenge: الصعبه المعتاد

**Pitch:** Fire your animal pirate crew from the ship's cannon to bring down the Iron Admiral's floating castles and free the last cloud whale.

**Genre:** physics-puzzle (launch and topple)

**Controls:** drag back on the cannon to aim and set power (dotted arc), release to fire, tap mid-flight for the crew member's ability. Touch and mouse.

**Question:** Do firing crew members of different sizes, plus castles that hang from balloons, feel more fun than plain tower toppling?

**Hooks:** Every castle floats on balloons; pop a balloon and the part it holds tilts and crashes down through the clouds. The crew are the ammo, each a different size, weight and power. *(guessed)*

**Intent:** payoff builds *(provisional)*

## Look and references
- Look: two looks to compare, switched by a button: (A) saturated 2.5D cartoon with thick dark outlines; (B) storybook papercraft: paper-cut shapes, paper grain, soft drop shadows, muted inks. Both: dusk sky in orange and violet over a sea of clouds; a wooden pirate ship on the left; iron-and-wood castles hanging from patched balloons on the right. Palette roles: sky violet/orange background, clouds cream, wood warm brown, iron slate blue, Admiral steel and red, crew bright. Signature: the chained cloud whale glowing soft teal behind the last castle. Every figure drawn, no emoji, no plain circles.
- References: the slingshot genre (launch and topple, stars); Kingdom Rush (saturated cartoon look); Wildfrost (picture-book papercraft look).
- View: 2D side view · Camera: follow2d, follows the shot then pans back.

## First minute
The ship rocks on the clouds. Captain Ray (a red panda) points at a small wooden fort hanging from one balloon; a ghost hand shows the drag once. The player fires Fitfit the mouse, who hits the balloon; the fort drops and crashes into the clouds with an iron bot: a star. Level 2 adds Hamoud the walrus, heavy enough to break iron. By level 3 the player picks which crew member to load, and sees the first big chain: balloon pops, fort tips, a steam barrel explodes.

## Challenge
Real trouble in level 3: a castle with iron walls where only the heavy walrus or a balloon hit works. A loss costs nothing: the level restarts at once, free. Levels grow to two and three balloons, shielded marines and a moving fortress. Level 5 is the Admiral's flagship-castle guarding the whale.

## Core loop
- Pick a crew member and load the cannon.
- Aim, fire, tap for the ability.
- Watch the castle tilt, fall and crash; enemies are knocked out.
- Clear all enemies within the shots to win stars, or run out and retry at once; next castle.

## Goal & fail state
- Win: clear all 5 castles and free the cloud whale; each level gives 1-3 stars by shots left.
- Fail: out of shots with enemies still up; instant free retry.

## Features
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
- Wind and moving targets: change it after play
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
