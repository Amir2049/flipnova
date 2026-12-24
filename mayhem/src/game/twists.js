// TWISTS: before every round after the first, whoever is LAST picks one of three cards and the whole round is played
// by it. Catch-up that is a choice, not a gift: the rule is the same for everybody, the last player just knows what
// he wants. Render-free (tests/fun.test.mjs); everything acts through effects channels, so both engines agree.
//   grav 0..1 (share of the usual pull in the air) · hurt (damage taken) · sigRate (signature clock) · size/knock/move/trail
export const TWISTS = {
  moon: { name: 'MOON CLAY', line: 'jump and hang in the air', icon: '🌙', color: '#9fb8ff', mods: { grav: 0.42 } },
  giants: { name: 'ALL GIANTS', line: 'huge, slow, hard to push', icon: '🗿', color: '#ffb43a', mods: { size: 1.4, knock: 0.6, move: 0.92 } },
  tiny: { name: 'ALL TINY', line: 'one slap and you fly', icon: '🐜', color: '#c46aff', mods: { size: 0.62, knock: 1.8, move: 1.12 } },
  turbo: { name: 'TURBO FEET', line: 'everyone runs like mad', icon: '⚡', color: '#4ad0ff', mods: { move: 1.35, trail: 1 } },
  showtime: { name: 'SHOWTIME', line: 'signature moves come back 4x faster', icon: '🌟', color: '#ffe25a', needs: 'punch', mods: { sigRate: 4 } },
  swap: { name: 'STOLEN MOVES', line: "everyone has someone else's signature", icon: '🔀', color: '#7ee07a', needs: 'punch' },
  glass: { name: 'GLASS JAWS', line: 'every hit hurts 2.5x more', icon: '💥', color: '#ff7a6a', needs: 'hp', mods: { hurt: 2.5 } },
  bombs: { name: 'BOMB PARTY', line: 'three bombs each, all round long', icon: '💣', color: '#8f9bff', needs: 'bomb' },
  sudden: { name: 'SUDDEN DEATH', line: 'every hit counts double', icon: '⏳', color: '#ff7a6a', hidden: true, mods: { hurt: 2, knock: 1.5 } },
  hammers: { name: 'HAMMER TIME', line: 'a big hammer in every hand', icon: '🔨', color: '#ff6a4a', needs: 'arms' },
  armed: { name: 'ARMS RACE', line: 'it is raining weapons', icon: '🍳', color: '#ffb02e', needs: 'arms' },
  mad: { name: 'MAD MACHINE', line: 'the arena never rests', icon: '⚙️', color: '#c46aff', needs: 'venue' },
  rain: { name: 'BOMB RAIN', line: 'bombs fall from the sky', icon: '☔', color: '#ff9a4a', needs: 'bomb' },
};
export const TWIST = { cards: 3, time: 6, botTime: 1.5, show: 1.1, rainEvery: [1.3, 2.4], sudden: 45 };
const HP_MODES = new Set(['elimination', 'teambrawl', 'deathmatch', 'koth', 'keepaway', 'chosenone', 'ctf', 'assault', 'conquest']);

/** the twists that mean something in this mode: a mode that takes your fists away gets no fist twist */
export function fitting(rules, has = {}) {
  const can = rules.mask({ punch: true, bomb: true, grab: true, jump: true, mx: 0, mz: 0 });
  return Object.keys(TWISTS).filter((k) => { if (TWISTS[k].hidden) return false; const n = TWISTS[k].needs; return !n || (n === 'arms' || n === 'venue' ? !!has[n] : n === 'hp' ? HP_MODES.has(rules.key) : can[n]); });
}
/** three different cards, never last round's twist */
export function deal(rules, rng, last = null, n = TWIST.cards, has = {}) {
  const bag = fitting(rules, has).filter((k) => k !== last), out = [];
  while (out.length < n && bag.length) out.push(bag.splice(Math.floor(rng.next() * bag.length), 1)[0]);
  return out;
}
/** who picks: fewest stars; tied, whoever did not pick last time; then a person before a bot; then fewest KOs in the last round */
export function picker(fighters, wins, prev = -1, kos = () => 0) {
  const lo = Math.min(...fighters.map((f) => wins.get(f) || 0)), hi = Math.max(...fighters.map((f) => wins.get(f) || 0));
  if (hi === lo && hi === 0) return null;                     // nobody has a star: nobody is last
  return fighters.filter((f) => (wins.get(f) || 0) === lo).sort((a, b) => (a.slot === prev) - (b.slot === prev) || a.isBot - b.isBot || kos(a) - kos(b) || a.slot - b.slot)[0] || null;
}

/** the choosing itself: stick moves, punch or jump takes it, the clock takes it for you */
export class Pick {
  constructor(who, cards, rng, bot = false, T = null) { this.T = { time: T?.pick ?? TWIST.time, bot: T?.bot ?? TWIST.botTime, show: T?.show ?? TWIST.show }; this.who = who; this.cards = cards; this.i = 1 % cards.length; this.t = 0; this.done = null; this.doneT = 0; this.bot = bot; this.armed = false; this.held = 0; this.want = Math.floor(rng.next() * cards.length); }
  choose(i) { if (this.done === null && i >= 0 && i < this.cards.length) { this.i = i; this.done = this.cards[i]; this.doneT = 0; } }
  /** returns the twist once, when the card has been shown long enough */
  step(dt, inp = {}) {
    if (this.done !== null) { this.doneT += dt; return this.doneT >= this.T.show ? this.done : null; }
    this.t += dt;
    if (this.bot) { if (this.t > this.T.bot * 0.5) this.i = this.want; if (this.t > this.T.bot) this.choose(this.want); return null; }
    const x = inp.mx > 0.5 ? 1 : inp.mx < -0.5 ? -1 : 0, ok = !!(inp.punch || inp.jump);
    if (x && x !== this.held) this.i = (this.i + x + this.cards.length) % this.cards.length;
    this.held = x;
    if (!ok) this.armed = true;                               // a button still held from the last round picks nothing
    else if (this.armed && this.t > 0.25) this.choose(this.i);
    if (this.t >= this.T.time) this.choose(this.i);
    return null;
  }
}

/** one step of the round under a twist. env: { rng, rain() } */
export function applyTwist(key, st, fighters, dt, env) {
  const T = TWISTS[key]; if (!T) return;
  for (const f of fighters) {
    if (f.enemy || !f.alive) continue;
    if (T.mods) f.effects.add(key === 'sudden' ? 'sudden' : 'twist', { dur: 0.3, tags: ['twist'], mods: T.mods });
    if (key === 'bombs') f.buffs.bombs = Math.max(f.buffs.bombs, 0.3);
  }
  if (key === 'rain') { st.rainT = (st.rainT ?? 2) - dt; if (st.rainT <= 0) { st.rainT = TWIST.rainEvery[0] + env.rng.next() * (TWIST.rainEvery[1] - TWIST.rainEvery[0]); env.rain(); } }
}
/** STOLEN MOVES: the next different character's move for everybody -> Map fighter -> charKey */
export function swapMoves(fighters) {
  const out = new Map(), n = fighters.length;
  fighters.forEach((f, i) => { const own = f.ownSig ?? f.charKey; let k = own; for (let j = 1; j < n && k === own; j++) k = fighters[(i + j) % n].ownSig ?? fighters[(i + j) % n].charKey; out.set(f, k); });
  return out;
}
