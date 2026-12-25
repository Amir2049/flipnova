// CLAY CARDS: before every round everybody takes one card of three, keeps it for the rest of the match, and the cards stack.
// That is what a match is about from the first bell on: what did I become, what did he become, what do I need now.
//   - every card is another verb (jump twice, freeze, explode, shoot forward, spike whoever hits you), not "+5 %";
//   - whoever is behind sees four cards instead of three: catch-up is a choice, never a gift;
//   - the three that touch people (BOOM, COLD, HOT) work through EVERY strong touch he has: the last punch of a combo, the
//     slam, the clay moons, the ram, the dropkick. So two cards make a third thing nobody wrote down (RECIPES names a few).
// Rules only (cardsFx.js draws, ui.js shows): no picture, no Math.random, the same on both engines and on both sides online.

import { open } from './steps.js';
export const CARDS = {
  //  max = how often one fighter can have it · w = how often it is dealt · tag = what kind of player it is for
  bigfists: { name: 'BIG HANDS', line: 'longer arms, bigger fists', icon: '🧤', color: '#ff8a4a', max: 3, w: 3, mods: { reach: 1.2, power: 1.1 } },
  boom: { name: 'BOOM FIST', line: 'strong hits explode', icon: '💥', color: '#ff5a3a', max: 2, w: 2 },
  cold: { name: 'COLD KNUCKLES', line: 'strong hits freeze', icon: '🧊', color: '#7fd4ff', max: 2, w: 2 },
  hot: { name: 'HOT KNUCKLES', line: 'strong hits set them on fire', icon: '🔥', color: '#ff7a22', max: 2, w: 2 },
  thief: { name: 'CLAY THIEF', line: 'hitting people heals you', icon: '🩹', color: '#ff6a9a', max: 2, w: 3 },
  spikes: { name: 'SPIKY SKIN', line: 'whoever touches you gets hurt', icon: '🌵', color: '#5fbf4a', max: 3, w: 3 },
  bounce: { name: 'RUBBER PANTS', line: 'fall off once, bounce back up', icon: '🏀', color: '#ff9a3a', max: 2, w: 3 },
  double: { name: 'DOUBLE JUMP', line: 'JUMP again in the air', icon: '🪽', color: '#cfe4ff', max: 2, w: 3 },
  glide: { name: 'PROPELLER HAT', line: 'hold JUMP to float', icon: '🚁', color: '#ffd23a', max: 1, w: 2 },
  quake: { name: 'QUAKE BUTT', line: 'your slam shakes the arena', icon: '🌋', color: '#c98a5a', max: 2, w: 2, mods: { slamRadius: 1.4, slamPush: 1.35 } },
  rocket: { name: 'ROCKET BOOTS', line: 'dropkicks fly twice as far', icon: '🚀', color: '#e8433a', max: 1, w: 2 },
  ram: { name: 'BULL HORNS', line: 'run into people at full speed', icon: '🐂', color: '#b5562e', max: 2, w: 3 },
  moons: { name: 'CLAY MOONS', line: 'balls of clay circle you', icon: '🪐', color: '#b58aff', max: 3, w: 3 },
  statue: { name: 'STATUE', line: 'stand still and turn to stone', icon: '🗿', color: '#9aa0aa', max: 1, w: 2 },
  bombs: { name: 'BOMB POCKETS', line: 'two more bombs at a time', icon: '💣', color: '#5a5f78', max: 2, w: 2, needs: 'bomb' },
  cluster: { name: 'BABY BOMBS', line: 'your bombs have babies', icon: '🐣', color: '#8f9bff', max: 2, w: 2, needs: 'bomb' },
  proof: { name: 'BLAST SUIT', line: 'explosions only make you fly', icon: '🧑‍🚀', color: '#e8e2d0', max: 1, w: 2, needs: 'bomb' },
  laugh: { name: 'LAST LAUGH', line: 'knocked out? take them with you', icon: '🤡', color: '#ff5ab0', max: 1, w: 2 },
  show: { name: 'SHOW-OFF', line: 'big move ready now, twice as often', icon: '🌟', color: '#ffe25a', max: 2, w: 3, mods: { sigRate: 2 } },
  chunky: { name: 'CHUNKY', line: 'bigger and hard to push', icon: '🍔', color: '#ffb43a', max: 2, w: 3, mods: { size: 1.2, reach: 1.08, knock: 0.72, hurt: 0.88, move: 0.95 } },
  peanut: { name: 'PEANUT', line: 'tiny, quick, hard to hit', icon: '🥜', color: '#d9a05a', max: 2, w: 2, mods: { size: 0.8, move: 1.17, knock: 1.08 } },
  feet: { name: 'HOT FEET', line: 'you run like mad', icon: '👟', color: '#4ad0ff', max: 2, w: 3, mods: { move: 1.18, trail: 1 } },
  wind: { name: 'SECOND WIND', line: 'nearly out? heal and push them away', icon: '💪', color: '#4ad15a', max: 2, w: 3 },
  magnet: { name: 'MAGNET', line: 'weapons and gifts fly to you', icon: '🧲', color: '#e8433a', max: 1, w: 2, needs: 'arms' },
  armed: { name: 'ARMED', line: 'start with a weapon that lasts longer', icon: '🍳', color: '#7a8296', max: 1, w: 3, needs: 'arms' },
  catapult: { name: 'CATAPULT', line: 'you throw farther and it hurts more', icon: '🏹', color: '#a8d04a', max: 2, w: 2 },
};
export const CARD_KEYS = Object.keys(CARDS);
/** two cards that make a third thing: only a name and a cheer, the rules do it by themselves. Found ones are kept (cardsUi.js) */
export const RECIPES = [
  ['cold', 'moons', 'ICE PLANET'], ['hot', 'moons', 'SOLAR SYSTEM'], ['boom', 'moons', 'BIG BANG'], ['boom', 'proof', 'HUMAN BOMB'], ['quake', 'cold', 'ICE AGE'], ['quake', 'boom', 'VOLCANO'], ['quake', 'double', 'JACKHAMMER'],
  ['ram', 'feet', 'STAMPEDE'], ['ram', 'chunky', 'BULLDOZER'], ['ram', 'boom', 'CRASH TEST'], ['ram', 'cold', 'SNOW PLOUGH'], ['spikes', 'statue', 'CACTUS POT'], ['spikes', 'chunky', 'SEA URCHIN'], ['bigfists', 'peanut', 'MANTIS SHRIMP'],
  ['glide', 'bombs', 'BOMBER PLANE'], ['cluster', 'bombs', 'FIREWORKS'], ['proof', 'cluster', 'BOMB SURFER'], ['laugh', 'bounce', 'JACK IN THE BOX'], ['rocket', 'hot', 'FIRE KICK'], ['rocket', 'cold', 'SKI JUMP'], ['thief', 'moons', 'VAMPIRE BATS'],
  ['armed', 'magnet', 'JUNK KING'], ['glide', 'double', 'HELICOPTER'],
];
export const recipesOf = (keys) => RECIPES.filter(([a, b]) => keys.includes(a) && keys.includes(b)).map((r) => r[2]);

export const CARD = {
  hand: 3, behind: 1, time: 9, botTime: [0.7, 1.9], show: 0.95,       // cards in a hand, how many more for the last one, s to choose, s a bot takes, s everybody looks at what was taken
  touch: { cold: 0.75, coldMore: 0.35, chill: 1.1, hot: 1.35, hotDmg: 45, boomR: 2.1, boomDmg: 75, boomPush: 6.5, boomUp: 3.2, cd: 0.45 },
  thief: 0.4, spikes: { dmg: 42, push: 3.6, held: 0.45 }, bounce: { cost: 110, up: 13.6, y: -1.1, speed: 6.5 },
  double: 6.6, glide: { fall: -2.1, pull: 0.3 }, ram: { speed: 4.4, r: 1.02, dmg: 110, push: 6.8, up: 2.7, ko: 0.45, cd: 1.1 },
  moon: { r: 1.18, y: 0.12, spin: 3.4, hit: 0.44, dmg: 26, push: 3.3, up: 1.1, cd: 0.85 },
  showoff: { hurt: 0.5, knock: 0.4 }, statue: { wait: 0.55, mods: { hurt: 0.4, knock: 0.18 } }, cluster: { n: 3, fuse: 0.75, r: 0.5, mag: 0.34, v: 4.2 },
  laugh: { r: 3.1, dmg: 330, push: 10, up: 5.5 }, wind: { at: 0.3, heal: 0.42, r: 2.6, push: 7, up: 2.6 },
  magnet: { r: 4, v: 4.4 }, catapult: 1.45, ball: 1.6, bomb: 1.3, armedAfter: 0.5, armedUses: 1.6,
};
/** the fights in which cards are dealt: they last several rounds and everybody has his fists */
export const CARDED = new Set(['elimination', 'teambrawl']);

const foe = (f, o) => o !== f && o.alive && !o.sunk && !(f.team !== undefined && o.team === f.team);
const whereIs = (o) => (o.center ? o.center() : o.body.translation());
/** push a body, awake or limp, on both engines */
export function shove(o, x, y, z) {
  if (o.ragdoll?.active && !o.ragdoll.pinned) { o.ragdoll.applyImpulseAll({ x, y, z }); return; }
  const v = o.body.linvel(); o.body.setLinvel({ x: v.x + x, y: Math.max(v.y, 0) + y, z: v.z + z }, true);
}

/** what may be dealt to somebody who already has these */
export function allowed(mine, has = {}) {
  return CARD_KEYS.filter((k) => { const C = CARDS[k]; return !(C.needs && !has[C.needs]) && mine.filter((x) => x === k).length < C.max && !(k === 'chunky' && mine.includes('peanut')) && !(k === 'peanut' && mine.includes('chunky')); });
}
/** n different cards. A card he has already comes a little more often: people like to finish what they began */
export function dealHand(rng, mine, n = CARD.hand, has = {}, not = []) {
  const bag = allowed(mine, has).filter((k) => !not.includes(k)), out = [];
  while (out.length < n && bag.length) {
    const W = bag.map((k) => CARDS[k].w * (mine.includes(k) ? 1.4 : 1)); let r = rng.next() * W.reduce((a, b) => a + b, 0), i = 0; while (i < W.length - 1 && (r -= W[i]) >= 0) i++;
    out.push(bag.splice(i, 1)[0]);
  }
  return out;
}
/** what a bot thinks of a card: what goes with what he has, a taste of his own, and a grain of whim */
export function taste(k, mine, f, rng, skill = 0.6) {
  let s = 1 + 0.9 * rng.next(); for (const m of mine) if (RECIPES.some(([a, b]) => (a === k && b === m) || (a === m && b === k))) s += 0.9 * skill;
  const quick = (f.def?.speed ?? 1) > 1.02, heavy = (f.def?.mass ?? 1) > 1.05; if (heavy && ['chunky', 'ram', 'quake', 'bigfists'].includes(k)) s += 0.4; if (quick && ['feet', 'rocket', 'double', 'thief'].includes(k)) s += 0.4;
  if (['bounce', 'wind', 'moons', 'spikes', 'ram', 'thief'].includes(k)) s += 0.25 * skill; if (['glide', 'proof', 'statue'].includes(k)) s -= 0.4 * skill; return s;
}

/** everybody chooses at the same time. hands: [{ who, cards, mine }] */
export class Draft {
  constructor(hands, rng, T = CARD) {
    this.T = T; this.t = 0; this.allT = 0; this.draft = true;
    this.hands = hands.map((h) => ({ ...h, i: Math.min(1, h.cards.length - 1), done: null, held: 0, armed: false, up: false, at: T.botTime[0] + rng.next() * (T.botTime[1] - T.botTime[0]), want: h.cards.map((k, i) => [taste(k, h.mine, h.who, rng, h.skill ?? 0.6), i]).sort((a, b) => b[0] - a[0])[0]?.[1] ?? 0 }));
  }
  of(slot) { return this.hands.find((h) => h.who.slot === slot) || null; }
  choose(slot, i) { const h = this.of(slot); if (h && h.done === null && i >= 0 && i < h.cards.length) { h.i = i; h.done = h.cards[i]; return true; } return false; }
  get ready() { return this.hands.every((h) => h.done !== null); }
  /** read(who) = that person's stick and buttons. Returns true once, when everybody has chosen and it has been seen */
  step(dt, read) {
    if (this.ready) return (this.allT += dt) >= this.T.show; this.t += dt; const late = this.t >= this.T.time;
    for (const h of this.hands) {
      if (h.done !== null) continue;
      if (h.who.isBot) { if (this.t >= h.at * 0.5) h.i = h.want; if (this.t >= h.at) this.choose(h.who.slot, h.want); continue; }
      const inp = read(h.who) || {}, x = inp.mx > 0.5 ? 1 : inp.mx < -0.5 ? -1 : 0, ok = !!(inp.punch || inp.jump);
      if (x && x !== h.held) h.i = (h.i + x + h.cards.length) % h.cards.length; h.held = x;
      if (!ok) h.armed = true; else if (h.armed && this.t > 0.35) this.choose(h.who.slot, h.i);        // a button still held from the last round takes nothing
      if (late) this.choose(h.who.slot, h.i);
    }
    return false;
  }
}

export class Cards {
  constructor(g) { this.g = g; this.reset(); }
  /** a new round: nothing in the air, everybody has what his seat has collected (match.hand) */
  reset() { this.wait = new Map(); this.moonHit = new Map(); this.pops = 0; for (const f of this.g.fighters) this.dress(f); }
  get on() { const g = this.g, m = g.match, S = g.settings; return !!m && !g.training && !g.mini && S.cards !== false && open(S, 'cards') && !S.fistsOnly && CARDED.has(S.mode) && !m.rules?.clayRules; }
  get has() { const g = this.g; return { bomb: !g.settings.fistsOnly, arms: !!g.arms?.on }; }
  hand(f) { return this.g.match?.hand?.get(f.slot) || []; }
  /** f.C = how many of each he has; everything else reads that */
  dress(f) { const C = {}; if (!f.enemy) for (const k of this.hand(f)) C[k] = (C[k] || 0) + 1; f.C = C; f.K = { bounce: C.bounce || 0, wind: C.wind || 0, air: 0, still: 0, stone: false, ramT: 0, spin: f.slot * 1.3, armed: C.armed ? 1 : 0, wantArm: C.armed ? CARD.armedAfter : 0 }; if (C.show && f.sig && !f.enemy) f.sig.cd = 0; f.K.mods = this._mods(C); }
  _mods(C) { const M = {}; for (const k in C) { const m = CARDS[k]?.mods; if (m) for (const c in m) for (let i = 0; i < C[k]; i++) M[c] = (M[c] ?? 1) * m[c]; } return M; }
  give(f, k, how = 'pick') {
    const m = this.g.match, old = this.hand(f), was = recipesOf(old); if (!m.hand) m.hand = new Map(); m.hand.set(f.slot, [...old, k]); const K = f.K; this.dress(f); if (how !== 'pick' && K) f.K.bounce = Math.min(f.C.bounce || 0, K.bounce + (k === 'bounce' ? 1 : 0)), f.K.wind = Math.min(f.C.wind || 0, K.wind + (k === 'wind' ? 1 : 0)), f.K.wantArm = k === 'armed' ? 0.1 : 0;
    const now = recipesOf(this.hand(f)).filter((r) => !was.includes(r)); this.g.log?.('card', { who: f.name, key: k, how }); this.g.onCard?.('take', f, { k, how, recipes: now }); return now;
  }
  /** the hands for this round. Behind = fewer stars than whoever leads */
  draft() {
    const g = this.g, m = g.match, P = g.fighters.filter((f) => !f.enemy), top = Math.max(...P.map((f) => m.wins.get(f) || 0)), low = Math.min(...P.map((f) => m.wins.get(f) || 0));
    const hands = P.map((f) => ({ who: f, mine: this.hand(f), skill: g.bots.get(f)?.skill, cards: dealHand(g.rng, this.hand(f), CARD.hand + (low < top && (m.wins.get(f) || 0) === low ? CARD.behind : 0), this.has) })).filter((h) => h.cards.length); return hands.length ? new Draft(hands, g.rng) : null;
  }

  /** a card at random, for bots and tests */
  static deal(g, f) { return dealHand(g.rng, g.cards.hand(f), 1, g.cards.has)[0]; }
  /** one card out of turn (the golden chicken): one that does something at once */
  gift(f) { const L = dealHand(this.g.rng, this.hand(f), 1, this.has, ['laugh', 'armed']); return L[0] || null; }

  // ------------------------------------------------------------------ one step
  step(dt) {
    const g = this.g, m = g.match; if (!m || !this.on) return; const fight = m.state === 'fight';
    for (const f of g.fighters) {
      if (!f.C || !f.K) this.dress(f); const C = f.C, K = f.K; if (f.enemy || !f.alive) { K.air = 0; K.still = 0; K.stone = false; continue; }
      if (K.lives !== f.lives) { if (K.lives !== undefined && f.lives < K.lives) { K.bounce = C.bounce || 0; K.wind = C.wind || 0; K.armed = C.armed ? 1 : 0; K.wantArm = C.armed ? CARD.armedAfter : 0; if (C.show && f.sig) f.sig.cd = 0; } K.lives = f.lives; }      // a new life: what works once works once more
      f.effects.add('cards', { dur: 0.3, tags: ['cards'], mods: K.mods, now: g.time }); if (C.show && f.sig?.phase) f.effects.add('showoff', { dur: 0.12, tags: ['showoff'], mods: CARD.showoff, now: g.time });
      if (f.grounded || f.parked) K.air = 0;
      if (C.glide) this._glide(f, dt); if (C.statue) this._statue(f, dt); if (!fight) continue;
      if (K.wantArm > 0 && f.state === 'normal' && (K.wantArm -= dt) <= 0 && !f.arm && !f.holding && g.arms.on) { const W = g.arms.give(f, null); if (W?.uses) W.uses = Math.ceil(W.uses * CARD.armedUses); }
      if (C.bounce && K.bounce > 0) this._bounce(f); if (C.ram) this._ram(f, dt); if (C.moons) this._moons(f, dt); if (C.magnet) this._magnet(f, dt);
      if (C.wind && K.wind > 0 && f.hp > 0 && f.hp < 1000 * CARD.wind.at) this._wind(f);
      if (C.spikes && f.heldBy && (f.heldT2 = (f.heldT2 || 0) + dt) > CARD.spikes.held) { f.heldT2 = 0; const h = f.heldBy; h.dropHeld(); this._prick(f, h); } else if (!f.heldBy) f.heldT2 = 0;
    }
    for (const [k, t] of this.wait) if (t <= g.time) this.wait.delete(k);
  }
  /** JUMP in the air: true = the card used it up (else it is a slam, clayBeds.js) */
  airJump(f) {
    if (!f.C?.double || f.K.air >= f.C.double || f.state !== 'normal') return false; f.K.air++; const v = f.body.linvel(), l = Math.hypot(f.input.mx, f.input.mz), s = 2.2 * l;
    f.body.setLinvel({ x: v.x * 0.7 + f.input.mx * s, y: CARD.double, z: v.z * 0.7 + f.input.mz * s }, true); f.anim?.jumped?.(); this.g.log?.('double_jump', { who: f.name }); this.g.onCard?.('double', f); return true;
  }
  _glide(f, dt) {
    const v = f.body.linvel(), on = f.input.jump && !f.grounded && f.state === 'normal' && v.y < 0.5 && !f.heldBy && !this.g.arena.clay?.diving?.has(f); f.K.glide = on; if (!on) return;
    if (v.y < CARD.glide.fall) f.body.setLinvel({ x: v.x + f.input.mx * 9 * dt, y: v.y + Math.min(44 * dt, CARD.glide.fall - v.y), z: v.z + f.input.mz * 9 * dt }, true);
  }
  _statue(f, dt) {
    const K = f.K, i = f.input, still = f.state === 'normal' && (f.grounded || (K.still > 0 && f.airT < 0.2)) && !f.heldBy && !f.holding && !f.arm && Math.hypot(i.mx, i.mz) < 0.2 && !i.jump && !i.punch && !i.grab && !i.bomb && !f.sig?.phase; K.still = still ? K.still + dt : 0;
    const on = K.still >= CARD.statue.wait; if (on && !K.stone) this.g.onCard?.('stone', f); if (!on && K.stone) this.g.onCard?.('unstone', f); K.stone = on; if (on) f.effects.add('stone', { dur: 0.12, tags: ['stone'], mods: CARD.statue.mods, now: this.g.time });
  }
  _bounce(f) {
    const g = this.g, c = whereIs(f), B = CARD.bounce; if (f.dying || f.heldBy || f.state === 'ledge' || c.y > B.y || g.arena.inside(c.x, c.z, 0)) return; const v = f.body.linvel(); if (v.y > 0) return; f.K.bounce--;
    const [hx, hz] = g.arena.homeFor(c.x, c.z), dx = hx - c.x, dz = hz - c.z, d = Math.hypot(dx, dz) || 1, need = Math.min(d, Math.max(1.6, -g.arena.edgeDistance(c.x, c.z) + 1.8)), T = 1.08, s = Math.min(B.speed, need / T);
    const w = { x: dx / d * s, y: B.up, z: dz / d * s }; if (f.ragdoll?.active && !f.ragdoll.pinned) { const r = f.ragdoll.velocity(); f.ragdoll.applyImpulseAll({ x: w.x - r.x, y: w.y - r.y, z: w.z - r.z }); } else f.body.setLinvel(w, true);
    f.invuln = Math.max(f.invuln, 0.7); f.hp = Math.max(1, f.hp - B.cost); g.log?.('rubber', { who: f.name }); g.onCard?.('bounce', f);
  }
  _ram(f, dt) {
    const g = this.g, R = CARD.ram, K = f.K; if ((K.ramT -= dt) > 0 || f.state !== 'normal' || !f.grounded || f.stun > 0 || f.holding || f.sig?.phase) return; const v = f.body.linvel(), s = Math.hypot(v.x, v.z); if (s < R.speed) return; const c = whereIs(f), nx = v.x / s, nz = v.z / s;
    for (const o of g.fighters) {
      if (!foe(f, o) || o.state !== 'normal' || o.invuln > 0 || o.colossus) continue; const q = whereIs(o), dx = q.x - c.x, dz = q.z - c.z, d = Math.hypot(dx, dz) || 1; if (d > R.r + (o.bodyPad || 0) || Math.abs(q.y - c.y) > 1 || (dx * nx + dz * nz) / d < 0.45) continue;
      K.ramT = R.cd; const k = 1 + 0.25 * (f.C.ram - 1), m = 1 / Math.sqrt(Math.max(0.7, o.def?.mass ?? 1)); o.takeHit(R.dmg * k, { x: nx * R.push * m * k, y: R.up * m, z: nz * R.push * m * k }, f, 'ram', { ko: R.ko, at: { x: (c.x + q.x) / 2, y: c.y + 0.2, z: (c.z + q.z) / 2 } });
      f.body.setLinvel({ x: v.x * 0.6, y: v.y, z: v.z * 0.6 }, true); this.touch(f, o, 1); g.log?.('ram', { who: f.name, on: o.name }); g.onCard?.('ram', f, { on: o }); return;
    }
  }
  moonAt(f, i, n) { const c = whereIs(f), M = CARD.moon, a = f.K.spin + i * 6.283185 / n, r = M.r * (0.7 + 0.3 * (f.effects?.mod?.('size') ?? 1)); return { x: c.x + Math.sin(a) * r, y: c.y + M.y, z: c.z + Math.cos(a) * r }; }
  _moons(f, dt) {
    const g = this.g, M = CARD.moon, n = f.C.moons + 1; f.K.spin += M.spin * dt; if (f.state !== 'normal' && f.state !== 'ko') return;
    for (let i = 0; i < n; i++) {
      const p = this.moonAt(f, i, n); for (const o of g.fighters) {
        if (!foe(f, o) || o.invuln > 0 || o.heldBy === f || o.state === 'ledge') continue; const q = whereIs(o); if (Math.hypot(q.x - p.x, q.z - p.z) > M.hit + (o.bodyPad || 0) || Math.abs(q.y - p.y) > 0.95) continue; const id = 'm' + f.slot + '_' + o.slot; if (this.wait.has(id)) continue; this.wait.set(id, g.time + M.cd);
        const c = whereIs(f), dx = q.x - c.x, dz = q.z - c.z, d = Math.hypot(dx, dz) || 1; o.takeHit(M.dmg, { x: dx / d * M.push, y: M.up, z: dz / d * M.push }, f, 'moon', { ko: 0, at: p }); this.touch(f, o, 0.35); g.onCard?.('moon', f, { on: o, at: p });
      }
    }
  }
  _magnet(f, dt) {
    const g = this.g, M = CARD.magnet, c = whereIs(f); if (f.state !== 'normal') return;
    if (!f.arm && !f.holding) for (const W of g.arms.list) { if (W.state !== 'ground' && !(W.state === 'fall' && W.y < c.y + 2.5)) continue; const dx = c.x - W.x, dz = c.z - W.z, d = Math.hypot(dx, dz); if (d > M.r || d < 0.3) continue; const s = Math.min(d, M.v * (1.25 - d / M.r) * dt); W.x += dx / d * s; W.z += dz / d * s; }
    for (const it of g.items.list) { if (it.kind !== 'powerup' || it.dead) continue; const p = it.body.translation(), dx = c.x - p.x, dz = c.z - p.z, d = Math.hypot(dx, dz); if (d > M.r || d < 0.3) continue; const v = it.body.linvel(), s = M.v * (1.2 - d / M.r); it.body.setLinvel({ x: dx / d * s, y: v.y, z: dz / d * s }, true); }
  }
  _wind(f) {
    const g = this.g, W = CARD.wind, c = whereIs(f); f.K.wind--; f.hp = Math.min(1000, f.hp + 1000 * W.heal); if (f.sig) f.sig.cd = 0;
    for (const o of g.fighters) { if (!foe(f, o)) continue; const q = whereIs(o), dx = q.x - c.x, dz = q.z - c.z, d = Math.hypot(dx, dz) || 1; if (d > W.r || Math.abs(q.y - c.y) > 1.3) continue; o.takeHit(20, { x: dx / d * W.push, y: W.up, z: dz / d * W.push }, f, 'wind', { ko: 0 }); }
    g.log?.('second_wind', { who: f.name }); g.onCard?.('wind', f);
  }

  // ------------------------------------------------------------------ what a touch does
  /** a strong touch of his (k = how strong: 1 a finisher, 0.35 a moon): cold, hot and boom go through it */
  touch(f, o, k = 1, at = null) {
    const C = f.C, T = CARD.touch, g = this.g; if (!C || !(C.cold || C.hot || C.boom) || !this.on) return;
    if (C.cold && o.alive && o.hp > 0) { const id = 'c' + f.slot + '_' + o.slot; if (!this.wait.has(id)) { this.wait.set(id, g.time + 2.6); if (k > 0.5) o.freeze?.(T.cold + T.coldMore * (C.cold - 1)); else o.effects.add('chill', { dur: T.chill * C.cold, tags: ['slow', 'cold'], mods: { move: 0.5, noRun: 1 }, src: f, now: g.time }); g.onCard?.('cold', f, { on: o }); } }
    if (C.hot && o.alive && o.hp > 0 && !(o.buffs?.frozen > 0)) { const id = 'h' + f.slot + '_' + o.slot; if (!this.wait.has(id)) { this.wait.set(id, g.time + 3.2); o.effects.add('burn', { dur: T.hot * (k > 0.5 ? 1 : 0.6) * (1 + 0.35 * (C.hot - 1)), tags: ['fire'], mods: { burn: 1 }, src: f, now: g.time }); o.hp = Math.max(1, o.hp - T.hotDmg * C.hot * (k > 0.5 ? 1 : 0.5)); g.onCard?.('hot', f, { on: o }); } }
    if (C.boom) { const id = 'b' + f.slot; if (!this.wait.has(id)) { this.wait.set(id, g.time + (k > 0.5 ? T.cd : 1.5)); const q = at || whereIs(o); this.pop(q, f, { r: T.boomR * (0.7 + 0.3 * k) * (1 + 0.2 * (C.boom - 1)), dmg: T.boomDmg * k * C.boom, push: T.boomPush * (0.4 + 0.6 * k), up: T.boomUp * (0.5 + 0.5 * k) }); } }
  }
  /** a small blast that is not a bomb: his friends and he himself only feel the wind of it */
  pop(c, f, { r, dmg, push, up, ko = 0, cause = 'pop' }) {
    const g = this.g; this.pops++; g.log?.('pop', { who: f.name, r: +r.toFixed(2) }); g.onCard?.('pop', f, { at: { x: c.x, y: c.y, z: c.z }, r });
    for (const o of g.fighters) { if (!foe(f, o)) continue; const q = whereIs(o), dx = q.x - c.x, dz = q.z - c.z, dy = q.y - c.y, d = Math.hypot(dx, dy, dz); if (d > r) continue; const k = 1 - 0.55 * d / r, h = Math.hypot(dx, dz), fx = f.alive ? whereIs(f) : c, ax = q.x - fx.x, az = q.z - fx.z, al = Math.hypot(ax, az) || 1, nx = h > 0.25 ? dx / h : ax / al, nz = h > 0.25 ? dz / h : az / al; o.takeHit(o.C?.proof ? 0 : dmg * k, { x: nx * push * k, y: up * k, z: nz * push * k }, f, cause, { ko: o.C?.proof ? 0 : ko, at: c }); }
    for (const it of g.items?.list || []) { if (it.dead || it.heldBy) continue; const p = it.body.translation(), dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz) || 1; if (d < r) { const M = it.body.mass(); it.body.applyImpulse({ x: dx / d * push * 0.7 * M, y: up * M, z: dz / d * push * 0.7 * M }, true); } }
  }
  _prick(f, a) {
    const S = CARD.spikes, id = 's' + f.slot + '_' + a.slot; if (this.wait.has(id) || !a.alive || a === f) return; this.wait.set(id, this.g.time + 0.35); const c = whereIs(f), q = whereIs(a), dx = q.x - c.x, dz = q.z - c.z, d = Math.hypot(dx, dz) || 1, n = f.C.spikes;
    a.takeHit(S.dmg * n, { x: dx / d * S.push, y: 1.2, z: dz / d * S.push }, f, 'spikes', { ko: 0 }); this.g.onCard?.('prick', f, { on: a });
  }
  /** fighter.takeHit, after the blow has counted: who is thieving, who is made of thorns */
  onHit(o, a, dmg, cause) {
    if (!this.on || !a || a === o || !a.C || !o.C) return;
    if (a.C.thief && dmg > 0 && a.alive && cause !== 'spikes') { a.hp = Math.min(1000, a.hp + dmg * CARD.thief * a.C.thief); this.g.onCard?.('thief', a, { on: o, dmg }); }
    if (o.C.spikes && (cause === 'punch' || cause === 'kick' || cause === 'ram') && !a.colossus) { const c = whereIs(o), q = whereIs(a); if (Math.hypot(q.x - c.x, q.z - c.z) < 2.3) this._prick(o, a); }
  }
  /** a slam landed on these */
  onSlam(f, L) { if (!this.on || !f.C) return; for (const o of L) if (foe(f, o)) this.touch(f, o, 0.8); if (f.C.boom && !L.length) this.touch(f, f, 0.8, whereIs(f)); }
  /** out: LAST LAUGH. Knocked out he goes off where he lies; pushed off the edge, his bomb comes back up to whoever did it */
  onOut(f, by, cause, c) {
    if (!this.on || !f.C?.laugh) return; const g = this.g, L = CARD.laugh; g.onCard?.('laugh', f, { at: c });
    if (cause === 'ko') { this.pop(c, f, { r: L.r, dmg: L.dmg, push: L.push, up: L.up, ko: 0.6, cause: 'laugh' }); return; }
    if (!by || by === f || !by.alive) return; const q = whereIs(by); const b = g.items.spawnBomb(null, 'normal', { pos: [q.x, q.y + 6, q.z], vel: [0, -1, 0] }); b.fuse = 1.15; b.owner = f; b.thrownBy = f; f.bombsOut++;
  }
  /** a bomb of his went off: the babies jump out of it */
  onBomb(bomb, c) {
    const f = bomb.owner; if (!this.on || bomb.baby || !f?.C?.cluster || bomb.T?.mine) return; const g = this.g, B = CARD.cluster, n = B.n + (f.C.cluster - 1), a0 = g.rng.next() * 6.283185;
    for (let i = 0; i < n; i++) { const a = a0 + i * 6.283185 / n, b = g.items.spawnBomb(null, 'normal', { pos: [c.x + Math.sin(a) * 0.4, c.y + 0.5, c.z + Math.cos(a) * 0.4], vel: [Math.sin(a) * B.v, 5.2, Math.cos(a) * B.v] }); b.baby = true; b.owner = f; f.bombsOut++; b.fuse = B.fuse + 0.09 * i; b.T = { ...b.T, rMul: B.r, magMul: B.mag }; b.mesh?.scale?.setScalar(0.62); }
  }
  /** what somebody throws flies farther */
  thrown(f, e, kind) { const n = f.C?.catapult; if (!n || !this.on) return; const g = this.g, k = (CARD.catapult + 0.25 * (n - 1) - 1) * (f.isBot && kind !== 'fighter' ? 0.2 : 1); if (e.kind === 'bomb') e.T = { ...e.T, magMul: (e.T.magMul ?? 1) * CARD.bomb }; g.later(0.075, () => { if (kind === 'fighter' ? !e.alive || e.heldBy : e.dead || e.heldBy) return; const v = kind === 'fighter' && e.ragdoll?.active && !e.ragdoll.pinned ? e.ragdoll.velocity() : e.body.linvel(); if (kind === 'fighter') shove(e, v.x * k, Math.max(0, v.y) * k * 0.4, v.z * k); else e.body.setLinvel({ x: v.x * (1 + k), y: v.y * (1 + k * 0.4), z: v.z * (1 + k) }, true); }); }
}
