// MIX: a fighter made of the parts of several. A head, a body, two arms and two legs, each from any of the thirteen and
// each in its own colour. His key is written like this:  mix:croco.titan.gallo.cacto:0120  (head.body.arms.legs:colours)
// and everything about him is worked out from it, so a key is all that is saved or sent to a friend.
//   HEAD  his big move, his face, his taunt        BODY  how heavy he is
//   ARMS  how hard he hits, his finisher           LEGS  how fast he runs and how he jumps
// No free lunch: legs that carry more than they are used to are slower, and arms too big for the body behind them hit less hard.
import { CHARACTERS } from './cast.js';
import { PERSONA } from './moves.js';

export const PARTS = ['h', 'b', 'a', 'l'], PART_NAME = { h: 'HEAD', b: 'BODY', a: 'ARMS', l: 'LEGS' };
const KEYS = Object.keys(CHARACTERS), PALS = 6;
const FRONT = { titan: 'TI', relampago: 'RA', cacto: 'CAC', yeti: 'YE', robot: 'TOR', hueso: 'HUE', croco: 'CRO', gallo: 'GA', hongo: 'HON', pulpo: 'PUL', buzo: 'BU', faraon: 'FARA', calabaza: 'CALA' };
const BACK = { titan: 'TAN', relampago: 'YO', cacto: 'TO', yeti: 'TI', robot: 'NILLO', hueso: 'SO', croco: 'CO', gallo: 'LLO', hongo: 'GO', pulpo: 'PO', buzo: 'ZO', faraon: 'RON', calabaza: 'BAZA' };

/** { h, b, a, l, p: [4 colours] } or null; anything that is not a proper mix is null */
const _seen = new Map();
export function mixOf(key) {
  if (typeof key !== 'string' || !key.startsWith('mix:')) return null; if (_seen.has(key)) return _seen.get(key);
  const m = /^mix:([a-z]+)\.([a-z]+)\.([a-z]+)\.([a-z]+):([0-5]{4})$/.exec(key); let M = null;
  if (m && m.slice(1, 5).every((k) => KEYS.includes(k))) M = Object.freeze({ h: m[1], b: m[2], a: m[3], l: m[4], p: Object.freeze([...m[5]].map(Number)) });
  if (_seen.size > 400) _seen.clear(); _seen.set(key, M); return M;
}
export const mixKey = (M) => `mix:${PARTS.map((p) => M[p]).join('.')}:${M.p.join('')}`;
/** whose part it is: partOf('titan', 'a') is titan, partOf('mix:…', 'a') whoever gave the arms */
export const partOf = (key, p) => mixOf(key)?.[p] ?? key;
export const mixName = (M) => (M.h === M.b ? CHARACTERS[M.h].name : FRONT[M.h] + BACK[M.b]);

const _defs = new Map(), r2 = (v) => Math.round(v * 100) / 100;
/** what CHARACTERS says about a fighter, also for a mixed one */
export function charDef(key) {
  const own = CHARACTERS[key]; if (own) return own; const M = mixOf(key); if (!M) return CHARACTERS.titan;
  let d = _defs.get(key); if (d) return d; const [h, b, a, l] = PARTS.map((p) => CHARACTERS[M[p]]);
  d = { name: mixName(M), tagline: `${h.name} head, ${b.name} body, ${a.name} arms, ${l.name} legs`, speed: r2(Math.max(0.9, l.speed - 0.45 * Math.max(0, b.mass - l.mass))), power: r2(a.power - 0.55 * Math.max(0, a.mass - b.mass)), mass: b.mass, girth: b.girth, scale: 1, palettes: Array(PALS).fill(Object.freeze({})), mix: M };
  if (_defs.size > 400) _defs.clear(); _defs.set(key, d); return d;
}
const _per = new Map();
/** his way to move: everybody brings his own habits along */
export function personaOf(key) {
  const M = mixOf(key); if (!M) return PERSONA[key] || PERSONA.titan; const k = PARTS.map((p) => M[p]).join('.'); let P = _per.get(k); if (P) return P;
  const [h, b, a, l] = PARTS.map((p) => PERSONA[M[p]]);
  P = { ...h, sway: b.sway, stand: b.stand, bob: l.bob, jump: l.jump, run: l.run, guard: a.guard, finisher: a.finisher }; if (_per.size > 200) _per.clear(); _per.set(k, P); return P;
}
/** four parts out of `from` (names), by a random function 0..1. Never the same creature four times */
export function randomMix(rnd, from = KEYS, pals = () => [0, 1, 2, 3]) {
  const pick = (L) => L[Math.min(L.length - 1, Math.floor(rnd() * L.length))], M = { p: [] }; let n = 0;
  do for (const p of PARTS) M[p] = pick(from); while (from.length > 1 && new Set(PARTS.map((p) => M[p])).size < Math.min(3, from.length) && n++ < 40);
  for (const p of PARTS) M.p.push(pick(pals(M[p]))); return M;
}
