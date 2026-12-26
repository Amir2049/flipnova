// WHAT FRIENDS CAN CHANGE ABOUT A FIGHT: one list for the lobby and the room online, and what each choice does to the rules. Render-free.
import { ALL_OPEN, open } from './steps.js';
import { VENUES } from './venues.js';

/** how good the bots are. skill: how often and how soon (ai.js); sharp: what sharp.js does; easy: how much they play to the crowd; grit: the clay of the strongest is tougher and hits harder */
export const LEVELS = {
  easy: { name: 'EASY', skill: 0.4, sharp: 0, easy: 0.35 },
  normal: { name: 'NORMAL', skill: 0.62, sharp: 0.15, easy: 0 },
  hard: { name: 'HARD', skill: 0.92, sharp: 0.85, easy: 0 },
  expert: { name: 'EXPERT', skill: 1, sharp: 1, easy: 0, grit: { hit: 1.15, hurt: 0.8 } },
  insane: { name: 'INSANE', skill: 1, sharp: 1, easy: 0, grit: { hit: 1.45, hurt: 0.55 } },
};
export const LEVEL_KEYS = Object.keys(LEVELS), LEVEL = 'hard';      // LEVEL: when nobody has chosen, outside the title fights
const ARENAS = ['ring', 'station', 'yard', 'pinball', 'bull', 'ship', 'factory', 'gran'], F = ['elimination', 'teambrawl'], ALL = [...F, 'classic', 'laststand', 'sky'], NOT = (...k) => ALL.filter((m) => !k.includes(m));
/** k: name, label: on the button, v: [value, word] ..., def: the fight as it is meant (always the first), how: one line, on: the modes where it does something, gate: a thing that opens as people play (steps.js): 'auto' waits for it, a choice does not */
export const OPTIONS = [
  { k: 'bots', icon: '🤖', label: 'BOTS', def: 'auto', v: [['auto', 'AUTO'], ...LEVEL_KEYS.map((k) => [k, LEVELS[k].name])], how: 'AUTO: hard, and in title fights better every time you win', on: ALL },
  { k: 'lives', icon: '❤️', label: 'LIVES', def: 2, v: [2, 3, 4, 5, 1].map((n) => [n, String(n)]), how: 'in every round', on: ALL },
  { k: 'rounds', icon: '🏁', label: 'ROUNDS TO WIN', def: 3, v: [3, 4, 5, 1, 2].map((n) => [n, String(n)]), how: 'so many, and the match is yours', on: NOT('laststand') },
  { k: 'arena', icon: '🎪', label: 'ARENA', def: 'any', gate: 'arenas', v: [['any', 'ANOTHER EVERY ROUND'], ['mix', 'ANOTHER EVERY ROUND'], ...ARENAS.map((a) => [a, VENUES[a]?.name || 'THE CLAY ISLAND'])], wait: 'THE RING FOR NOW', how: 'where you fight', on: NOT('laststand', 'sky') },
  { k: 'health', icon: '💪', label: 'HEALTH', def: 1, v: [[1, 'NORMAL'], [1.7, 'MORE'], [2.6, 'A LOT'], [0.5, 'HALF']], how: 'how much everybody can take', on: ALL },
  { k: 'fly', icon: '🚀', label: 'FLYING', def: 1, v: [[1, 'NORMAL'], [1.35, 'FAR'], [1.75, 'TO THE MOON'], [0.7, 'SHORT']], how: 'how far a blow sends you', on: ALL },
  { k: 'bombs', icon: '💣', label: 'BOMBS', def: 1, v: [[1, 'ONE AT A TIME'], [3, 'THREE'], [6, 'SIX'], [0, 'NONE']], how: 'how many each of you can have lit', on: ALL },
  { k: 'arms', icon: '🍳', label: 'WEAPONS', def: 'auto', gate: 'arms', v: [['auto', 'NORMAL'], [1, 'NORMAL'], [3, 'RAINING'], [0, 'NONE']], wait: 'LATER', how: 'they fall from the sky', on: [...F, 'laststand'] },
  { k: 'boxes', icon: '📦', label: 'BOXES', def: 1, v: [[1, 'NORMAL'], [2.5, 'MANY'], [0, 'NONE']], how: 'with something good inside', on: ALL },
  { k: 'cards', icon: '🃏', label: 'CLAY CARDS', def: 'auto', gate: 'cards', v: [['auto', 'ON'], [true, 'ON'], [false, 'OFF']], wait: 'LATER', how: 'take one before every round', on: F },
  { k: 'moments', icon: '🪅', label: 'SURPRISES', def: 'auto', gate: 'moments', v: [['auto', 'ON'], [true, 'ON'], [false, 'OFF']], wait: 'LATER', how: 'something lands in the middle of a round', on: F },
  { k: 'kits', icon: '🥊', label: 'ATTACKS', def: true, v: [[true, 'EACH HIS OWN'], [false, 'FISTS FOR ALL']], how: 'what PUNCH does', on: F },
  { k: 'friendly', icon: '🫣', label: 'HIT YOUR FRIEND', def: false, v: [[false, 'NO'], [true, 'YES']], how: 'your fists and bombs hurt your own team', on: ['teambrawl'] },
  { k: 'time', icon: '⏱️', label: 'TIME', def: 120, v: [[120, '2 MINUTES'], [180, '3 MINUTES'], [60, '1 MINUTE']], how: 'then whoever has more left wins', on: NOT('laststand') },
  { k: 'slow', icon: '🐌', label: 'SLOW MOTION', def: false, v: [[false, 'OFF'], [true, 'ON']], how: 'the whole fight, one round less', on: ALL },
];
const BY = Object.fromEntries(OPTIONS.map((o) => [o.k, o])), store = typeof localStorage !== 'undefined' ? localStorage : null, KEY = 'mayhem.options';
export const DEFAULTS = Object.fromEntries(OPTIONS.map((o) => [o.k, o.def]));
/** what is there to choose in this mode */
export const optionsOf = (mode) => OPTIONS.filter((o) => o.on.includes(mode));
/** from the store or from another device: only what is in the lists */
export const cleanSet = (v) => Object.fromEntries(OPTIONS.map((o) => { const x = v && typeof v === 'object' && Object.hasOwn(v, o.k) ? v[o.k] : o.def; return [o.k, o.v.some(([y]) => y === x) ? x : o.def]; }));
export const loadSet = (S = store) => { try { return cleanSet(JSON.parse(S.getItem(KEY))); } catch { return { ...DEFAULTS }; } };
export const saveSet = (O, S = store) => { try { S.setItem(KEY, JSON.stringify(O)); } catch { /* private mode: it lasts as long as the page */ } };
const waits = (o, step) => !!o.gate && !open({ step }, o.gate);
/** what the button says. step: how much is open on this device (a thing that is not says so) */
export const word = (O, k, step = ALL_OPEN) => { const o = BY[k]; return O[k] === o.def && waits(o, step) ? o.wait : o.v.find(([y]) => y === O[k])?.[1] ?? ''; };
/** the next value (by -1: the one before). Two that mean the same here are one */
export const turn = (O, k, by = 1, step = ALL_OPEN) => { const o = BY[k], L = o.v.map(([y]) => y).filter((y, i) => !(o.gate && i === 1 && !waits(o, step))), i = Math.max(0, L.indexOf(O[k])); return { ...O, [k]: L[(i + by + L.length) % L.length] }; };
/** what is not as usual, in a few words */
export const changes = (O, mode) => optionsOf(mode).filter((o) => o.k !== 'bots' && O[o.k] !== o.def);
/** rules nobody chose: never the bots, or how long it takes */
export const shuffled = (O, mode, rnd) => { const R = { ...DEFAULTS, bots: O.bots, lives: O.lives, rounds: O.rounds, time: O.time }, L = optionsOf(mode).filter((o) => !['bots', 'lives', 'rounds', 'time', 'slow'].includes(o.k)); for (let i = 0; i < 4 && L.length; i++) { const o = L.splice(Math.floor(rnd() * L.length), 1)[0], V = o.v.filter(([y]) => y !== o.def); R[o.k] = V[Math.floor(rnd() * V.length)][0]; } return R; };
/** the level of the bots; null: whoever starts the match says how good each is (or botSkill) */
export const botLevel = (S) => (S?.bots ? (Object.hasOwn(LEVELS, S.bots) ? LEVELS[S.bots] : LEVELS[LEVEL]) : null);
/** what stands in game.settings for a fight with these options. Without them (a mini game, a check) opt is null and everything is as usual */
export const settingsOf = (O) => { const c = cleanSet(O); return { opt: c, bots: c.bots, lives: c.lives, roundsToWin: c.rounds, roundTime: c.time, slow: c.slow, cards: c.cards !== false, moments: c.moments !== false, weapons: c.arms !== 0, kits: c.kits }; };
export const PLAIN = { opt: null, roundTime: 120, slow: false, cards: true, moments: true, weapons: true, kits: true };
