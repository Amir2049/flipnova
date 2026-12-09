# Game Brief: كورة الأساطير (Legend Ball)

## In your words
- "عندي أمر اعملي لعبه كوره كامله قويه اشتغل عليها جامد واستخدم مهارات وابحث عنها تستخدم في العاب triple aaa وظور على مصادر مفتوحه المصدر قويه جدا واستخدم مهارات بتحول الفيديوهات وصور الالعاب ل للعبه ويلا اعملي لعبه كوره وجيمبلاي اسطوري"
- Games they love: "فورت نايت وangry birds للرسومات والجيمبلاي والخ"; "فورت نايت عشان لعبه كامله وجامده لكن مش عاوزعا عاوز فكره حلو مش القرف ده"
- On Map Painter: "وحشه" — the idea, the gameplay, the look, and "feels like a prototype" were all picked as the problem.

**Pitch:** ماتش كورة 5 ضد 5 سريع في استاد مولّع، وكل تمريرة وعرقلة بتملا «نَفَس الأسطورة» لحد ما تطلق تسديدة نار الحارس بالعافية يلمسها. *(guessed)*

**Genre:** arcade 3D football, 5-a-side *(guessed)*

**Controls:** WASD/arrows move, Shift sprint, J pass / switch, L through ball, K hold to shoot / tackle, E skill move, Q legend shot; gamepad; touch stick and buttons *(guessed)*

**Question:** Does a browser football match feel big, fast and worth a rematch? *(guessed)*

**Hooks:** the legend meter and its slow-motion fire shot; goal replays; a stadium that reacts *(guessed)*

## Look and references
- Look: stylized bright 3D, evening sky, floodlights with glow, striped grass, crowd that jumps, LED boards; players drawn as rigged figures with team kits and numbers, never boxes or circles. *(guessed)*
- References: Fortnite (bright stylized 3D, a complete polished game); Angry Birds (cartoon look, physics that feels good). No names, characters, leagues or teams copied.
- View: 3D · Camera: broadcast side camera following the ball; cinematic cameras for the legend shot, goals and replays.

## First minute
Title over a live CPU match in the stadium; pick a team and a level; kickoff whistle; you hold the ball with a gold ring under your player; pass, run, shoot with a held charge; the first goal brings the slow motion, the crowd and the replay. *(guessed)*

## Challenge
The CPU presses, tackles and intercepts from the first minute; the keeper predicts shots; over-charging a shot sends it over the bar; levels change CPU skill. *(guessed)*

## Core loop
- win the ball, pass and move *(guessed)*
- fill the legend meter with passes, tackles and skills *(guessed)*
- shoot, or spend the meter on the legend shot *(guessed)*

## Goal & fail state
- Score more than the CPU in a 3-minute match (90 minutes on the clock); the result card shows possession, shots, passes, tackles. *(guessed)*

## Features
- [x] 5v5 match with kickoff, throw-ins, corners, goal kicks, full time
- [x] Ball physics: gravity, drag, spin curve, bounce, posts, bar, net
- [x] Team AI: moving formation, support spots, pressing, cover, keeper prediction and dives
- [x] Passing, through balls, charged shots, headers, tackles, slides, skill move
- [x] Legend meter and legend shot
- [x] Goal celebration and replay
- [x] Touch, keyboard and gamepad controls

## Out of scope
- online multiplayer, real teams or players, career mode, fouls and offside *(guessed)*

## Avoid
- boring gameplay, cheap look, a quick test that feels like a prototype
- copying a specific game ("مش تقلدها")

## Build order
1. the match plays itself well (AI vs AI), then the human controls, then the legend shot, then the show (replay, crowd, sound)
