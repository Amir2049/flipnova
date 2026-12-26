// PLAY ONLINE, the screens: open a room or type a code, the room with up to four fighters, the small menu during a match.
import { CHARACTERS } from '../game/assets.js';
import { PLAYER_COLORS } from '../game/game.js';
import { MODES, MODE_KEYS, sides } from '../game/modeCatalog.js';
import { TEAM_NAMES } from '../game/modes.js';
import { SIGNATURES } from '../game/signature.js';
import { charDef, partOf } from '../game/mix.js';
import { BOSSES } from '../game/road.js';
import { cleanCode, cleanName } from '../net/online.js';
import { turn } from '../game/options.js';
const KEYS = Object.keys(CHARACTERS), hex = (c) => '#' + c.toString(16).padStart(6, '0');
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

export const onlineUi = {
  /** draws whatever the connection is doing now */
  /** a friend's fighter, or an empty frame until his clay has arrived (loading in two steps) */
  _face1(img, ck, pal) {
    const A = this.g.assets; if (A.whole || ['h', 'b', 'a', 'l'].every((p) => A.chars[partOf(ck, p)])) { img.src = this.portrait(ck, pal); return; }
    img.style.visibility = 'hidden'; if (this._faceWait) return; this._faceWait = A.all().then(() => { this._faceWait = null; if (this.mode === 'online') this.onlineRoom(); }, () => { this._faceWait = null; });
  },
  onlineRoom() {
    const N = this.g.net, L = this.layers.lobby, S = N.state; if (this.mode === 'workshop' && S === 'room') return; if (this.mode === 'workshop') this._wsClose(); if (this._rulesOn && this.mode === 'rules') { if (S === 'room' && this._rules?.net) { if (N.guest) this.rulesScreen(this._rules); return; } this._rulesOn = false; } this.mode = 'online'; const was = this._drew === S && this.nav ? this.nav.i : -1; L.innerHTML = ''; let bs = [], mineBs = []; if (this._drew !== S) { this._drew = S; this.deafUntil = performance.now() + 900; if (S === 'room' || S === 'queue') this.hushUntil = performance.now() + 900; }      // a punch still being thrown must not press anything here
    const typing = document.activeElement?.classList?.contains('netin') ? document.activeElement.dataset.k : null;
    if (S === 'off') {
      const p = el('div', 'panel netpanel'); p.append(el('h2', '', 'PLAY ONLINE')); if (N.error) p.append(el('div', 'neterr', N.error));
      p.append(this._name(), this.button('OPEN A ROOM', () => N.host())); const row = el('div', 'joinrow'), I = el('input', 'netin code'); I.placeholder = 'CODE'; I.maxLength = 5; I.dataset.k = 'code'; I.autocapitalize = 'characters'; I.autocomplete = 'off'; I.value = this._code ??= this._lastRoom(); I.oninput = () => { I.value = this._code = cleanCode(I.value); }; I.onkeydown = (e) => { e.stopPropagation(); if (e.key === 'Enter') N.join(I.value); };
      row.append(I, this.button('JOIN', () => N.join(I.value), 'small')); p.append(row, this.button('◀ BACK', () => { N.error = ''; this.title(); }, 'small')); L.append(p); bs = [...p.querySelectorAll('.btn')];
    } else if (S === 'opening' || S === 'joining') {
      const p = el('div', 'panel netpanel'); p.append(el('h2', '', S === 'opening' ? 'OPENING…' : 'JOINING ' + N.code), el('div', 'netdots', '● ● ●'), this.button('CANCEL', () => { N.leave(true); this.onlineRoom(); }, 'small')); L.append(p); bs = [...p.querySelectorAll('.btn')];
    } else if (S === 'waiting') {
      const p = el('div', 'panel netpanel'); p.append(el('h2', '', 'YOUR ROOM'), el('div', 'netcode', N.code), el('div', 'netsub', 'Send the link to your friends (up to 3) and keep this screen open')); if (N.notice) p.append(el('div', 'neterr', N.notice));
      const share = this.button(navigator.share ? 'SEND THE LINK' : 'COPY THE LINK', () => this._share(share)); p.append(share, el('div', 'netdots', '● ● ●'), this.button('◀ BACK', () => { N.leave(true); this.onlineRoom(); }, 'small')); L.append(p); bs = [...p.querySelectorAll('.btn')];
    } else if (S === 'queue' || (N.guest && N.lostT)) {
      const p = el('div', 'panel netpanel'); p.append(el('h2', '', S === 'queue' ? 'THEY ARE FIGHTING' : 'COMING BACK…'), el('div', 'netsub', S === 'queue' ? 'You are in as soon as they are back in the room' : 'Your line was cut. Your seat is kept.'), el('div', 'netdots', '● ● ●'), this._leaveBtn()); L.append(p); bs = [...p.querySelectorAll('.btn')];
    } else {
      const T = N.duo ? sides([0, 1, 2, 3].map((i) => ({ isBot: i >= N.slots.length })), N.opts.apart) : null, grid = el('div', 'slots net'), room = N.slots.length < 4; grid.style.setProperty('--n', N.slots.length + (room ? 1 : 0));
      N.slots.forEach((s, i) => {
        const d = el('div', 'slot joined'), mine = i === N.me; d.style.setProperty('--pcol', hex(PLAYER_COLORS[i])); d.append(el('div', 'pc', mine ? 'YOU' : s?.name || 'P' + (i + 1))); if (N.score.some(Boolean)) d.append(el('div', 'stars', '★ ' + (N.score[i] || 0))); if (s?.away) d.classList.add('away'); if (T) { d.classList.add('side' + T[i]); d.append(el('div', 'side', TEAM_NAMES[T[i]])); } if (N.belt?.seat === i) { const I = el('img', 'cbelt'); I.src = this.beltPic(N.belt.n); I.alt = 'wears the belt'; d.append(I); }
        if (s) {
          const ck = this.slotKey(s), C = charDef(ck), sig = SIGNATURES[partOf(ck, 'h')], img = el('img'); this._face1(img, ck, s.pal); d.append(img, el('div', 'cname', C.name)); if (this.kitGame(N.opts.mode)) { d.classList.add('haskit'); d.append(this.kitCard(ck)); } else { const sg = el('div', 'sigline'); sg.append(el('b', '', sig.name), el('small', '', sig.tip)); d.append(sg); }
          if (mine) { const r = el('div', 'netpick'), turn = (k, n, by) => () => { this.g.audio.play('ui_hover'); N.setSlot({ ...(k === 'char' ? this.turnChar(s, by) : this.turnPal(s, by)), ready: false }); }; for (const [t, k, n, by, label] of [['◀', 'char', KEYS.length, -1, 'previous fighter'], ['▶', 'char', KEYS.length, 1, 'next fighter'], ...(s.mix ? [] : [['🎨', 'pal', 4, 1, 'colour']])]) { const b = el('button', 'netb', t); b.setAttribute('aria-label', label); b.onclick = turn(k, n, by); r.append(b); mineBs.push(b); } const w = el('button', 'netb', '🛠'); w.setAttribute('aria-label', 'build a fighter'); w.onclick = () => { this.g.audio.play('ui_click'); N.setSlot({ ready: false }); this.workshop('online'); }; r.append(w); mineBs.push(w); d.append(r); }
          const rd = el(mine ? 'button' : 'div', 'ready' + (s.ready ? ' on' : ''), s.away ? 'line cut…' : s.ready ? 'READY!' : mine ? 'I AM READY' : 'choosing…'); if (mine) rd.onclick = () => { this.g.audio.play('ui_click'); N.setSlot({ ready: !s.ready }); }; if (mine) mineBs.unshift(rd); d.append(rd);
        }
        grid.append(d);
      });
      if (room) { const d = el('div', 'slot invite'), b = el('button', 'ready'); d.append(el('div', 'netcode', N.code), el('div', 'netsub', 'room for one more')); b.append(el('span', '', navigator.share ? 'SEND THE LINK' : 'COPY THE LINK')); b.onclick = () => { this.g.audio.play('ui_click'); this._share(b.firstChild); }; d.append(b); grid.append(d); mineBs.push(b); }
      const o = N.opts, road = o.mode === -2, bar = el('div', 'lobby-bar'), both = N.slots.every((s) => s?.ready && !s.away);
      const host = !N.guest, opt = (t, fn) => { const b = this.button(t, host ? fn : () => {}, 'small'); if (!host) b.classList.add('locked'); return b; };
      const out = this._leaveBtn();
      bs = [out, ...(road ? [opt('GIANT ' + this.bossLabel(o.boss), () => N.setOpts({ boss: this.nextBoss(o.boss) }))] : []), ...(N.duo && N.slots.length === 2 ? [opt(this.sideWord(o.apart), () => N.setOpts({ apart: !o.apart }))] : N.slots.length < 4 && !N.duo ? [opt(`${road ? 'BOTS WITH YOU' : 'MORE BOTS'}: ${N.bots}`, () => N.setOpts({ bots: (N.bots + 1) % (Math.min(2, 4 - N.slots.length) + 1) }))] : []), ...(road ? [] : [opt(`GAME: ${this.playName(o.mode)}`, () => N.setOpts({ mode: this.nextPlay(o.mode) }))]), ...(o.mode === -1 ? [opt(`STARS TO WIN: ${o.stars}`, () => N.setOpts({ stars: o.stars % 5 + 1 }))] : road ? [] : [this.button(this.rulesWord(o.set, MODE_KEYS[o.mode]), () => this.rulesScreen({ mode: MODE_KEYS[N.opts.mode], net: true, back: () => this.onlineRoom() }), 'small')]), opt(this.botsWord(o.set), () => this.setRules(turn(o.set, 'bots')))];
      const go = this.button(host ? (both ? 'START! ▶' : 'WHEN ALL ARE READY') : both ? 'STARTING SOON…' : `${N.nameOf(0)} STARTS`, () => { if (host && both) N.start(); }, 'small'); if (host && both) { go.style.setProperty('--bg', '#4ad15a'); go.style.setProperty('--fg', '#fff'); } else go.classList.add('locked'); bs.push(go); bar.append(...bs); bs = [...mineBs, ...bs.slice(1), bs[0]];       // READY first, LEAVE last
      const h = el('div', 'hint', ''); h.style.cssText = 'bottom:auto;top:5%;font-size:20px'; const line = el('span'); if (road) line.textContent = `${BOSSES[o.boss].name}: ${BOSSES[o.boss].how}`; else line.innerHTML = this.playLines(o.mode, o.stars, o.set); h.append(line, this.pingEl = el('span', 'netping')); L.append(h, grid, bar); if (N.notice) L.append(el('div', 'neterr roomnote', N.notice)); this.onlinePing();
    }
    this.setNav(bs); if (was > 0 && was < bs.length) { this.nav.i = was; this._focus(); } this.show('lobby'); if (typing) L.querySelector(`.netin[data-k="${typing}"]`)?.focus();
  },
  onlinePing() { if (!this.pingEl) return; const ms = Math.round(this.g.net.rtt * 1000); this.pingEl.textContent = `  ·  ${ms} ms${this.g.net.overRelay ? ' · backup route' : ''}`; this.pingEl.style.color = ms < 90 ? '#7ee07a' : ms < 180 ? '#ffe25a' : '#ff8a6a'; },
  /** asks twice: one slip would end the evening for everybody */
  _leaveBtn() { const N = this.g.net, b = this.button('◀ LEAVE', () => { if (performance.now() < (this._sure || 0)) { this._sure = 0; N.leave(true); this.onlineRoom(); return; } this._sure = performance.now() + 3000; b.textContent = N.guest ? 'SURE?' : 'CLOSE THE ROOM?'; }, 'small'); return b; },
  _lastRoom() { try { return cleanCode(localStorage.getItem('mayhem.room')); } catch { return ''; } },
  _name() { const N = this.g.net, I = el('input', 'netin'); I.placeholder = 'YOUR NAME'; I.maxLength = 10; I.dataset.k = 'name'; I.autocomplete = 'off'; I.value = N._slot().name; I.onkeydown = (e) => e.stopPropagation(); I.oninput = () => { try { localStorage.setItem('mayhem.online', JSON.stringify({ ...N._slot(), name: cleanName(I.value) })); } catch { /* private mode */ } }; return I; },
  _link(k, v) { const u = new URL(location.href); u.search = ''; u.hash = ''; u.searchParams.set(k, v); return u.href; },
  _share(b) { this._send(b, this._link('room', this.g.net.code), 'Fight me in the clay!', navigator.share ? 'SEND THE LINK' : 'COPY THE LINK'); },
  _send(b, url, text, label) {
    const done = () => { b.textContent = 'COPIED ✓'; setTimeout(() => { b.textContent = label; }, 1600); };
    if (navigator.share) navigator.share({ title: 'Project Mayhem', text, url }).catch(() => {}); else if (navigator.clipboard) navigator.clipboard.writeText(url).then(done, () => prompt('Send this link:', url)); else prompt('Send this link:', url);
  },
  /** one line over the match: waiting, a friend who left */
  netNote(text, sec) { clearTimeout(this._noteT); if (!this.noteEl) { this.noteEl = el('div', 'netnote'); this.root.append(this.noteEl); } this.noteEl.textContent = text; this.noteEl.classList.toggle('on', !!text); if (text && sec) this._noteT = setTimeout(() => this.noteEl.classList.remove('on'), sec * 1000); },
  /** Start during an online match: a menu for you alone, the fight goes on */
  netMenu() {
    const L = this.layers.pause; L.innerHTML = ''; const p = el('div', 'panel'); p.append(el('h2', '', 'THE FIGHT GOES ON')); const col = el('div', 'menu'); col.style.cssText = 'position:static;transform:none';
    const bs = [this.button('BACK TO IT', () => this.closeNetMenu()), this.button('ALL TO THE ROOM', () => { this.closeNetMenu(); this.g.net.toRoom(); }), this.button('LEAVE', () => { this.closeNetMenu(true); this.g.net.leave(); })]; col.append(...bs); p.append(col); L.append(p); this.setNav(bs); this.show('pause', 'hud'); this.mode = 'netmenu';
  },
  closeNetMenu(quiet) { if (this.mode !== 'netmenu') return; this.nav = null; this.mode = 'match'; if (!quiet) this.show('hud'); },
  /** the buttons under the results of an online match */
  _score() { const N = this.g.net, n = (i) => (i === N.me ? 'YOU' : N.nameOf(i)), S = N.slots.map((_, i) => N.score[i] || 0); return S.length === 2 ? `${n(0)}  ${S[0]} : ${S[1]}  ${n(1)}` : S.map((v, i) => `${n(i)} ${v}`).join('   ·   '); },
  netResults() { const N = this.g.net, host = !N.guest, b = this.button(host ? 'REMATCH' : `${N.nameOf(0)} CAN START A REMATCH`, () => { if (host) N.rematch(); }, host ? '' : 'small'); if (!host) b.classList.add('locked'); const R = this.g.match?.result, more = host && R?.boss !== undefined && R.won && R.boss + 1 < BOSSES.length ? [this.button('NEXT GIANT ▶', () => { N.setOpts({ boss: R.boss + 1 }); N.rematch(); })] : []; return [...more, b, this.button('BACK TO THE ROOM', () => N.toRoom()), this.button('LEAVE', () => N.leave())]; },
};
