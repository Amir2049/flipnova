// The Clay Workshop on the screen: the fighter turns on the left (turntable.js), the clay is on the right. One tap, one
// new part. Everything is kept as you go; there is no save button to forget.
import { CHARACTERS } from '../game/assets.js';
import { mixOf, mixKey, mixName, charDef, partOf, PARTS, PART_NAME } from '../game/mix.js';
import { SIGNATURES } from '../game/signature.js';
import { Turntable } from '../render/turntable.js';
import { SLOTS } from '../game/workshop.js';
const KEYS = Object.keys(CHARACTERS), el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const DOES = { h: 'the big move, the face, the taunt', b: 'how heavy he is', a: 'how hard he hits, how he finishes', l: 'how fast he runs, how he jumps' };
const STATS = [['SPEED', 'speed', 0.86, 1.14], ['PUNCH', 'power', 0.82, 1.28], ['WEIGHT', 'mass', 0.78, 1.28]];

export const workshopUi = {
  // ------------------------------------------------------------------ whom a card stands for: one of the thirteen, or one of your own
  slotKey(s) { return mixOf(s.mix) ? s.mix : KEYS[s.char]; },
  /** the next fighter: the thirteen, then yours */
  turnChar(s, by) {
    const mine = this.g.workshop.mine, n = KEYS.length + mine.length, at = mixOf(s.mix) ? KEYS.length + Math.max(0, mine.indexOf(s.mix)) : s.char, i = (at + by + n) % n;
    if (i >= KEYS.length) { const mix = mine[i - KEYS.length]; return { char: KEYS.indexOf(partOf(mix, 'h')), mix, pal: 0 }; } return { char: i, mix: '', pal: this.g.album.turn(KEYS[i], s.pal || 0) };
  },
  /** the same card in another colour; one of your own has the colours you gave him */
  turnPal(s, by) { return { char: s.char, mix: s.mix || '', pal: mixOf(s.mix) ? 0 : this.g.album.turn(KEYS[s.char], s.pal, by) }; },

  // ------------------------------------------------------------------ the screen
  /** from: where BACK goes, 'title' | 'lobby' | 'online' */
  workshop(from = 'title') {
    const g = this.g, L = this.layers.album; this.wsFrom = from; g.bench ||= new Turntable(g); this.ws = { part: 'h', M: g.workshop.take(g.workshop.d.at), roll: null }; L.innerHTML = '';
    const W = el('div', 'ws'), left = el('div', 'wleft'), spin = el('div', 'wspin'), right = el('div', 'panel wright'); this.wsEl = { W, left, right }; W.append(spin, left, right); L.append(W); L.classList.add('open');
    let x0 = null, last = 0; spin.onpointerdown = (e) => { x0 = e.clientX; g.bench.held = true; g.bench.spin = 0; spin.setPointerCapture?.(e.pointerId); }; spin.onpointermove = (e) => { if (x0 === null) return; const d = (e.clientX - x0) / 120; x0 = e.clientX; last = d * 60; g.bench.yaw += d; }; spin.onpointerup = spin.onpointercancel = () => { if (x0 === null) return; x0 = null; g.bench.held = false; g.bench.spin = Math.max(-14, Math.min(14, last)); };
    this.mode = 'workshop'; this.show('album'); g.bench.put(mixKey(this.ws.M), 'h'); this._wsDraw(); this._wsPics();
  },
  _wsClose() { const g = this.g; for (const k of this.portraits.keys()) if (k.startsWith('mix:') && !g.workshop.mine.some((m) => k.startsWith(m))) this.portraits.delete(k); g.bench?.dispose(); g.bench = null; this.ws = null; this.mode = 'leaving'; this.layers.album.classList.remove('open'); this.layers.album.innerHTML = ''; },
  _wsBack() { this._wsClose(); this.g.audio.play('ui_back'); if (this.wsFrom === 'lobby') this.lobby(); else if (this.wsFrom === 'online') this.onlineRoom(); else if (this.wsFrom === 'belt') this.beltCard(); else if (this.wsFrom === 'title') this.fighterScreen(); else this.title(); },
  /** he goes into the ring: his card in the lobby, or in the room */
  _wsPlay() {
    const g = this.g, mix = g.workshop.d.keys[g.workshop.d.at], s = { char: KEYS.indexOf(partOf(mix, 'h')), mix, pal: 0 }; if (this.wsFrom === 'online') { g.net.setSlot({ ...s, ready: false }); this._wsBack(); return; } if (this.wsFrom === 'belt' || this.wsFrom === 'title') { g.net.keep(s); this._wsBack(); return; }
    const i = Math.max(0, this.slots.findIndex(Boolean)); if (this.slots[i]) Object.assign(this.slots[i], s, { ready: false }); else { try { localStorage.setItem('mayhem.online', JSON.stringify({ ...g.net._slot(), ...s, ready: false })); } catch { /* private mode */ } g.net.slots[g.net.me] = { ...g.net._slot(), ...s }; }
    this.wsFrom = 'lobby'; this._wsBack(); if (!this.slots.some(Boolean)) { this.slots[0] = { ...this._mine(g.input.touch.active ? 'touch' : 'kbA'), ...s }; this.renderLobby(); }
  },
  _wsSet(N, part, quiet) { const g = this.g; this.ws.M = N; g.workshop.put(N); g.bench.put(mixKey(N), part, quiet); },
  /** one tap on a face or a colour */
  _wsPick(o) {
    const g = this.g, S = this.ws, N = g.workshop.change(S.M, S.part, o); if (S.roll) return;
    if (!N) { g.audio.play('ui_back'); const n = g.workshop.need(o.char); S.note = `Win ${n} different mini ${n === 1 ? 'game' : 'games'} to use his parts (you have ${g.minis.count}), or take the belt from ${CHARACTERS[o.char].name}`; this._wsDraw(); return; }
    S.note = null; g.audio.play('pop', { vol: 0.9, pitch: o.char ? 0.9 + 0.12 * PARTS.indexOf(S.part) : 1.5 }); if (o.char) g.audio.play('splat', { vol: 0.35, pitch: 1.3 }); this._wsSet(N, o.char ? S.part : null, !o.char); this._wsDraw();
  },
  _wsRoll() { if (this.ws.roll) return; this.ws.note = null; this.ws.roll = { t: 0, n: 0 }; this.g.bench.whirl(13); },
  _wsUpdate(dt) {
    const S = this.ws, r = S?.roll; if (!r) return; r.t += dt; if (r.t < 0.07 + 0.018 * r.n) return; r.t = 0; r.n++; const g = this.g, last = r.n >= 9, M = g.workshop.random(); g.audio.play(last ? 'powerup_pickup' : 'countdown_tick', { vol: last ? 0.9 : 0.5, pitch: last ? 1.1 : 1 + 0.07 * r.n }); if (last) { S.roll = null; g.audio.play('pop', { vol: 1, pitch: 0.7 }); }
    this._wsSet(M, last ? 'h' : null); if (last) this._wsDraw(); else this._wsName();
  },
  _wsName() { const n = this.wsEl.left.querySelector('.wname'); if (n) n.textContent = mixName(this.ws.M); },
  _wsDraw() {
    const g = this.g, A = g.assets, S = this.ws, M = S.M, key = mixKey(M), D = charDef(key), was = this.nav?.id, { left, right } = this.wsEl, B = g.workshop; left.innerHTML = right.innerHTML = ''; const rows = [];
    // left: who he is
    const sig = SIGNATURES[M.h], q = el('div', 'wsig'); q.append(el('b', '', sig.name), el('small', '', sig.tip)); const st = el('div', 'wstats'); for (const [n, k, a, b] of STATS) { const r = el('div', 'wstat'), bar = el('i'), f = el('u'); f.style.width = Math.round(12 + 88 * Math.max(0, Math.min(1, (D[k] - a) / (b - a)))) + '%'; bar.append(f); r.append(el('span', '', n), bar); st.append(r); }
    left.append(el('div', 'wname', mixName(M)), q, st);
    // right: which part, whose, which colour
    const tabs = el('div', 'wtabs'), tb = PARTS.map((p) => { const b = el('button', 'wtab' + (p === S.part ? ' on' : '')); b.append(el('b', '', PART_NAME[p]), el('small', '', CHARACTERS[M[p]].name)); b.dataset.id = 'tab' + p; b.onclick = () => { g.audio.resume(); g.audio.play('ui_hover'); S.part = p; S.note = null; this._wsDraw(); }; tabs.append(b); return b; });
    const why = el('div', 'wwhy' + (S.note ? ' note' : ''), S.note || DOES[S.part]), grid = el('div', 'wgrid'), faces = KEYS.map((c) => { const open = B.open(c), b = el('button', 'wface' + (M[S.part] === c ? ' on' : '') + (open ? '' : ' shut')), I = el('img'); if (this.portraits.has(c + ':0')) I.src = this.portrait(c, 0); I.alt = ''; b.append(I, el('small', '', open ? CHARACTERS[c].name : '🔒')); b.setAttribute('aria-label', CHARACTERS[c].name + (open ? '' : ', locked')); b.dataset.id = 'face' + c; b.onclick = () => { g.audio.resume(); this._wsPick({ char: c }); }; grid.append(b); return b; });
    const i = PARTS.indexOf(S.part), cols = el('div', 'wcols'), L = A.swatches(M[S.part], S.part, g.album.palsOf(M[S.part])), cb = L.length > 1 ? L.map(({ pal, css }) => { const b = el('button', 'wcol' + (L.find((x) => x.same.includes(M.p[i]))?.pal === pal ? ' on' : '')); b.style.setProperty('--c', css); b.dataset.id = 'col' + pal; b.setAttribute('aria-label', pal === 4 ? 'gold' : pal === 5 ? 'midnight' : 'colour ' + (pal + 1)); if (pal > 3) b.append(el('i', '', pal === 4 ? '★' : '☾')); b.onclick = () => this._wsPick({ pal }); cols.append(b); return b; }) : (cols.append(el('small', '', 'comes in one colour')), []);
    // your three, and what to do with this one
    const foot = el('div', 'wfoot'), mine = el('div', 'wmine'), mb = Array.from({ length: SLOTS }, (_, k) => { const K = B.d.keys[k], b = el('button', 'wslot' + (k === B.d.at ? ' on' : '')); if (K) { const I = el('img'); I.src = this.portrait(K, 0); I.alt = ''; b.append(I); } else b.append(el('b', '', '+')); b.dataset.id = 'mine' + k; b.setAttribute('aria-label', K ? `your fighter ${k + 1}, ${charDef(K).name}` : 'build another one'); b.onclick = () => { if (S.roll) return; g.audio.play('ui_click'); S.M = B.take(k); S.note = null; g.bench.put(mixKey(S.M), 'h'); g.bench.whirl(8); this._wsDraw(); }; mine.append(b); return b; });
    const roll = this.button('SURPRISE!', () => this._wsRoll(), 'small'), play = this.button('PLAY HIM ▶', () => this._wsPlay(), 'small'), back = this.button('◀ BACK', () => this._wsBack(), 'small'); play.style.setProperty('--bg', '#4ad15a'); play.style.setProperty('--fg', '#fff'); roll.dataset.id = 'roll'; play.dataset.id = 'play'; back.dataset.id = 'back'; foot.append(mine, roll, play, back);
    right.append(tabs, why, grid, cols, foot); rows.push(tb, faces.slice(0, 7), faces.slice(7), ...(cb.length ? [cb] : []), [...mb, roll, play, back]);
    const all = rows.flat(); this.nav = { buttons: all, i: 0, rows, get id() { return this.buttons[this.i]?.dataset.id; } }; for (const b of all) if (!b.onmouseenter) b.onmouseenter = () => { this.nav.i = all.indexOf(b); this._focus(); }; const k = all.findIndex((b) => b.dataset.id === was); this.nav.i = k >= 0 ? k : 0; this._focus();
  },
  /** the thirteen faces, one a frame, so the screen is there at once */
  _wsPics() { let i = 0; const next = () => { if (this.mode !== 'workshop' || i >= KEYS.length) return; const c = KEYS[i++], src = this.portrait(c, 0), I = this.wsEl.right.querySelector(`[data-id="face${c}"] img`); if (I) I.src = src; requestAnimationFrame(next); }; next(); },
};
