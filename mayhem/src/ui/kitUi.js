// What a fighter has (kits.js) on the screen: his card where he is chosen, the quick move on the HUD and under the thumb,
// and one line at the bottom until it has been used a few times. Reads only.
import { KIT, KIT_TRAITS, ROLES, kitOf } from '../game/kits.js';
import { MODE_KEYS } from '../game/modeCatalog.js';
import { SIGNATURES } from '../game/signature.js';
import { partOf } from '../game/mix.js';
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const css = (c) => '#' + c.toString(16).padStart(6, '0');

export const kitUi = {
  /** three moves and a trait; `keys`: with the names of the buttons */
  kitCard(key, cls = '', keys = false) {
    const K = kitOf(key), S = SIGNATURES[partOf(key, 'h')], T = KIT_TRAITS[K.trait], R = ROLES[K.role], thumb = this.g.input.touch.active, words = { punch: K.atk.word, taunt: K.quick.word, hold: 'HOLD ' + K.atk.word }, k = (x) => (keys ? `<kbd>${thumb ? words[x] : this.keyFor(x)}</kbd>` : ''), row = (c, icon, name, line, b) => `<div class="kl ${c}"><i>${icon}</i><span><b>${name}</b>${k(b)}<small>${line}</small></span></div>`;
    return el('div', 'kitc ' + cls, `<div class="kr r-${K.role}">${R.icon} ${R.name}<small>${R.line}</small></div>${row('ka', K.atk.icon, K.atk.name, K.atk.line, 'punch')}${row('kq', K.quick.icon, K.quick.name, K.quick.line, 'taunt')}${row('kb', '⭐', S.name, S.tip, 'hold')}<div class="kt" style="--tc:${css(T.color)}"><b>${T.label}</b><small>${T.blurb}</small></div>`);
  },
  /** does this game use them? the choosing screens ask */
  kitGame(mode) { return KIT.on.has(typeof mode === 'number' ? MODE_KEYS[mode] : mode); },

  // ------------------------------------------------------------------ in the fight
  /** the quick move on his card: a clock that empties. Everybody's: whether the enemy has his is worth knowing */
  _kitChip(c, f) {
    const on = this.g.kits.on && f.kit; let E = c._qk; if (!on) { if (E) { E.remove(); c._qk = null; } return; } if (!E?.isConnected) { E = c._qk = el('div', 'qk', '<b></b>'); c.append(E); E.dataset.i = ''; } const Q = f.kit.quick; if (E.dataset.i !== Q.icon) { E.dataset.i = Q.icon; E.firstChild.textContent = Q.icon; E.title = Q.name; }
    const p = Math.round(100 * Math.max(0, Math.min(1, f.kitCd / Q.cd))); if (E._p !== p) { if (E._p > 0 && p === 0 && !f.isBot && this.g.match.state === 'fight') this.g.audio.play('ui_hover', { vol: 0.8, pitch: 1.7 }); E._p = p; E.style.setProperty('--p', p + '%'); E.classList.toggle('on', p === 0); }
  },
  /** the thumb's side: TAUNT turns into his quick move, and PUNCH says how many he has left */
  _kitTouch(f) {
    const L = this.layers.touch, box = (this._tbox ||= L.querySelector('.touch')), B = (this._tbQuick ||= L.querySelector('.tb.taunt')), P = (this._tbPunch ||= L.querySelector('.tb.punch')); if (!box || !B) return; const on = !!(this.g.kits.on && f?.kit); if (this._tkit !== on) { this._tkit = on; box.classList.toggle('kits', on); if (!on) { B.innerHTML = '<b>TAUNT</b>'; B.classList.remove('cool'); this._tq = null; P?.querySelector('.am')?.remove(); this._tam = null; } } if (!on) return;
    const Q = f.kit.quick, five = this.g.match.rules?.mates && this.g.stunts.fiveReady(f.team) && this.g.kits.fiveNear(f), cd = five ? 0 : f.kitCd, key = five ? 'five' : Q.word + Q.icon; if (this._tq !== key) { this._tq = key; B.innerHTML = `<i>${five ? '🙌' : Q.icon}</i><b>${five ? 'HIGH 5' : Q.word}</b><u></u>`; this._tp = null; }
    const p = Math.round(100 * Math.max(0, Math.min(1, cd / Q.cd))); if (this._tp !== p) { this._tp = p; B.style.setProperty('--p', p + '%'); B.classList.toggle('cool', p > 0); B.lastChild.textContent = p > 0 ? Math.ceil(cd) : ''; }
    const A = f.kit.atk, n = !f.arm && A.clip ? `${Math.min(A.clip, Math.floor(f.ammo + 1e-6))}/${A.clip}` : ''; if (this._tam !== n && P) { this._tam = n; let d = P.querySelector('.am'); if (!n) d?.remove(); else { if (!d) P.append((d = el('span', 'am'))); const [a, z] = n.split('/'); d.innerHTML = '<i></i>'.repeat(+a) + '<u></u>'.repeat(z - a); } }
  },
  /** one line until he has done it three times with this fighter's kind of move: what the button does, when it is ready and somebody is near */
  _kitTip(dt) {
    const g = this.g, me = this._onlyMe(); if (this.kitSeen === undefined) { try { this.kitSeen = JSON.parse(localStorage.getItem('mayhem.kits')) || {}; } catch { this.kitSeen = {}; } if (typeof this.kitSeen !== 'object') this.kitSeen = {}; }
    const S = this.kitSeen, id = me?.kit?.qk, n = id ? S[id] || 0 : 9, used = me?.stats?.quicks || 0; if (this._kq === undefined || this._kf !== me) { this._kf = me; this._kq = used; this._kt = 0; } if (id && used > this._kq) { this._kq = used; S[id] = n + 1; S.all = (S.all || 0) + 1; try { localStorage.setItem('mayhem.kits', JSON.stringify(S)); } catch { /* private mode */ } }
    const on = g.kits.on && !g.attract && !g.training && me?.alive && id && g.match?.state === 'fight' && n < 2 && (S.all || 0) < 12; this._kt = on ? this._kt + dt : 0; const show = on && this._kt > 1.5 && g.kits.ready(me); if (!show) { if (this.kitTip) { this.kitTip.remove(); this.kitTip = null; } return; }
    if (this.kitTip?.isConnected) return; const Q = me.kit.quick; this.kitTip = el('div', 'claytip kittip', `<kbd>${g.input.touch.active ? Q.word : this.keyFor('taunt')}</kbd> ${Q.icon} ${Q.name} <i>${Q.line}</i>`); this.layers.hud.append(this.kitTip);
  },
};
