// THE FEEL OF THE BODIES, as Ballistica has it (MIT; docs/research/ballistica-study.md): what makes a flight funny is not how far it
// goes but what the body does on the way. All numbers; render-free and the same in two browsers. Looks and sounds: feelFx.js.
//   TUMBLE   every push is given at a point of each body and not to the whole man at once: he turns head over heels
//            (rigid_body.cc ApplyImpulse; measured in tests/feel.test.mjs: 0.2 turns a flight before, about 1.5 now, theirs 1 to 2.5)
//   BUMP     a head that hits something hard hurts and leaves him dazed (spaz_node.cc "head whiplash", spaz.py _hit_self)
//   TNT      the barrels of a fight are full of powder: fists do nothing to them, a blast or a hard throw sets them off (bomb.py TNT)
//   BURST    whoever a big blast knocks out comes apart: head, arms and legs go their own way (spaz_node.cc shatter); clay, no gore
import { rnd } from '../core/rng.js';
export const FEEL = {
  tumble: { least: 3.5, blast: 0.6, lever: 0.1, stray: 0.16 },      // m/s below which it is only a push; m over which a blast looks for its point; m above the middle where a blow lands, and how much that wanders
  bump: { dmg: 22, most: 110, ko: 0.15, more: 0.1, koMost: 0.65, gap: 0.5, from: 3 },      // health per m/s of jolt over `from` (theirs: 50, with shorter flights), at most; s limp, and more the harder; s between two
  tnt: { rMul: 1.3, magMul: 2, wait: 0.1, stray: 0.1, back: 20, hard: 7 },      // against a bomb of the same fight (theirs 1.45 and 2); s from the blast to its own; s until there is a new one; m/s of jolt a thrown one stands
  burst: { dmg: 520 },                                              // a last blow by a blast this strong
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
