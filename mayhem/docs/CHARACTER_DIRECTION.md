# Character direction: toy clay wrestlers (cast prototype)

The status of the prototype is in [Status](#status). In short, these are **static clay blockouts for a direction review**. They are not rigged or animated, and they are not in the game as playable characters yet.

## Now (2026-12-22): one clay, thirteen different creatures
The player picked the first moustached Titan (commit `11d413e`), then asked for BombSquad's material taken much further, BombSquad's
kind of variety, and for ROSA, BJORN and PUNKY to go. Variety there comes from **different kinds of thing**, not people in different
clothes, so the new ones are creatures and characters of our own. `tools/blender/build_cast_clay.py` is the whole cast; everything below this section is history.

| Key | Name | Body | Eyes | Hands |
|---|---|---|---|---|
| titan | TITAN | a boulder of shoulders, head sunk into it, tiny legs | brown eyeballs, heavy lids | huge fists |
| relampago | RAYO | giant masked head on a pint-sized body | green eyeballs in flame-shaped holes | red boxing gloves |
| cacto | CACTO | a ribbed column with no neck, in a terracotta pot | black ovals | prickly mitts |
| yeti | YETI | a snowball of fur, gorilla arms | one, enormous | blue fists |
| robot | TORNILLO | a beaten-metal box on hoses, a lamp on a spring | glowing pixels on a screen | steel gauntlets |
| hueso | HUESO | a bare skeleton under a sombrero | orange, in petal-painted sockets | knuckle bones |
| croco | CROCO | all jaw, a plated belly, a thick tail | yellow, on top of the head | three fat claws |
| gallo | GALLO | a feathered egg on wire legs, sickle tail | orange, either side of a beak | three feather tips |
| hongo | HONGO | a robe under a toadstool cap, beard to the belt | sleepy blue | small fists out of wide sleeves |
| pulpo | PULPO | an admiral's coat, tricorn, a beard of tentacles | gold, deep brows | coiled tentacles with suckers |
| buzo | BUZO | a canvas barrel, a brass bowl for a head | teal, behind a porthole | three-finger leather mittens |
| faraon | FARAON | thin, bandaged, striped headcloth to the shoulders | green in a black slit | wrapped fists, gold bracers |
| calabaza | CALABAZA | a stuffed shirt in dungarees, a ribbed pumpkin | cut out and lit | work gloves, straw at the wrist |

Rules: no two fighters share body, eyes **and** hands; the clay is what holds them together. Limbs are separate pieces with a ball
at each joint, so a raised arm never drags the torso's skin with it. Every fist has to land on the hitbox: check new proportions
with `node mizan/castpunch.mjs`.

**The clay** (shader kind `hand`, `src/render/clayMaterial.js`): `paddle()` cuts real flats into the sculpt; per-vertex occlusion
deepens the pigment instead of greying it; per-vertex curvature (colour alpha) wears the edges pale and the creases dark; a
generated detail map (`generateHandDetail`) adds thumbed facets, tool drags, seams, fingerprints and hairline cracks. `metal` is the
same map over beaten metal (Tornillo, Buzo's helmet, Faraon's gold). `tools/blender/pack_glb.py` stores normals, colours and weights
in fewer bits: about 30 % off each file.

### How they act (2026-12-22, later)
- **Every fighter moves his own way.** `src/game/moves.js` holds one personality each: stance, run, two idles, taunt, victory dance, losing pose, jump, finisher, and which face he makes when. Add a fighter by adding an entry there and one in `signature.js`; `tests/signature.test.mjs` checks both.
- **41 faces, one table** (`expressions.js`). They drive the same channels on every head: brows, lids, eyeballs that pop, pupils, mouth, corners, tongue. Titan's sculpted scowl hid the happy ones, so his `soften` value makes his brows and moustache work harder.
- **Events beat states.** A hit pushes a face for a moment; being on fire or carried is a state. The higher priority shows.
- **Loose clay** hangs on `sp_*` bones (`loosen()` in the sculpting script, springs in `dangle.js`): headband, mask ribbon, flower, antenna, sombrero, tails, comb, wattle, mushroom cap, tentacle beard, feather, bandage, stalk.
- **Look at it with** `node mizan/acting.mjs` (film strips), `node mizan/faces.mjs --expr all` (faces) and `node mizan/reel.mjs` (video).

## Rebuild 2026-12-18: one adult wrestler body (replaces the toy grid below)
Playtest verdict on the toy cast: "they all look bad". From the renders: shapeless blobs with no neck or shoulders, a head as big as the body (they read as toddlers), every character in a different style, and arms that tore open at the joints when they punched.

What changed (`tools/blender/build_cast_proto.py`):
- **One anatomy for all five** (`wrestler()`): about four heads tall (head about 25 % of the height), a thick neck, a trapezius slope, deltoid caps, pecs over a deep ribcage, a narrower waist (or a belly), biceps, triceps and forearm bulges, quads, calves and knees. Each character only turns dials: height, shoulder width, muscle bulk, belly, fist size, leg thickness.
- **Characters are costumes on that body.** Relámpago: lean V-shape, mask, bare chest, long tights with a belt and knee pads. Titan: wide and heavy, a gut in a green singlet with straps, small bald head and bull neck. Doble: tall and wiry, tunic, ruff, cape. Sonrisa: a dad belly in a jersey; the only big head in the cast is his foam mascot head (a costume). Casco: leathers, armour, helmet.
- **The rig fit comes from the same landmarks** (`rig_from()`): no hand-typed joint table to drift from the sculpt.
- **Skinning that does not tear.** Each body lump is tagged with its bone; a vertex blends only along that bone's chain (parent and children). Gloves, wrist tape and elbow pads ride one bone per side; Casco's shoulder armour rides the chest.
- **Arms barely stretch now** (`MAX_STRETCH` 3.5 → 1.25 in `animator.js`): adult arms reach, so the "sausage" punch arm is gone.
- **Boxer guard** (`GUARD` in `animator.js`): fists in front of the chin, elbows down, picked from five variants rendered in the game.

The rules below are the old toy grid, kept for history.

## The rule set (all characters)
- **Toy grid.**
  - About 1.1–1.35 m tall: about the same as the current fighters, so the physics capsule stays the same.
  - The head is **33–46 % of the height**. Realistic is about 13 %; the old cast was about 20 %.
  - Legs are 22 % or less of the height. Arms end at the hip.
  - Mitten fists, and bean feet or boots.
- **Shape language.** One dominant read per character, picked so they differ from the **high, front-above gameplay camera**, not only from the front:
  - Relámpago: a round head bigger than his body.
  - Titan: a wide dome.
  - Doble: a head on a plate.
- **Faces.**
  - Big glossy eyes with a highlight, and brows that act.
  - The mouth is a single clay line or crescent.
  - No noses or realistic anatomy.
- **Adult wrestlers, not kids.**
  - Toy proportions alone can read as children, which the brief rules out, and the player rejected a "kid look" before.
  - So every character carries an adult cue: Relámpago a goatee, Titan a walrus moustache and unibrow, Doble a curled pencil moustache.
  - They also wear wrestling gear.
- **Clay, not plastic.**
  - Each part is sculpted from metaball lumps, voxel-remeshed, with thumb presses and vertex AO (`tools/blender/build_cast_proto.py`, using `clay_lib`).
  - In game they get `clayMaterial.js`.
  - No AI images or downloaded meshes.
- **Originality.**
  - None of the three is a BombSquad character type (Spaz, Kronk, Mel, pirate, wizard, robot, animals…).
  - None is a real wrestler. "El Relámpago" is our own masked flyer, not a likeness.
  - A first Doble draft had a hair shape that read as a wizard's hat. That was changed because of this rule.

## Stop-motion finish (player reference: hand-made claymation portraits)
The player pointed at photographed claymation portraits as the target look. We take the **craft language**, not any character. No design, costume or face is copied.
- **Eyes.** Round glossy eyeballs that bulge about 60 % out of the head, with a dark pupil, a highlight, and a **heavy clay upper lid** on each. The lid's tilt sets the attitude: Titan stern (18°), Relámpago determined (12°), Doble sly (−10°).
- **A blob nose.** Relámpago has one too, as a bump under his mask.
- **Hair made of sculpted strands** with grooves between them: Doble's combed-back hair, Titan's unibrow and walrus moustache, Relámpago's goatee.
- **Hand-pressed surface.** Pressure lumps ×2.6 and three times the thumb marks of the old cast (`region()` in `build_cast_proto.py`).
- **Muted, earthy colours** instead of toy-bright ones.
- **A `portrait` lighting preset** (dark set, warm key from above) in `stage.js`, used only in lookdev, to judge faces like the reference photos.

After this pass, the silhouette overlaps from the gameplay camera are still at or below 0.59:

| Pair | Close | Wide |
|---|---|---|
| Relámpago vs Titan | 0.48 | 0.50 |
| Relámpago vs Doble | 0.55 | 0.59 |
| Titan vs Doble | 0.54 | 0.50 |

**Still not like the photos:** the body surfaces are smoother than real fingered clay. More texture should come from the shader's detail at close range, not from geometry, which the game camera never sees.

## The cast

### 1. EL RELÁMPAGO: the bouncy mover
| | |
|---|---|
| Silhouette | A round masked head wider than his shoulders, on a small pear body; two long mask ribbons flow down his back |
| Proportions | 1.10 m tall; head 0.51 m (46 %); legs 0.2 m |
| Personality | Show-off, eager, never stands still |
| Palette | Mask cobalt `#2a63d8`, bolt and boots yellow `#ffd23f`, pants teal `#1fb5a3`, skin `#c98a5c` |
| Face | Huge eyes in white mask holes, yellow chevron brows, a wide grin, a tiny goatee |
| Head | A full mask with a lightning bolt on the forehead and two laces that become ribbons |
| Clothes | Bare chest, baggy teal pants, puffy yellow boots, white wristbands |
| Role | Mobility: gets in and out of trouble, uses springs and ropes best |
| Core ability | **RUBBER** trait (already in the game): springs ×1.3, ropes ×1.25, and his slam bounces him back up |
| Awakening (planned) | **TORMENTA**, earned by chaining bounces (spring → rope → slam). For 8 s his mask crackles yellow, his body goes glossy and stretchy, every landing is a small bounce, and his slam makes a spring on any ground, not just beds. Ends with a squash. |
| Animation | Boing: squash on every landing, ribbons trail, he hops in place when idle, his victory is a backflip |

### 2. TITAN: the defensive heavy
| | |
|---|---|
| Silhouette | A wide clay boulder of shoulders and chest, with the head set forward into it; tiny legs; huge fists |
| Proportions | 1.22 m tall, 1.29 m wide; head 0.40 m (33 %: the smallest share, but big in absolute terms) |
| Personality | Calm, stubborn, a gentle giant until you push him |
| Palette | Terracotta skin `#c4744a`, olive trunks `#4f7a3a`, red headband `#d8432f` with trailing tails, cream wrist tape, brown boots |
| Face | Bright round eyes under one heavy unibrow, a big walrus moustache hiding the mouth |
| Head | Bald dome with a knotted headband |
| Clothes | Trunks, wrist tape, stubby boots |
| Role | Defence and control: holds a spot, his slams reshape the ground and shove crowds |
| Core ability | **HEAVY** trait (in the game): slams ×1.5 push and ×1.3 reach; others' slams move him 35 % less |
| Awakening (planned) | **KILN**, earned by absorbing hits and slamming crowds. He bakes into glazed fired clay for 8 s: he can't be grabbed or thrown and walks slower, and his slam turns every bed in reach into a spring at once. Hairline cracks show the time left. |
| Animation | Slow and weighty: the dome sways, his footsteps squash the ground, he folds his arms when idle, his victory is a chest pound |

### 3. DOBLE: the tricky deceiver (new)
| | |
|---|---|
| Silhouette | A tall egg head with a big question-mark curl; a wide, two-tone pleated ruff; a **reversible two-tone cape** that flares into a wide bell (violet outside, mint lining); curled pointy shoes. From the gameplay camera: a triangle with a head on top |
| Proportions | 1.36 m with the curl, 1.14 m wide at the cape hem; head 0.54 m (40 %) |
| Personality | Sly, theatrical, always winking |
| Palette | Tunic violet `#7a4bc2`, harlequin diamonds, ruff pleats and shoes mint `#5fd3a6`, ruff cream, hair deep plum `#3a1d55`, white gloves |
| Face | Big eyes glancing sideways, one brow cocked, a curled pencil moustache, a lopsided smile. **A second, painted face on the back of his head** (closed eyes, a smirk), so from behind you can't tell which way he is looking. |
| Head | Hair slicked over the skull, ending in the "?" curl, his trademark |
| Clothes | Harlequin tunic, two-tone ruff, reversible cape with yellow clasps, dark tights, gloves, curled shoes. The cape's two colours are part of his trick: an echo could wear it inside out. |
| Role | Trickery: feints, decoys, steals traits |
| Core ability (planned) | **ECHO** (directive #12): hold grab with empty hands for 0.4 s, and a grey clay copy of him replays his last 1.5 s of movement and actions. It can be grabbed and popped, and echoes can't make echoes. His trait: **SLICK**, mud doesn't slow him. |
| Awakening (planned) | **ESPEJO**, earned by landing hits while an echo distracts. His back face opens its eyes; for 6 s two echoes mirror him, and hits pop them one by one. |
| Animation | Tiptoes and sways, steps sideways, bows after every hit, freezes in a "who, me?" pose when idle |

### 4. SONRISA: the crowd-pleaser (new, mascot-inspired)
Inspired by the "Taobao Mascot" portrait in the player's reference: the *style* of a smooth, polished, doll-like round head with a huge beaming grin, solid black eyes, thick angry-happy brows and red blush. Nothing is copied from that model or from the real Taobao brand: no logo, no brand colour scheme, and the head is built here from our own clay lumps. What makes him ours: he is a grown man *wearing* that head as a costume. His own stubbly chin shows in the neck gap, his forearms and shins are hairy, three orange tufts top the head, a zipper runs down the back, and he holds a foam finger up.

| | |
|---|---|
| Silhouette | A giant round head on a small body, **right arm always raised** with a green foam "number one" finger sticking up past the head. Lopsided on purpose: the only cast member whose outline is asymmetric |
| Proportions | 1.33 m tall, 0.89 m wide with the finger; head 0.62 m wide (about 45 % of the height) |
| Personality | A team mascot who jumped the rail. Loud, cheerful, never stops performing |
| Palette | Smooth head apricot `#e9ad7d`, red blush `#d8353b`, eyes and brows near-black, mouth `#3a1218` with white teeth and a pink tongue, orange tufts `#d0702c`, jersey red `#b8433a` with cream stripes, navy shorts `#2f3d5c`, cream sneakers with red soles, foam finger green `#5aa05a` |
| Face | Solid glossy black oval eyes with a white highlight, thick slanted brows (determined), a huge open grin whose corners turn up (white upper teeth, pink tongue), round red blush. The head surface is kept smooth (low lumpiness), unlike the rest of the cast. The costume face never changes: a frozen grin takes the hits |
| Head | Three orange hair tufts on top; a costume zipper down the back of the head |
| Clothes | Sports jersey over a round belly, navy shorts, big sneakers, a foam finger |
| Role | Support and crowd: momentum, buffs for teammates |
| Core ability (planned) | **HYPE**: each hit he lands, or each time he is hit and gets up, fills a crowd meter. At full, a pump of the foam finger gives teammates within 3 m +15 % punch and run for 5 s. His trait: **FOAM**, a softer head: his own knockback taken from punches is 0.85×, and his headbutt-style grabs bounce instead of stunning. To be judged with the gameplay-design-review skill before building. |
| Awakening (planned) | **LA OLA**: the arena crowd stands and roars (SFX, no music); for 6 s every fighter he passes is pushed slightly in his run direction, like a wave |
| Animation | Bouncy stadium hops, pumps the finger after every hit, waves at the crowd when idle, and when knocked out his head spins a quarter turn on his shoulders |

Readability (same test as below, 4 prototypes): before the raised arm, his silhouette overlapped Relámpago's at **0.70 close / 0.73 wide** (two round heads on small bodies, the worst pair of the cast). With the finger raised above the head it drops to **0.54 / 0.58**, in line with the other pairs; against Titan 0.51 / 0.51, against Doble 0.46 / 0.49.

### 5. CASCO: the stunt rider (new, helmet-inspired)
Inspired by the bottom-right portrait in the player's reference: a full-face racing helmet with a dark visor over padded shoulders. Only that idea is used; the model, colours and details are our own. He is a grown man in racing leathers who never takes the helmet off: you never see his face, only two small eye glints through the smoke.

| | |
|---|---|
| Silhouette | A tall egg helmet on **oversized, layered shoulder armour that sticks out past the helmet**: a T shape from the gameplay camera, with chunky boots |
| Proportions | 1.22 m tall, 0.95 m wide at the shoulder armour; helmet 0.54 m wide, 0.6 m tall (about half the height) |
| Personality | Silent daredevil. Never talks, gives a thumbs-up after every crash, his own included |
| Palette | Pearl helmet and armour `#e6e1d6`, orange racing stripe, gloves and suit trim `#e0632a`, smoked visor `#1b2130` with a pale reflection streak, black leathers `#2a2a30`, gold belt buckle |
| Face | None, the visor hides it. Two pale-blue glints `#cfe6f2` are his eyes; animation can move and squash them (a blink is the glints flattening) |
| Head | Smooth glossy visor shell that wraps the helmet, lower edge dipping at the centre; a chin bar; the stripe runs from the visor over the top to a small tail fin |
| Clothes | One-piece racing leathers with orange trim stripes, belt, elbow and knee pads, big orange gloves, chunky boots |
| Role | Charger: straight-line speed, rams, ring-rope launches |
| Core ability (planned) | **ARRANQUE**: hold run for 0.6 s to rev (the glints narrow), release to dash 5 m in a straight line; anyone hit is knocked down, and a rope at the end flings him back the other way. His trait: **PADDED**, the shoulder armour halves knockback from side hits. To be judged with the gameplay-design-review skill before building. |
| Awakening (planned) | **VUELTA**: for 6 s each dash leaves a skid trail of clay on the floor that trips fighters who run across it |
| Animation | Leans forward like he is on a bike, revs on the spot when idle, turns his whole body instead of his head |

Readability (5 prototypes): in colour he is the easiest to spot (white dome with a black band). His silhouette is the weakest of the cast, though. Before the big shoulder armour it overlapped Relámpago at 0.62 close / 0.71 wide (egg head on a small body). With the armour, Relámpago drops to 0.58 / 0.67, but Doble rises to **0.71 / 0.71** (both read as "wide below, narrow on top"), the highest pair in the cast. Fixes are still open: shorter armour plus a bigger helmet fin, or a scarf.

## Measured from the real gameplay camera
`node mizan/cast-readability.mjs` places the current fighters and the prototypes side by side on the real arena and shoots them with the real `GroupCamera`:
- the normal two-player framing (fov 25°);
- a 4-player spread (fov 41°, the worst case).

It also takes a flat black silhouette pass. `python3 -I mizan/cast_metrics.py` measures the silhouette size in game pixels at 960×540, and the overlap between each pair of silhouettes scaled to the same height (IoU: lower means easier to tell apart).

Measured after the cape was added:

| Pair (IoU) | Close | Wide |
|---|---|---|
| current Titan vs current Relámpago | **0.68** | **0.64** |
| new Relámpago vs new Titan | 0.49 | 0.51 |
| new Titan vs Doble | 0.54 | 0.52 |
| new Relámpago vs Doble | 0.54 | 0.57 |

How Doble vs Relámpago got there:

| Doble version | Close | Wide |
|---|---|---|
| ruff only | 0.68 | 0.67 |
| first cape | 0.63 | 0.68 |
| wider cape (the one kept) | 0.54 | 0.57 |

| On screen (w × h px) | Close | Wide |
|---|---|---|
| current Titan | 87×70 | 55×44 |
| current Relámpago | 62×63 | 39×40 |
| new Relámpago | 41×55 | 25×35 |
| new Titan | 83×60 | 49×38 |
| Doble (with cape) | 71×64 | 42×40 |

**What this says.**
- **Faces and colour.** The new heads face the camera. Relámpago's blue mask and eyes, Titan's moustache and Doble's ruff read at game size, while the current faces are a few pixels from above. This is the clearest win.
- **Current pair.** The two current fighters are hard to tell apart by shape (0.64–0.68). Only colour separates them.
- **New Titan** is the most distinct shape in the set.
- **Solved: Relámpago vs Doble.** They were 0.67–0.68 apart: from above, both were a round head on a narrow body, and the ruff added colour but no width.
  - The player chose option B, a reversible two-tone cape.
  - A first, narrow cape barely helped, because from this camera the body hides most of it.
  - A wider bell (hem radius 0.57 m, wrapping 112° each side) brought the pair to 0.54–0.57.
  - Every new pair is now at 0.57 or below, against 0.64–0.68 for the current pair.
- **Still open on Doble.**
  - The cape edges look a little like thin sheets in close-ups.
  - His hair can still read as a soft hood.
- **Caveat.** The current fighters were measured mid-animation, and the prototypes in a static rest pose, so the numbers compare shapes, not final poses.

## Status
- **In the game (playable):** all five (Relámpago, Titan, Doble, Sonrisa, Casco) replace the first two wrestlers. They run on the same character code as before, the Ballistica port: ODE spaz body, turning, walk and run, punch, grab, hold and throw, knockout ragdoll, and bots.
  - **How:** `build_cast_proto.py -- public/models/cast <names> rig` gives each prototype the game's one shared skeleton (the same bone names as `build_character.py`), fitted to its own proportions. Skinning is by distance to each bone's capsule. The head volume (chin included) binds 100 % to the head; Doble's ruff and cape bind to the chest, Sonrisa's foam finger to its hand, and Casco's shoulder plates to each upper arm.
  - **One body for gameplay:** in Ballistica every character has the same spaz body, so the fist path, reach and hit region are the same for everyone (`BODY` in `fighter.js`, taken from the first skeleton, on which all punch numbers were tuned). The drawn arm follows its own toy proportions and stretches up to 3.5× toward the fist (`animator.js`). Measured: drawn hand to hitbox 1.2 cm at the hit.
  - **Traits:** Doble and Sonrisa borrow RUBBER, Casco borrows HEAVY, until SLICK, FOAM and PADDED are built.
  - **Bot profiles:** our own tuning on the two Ballistica shapes, not Ballistica numbers.
- **Checks run (real game):** `npm test` 44/44; scenarios on ODE 50/50; on Rapier 49/50 (`crate_footing`, which already failed before this change). A 5-bot match on ODE: 0 console errors, bots fight and throw each other off. Pose sheet (walk, run, punch, lift, jump) for all five. The single-file build opens from disk with 0 errors (47.9 MB, was 30.9 MB).
- **Known weak spots:**
  - The stretched punching arm on Relámpago and Casco reads as a thin stick, because the stretch sits at the elbow.
  - Sonrisa's foam-finger arm is only raised at rest: walk and punch drive both hands, so he punches with the finger.
  - Doble's cape is rigid to the chest.
  - No face animation (blink, mouth): the prototypes have no lid or mouth bones bound.
  - Not playtested by a person.
- **Not done:** Echo, SLICK, FOAM, PADDED, ARRANQUE, and the Awakenings. The `models/titan.glb` and `relampago.glb` files from the first cast are kept only for lookdev and comparison.

## Face rig and reactions (all cast except Casco)

**Rig.** Each face gets its own bones, placed from the sculpt itself (`tools/blender/build_cast_proto.py`, `FACE`):
- deforming `brow.L`/`brow.R` at each brow's centroid;
- a `mouth` centre bone, scaled to open the mouth or make an "ooh";
- `mouth.L`/`mouth.R` corner bones, moved up for a smile and down for a frown.

On Titan the corners move the walrus moustache. On Doble the brows and mouth are cut out of the face paint by height.

**Expressions.** `animator.faceRig()` turns mood and emotion into bone moves:
- anger: brows down at the inner end, squinted lids;
- joy: smile, raised brows;
- fear: worried brows, eyes wide, "ooh";
- pain: inner brows up, squint;
- surprise: brows up, mouth open.

**Triggers in a fight** (`fighter.emo`):
- after being hit, glare at the attacker for 4 s;
- surprise after a hit over 300 damage;
- the fighter credited with a KO gloats;
- everyone else within 10 m laughs;
- panic and kicking legs while being carried;
- worry when an armed bomb is within 3 m.

**Checked.** `node mizan/faces.mjs --ode 1` gives one close-up per character per expression (sheet in `out/faces/faces.png`). In a 90-second 4-bot match every trigger fired.

**Casco** has no visible face (dark visor), so he only shows reactions through his body.

## Segmented pieces, the Ballistica method (2026-12-18, later)

Request: "study how their characters are built and take the code". What was studied is Ballistica's **MIT code** (`spaz_node.cc` DrawBodyParts and the eye code, `tools/bacommon/characterrig.py`, `characterbuilder.py`), not its art: BombSquad's meshes, textures and character designs are proprietary, they aren't in the repo, and we don't use them (see `docs/research/ballistica-study.md` §6).

What the code shows: a spaz isn't one skinned mesh. Every body part (head, torso, pelvis, upper arm, forearm, hand, thigh, shin, foot) is its **own rigid mesh drawn on its own body**, with round joint ends. A bent limb therefore can't stretch, spike or tear, and the character reads as a clean toy.

What we took:
- **Rigid pieces.** `build_cast_proto.py` (`SEGMENTED = True`): `region()` splits each clay part by the bone its lumps are tagged with. It makes one closed clay piece per bone, each bound 100 % to that bone. Untagged costume lumps join the nearest tagged lump's bone. The pieces overlap at the round ends of the lumps like a stop-motion puppet's joints. Parts with no tagged lumps (faces, straps, hair) keep their old skinning.
- **Smoother clay finish** (`FINISH` 1.6, was 2.6, and fewer thumb marks): the old finish read as lumpy rather than hand-made.
- **Eyes** (`animator.eyes()`, port of `SpazNode::Step`): on 8 ms steps there is an 8 % chance to blink every 20 steps; `blink_` = 2, decaying 0.14 a step and smoothed 0.25 a step. The eyes shut while knocked out, now also while ragdolled. The lids tilt 25° (angry) while running fast or punching.

What we did not take: the BombSquad head-to-body proportions (about 2.6 heads tall). They read as kids, and the cast stays at about 4 heads (see above).

Checked in the real game:
- `mizan/heroes.mjs`: all five posed by the game's animator (out/audit/heroes_seg).
- An eye check: 6 blinks in 10 s; eyes fully shut in a knockout.
- `npm test`: 82/82.
- `mizan:smoke`: 0 page errors.

Not yet checked: nobody has played it by hand.

## No bellies (2026-12-18, playtest)

Player verdict: "they look bloated and they have bellies". Changes:
- Bellies removed: Titan and Sonrisa now have `belly` 0. This supersedes the "big gut" and "dad belly" lines above.
- Leaner shared body: narrower ribcage, waist and pelvis, and slimmer thighs.
- Titan's bulk 1.32 → 1.15, his legs and hips 1.3 → 1.12/1.1, and his singlet legs slimmed to match.

Checked: the five rendered in game (out/audit/heroes_slim), 0 page errors.

## New toy cast (2026-12-21)

The wrestler cast above is replaced by five new characters in the toy style studied in `docs/research/bombsquad-style-study.md`: COCO, BRUNO, DOÑA PEPA, DJ BAJO and CHISPA (`tools/blender/build_cast_toy.py`). Each keeps the gameplay of its old roster slot. The sections above document the earlier cast.

## Sports cast, modelled (2026-12-22)

The toy cast is replaced by five sports champions: DUQUE, YAMA, SENSEI, TEX and BLOQUE, from `tools/blender/build_cast_sport.py`.
- They are modelled from crisp subdivided pieces (`toy_kit.py`) instead of metaball clay, with detail painted per vertex.
- Every limb part is a rigid piece on its bone.

Why, and how, is in `docs/research/bombsquad-style-study.md` under "Second pass". The sections above document the earlier casts.
