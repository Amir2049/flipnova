// THE FEEL OF THE BODIES, as Ballistica has it (MIT; docs/research/ballistica-study.md): what makes a flight funny is not how far it
// goes but what the body does on the way. All numbers; render-free and the same in two browsers. Looks and sounds: feelFx.js.
//   TUMBLE   every push is given at a point of each body and not to the whole man at once: he turns head over heels
//            (rigid_body.cc ApplyImpulse; measured in tests/feel.test.mjs: 0.2 turns a flight before, about 1.5 now, theirs 1 to 2.5)
//   BUMP     a head that hits something hard hurts and leaves him dazed (spaz_node.cc "head whiplash", spaz.py _hit_self)
//   TNT      the barrels of a fight are full of powder: fists do nothing to them, a blast or a hard throw sets them off (bomb.py TNT)
//   BURST    whoever a big blast knocks out comes apart: head, arms and legs go their own way (spaz_node.cc shatter); clay, no gore
//   ICE      a man in ice breaks when somebody hits him hard, or when he falls on something (spaz.py HitMessage, spaz_node.cc ShouldShatter)
//   CURSE    he blows up himself, in a blast half as wide again (spaz.py curse_explode)
//   BOXES    they come several at a time, blink and go before the next lot, and a blast takes them too (powerupbox.py, _gameactivity.py)
//   WEARING  a shield leaks away, and what he has from a box blinks before it is over (spaz.py shield_decay, _wear_off_flash)
import { rnd } from '../core/rng.js';
export const FEEL = {
  tumble: { least: 3.5, blast: 0.6, lever: 0.1, stray: 0.16 },      // m/s below which it is only a push; m over which a blast looks for its point; m above the middle where a blow lands, and how much that wanders
  bump: { dmg: 22, most: 110, ko: 0.15, more: 0.1, koMost: 0.65, gap: 0.5, from: 3 },      // health per m/s of jolt over `from` (theirs: 50, with shorter flights), at most; s limp, and more the harder; s between two
  tnt: { rMul: 1.3, magMul: 2, wait: 0.1, stray: 0.1, back: 20, hard: 7 },      // against a bomb of the same fight (theirs 1.45 and 2); s from the blast to its own; s until there is a new one; m/s of jolt a thrown one stands
  burst: { dmg: 520, punch: 700 },                                  // a last blow by a blast this strong, or by a fist
  ice: { dmg: 200, slam: 7.5 },                                     // the blow that breaks him; without ODE: m/s of the fall that does
  curse: { rMul: 1.5, magMul: 1 },
  box: { every: 8, gap: 0.4, n: 3, busy: 2, life: 8, blink: 2.5, apart: 3 },     // s between two lots and between two boxes of a lot; how many, and how many when weapons fall too; s each lies there, s it blinks; m between two
  shield: 20, warn: 2, poke: [0.1, 0.1],                            // health a second it loses; s of warning; a mine or an impact bomb that is punched goes off so much later
  // what comes off him: chance of neck, waist, each upper arm and thigh, each forearm and shin (SetShattered). A fist takes the head OR breaks him in the middle
  parts: { blast: [0.9, 0.8, 0.4, 0.07], punch: [0.9, 0.1, 0.05, 0.025], waist: [0.1, 0.9, 0.05, 0.025], ice: [0.95, 0.95, 0.8, 0.6] },
};
/** where each of head, torso and pelvis is pushed, from its middle (9 numbers): a blast anywhere, a blow high up, so that his feet come after him */
export function points(cause, r = rnd) {
  const T = FEEL.tumble, out = [], blast = cause === 'blast', w = blast ? T.blast : T.stray;
  for (let i = 0; i < 9; i++) out.push(w * (r() - 0.5) + (!blast && i % 3 === 1 ? T.lever : 0)); return out;
}
/** what a head that hits something costs: [health, seconds limp] */
export const bump = (n) => { const B = FEEL.bump; return [Math.min(B.most, B.dmg * n), Math.min(B.koMost, B.ko + B.more * n)]; };
/** the barrels of this fight are powder */
export const powder = (g, kind) => kind === 'barrel' && !!g.slap?.on;
