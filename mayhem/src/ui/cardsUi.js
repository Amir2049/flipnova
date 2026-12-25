// The clay cards on the screen: everybody's hand before a round, what each has collected on his card of the HUD, the names of
// the pairs found so far, and an arrow to whatever a moment has dropped outside the picture. Rules: cards.js, moments.js.
import * as THREE from 'three';
import { CARDS, RECIPES, CARD } from '../game/cards.js';
import { TWISTS } from '../game/twists.js';
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const hex = (c) => '#' + new THREE.Color(c).getHexString(), KEY = 'mayhem.pairs';
const count = (L) => { const M = new Map(); for (const k of L) M.set(k, (M.get(k) || 0) + 1); return [...M]; };
const icons = (L, last) => count(L).map(([k, n]) => `<i class="${k === last ? 'new' : ''}" style="--tc:${CARDS[k].color}">${CARDS[k].icon}${n > 1 ? `<b>${n}</b>` : ''}</i>`).join('');

export const cardsUi = {
  _pairs() { if (!this.pairs) { let L = []; try { L = JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { /* a private window */ } this.pairs = new Set(L.filter((n) => RECIPES.some((r) => r[2] === n))); } return this.pairs; },
  /** two cards made a third thing: kept for good, once a person on this screen has done it */
  recipe(f, name) { const me = this.g.net?.on ? f.slot === this.g.net.me : !f.isBot; if (!me || this._pairs().has(name)) return; this.pairs.add(name); try { localStorage.setItem(KEY, JSON.stringify([...this.pairs])); } catch { /* a private window */ } },
  /** the hands of this screen: his own online, everybody's who sits here; the others in a strip below */
  draft(P, twist) {
    this.pickEl?.remove(); this._cardAway?.(); this.bannerT = 0; if (this.bannerEl) this.bannerEl.style.display = 'none'; const g = this.g, N = g.net, m = g.match, mine = P.hands.filter((h) => (N?.on ? h.who.slot === N.me : !h.who.isBot)), T = TWISTS[twist], E = (this.pickEl = el('div', 'pick draft interactive n' + mine.length));
    E.append(el('div', 'dh', `<span>ROUND ${m.round}</span><b>${mine.length ? 'TAKE A CARD' : 'EVERYBODY TAKES A CARD'}</b>${T ? `<em style="--tc:${T.color}">${T.icon} ${T.name}</em>` : `<span>${this._pairs().size}/${RECIPES.length} PAIRS</span>`}`));
    P.rows = mine.map((h) => {
      const R = el('div', 'dr'); R.style.setProperty('--pcol', hex(h.who.color)); if (mine.length > 1 || h.mine.length) R.append(el('div', 'me', `<img src="${this.portrait(h.who.charKey, this.pals?.[h.who.slot] ?? 0)}"><span class="hand">${icons(h.mine)}</span>`)); const row = el('div', 'cards');
      h.cards.forEach((k, i) => { const C = CARDS[k], n = h.mine.filter((x) => x === k).length, pair = RECIPES.find(([a, b]) => (a === k && h.mine.includes(b) && !h.mine.includes(a)) || (b === k && h.mine.includes(a) && !h.mine.includes(b))), other = pair && (pair[0] === k ? pair[1] : pair[0]), c = el('div', 'tw', `<i>${C.icon}</i><b>${C.name}</b><small>${C.line}</small>${pair ? `<u>+ ${CARDS[other].icon} = ${this._pairs().has(pair[2]) ? pair[2] : '???'}</u>` : n ? `<u>YOU HAVE ${n}: STRONGER</u>` : ''}`); c.style.setProperty('--tc', C.color); c.onclick = () => { if (N?.on) { if (h.done === null) N.cmd({ k: 'pick', i }); } else P.choose(h.who.slot, i); }; row.append(c); });
      R.append(row); E.append(R); return { h, R, key: '' };
    });
    const rest = P.hands.filter((h) => !mine.includes(h)), S = el('div', 'ds'); P.strip = rest.map((h) => { const d = el('div', 'dp', `<img src="${this.portrait(h.who.charKey, this.pals?.[h.who.slot] ?? 0)}"><span class="hand">${icons(h.mine)}</span><span class="got">…</span>`); d.style.setProperty('--pcol', hex(h.who.color)); if (h.who.team !== undefined) d.classList.toggle('mate', mine.some((q) => q.who.team === h.who.team)); S.append(d); return { h, d, done: null }; });
    if (rest.length) E.append(S); E.append(el('div', 'pt', '<i></i>')); this.layers.hud.append(E); this.layers.hud.classList.add('drafting'); this.pickState = '';
  },
  _draft(P) {
    const E = this.pickEl; if (!E || !P.rows) return; let moved = false, took = false;
    for (const r of P.rows) { const h = r.h, key = h.i + '|' + h.done; if (key === r.key) continue; if (r.key) { moved = true; took ||= !!h.done; } r.key = key; r.R.classList.toggle('done', !!h.done); [...r.R.querySelectorAll('.tw')].forEach((c, i) => { c.className = 'tw' + (i === h.i ? ' on' : '') + (h.done ? (i === h.i ? ' got' : ' lost') : ''); }); }
    for (const s of P.strip) if (s.done !== s.h.done) { s.done = s.h.done; const C = CARDS[s.done]; s.d.querySelector('.got').innerHTML = `<i style="--tc:${C.color}">${C.icon}</i><b>${C.name}</b>`; s.d.classList.add('in'); this.g.audio.play('ui_click', { vol: 0.5, pitch: 1.2 }); }
    if (moved) this.g.audio.play(took ? 'powerup_pickup' : 'ui_hover'); E.querySelector('.pt i').style.width = P.ready ? '0' : Math.max(0, 100 * (1 - P.t / CARD.time)) + '%';
  },
  /** what somebody has collected, under his card */
  _handCard(c, f) { const L = this.g.match?.hand?.get(f.slot) || [], k = L.join(); if (c.dataset.cards === k || (!k && !c.dataset.cards)) return; const last = c.dataset.cards !== undefined ? L[L.length - 1] : null; c.dataset.cards = k; let H = c.querySelector('.hand'); if (!H) c.append((H = el('div', 'hand'))); H.innerHTML = icons(L, last); },

  // ------------------------------------------------------------------ a moment outside the picture: where it is
  moment(N) { this.momEl?.remove(); this.momEl = null; if (!N || this.g.attract) return; this.momEl = el('div', 'momedge', `<b>${N.D.icon}</b><i></i>`); this.momEl.style.setProperty('--tc', N.D.color); this.momEl.style.display = 'none'; this.layers.hud.append(this.momEl); },
  _moment() {
    const E = this.momEl, N = this.g.moments?.now; if (!E) return; if (!N) { this.moment(null); return; } const p = (this._mv ||= new THREE.Vector3()).set(N.x, 1 + Math.min(1.5, N.y), N.z).project(this.g.stage.camera), out = Math.abs(p.x) > 0.93 || Math.abs(p.y) > 0.9; E.style.display = out ? '' : 'none'; if (!out) return;
    const k = Math.max(Math.abs(p.x) / 0.9, Math.abs(p.y) / 0.8), x = p.x / k, y = p.y / k; E.style.left = (x * 0.5 + 0.5) * 100 + '%'; E.style.top = (-y * 0.5 + 0.5) * 100 + '%'; E.querySelector('i').style.transform = `rotate(${Math.atan2(-y * innerHeight, x * innerWidth)}rad)`;
  },
};
