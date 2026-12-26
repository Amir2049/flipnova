// ONE THING AT A TIME: the first fight on a device is a fighter, his moves, bombs and one ring. The rest opens as people play: a won
// match opens the next thing, a lost one half of it. Render-free. What is open goes into settings.step; the host of a room decides for everybody in it.
export const STEPS = [
  { k: 'arms', icon: '🍳', name: 'WEAPONS', line: 'they fall from the sky: walk over one' },
  { k: 'arenas', icon: '🎪', name: 'SEVEN MORE ARENAS', line: 'each one has a machine: hit it' },
  { k: 'moments', icon: '🪅', name: 'SURPRISES', line: 'something lands in the middle of a round' },
  { k: 'cards', icon: '🃏', name: 'CLAY CARDS', line: 'take one before every round and keep it' },
];
export const ALL_OPEN = STEPS.length;
/** is this thing part of the fight? (no step set: a check, a mini game: everything is) */
export const open = (S, k) => (S.step ?? ALL_OPEN) > STEPS.findIndex((s) => s.k === k) || chosen(S.opt, k);
/** somebody asked for it (options.js): then it does not wait */
const chosen = (O, k) => !!O && (k === 'arenas' ? O.arena === 'mix' : O[k] === true || O[k] > 0);
const KEY = 'mayhem.steps', NEED = 2, store = typeof localStorage !== 'undefined' ? localStorage : null, WAYS = ['steps', 'all', 'none'];
export class Steps {
  constructor(S = store) { this.S = S; let v = null; try { v = JSON.parse(S.getItem(KEY)); } catch { /* broken or missing: from the start */ } this.n = Number.isInteger(v?.n) && v.n > 0 ? Math.min(v.n, ALL_OPEN * NEED) : 0; this.way = WAYS.includes(v?.way) ? v.way : 'steps'; }
  save() { try { this.S.setItem(KEY, JSON.stringify({ n: this.n, way: this.way })); } catch { /* private mode */ } }
  get earned() { return Math.floor(this.n / NEED); }
  get level() { return this.way === 'all' ? ALL_OPEN : this.way === 'none' ? 0 : this.earned; }
  set(way) { this.way = WAYS.includes(way) ? way : 'steps'; this.save(); }
  /** a match of a fight is over. Gives back what opened, or null */
  played(won) { const was = this.earned; this.n = Math.min(ALL_OPEN * NEED, this.n + (won ? 2 : 1)); this.save(); return this.way === 'steps' && this.earned > was ? STEPS[this.earned - 1] : null; }
}
