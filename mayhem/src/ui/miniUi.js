// MINI GAMES on the screen: the card before a game (what to do, in one line and two buttons), the stars, the three cards
// the last one picks from, and the list of all games with a try at each. minis.js has the games, game.js the match.
import { PLAIN } from '../game/options.js';
import { botAs } from '../game/belt.js';
import { MINIS, MINI_KEYS, STARS } from '../game/minis.js';
import { botLook } from '../game/workshop.js';
import { charDef, partOf } from '../game/mix.js';
import { SIGNATURES } from '../game/signature.js';
import { PLAYER_COLORS } from '../game/game.js';
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const hex = (c) => '#' + (c?.getHex ? c.getHex() : c ?? 0xffffff).toString(16).padStart(6, '0');

export const miniUi = {
  /** everybody's stars, in their seats. won: who has just got one */
  _board(won = []) {
    const g = this.g, m = g.match, need = g.settings.roundsToWin, B = el('div', 'board');
    g.fighters.forEach((f, i) => { if (f.enemy) return; const n = m.wins.get(f) || 0, d = el('div', 'bp' + (won.includes(f) ? ' won' : '')); d.style.setProperty('--pcol', hex(f.color)); d.innerHTML = `<img src="${this.portrait(f.charKey, this.pals?.[i] ?? 0)}"><b></b><span>${Array.from({ length: Math.max(need, n) }, (_, k) => `<i class="${k < n ? 'on' : ''}${won.includes(f) && k === n - 1 ? ' new' : ''}">★</i>`).join('')}</span>`; d.querySelector('b').textContent = f.name; B.append(d); });
    return B;
  },
  /** the card before a game */
  miniCard(M) {
    const g = this.g, m = g.match; this.cardEl?.remove(); const E = (this.cardEl = el('div', 'minicard')); E.style.setProperty('--tc', M.color);
    const chips = Object.entries(M.keys).map(([k, v]) => `<span><kbd>${this.keyFor(k)}</kbd>${v}</span>`).join(''), need = g.settings.roundsToWin, top = [...m.wins].filter(([, n]) => n >= need - 1).map(([f]) => f);
    E.innerHTML = `<div class="mc"><i>${M.icon}</i><div><small></small><b>${M.name}</b><p>${M.line}</p><div class="mk">${chips}</div></div></div>`;
    E.querySelector('small').textContent = g.practice ? 'PRACTICE' : m.round > 1 && need > 1 && top.length ? `MATCH POINT: ${top.map((f) => f.name).join(', ')}` : `GAME ${m.round}`; if (m.round > 1 && top.length && need > 1) E.querySelector('small').className = 'mp';
    if (!g.practice) E.append(this._board()); if (g.fighters.some((f) => !f.isBot)) E.append(el('div', 'mgo', `<kbd>${this.keyFor('punch')}</kbd>START`)); this.layers.hud.append(E); this.bannerT = 0; if (this.bannerEl) this.bannerEl.style.display = 'none'; this.countdown = m.introT - 0.4;
    if (!g.attract) g.minis?.saw(g.settings.mini); this._keysOn();
  },
  /** he has read the card */
  isSet(f) { const E = this.cardEl; if (!E) return; E.querySelectorAll('.bp')[this.g.fighters.indexOf(f)]?.classList.add('set'); this.g.audio.play('ui_click', { vol: 0.7 }); },
  /** what stands on a card in this game: only what decides it */
  miniText(f, R) {
    const k = this.g.settings.mini; if (k === 'pin') return '♥'.repeat(Math.max(0, f.lives)) || '✕'; if (k === 'puck') return ''; if (k === 'hunt') return f === R.rider ? '' : '♥'.repeat(Math.max(0, f.lives)) || '✕'; if (k === 'hill') return String(Math.max(0, R.hold - R.remaining.get(f)));
    if (k === 'race') { const L = [...this.g.fighters].sort((a, b) => R.placeOf(b) - R.placeOf(a)); return ['1st', '2nd', '3rd', '4th'][L.indexOf(f)]; } return R.cardText(f);
  },
  _cardAway() { const E = this.cardEl; if (!E) return; this.cardEl = null; E.classList.add('bye'); setTimeout(() => E.remove(), 220); },
  /** on a phone only the buttons that do something in this game */
  _keysOn() {
    const R = this.g.match?.rules, T = this.layers.touch; let can = null; if (this.g.mini && R && !R.turns) { const f = this.g.fighters.find((x) => !x.isBot) || this.g.fighters[0]; can = R.mask({ mx: 0, mz: 0, punch: true, grab: true, bomb: true, jump: true, taunt: true }, f); }
    this.layers.hud.classList.toggle('fighthud', !!can?.punch && !R.clayRules); T?.querySelectorAll('.tb.act').forEach((b) => b.classList.toggle('off', !!can && !can[b.dataset.k]));
  },
  /** between two games: the stars, and the last one's three cards */
  gamePick(P) {
    this.pickEl?.remove(); this.bannerT = 0; if (this.bannerEl) this.bannerEl.style.display = 'none'; const N = this.g.net, mine = !P.bot && (!N?.on || P.who.slot === N.me);
    const E = (this.pickEl = el('div', 'pick games interactive')); E.style.setProperty('--pcol', hex(P.who.color)); E.append(this._board(this.g.match.result?.winners || (this.g.match.result?.team !== undefined ? this.g.fighters.filter((f) => f.team === this.g.match.result.team) : [this.g.match.winner])));
    const h = el('div', 'ph', `<img src="${this.portrait(P.who.charKey, this.pals?.[P.who.slot] ?? 0)}"><span><b></b> ${P.who.name === 'YOU' ? 'are' : 'is'} last${mine ? ': <u>pick the next game!</u>' : ' and picks the next game'}</span>`); h.querySelector('b').textContent = P.who.name; E.append(h);
    const row = el('div', 'cards'); P.cards.forEach((k, i) => { const T = MINIS[k], c = el('div', 'tw', `<i>${T.icon}</i><b>${T.name}</b><small>${T.line}</small>`); c.style.setProperty('--tc', T.color); c.onclick = () => { if (N?.on) { if (P.who.slot === N.me) N.cmd({ k: 'pick', i }); } else if (!P.bot) P.choose(i); }; row.append(c); });
    E.append(row, el('div', 'pt', '<i></i>')); this.layers.hud.append(E); this.pickState = '';
  },
  _sigOf(key) { return SIGNATURES[partOf(key, 'h')]; },
  _ready(keys) { const g = this.g; return g.assets.whole || keys.flatMap((k) => ['h', 'b', 'a', 'l'].map((p) => partOf(k, p))).every((k) => g.assets.chars[k]); },
  /** who got the star */
  miniEnd(w, m) {
    const R = m.result || {}, M = this.g.mini, need = this.g.settings.roundsToWin, col = (f) => hex(f.color), n = (f) => m.wins.get(f) || 0, book = this.g.minis, mine = this.miniNew; this.miniNew = null;
    const got = R.team !== undefined ? this.g.fighters.filter((f) => f.team === R.team) : R.winners || (w ? [w] : []), one = got.length === 1 ? got[0] : null, names = got.map((f) => f.name).join(' + ');
    const part = mine && this.g.workshop.opened(book.count), sub = mine ? (part ? `your first win here: ${charDef(part).name}'s parts are yours to build with` : `your first win in ${M.name} · ${book.count} of ${book.total} games`) : one ? (R.how === 'hunt' ? 'the beast ate everybody' : need > 1 ? `★ ${n(one)} of ${need}` : '') : 'a star for each of them';
    if (!got.length) this.banner('NOBODY!', '#ffffff', 'no star this time', 2.4); else this.banner(one ? this.winsLine(one.name) : R.how === 'escaped' ? 'THEY GOT AWAY!' : names, one ? col(one) : R.team !== undefined ? col(got[0]) : '#ffc22e', one || R.how !== 'escaped' ? sub : `a star for ${names}`, 2.4);
  },

  // ------------------------------------------------------------------ the match, and all the games
  /** me and whoever wants the belt, and two more. Winner takes it */
  _seats(need = []) {
    const g = this.g, B = g.belt, r = B.rival, me = this._self(), up = (s) => String(s).toUpperCase(), here = g.assets.whole ? undefined : g.assets.here, seen = [me.key, r.key, ...need], P = (o, i) => ({ palette: charDef(o.charKey).palettes[o.pal], color: PLAYER_COLORS[i], ...o });
    let mine = me.name || 'YOU'; if (up(mine) === up(r.name)) mine = 'YOU'; const L = [P({ name: mine, charKey: me.key, pal: me.pal, device: 'all', isBot: false, belt: B.mine ? B.n : undefined }, 0), P({ name: up(r.name).slice(0, 10), charKey: r.key, pal: r.pal, isBot: true, ...botAs(B, this.set.bots), friend: r.friend, belt: B.mine ? undefined : r.n }, 1)];
    for (let i = 2; i < 4; i++) { const t = botLook(Math.random, seen, here); seen.push(t.char); const n = charDef(t.char).name; L.push(P({ name: L.some((p) => p.name === n) ? 'BOT ' + (i + 1) : n, charKey: t.char, pal: t.pal, isBot: true, ...botAs(B, this.set.bots, true) }, i)); } return L;
  },
  /** PLAY: one press on the title */
  startMinis() {
    const g = this.g, need = [this._self().key, g.belt.rival.key]; if (!this._ready(need)) { this.whole(() => this.startMinis()); return; }
    g.practice = false; g.newParty(g.minis.fresh ? 'gems' : null); Object.assign(g.settings, PLAIN, { bots: this.set.bots, roundsToWin: STARS, lives: 1 }); g.startMatch(this._seats(), { title: true }); this.mode = 'match'; this.nav = null; this.show('hud');
  },
  tryGame(k) {
    const g = this.g; if (!g.assets.whole) { this.whole(() => this.tryGame(k)); return; } g.practice = true; g.newParty(); g.party = [k]; Object.assign(g.settings, PLAIN, { bots: this.set.bots, mini: k, mode: MINIS[k].mode, roundsToWin: 1, lives: 1 });
    g.startMatch(this._seats().map((p) => ({ ...p, belt: undefined }))); this.mode = 'match'; this.nav = null; this.show('hud');
  },
  /** every game with its line; a press plays it once */
  gamesScreen() {
    const B = this.g.minis, L = this.layers.album; L.innerHTML = ''; const p = el('div', 'panel gamespanel'), h = el('h2', '', `ALL ${MINI_KEYS.length} GAMES <span class="atot">★ ${B.count}/${B.total}</span>`), grid = el('div', 'ggrid'), cards = [];
    for (const k of MINI_KEYS) { const M = MINIS[k], b = el('button', 'gcard' + (B.has(k) ? ' won' : ''), `<i>${M.icon}</i><span><b>${M.name}</b><small>${M.line}</small></span>`); b.style.setProperty('--tc', M.color); b.onclick = () => { this.g.audio.play('ui_click'); this.tryGame(k); }; b.onmouseenter = () => { if (this.nav) { this.nav.i = cards.indexOf(b); this._focus(); } }; grid.append(b); cards.push(b); }
    const row = el('div', 'row-btns'), back = this.button('◀ BACK', () => this.title(), 'small'); row.append(back); p.append(h, el('div', 'netsub', B.all ? 'You have won every one of them: your fighters come in midnight clay' : 'Press one to try it. Win every game once and your fighters come in midnight clay'), grid, row); L.append(p); this.mode = 'album'; this.show('album', 'title'); this.layers.title.classList.remove('on'); this.setNav([...cards, back], 2);
  },
  /** after a try at one game */
  practiceButtons() { return [this.button('AGAIN', () => { const k = this.g.settings.mini; this.tryGame(k); }), this.button('ALL GAMES', () => { this.g.match = null; this.title(); this.gamesScreen(); }), this.button('TITLE', () => { this.g.match = null; this.title(); })]; },

  // ------------------------------------------------------------------ my fighter
  /** who I am in every match: turn through them, their colours, or build one */
  fighterScreen() {
    const me = this._self(), L = this.layers.title, C = charDef(me.key), g = this.g; L.innerHTML = ''; const p = el('div', 'panel sub mefight'), I = el('img'); I.src = this.portrait(me.key, me.pal);
    const turn = (fn) => () => { this.whole(() => { g.audio.play('ui_hover'); const s = this._mine('all'); Object.assign(s, fn(s)); g.net.keep(s); const i = this.nav?.i || 0; this.fighterScreen(); this.nav.i = i; this._focus(); }); }, mini = (t, label, fn) => { const b = el('button', 'netb', t); b.setAttribute('aria-label', label); b.onclick = fn; return b; };
    const s = this._mine('all'), a = mini('◀', 'previous fighter', turn((x) => this.turnChar(x, -1))), z = mini('▶', 'next fighter', turn((x) => this.turnChar(x, 1))), row = el('div', 'merow'); row.append(a, I, z);
    p.append(el('h2', '', 'MY FIGHTER'), row, el('b', 'mename'), this.kitCard(me.key, 'wide', true)); p.querySelector('.mename').textContent = C.name;
    const col = s.mix ? [] : [this.button('COLOUR', turn((x) => this.turnPal(x, 1)), 'small')], bs = [a, z, ...col, this.button('BUILD YOUR OWN', () => this.whole(() => this.workshop()), 'small'), this.button('◀ DONE', () => this.title(), 'small')], bar = el('div', 'row-btns'); bar.append(...bs.slice(2)); p.append(bar); L.append(p); this.setNav(bs); this.nav.i = 1; this._focus(); this.show('title'); this.mode = 'sub';
  },
};
