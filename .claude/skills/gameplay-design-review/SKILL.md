---
name: gameplay-design-review
description: Judge a proposed Project Mayhem mechanic before building it, and verify it after. Use when adding or changing a gameplay rule (abilities, arena systems, effects, modes) or deciding which mechanic to build next.
---

# Gameplay design review (Project Mayhem)

Written for this project. Use it before a mechanic is built, and again before it is called done.

## Before building: answer each question in one line
1. **Verb**: what does the player DO? Prefer existing buttons (move, jump, punch, grab, bomb). A new button needs a reason, and touch must still work.
2. **Read**: can a spectator tell what happened from one frame? Shape, colour or motion must say it, not a HUD number.
3. **Decision**: what choice does it create? Name two situations where a good player would use it, and one where they wouldn't.
4. **Counterplay**: how does the victim see it coming and answer it?
5. **Interactions**: which existing systems does it touch (bombs, ropes, mushrooms, grabs, effects)? List at least two. A mechanic that touches nothing is a feature, not a system.
6. **Agency**: is it caused by a player? Random arena events are not allowed to decide rounds.
7. **Engines**: does it work through effects (input/channel modifiers) or velocities, so ODE and Rapier both behave the same?
8. **Cost**: what does it add per frame? Keep `simMs` p95 under 2 ms in `mizan:smoke`.

## After building: the evidence
- Unit-test the render-free rule class (`tests/*.test.mjs`).
- Add MIZAN scenarios for each rule. They must pass with `--ode 1` and without it.
- Run `npm run mizan:bots`: bots must use the mechanic, and the self-fall rate must not get worse.
- Take a screenshot from the real game camera. Look at it before you describe it.
- Add or update the entry in `mayhem/docs/GAMEPLAY_VISION.md`, with the verdict and the measured numbers.

Never report a number that the real game did not produce.
