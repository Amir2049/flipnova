// The training coach (one line and the buttons for it), the clay album, and the star that was just earned.
import { PLAIN } from '../game/options.js';
import { CHARACTERS } from '../game/assets.js';
import { SIGNATURES } from '../game/signature.js';
import { KB_LAYOUTS, CONTROLS, PAD_NAMES } from '../core/input.js';
const KEYS = Object.keys(CHARACTERS), GOLD = 4, COLS = 7;
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const keyName = (c) => (c === 'Space' ? 'SPACE' : c.replace(/^Key|^Numpad/, '').replace('Slash', '/').replace('Period', '.').replace('Comma', ',').toUpperCase());

export const clubUi = {
  /** the button's name in the hands of this player: a key, a pad button, or the word on the screen */
  keyFor(k) {
    const d = this.g.input.touch.active ? 'touch' : this.lastDev || 'kbA', act = k === 'hold' ? 'punch' : k, pre = k === 'hold' ? 'HOLD ' : '';
    if (d.startsWith('gp')) return pre + (k === 'move' ? 'STICK' : PAD_NAMES[CONTROLS.pad[act]]); if (d === 'touch') return pre + (k === 'move' ? 'LEFT THUMB' : act.toUpperCase());
    const L = KB_LAYOUTS[d] || KB_LAYOUTS.kbA; return pre + (k === 'move' ? (d === 'kbB' ? 'ARROWS' : 'W A S D') : keyName(L[act][d === 'kbB' ? L[act].length - 1 : 0]));
  },
  /** called by training.js whenever something changed; null takes the coach away */
  coach(T) {
    const H = this.layers.hud, on = !!T; H.classList.toggle('class', on); this.layers.touch.classList.toggle('class', on); if (!on) { this.coachEl?.remove(); this.coachEl = null; this._want([]); return; }
    if (T.over) { if (T.told) return; T.told = true; this.coachEl?.remove(); this.coachEl = null; this._want([]); this.banner('YOU ARE READY!', '#7ee07a', '', 2.4); this.g.later(2.4, () => { if (this.g.training === T) this._graduated(); }); return; }
    const C = T.C, l = C.lesson, dev = this.g.input.touch.active ? 't' : this.lastDev, key = [C.i, C.n, C.stuck, C.canSkip, C.praise > 0, dev].join(); if (this.coachEl?.isConnected && key === this.coachEl.dataset.key) return;
    const fresh = this.coachEl?.dataset.i !== String(C.i); this.coachEl?.remove(); const E = (this.coachEl = el('div', 'coach' + (fresh ? ' in' : '') + (C.praise > 0 ? ' ok' : ''))); E.dataset.key = key; E.dataset.i = C.i;
    const top = el('div', 'cl'); top.append(el('span', 'cn', `${C.i + 1}/${C.L.length}`), el('b', '', C.praise > 0 ? 'GOT IT!' : l.text)); if (l.need > 1) top.append(el('span', 'cp', '●'.repeat(C.n) + '○'.repeat(Math.max(0, l.need - C.n)))); E.append(top);
    if (!C.praise) {
      const ks = el('div', 'ck'); l.keys.forEach((k, i) => { if (i) ks.append(el('i', '', l.id === 'edge' ? 'or' : 'then')); ks.append(el('kbd', '', this.keyFor(k))); }); if (l.id === 'sig') ks.append(el('i', '', '→ ' + SIGNATURES[T.me.charKey].name)); E.append(ks);
      if (C.stuck) E.append(el('small', '', l.how)); if (C.canSkip) { const b = this.button('SKIP THIS ONE', () => T.skip(), 'small'); b.onmouseenter = null; E.append(b); }
    }
    H.append(E); this._want(C.praise > 0 ? [] : l.keys);
  },
  /** on a phone the buttons of this lesson shine */
  _want(keys) { const K = new Set(keys.map((k) => (k === 'hold' ? 'punch' : k))); this.layers.touch.querySelectorAll('.tb.act').forEach((b) => b.classList.toggle('want', K.has(b.dataset.k))); this.layers.touch.querySelector('.stick')?.classList.toggle('want', K.has('move')); },
  _graduated() {
    const L = this.layers.pause; L.innerHTML = ''; const p = el('div', 'panel'); p.append(el('h2', '', 'READY FOR A REAL ONE?')); const col = el('div', 'menu'); col.style.cssText = 'position:static;transform:none';
    const bs = [this.button('PLAY ▶', () => this.startMinis()), this.button('PLAY A FRIEND ONLINE', () => { this.g.match = null; this.title(); this.onlineRoom(); }), this.button('TITLE', () => { this.g.match = null; this.title(); })];
    bs[0].style.setProperty('--bg', '#4ad15a'); bs[0].style.setProperty('--fg', '#fff'); col.append(...bs); p.append(col); L.append(p); this.setNav(bs); this.deafUntil = performance.now() + 700; this.show('pause', 'hud'); this.mode = 'graduated';
  },
  startTraining() {
    Object.assign(this.g.settings, PLAIN);
    const g = this.g, C = CHARACTERS.titan, S = CHARACTERS.calabaza; g.settings.party = false; this.nav = null;
    g.startMatch([{ name: 'YOU', charKey: 'titan', palette: C.palettes[0], pal: 0, color: 0xff4a3d, device: 'all', isBot: false }, { name: 'SCARECROW', charKey: 'calabaza', palette: S.palettes[0], pal: 0, color: 0xffc22e, isBot: true }], { training: true });
    this.mode = 'match'; this.show('hud');
  },

  // ------------------------------------------------------------------ the album
  album() {
    const A = this.g.album, L = this.layers.album; L.innerHTML = ''; const p = el('div', 'panel albumpanel'), h = el('h2', '', 'CLAY ALBUM '); h.append(el('span', 'atot', `★ ${A.total}/${KEYS.length * 3}`));
    const grid = el('div', 'agrid'), info = el('div', 'ainfo'), cards = [], show = (i) => { this._albumInfo(info, KEYS[i]); };
    KEYS.forEach((c, i) => {
      const n = A.stars(c), b = el('button', 'acard' + (n === 3 ? ' gold' : '')); b.append(el('img'), el('b', '', CHARACTERS[c].name)); const st = el('span', 'ast'); for (let k = 0; k < 3; k++) st.append(el('i', A.has(c, k) ? 'on' : '', '★')); b.append(st); b.setAttribute('aria-label', `${CHARACTERS[c].name}, ${n} of 3 stars`);
      const pick = () => { if (this.nav) { this.nav.i = i; this._focus(); } }; b.onfocusnav = () => show(i); b.onmouseenter = pick; b.onclick = () => { this.g.audio.play('ui_click'); pick(); }; grid.append(b); cards.push(b);
    });
    const row = el('div', 'row-btns'), back = this.button('◀ BACK', () => this.title(), 'small'); row.append(back); p.append(h, grid, info, row); L.append(p); this.mode = 'album'; this.show('album', 'title'); this.layers.title.classList.remove('on'); this.setNav([...cards, back], COLS);
    let i = 0; const next = () => { if (this.mode !== 'album' || i >= KEYS.length || !cards[i].isConnected) return; const c = KEYS[i]; cards[i++].firstChild.src = this.portrait(c, A.gold(c) ? GOLD : 0); requestAnimationFrame(next); }; next();       // one portrait a frame: the page opens at once
  },
  _albumInfo(box, c) {
    if (box.dataset.c === c) return; box.dataset.c = c; box.innerHTML = ''; const A = this.g.album, got = A.gold(c), im = el('div', 'aprize' + (got ? ' got' : '')), I = el('img'); I.src = this.portrait(c, GOLD); im.append(I, el('small', '', got ? 'GOLD!' : 'GOLD ' + CHARACTERS[c].name)); box.append(im);
    const G = el('div', 'agoals'); for (let k = 0; k < 3; k++) { const q = A.progress(c, k), r = el('div', 'agoal' + (q.done ? ' done' : '')); r.append(el('i', '', '★'), el('span', '', q.line)); const bar = el('div', 'abar'), f = el('u'); f.style.width = 100 * q.v / q.need + '%'; bar.append(f, el('em', '', `${q.v.toLocaleString('en')} / ${q.need.toLocaleString('en')}`)); r.append(bar); G.append(r); } box.append(G);
  },
  /** a star was earned: told at the end of the round, one at a time, over nothing that needs reading */
  _news(dt) {
    if (this.newsT > 0) { if ((this.newsT -= dt) <= 0) { this.newsEl?.remove(); this.newsEl = null; } return; } const A = this.g.album, s = this.g.match?.state; if (!A.news.length || this.g.replay?.playing || !(s === 'roundEnd' || s === 'results' || (s === 'intro' && !this.g.match.pick)) || this.g.attract) return;
    const x = A.news.shift(), g = A.progress(x.c, x.i), E = (this.newsEl = el('div', 'starnews' + (x.gold ? ' gold' : '') + (s === 'results' ? ' top' : ''))), I = el('img'), t = el('div'); I.src = this.portrait(x.c, x.gold ? GOLD : 0); const st = el('span', 'ast'); for (let k = 0; k < 3; k++) st.append(el('i', A.has(x.c, k) ? 'on' + (k === x.i ? ' new' : '') : '', '★'));
    t.append(el('b', '', x.gold ? `GOLD ${CHARACTERS[x.c].name} IS YOURS!` : `${CHARACTERS[x.c].name}: NEW STAR`), el('small', '', x.gold ? 'pick it like any other colour' : g.line)); E.append(I, t, st); this.root.append(E); this.newsT = x.gold ? 4.2 : 2.6;
    if (x.gold) this.g.audio.play('match_win', { vol: 0.9 }); else this.g.audio.play('powerup_pickup', { vol: 0.9, pitch: 1.3 });
  },
};
