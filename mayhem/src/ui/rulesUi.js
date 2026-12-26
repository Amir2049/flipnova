// THE RULES OF YOUR FIGHT on the screen (options.js): one button in the lobby, in a room online and under MORE GAMES; one page with
// everything there is to choose, each a card that turns to the next value. In a room the host chooses and the others watch it change.
import { OPTIONS, DEFAULTS, optionsOf, cleanSet, saveSet, word, turn, changes, shuffled } from '../game/options.js';
import { MODES } from '../game/modeCatalog.js';
import { ALL_OPEN } from '../game/steps.js';
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

export const rulesUi = {
  /** what this device has chosen. Kept, and the same in the lobby, in its room and under MORE GAMES */
  setRules(O) { this.set = cleanSet(O); saveSet(this.set); const N = this.g.net; if (!N || N.guest) return; if (N.state === 'room') N.setOpts({ set: this.set }); else N.opts.set = this.set; },
  /** the button that turns the bots */
  botsWord(O) { return `BOTS: ${word(O, 'bots')}`; },
  rulesWord(O, mode) { const n = changes(O, mode).length; return n ? `RULES · ${n} CHANGED` : 'RULES'; },
  /** for the line above a lobby: what is not as usual. '' when all of it is */
  rulesLine(O, mode, most = 4) { const L = changes(O, mode).filter((o) => o.k !== 'rounds').map((o) => `${o.label.toLowerCase()}: ${word(O, o.k).toLowerCase()}`); return L.length > most ? `${L.slice(0, most).join(' · ')} · +${L.length - most}` : L.join(' · '); },
  /** o: { mode, back } and, in a room, { net: true } */
  rulesScreen(o) {
    this._rules = o; this.mode = 'rules'; const N = this.g.net, L = this.layers.album, locked = !!o.net && N.guest, step = o.net && N.guest ? ALL_OPEN : this.g.steps.level, O = () => (o.net ? N.opts.set : this.set), at = this.nav && this._rulesOn ? this.nav.i : 0; L.innerHTML = '';
    const p = el('div', 'panel gamespanel rules'), grid = el('div', 'optgrid'), cards = [], list = optionsOf(o.mode);
    p.append(el('h2', '', `RULES · ${MODES[o.mode].label}`));
    for (const c of list) {
      const b = el('button', 'optc' + (locked ? ' locked' : '')), t = el('span'), v = el('b'); t.append(el('small', '', c.label), v, el('em', '', c.how)); const paint = () => { v.textContent = word(O(), c.k, step); b.classList.toggle('on', O()[c.k] !== c.def); };
      const go = (by) => { if (locked) return; this.g.audio.play('ui_click'); this.setRules(turn(O(), c.k, by, step)); paint(); }; b.append(el('i', '', c.icon), t);
      if (!locked) { const back = el('u', '', '‹'); back.setAttribute('aria-label', 'the one before'); back.onclick = (e) => { e.stopPropagation(); go(-1); }; b.append(back, el('u', 'next', '›')); }
      b.onclick = () => go(1); b.onmouseenter = () => { if (this.nav) { this.nav.i = cards.indexOf(b); this._focus(); } }; paint(); grid.append(b); cards.push(b);
    }
    const row = el('div', 'row-btns'), again = () => { this.g.audio.play('ui_click'); this.rulesScreen(o); }, done = this.button(locked ? '◀ BACK' : 'DONE ✓', () => this.rulesBack(), 'small'), bs = [done]; done.style.setProperty('--bg', '#4ad15a'); done.style.setProperty('--fg', '#fff');
    if (!locked) bs.push(this.button('🎲 MIX IT UP', () => { this.setRules(shuffled(O(), o.mode, Math.random)); again(); }, 'small'), this.button('AS USUAL', () => { this.setRules({ ...DEFAULTS, bots: O().bots }); again(); }, 'small')); row.append(...bs);
    if (locked) p.append(el('div', 'netsub', `${N.nameOf(0)} opened the room and chooses`)); p.append(grid, row); L.append(p); this._rulesOn = true; this.show('album'); this.setNav([...cards, ...bs], 3); if (at < this.nav.buttons.length) { this.nav.i = at; this._focus(); }
  },
  rulesBack() { const o = this._rules; this._rulesOn = false; this._rules = null; this.nav = null; this.layers.album.classList.remove('on'); (o?.back || (() => this.title()))(); },
};
export const RULE_KEYS = OPTIONS.map((o) => o.k);
