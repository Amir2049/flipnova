// The sisters of FEED THE BEAST on the screen: points on the cards, whose turn it is, and one line of help while somebody learns.
import * as THREE from 'three';
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const KIN = new Set(['bebeast']), hex = (c) => '#' + (c?.getHex ? c.getHex() : c ?? 0xffffff).toString(16).padStart(6, '0');

export const beastUi = {
  beastMode() { return KIN.has(this.g.settings.mode); },
  /** a card: a big number, and behind it what it is made of */
  kinCard(c) { const b = el('div', 'kin', '<b>0</b><span></span>'); c.append(b); },
  /** something worth a point: it flies out of the picture and onto the card. who: a face, null: a tooth */
  point(f, who, p) {
    const L = this.layers.hud, c = this.cards?.[this.g.fighters.indexOf(f)], to = c?.querySelector('.kin b'); if (!to || this.g.attract) return;
    const v = new THREE.Vector3(p.x, p.y, p.z).project(this.g.stage.camera), B = L.getBoundingClientRect(), Z = B.width / (L.offsetWidth || B.width) || 1, x0 = (v.x * 0.5 + 0.5) * B.width / Z, y0 = (-v.y * 0.5 + 0.5) * B.height / Z, q = to.getBoundingClientRect(), x1 = (q.left - B.left + q.width / 2) / Z, y1 = (q.top - B.top + q.height / 2) / Z;
    const I = who ? el('img', 'fly') : el('div', 'fly tooth'); if (who) I.src = this.portrait(who.charKey, this.pals?.[this.g.fighters.indexOf(who)] ?? 0); L.append(I); c._late = (c._late || 0) + 1;
    const land = () => { I.remove(); c._late = Math.max(0, (c._late || 0) - 1); c.classList.remove('up'); void c.offsetWidth; c.classList.add('up'); to.classList.remove('new'); void to.offsetWidth; to.classList.add('new'); if (this.g.match?.state === 'fight') this.g.audio.play('stamp', { vol: 0.45, pitch: 1.5 }); };
    const A = I.animate([{ transform: `translate(${x0}px, ${y0}px) translate(-50%, -50%) scale(.3)` }, { transform: `translate(${x0}px, ${y0 - 90}px) translate(-50%, -50%) scale(1.5) rotate(-14deg)`, offset: 0.3, easing: 'ease-in' }, { transform: `translate(${x1}px, ${y1}px) translate(-50%, -50%) scale(.42)` }], { duration: 750, easing: 'ease-out' }); A.onfinish = land; A.oncancel = land;
  },
  /** points, and the row of what made them: faces eaten, teeth */
  _kinRow(c, f, n, bits) { const k = n - (c._late || 0) + '|' + bits.join(); if (c.dataset.kn === k) return; c.dataset.kn = k; const K = c.querySelector('.kin'); K.querySelector('b').textContent = Math.max(0, n - (c._late || 0)); K.querySelector('span').innerHTML = bits.slice(-9).map((b) => (b === 't' ? '<i class="tooth"></i>' : `<i style="--w:${hex(this.g.fighters.find((x) => x.slot === b)?.color)};background-image:url(${this._faceOf(b)})"></i>`)).join(''); },
  _faceOf(slot) { const i = this.g.fighters.findIndex((x) => x.slot === slot), f = this.g.fighters[i]; return f ? this.portrait(f.charKey, this.pals?.[i] ?? 0) : ''; },
  _turnHud(R, dt) {
    const next = R.phase ? R.next() : null; this.g.fighters.forEach((f, i) => {
      const c = this.cards[i]; if (!c) return; this._kinRow(c, f, R.pts.get(f), [...R.eaten.get(f), ...Array(R.teeth.get(f)).fill('t')]);
      const on = f === R.rider, s = on ? 'beast' : R.left.includes(f) ? (f === next ? 'next' : 'wait') : 'had'; if (c.dataset.tu !== s) { c.dataset.tu = s; c.classList.toggle('isbeast', on); c.classList.toggle('isnext', s === 'next'); } c.classList.toggle('lead', R.top === f);
    }); this._turnTip(R, dt);
  },
  _turnTip(R, dt) {
    const g = this.g, me = this._onlyMe(); if (this.kSeen === undefined) { try { this.kSeen = JSON.parse(localStorage.getItem('mayhem.bebeast')) || {}; } catch { this.kSeen = {}; } if (typeof this.kSeen !== 'object') this.kSeen = {}; }
    if (!me || g.attract || g.match.state !== 'fight' || R.phase !== 'play') return this._ftip(''); const S = this.kSeen, n = (x) => S[x] || 0, k = (x) => `<kbd>${this.keyFor(x)}</kbd>`, B = R.B, mine = R.rider === me, done = (x) => { S[x] = n(x) + 1; try { localStorage.setItem('mayhem.bebeast', JSON.stringify(S)); } catch { /* private mode */ } };
    const id = mine ? (n('swim') < 1 ? 'swim' : n('bite') < 3 ? 'bite' : B.cool <= 0 && n('trick') < 2 ? 'trick' : '') : !me.alive ? (n('aim') < 3 ? 'aim' : '') : R.soft && B.mode === 'stuck' && n('hit') < 4 ? 'hit' : n('run') < 2 ? 'run' : '';
    if (mine) { if (id === 'swim') { this.kT = (this.kT || 0) + (Math.hypot(me.input.mx, me.input.mz) > 0.4 ? dt : 0); if (this.kT > 1) { this.kT = 0; done('swim'); } } if (B.mode !== this.kM) { this.kM = B.mode; if (B.mode === 'strike' && id === 'bite') done('bite'); if (B.mode === 'trick' && n('trick') < 2) done('trick'); } }
    else { if (this.kId === 'hit' && B.mode === 'hurt' && B.t < 0.1) done('hit'); if (id === 'run') { this.kT = (this.kT || 0) + dt; if (this.kT > 7) { this.kT = 0; done('run'); } } if (id !== this.kId && this.kId === 'aim') done('aim'); } this.kId = id;
    this._ftip({ swim: `${k('move')} SWIM ROUND THE ISLAND`, bite: `HOLD ${k('punch')} TO AIM, LET GO TO BITE`, trick: `${k('grab')} ${R.K.name}!`, aim: `${k('move')} POINT WHERE HE SPITS YOU OUT`, hit: `HE IS STUCK! ${k('punch')} HIS HEAD: <i>A TOOTH IS A POINT</i>`, run: 'WHERE THE STRIPE IS, HE BITES: <i>RUN SIDEWAYS</i>' }[id] || '');
  },
};
