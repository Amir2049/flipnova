// THE BELT, the screens (belt.js has the rules): the title says who has it and one big button does something about it; the card
// before a title fight; what happened to the belt afterwards; the link a friend gets. Everything else the game has is one
// step behind, under PLAY WITH FRIENDS and MORE.
import * as THREE from 'three';
import { smallLight } from '../render/lite.js';
import { TITLE, TOUR, strapOf, nextStrap } from '../game/belt.js';
import { STAGES } from '../game/stages.js';
import { makeBelt } from '../game/beltMesh.js';
import { charDef, partOf } from '../game/mix.js';
import { SIGNATURES } from '../game/signature.js';
import { botLook } from '../game/workshop.js';
import { PLAYER_COLORS } from '../game/game.js';
import { BOSSES } from '../game/road.js';
import { WISH } from '../game/wishes.js';
import { BEAST_OF } from '../game/tricks.js';
const wishAt = (stage) => WISH[BEAST_OF[stage]], low = (s) => s[0] + s.slice(1).toLowerCase();
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
/** after a lost fight: one thing to try */
const TIPS = ['Look at the cloud beside his head: that is what he wants.', 'Hanging on the edge? {jump} at once. He sees you, and he snaps.', 'Eaten? Point at whoever is ahead: you land on them like a cannonball.', 'The less clay somebody has, the further they fly. Hit first, throw after.', 'Fight with your back to the middle. The edge is his table.', 'He is starving at the end: everything counts double.', 'Ring glowing? Hold {punch} and let go: your big move.', 'Cracked floor? Slam it while somebody stands there: he waits below.'];
const times = (n, s) => `${n} ${s}${n === 1 ? '' : 'S'}`, up = (s) => String(s).toUpperCase();

export const beltUi = {
  /** the fighter this device plays: { key, pal, name } */
  _self() { const s = this._mine('all'); return { key: this.slotKey(s), pal: s.pal, name: this.g.net._slot().name }; },
  /** a picture of the belt itself, with its strap and its studs */
  beltPic(n) {
    const key = 'belt:' + Math.min(TITLE.plates, n) + ':' + strapOf(n).name; if (this.portraits.has(key)) return this.portraits.get(key); const scene = new THREE.Scene(), B = makeBelt(n, 0.34, 0.26, 0.15);
    smallLight(scene, this.g.stage, 0.5); const a = new THREE.DirectionalLight(0xfff0d8, 3); a.position.set(-1.5, 2.5, 3); scene.add(a, new THREE.HemisphereLight(0xdfeaff, 0xb08a60, 1.1), B); B.rotation.x = 0.12;
    const cam = new THREE.PerspectiveCamera(22, 1.8, 0.1, 10); cam.position.set(0, 0.26, 1.3); cam.lookAt(0, -0.012, 0.05); const url = this._snap(scene, cam, 432, 240); B.traverse((o) => { if (o.isMesh) o.geometry.dispose(); }); this.portraits.set(key, url); return url;
  },
  /** what the title says about the belt: [button, line] */
  _beltWords() {
    const B = this.g.belt, r = B.rival, name = up(r.name);
    if (B.d.dare) return ['TITLE FIGHT!', `${name} sent you a challenge`]; if (B.mine) return ['DEFEND THE BELT', `${B.n ? `It is yours, defended ${B.n}×` : 'It is yours'}. ${name} is coming for it.`];
    return B.d.got ? ['TAKE IT BACK', `${name} has your belt`] : ['FIGHT FOR THE BELT', `${name} has it. One won fight and it is yours.`];
  },
  /** the world tour: one stamp for every stage you have won on. now: where the next fight is */
  _tour(now, fresh) { const T = el('div', 'tour'), d = this.g.belt.d; for (const s of TOUR) { const i = el('i', d.tour.includes(s) ? 'on' : ''); i.style.setProperty('--c', STAGES[s].color); if (s === now) i.classList.add('now'); if (s === fresh) i.classList.add('new'); i.title = STAGES[s].name; T.append(i); } return T; },
  _titleMenu() {
    const g = this.g, B = g.belt, [big, line] = this._beltWords(), W = el('div', 'menu beltmenu'), pic = el('img', 'beltpic'); pic.src = this.beltPic(B.mine ? B.n : B.rival.n); pic.alt = '';
    const go = this.button(big, () => (B.fresh && !B.d.dare ? this.startTitle() : this.beltCard())), fr = this.button('PLAY WITH FRIENDS', () => this.friends()), more = this.button('MORE', () => this.more()); go.classList.add('hero');
    const row = el('div', 'brow'); row.append(fr, more); W.append(pic, el('div', 'beltline', line), go, row); return [W, [go, fr, more], B.d.best > 1 ? `Your record: ${times(B.d.best, 'defence').toLowerCase()} in a row` : 'Six beasts, six wishes: give them what they want'];
  },
  _sub(title, mode, bs, note) {
    const L = this.layers.title; L.innerHTML = ''; const p = el('div', 'panel sub'), G = el('div', 'subgrid'); p.append(el('h2', '', title)); for (const b of bs) G.append(b); if (note) p.append(el('div', 'netsub', note)); p.append(G); L.append(p); this.setNav(bs, bs.length > 5 ? 2 : 0); this.show('title'); this.mode = mode;
  },
  friends() {
    const B = this.g.belt, send = this.button('SEND MY BELT AS A CHALLENGE', () => this.sendBelt(send));
    this._sub('PLAY WITH FRIENDS', 'sub', [this.button('ONLINE, UP TO 4', () => this.onlineRoom()), this.button('ON THIS SCREEN', () => this.whole(() => this.lobby())), ...(B.mine ? [send] : []), this.button('◀ BACK', () => this.title(), 'small')], B.mine ? 'The challenge is a link: your friend fights your fighter for the belt, any time they like' : 'Win the belt first, and you can send it to a friend as a challenge');
  },
  more() {
    const g = this.g, A = g.album, b = (t, fn) => this.button(t, fn), W = (fn) => () => this.whole(fn);
    this._sub('MORE', 'sub', [b(g.road.beaten ? `GIANT ROAD ${g.road.beaten}/${BOSSES.length}` : 'GIANT ROAD', W(() => this.roadScreen())), b('CLAY WORKSHOP', W(() => this.workshop())), b('ALL GAMES', W(() => this.lobby())), b(A.total ? `CLAY ALBUM ★ ${A.total}` : 'CLAY ALBUM', W(() => this.album())), b('TRAINING', W(() => this.startTraining())), b('HOW TO PLAY', () => this.help()), b('SETTINGS', () => this.settingsPanel('title')), b('◀ BACK', () => this.title())]);
  },
  /** some rooms of the game need every fighter and map: they are on their way since the title came up */
  whole(fn) {
    const A = this.g.assets; if (A.whole) { fn(); return; } const at = this.mode; this.netNote('ONE MOMENT, MORE CLAY IS COMING…', 60);
    A.all().then(() => { this.netNote('', 0); if (this.mode === at) fn(); }, () => this.netNote('The clay did not arrive. Check the internet and try again.', 5));
  },
  /** before the fight: you, the belt, and who stands in the way */
  beltCard() {
    const g = this.g, B = g.belt, r = B.rival, me = this._self(), L = this.layers.title, C = charDef(me.key), R = charDef(r.key), dare = !!B.d.dare; L.innerHTML = '';
    const p = el('div', 'panel vs'), side = (k, pal, name, sub, cls) => { const d = el('div', 'vsside ' + cls), I = el('img'); I.src = this.portrait(k, pal); d.append(I, el('b', '', name), el('small', '', sub)); return d; };
    p.append(el('h2', '', dare ? `${up(r.name)} SENT YOU A CHALLENGE` : B.mine ? `DEFENCE ${B.n + 1}` : 'TITLE FIGHT')); const row = el('div', 'vsrow'), a = side(me.key, me.pal, C.name, SIGNATURES[partOf(me.key, 'h')].name, 'me'), mid = el('div', 'vsmid'), pic = el('img', 'beltpic'); pic.src = this.beltPic(B.mine ? B.n : r.n); mid.append(pic, el('i', '', 'VS'));
    const pick = el('div', 'netpick'), turn = (by) => () => { this.g.audio.play('ui_hover'); const s = this._mine('all'); Object.assign(s, this.turnChar(s, by)); g.net.keep(s); this.beltCard(); this.nav.i = by < 0 ? 1 : 2; this._focus(); }, mini = (t, label, fn) => { const b = el('button', 'netb', t); b.setAttribute('aria-label', label); b.onclick = fn; pick.append(b); return b; };
    const ps = [mini('◀', 'previous fighter', () => this.whole(turn(-1))), mini('▶', 'next fighter', () => this.whole(turn(1))), mini('🛠', 'build a fighter', () => this.whole(() => { this.g.audio.play('ui_click'); this.workshop('belt'); }))]; a.append(pick);
    row.append(a, mid, side(r.key, r.pal, up(r.name), r.friend ? `${R.name}, played by the game` : SIGNATURES[partOf(r.key, 'h')].name, 'him')); p.append(row);
    const S = STAGES[B.stage], at = el('div', 'stageline'); at.style.setProperty('--c', S.color); at.append(el('b', '', S.name), el('span', '', S.rule), this._tour(B.stage)); p.append(at);
    const prize = B.prize, st = B.mine ? nextStrap(B.n) : null; p.append(el('div', 'stake', `${low(wishAt(B.stage).say)} First to ${wishAt(B.stage).win}, and ${B.mine ? 'it stays yours' : 'the belt is yours'}.`)); if (prize || st) p.append(el('div', 'prize', [prize ? `Win: ${charDef(prize).name}'s parts for your workshop` : '', st ? `${times(st.n - B.n, 'more defence').toLowerCase()}: the ${st.name.toLowerCase()} strap` : ''].filter(Boolean).join('  ·  ')));
    const go = this.button('FIGHT! ▶', () => this.startTitle()), no = this.button(dare ? 'NOT NOW' : '◀ BACK', () => { if (dare) B.refuse(); this.title(); }, 'small'); go.style.setProperty('--bg', '#4ad15a'); go.style.setProperty('--fg', '#fff'); const bar = el('div', 'row-btns'); bar.append(no, go); p.append(bar); L.append(p); this.setNav([go, ...ps, no]); this.show('title'); this.mode = 'sub';
  },
  /** three in the ring, one round, and the belt on whoever has it */
  startTitle() {
    const g = this.g, B = g.belt, r = B.rival, me = this._self(), need = [me.key, r.key].flatMap((k) => ['h', 'b', 'a', 'l'].map((p) => partOf(k, p)));
    if (!g.assets.whole && need.some((k) => !g.assets.chars[k])) { this.whole(() => this.startTitle()); return; }
    const t = botLook(Math.random, [me.key, r.key], g.assets.whole ? undefined : g.assets.here), P = (o, i) => ({ palette: charDef(o.charKey).palettes[o.pal], color: PLAYER_COLORS[i], ...o }), T = charDef(t.char); let mine = me.name || 'YOU'; if (up(mine) === up(r.name)) mine = 'YOU';
    Object.assign(g.settings, { party: false, mode: 'wishes', roundsToWin: TITLE.rounds });
    g.startMatch([P({ name: mine, charKey: me.key, pal: me.pal, device: 'all', isBot: false, belt: B.mine ? B.n : undefined }, 0), P({ name: r.name, charKey: r.key, pal: r.pal, isBot: true, easy: B.easy, skill: B.level, friend: r.friend, belt: B.mine ? undefined : r.n }, 1), P({ name: T.name === r.name ? 'BOT' : T.name, charKey: t.char, pal: t.pal, isBot: true, easy: B.easy, skill: B.third }, 2)], { title: true });
    this.mode = 'match'; this.nav = null; this.show('hud');
  },
  /** what the last blow meant, as the banner of the round's end */
  beltBanner(w) {
    const N = this.g.match.beltNews; if (!N) return false; const c = '#' + w.color.toString(16).padStart(6, '0');
    this.banner(...(N.kind === 'won' ? ['THE BELT IS YOURS!', '#ffc22e', N.rival.friend ? `${up(N.rival.name)} will want it back` : 'now everybody wants it'] : N.kind === 'kept' ? ['BELT DEFENDED!', '#ffc22e', times(N.n, 'defence')] : N.kind === 'lost' ? [`${up(N.by.name)} TAKES YOUR BELT`, c, 'get it back!'] : [`${up(N.by.name)} WEARS THE BELT`, c, 'one more try?']), 3.2); return true;
  },
  /** after the fight: the belt, who you beat, what you won, who comes next */
  beltResults(p, N) {
    const B = this.g.belt, good = N.kind === 'won' || N.kind === 'kept', next = B.rival, H = { won: 'THE BELT IS YOURS!', kept: `DEFENDED ${B.n}×`, lost: `${up(N.by?.name)} HAS YOUR BELT`, missed: `${up(N.by?.name)} HAS THE BELT` }[N.kind];
    p.classList.add('beltres', good ? 'good' : 'bad'); const h = el('h2', '', H), pic = el('img', 'beltpic'); pic.src = this.beltPic(good ? B.n : N.by?.n ?? 0); p.append(h, pic);
    if (good) { const F = el('div', 'faces'); for (const f of B.d.faces.slice(-7)) { const I = el('img'); I.src = this.portrait(f.key, f.pal); I.title = f.name; F.append(I); } p.append(F); } else if (N.kind === 'lost') p.append(el('div', 'stake', N.was ? `You held it for ${times(N.was, 'defence').toLowerCase()}. Your record: ${B.d.best}` : 'It was yours for one fight.'));
    if (!good) p.append(el('div', 'tryit', TIPS[(B.d.fights - 1) % TIPS.length].replaceAll('{grab}', this.keyFor('grab')).replaceAll('{punch}', this.keyFor('punch')).replaceAll('{jump}', this.keyFor('jump'))));
    if (good) p.append(this._tour(null, N.stamp)); const news = el('div', 'wons'); p.append(news); for (const t of [N.world && 'WORLD CHAMPION! YOU WON ON ALL SIX', N.stamp && !N.world && `${STAGES[N.stamp].name}: CONQUERED (${B.d.tour.length} OF ${TOUR.length})`, N.record && `NEW RECORD: ${B.n} IN A ROW`, N.strap && `THE ${N.strap} STRAP!`, N.part && `${charDef(N.part).name}'S PARTS ARE YOURS`]) if (t) news.append(el('div', 'won', t));
    const row = el('div', 'nextup'), I = el('img'); I.src = this.portrait(next.key, next.pal); const t = el('div'); t.append(el('small', '', B.mine ? 'NEXT CHALLENGER' : 'WEARS IT NOW'), el('b', '', up(next.name)), el('small', 'where', `at ${STAGES[B.stage].name}`)); t.lastChild.style.setProperty('--c', STAGES[B.stage].color); row.append(I, t); p.append(row);
    const send = B.mine ? [this.button('SEND IT TO A FRIEND', () => this.sendBelt(send[0]))] : []; return [this.button(B.mine ? 'DEFEND IT ▶' : B.d.got ? 'TAKE IT BACK ▶' : 'TRY AGAIN ▶', () => this.startTitle()), ...send, this.button('TITLE', () => { this.g.match = null; this.title(); })];
  },
  sendBelt(b) { const m = this._self(), B = this.g.belt; this._send(b, this._link('belt', B.code(m.name, m.key, m.pal)), 'I have the belt. Come and take it!', 'SEND IT TO A FRIEND'); },
  /** in a room or on one couch: who wears it now */
  beltLine() { const b = this.g.match?.belt, f = b && this.g.fighters.find((x) => x.slot === b.seat && !x.enemy); return f && !f.isBot ? `${f.name} WEARS THE BELT${b.n ? ` · ${times(b.n, 'DEFENCE')}` : ''}` : ''; },
};
