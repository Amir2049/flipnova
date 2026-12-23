// The Giant Road's screens: the road itself, the card before a fight, the bar while it lasts, and what it earned.
import { CHARACTERS } from '../game/assets.js';
import { BOSSES, ROAD } from '../game/road.js';
import { START } from '../game/workshop.js';
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const MEDAL = ['', 'BRONZE', 'SILVER', 'GOLD'], COLS = 7, NIGHT = 5;
const medal = (m, big) => { const e = el('i', `medal m${m}${big ? ' big' : ''}`, m ? '★' : ''); e.setAttribute('aria-label', m ? MEDAL[m].toLowerCase() : 'not beaten yet'); return e; };

export const roadUi = {
  roadScreen(at) {
    const B = this.g.road, L = this.layers.album; L.innerHTML = ''; const p = el('div', 'panel albumpanel roadpanel'), h = el('h2', '', 'GIANT ROAD '); h.append(el('span', 'atot', `${B.beaten}/${BOSSES.length}`));
    const grid = el('div', 'agrid rgrid'), info = el('div', 'ainfo'), cards = [];
    BOSSES.forEach((b, i) => {
      const open = B.open(i), c = el('button', `acard rcard m${B.medal(i)}` + (open ? '' : ' shut') + (i === B.next && open ? ' next' : '')); const face = el('span', 'face'); face.append(el('img')); c.append(el('em', '', String(i + 1)), face, el('b', '', open ? CHARACTERS[b.char].name : '?'), medal(B.medal(i)));
      c.setAttribute('aria-label', open ? `${i + 1}, ${CHARACTERS[b.char].name}` : `${i + 1}, locked`); const pick = () => { if (this.nav) { this.nav.i = i; this._focus(); } }; c.onfocusnav = () => this._roadInfo(info, i); c.onmouseenter = pick;
      c.onclick = () => { this.g.audio.resume(); pick(); if (!open) { this.g.audio.play('ui_back'); return; } this.g.audio.play('ui_click'); if (this._touchy() && this.roadSeen !== i) { this.roadSeen = i; return; } this.roadLobby(i); };      // on a phone the first tap reads, the second goes
      grid.append(c); cards.push(c);
    });
    const row = el('div', 'row-btns'), back = this.button('◀ BACK', () => this.title(), 'small'); row.append(back); p.append(h, grid, info, row); L.append(p); this.mode = 'album'; this.show('album', 'title'); this.layers.title.classList.remove('on');
    this.setNav([...cards, back], COLS); const k = at ?? B.next; this.nav.i = k; this._focus(); this._roadInfo(info, k); this.roadSeen = this._touchy() ? k : null;
    let i = 0; const next = () => { if (this.mode !== 'album' || i >= cards.length || !cards[i].isConnected) return; cards[i].querySelector('img').src = this.portrait(BOSSES[i].char, 0); i++; requestAnimationFrame(next); }; next();
  },
  _touchy() { return this.g.input.touch.active || document.documentElement.classList.contains('touchdev'); },
  _roadInfo(box, i) {
    if (box.dataset.c === String(i)) return; box.dataset.c = i; box.innerHTML = ''; const B = this.g.road, b = BOSSES[i], open = B.open(i), m = B.medal(i), T = el('div', 'rinfo');
    if (!open) { T.append(el('b', '', 'LOCKED'), el('p', '', `Bring down ${CHARACTERS[BOSSES[i - 1].char].name} first.`)); box.append(T); return; }
    T.append(el('b', '', b.name), el('p', '', b.how), el('small', '', m ? `Best: ${MEDAL[m]}, ${B.d.left[i]} s left on the clock` : START.includes(b.char) ? 'Silver and gold: be quick' : 'Beat him and his parts are yours in the CLAY WORKSHOP')); box.append(T);
    const got = B.night(b.char), im = el('div', 'aprize' + (got ? ' got' : '')), I = el('img'); I.src = this.portrait(b.char, NIGHT); im.append(I, el('small', '', got ? 'MIDNIGHT!' : 'for GOLD')); box.append(im);
    const go = this.button('FIGHT ▶', () => this.roadLobby(i), 'small'); go.onmouseenter = null; go.style.setProperty('--bg', '#4ad15a'); go.style.setProperty('--fg', '#fff'); box.append(go);
  },
  roadLobby(i) { this.lobbyOpts.mode = -2; this.lobbyOpts.boss = i; this.lobby(); },
  /** the next giant that is open (the button in the lobby and in the room) */
  nextBoss(i) { const B = this.g.road; let k = (i + 1) % BOSSES.length; while (!B.open(k)) k = (k + 1) % BOSSES.length; return k; },
  bossLabel(i) { return `${i + 1} · ${CHARACTERS[BOSSES[i].char].name}`; },

  /** before the fight: who, and the one thing to know */
  bossCard(R) {
    const c = el('div', 'bosscard'), I = el('img'), t = el('div'); I.src = this.portrait(R.B.char, 0); t.append(el('small', '', `GIANT ${R.n0 + 1} OF ${BOSSES.length}`), el('h1', '', CHARACTERS[R.B.char].name), el('b', '', R.B.name), el('p', '', R.sore ? 'He is still sore from last time: less clay on him' : R.B.how)); c.append(I, t); this.layers.hud.append(c); this.cardEl?.remove(); this.cardEl = c;
  },
  bossFight(R) { this.cardEl?.classList.add('out'); const c = this.cardEl; this.g.later(0.5, () => c?.remove()); this.colossus('on', R.boss); },
  /** the bar tells what to do about him right now */
  bossLine(R) {
    const n = CHARACTERS[R.B.char].name; if (R.apart) return 'TAKE HIS BONES!'; if (!R.boss.alive) return 'HE CLIMBS BACK UP…'; if (R.pull) return 'RUN OUT OF IT!'; if (R.shell > 0) return 'BREAK THE ICE: BOMBS, CRATES, JUMPS'; if (R.P.heat) return R.hot > 0 ? 'HE STEAMS: HIT HIM NOW!' : `${n}: WAIT FOR THE STEAM`; if (R.P.thorns) return `${n}: NOT FROM THE FRONT`; return `${n}: ${R.B.name}`;
  },
  _bossHud(R) {
    const E = this.giantEl, sec = Math.max(0, Math.ceil(R.hold)), k = `${R.n(R.boss)}/${sec}/${Math.ceil(R.shell * 4)}`; if (!E) return; E.classList.add('boss'); E.classList.toggle('steam', R.hot > 0);
    if (E.dataset.k === k) return; E.dataset.k = k; let F = E.querySelector('.fill'); if (!F) { E.querySelector('.pips').innerHTML = '<span class="fill"><u></u><i></i><s style="left:33.3%"></s><s style="left:66.6%"></s></span>'; F = E.querySelector('.fill'); }
    const w = (100 * R.share).toFixed(1) + '%'; F.querySelector('i').style.width = w; F.querySelector('u').style.width = w; F.classList.toggle('ice', R.shell > 0); const T = E.querySelector('em'); if (T.textContent !== String(sec)) { T.textContent = sec; if (sec <= 10) { T.classList.remove('t'); void T.offsetWidth; T.classList.add('t'); } } E.classList.toggle('hot', sec <= 10);
  },

  /** the end of a fight: the medal, or how close it was; then on to the next one */
  roadResults(p, R) {
    const b = BOSSES[R.boss], n = CHARACTERS[b.char].name, B = this.g.road, N = this.g.roadNews || {}, box = el('div', 'roadres'), I = el('img'); I.src = this.portrait(b.char, 0); if (R.won) I.className = 'down';
    p.innerHTML = ''; p.append(el('h2', R.won ? 'won' : 'lost', R.won ? `${n} IS DOWN!` : `${n} GOT AWAY`)); const t = el('div');
    if (R.won) { t.append(el('b', '', MEDAL[R.medal]), el('p', '', `${R.left} seconds left` + (R.medal < 3 ? ` · ${Math.ceil(ROAD.time * ROAD.medals[2 - R.medal])} for ${MEDAL[R.medal + 1].toLowerCase()}` : ''))); if (N.night) t.append(el('p', 'new', `NEW: ${n} in midnight clay`)); else if (N.first && R.boss + 1 < BOSSES.length) t.append(el('p', 'new', `NEXT: ${CHARACTERS[BOSSES[R.boss + 1].char].name}`)); }
    else { const bar = el('div', 'fill still'), i = el('i'); i.style.width = 100 * R.rest / R.of + '%'; bar.append(i); t.append(el('b', '', `${R.rest} clay left on him`), bar, el('p', '', b.how)); }
    if (R.won && N.first && !START.includes(b.char)) t.append(el('p', 'new', `His head, body, arms and legs are yours: CLAY WORKSHOP`)); box.append(I, t); if (R.won) box.append(medal(R.medal, true)); p.append(box); if (R.won && R.boss === BOSSES.length - 1 && N.first) p.append(el('div', 'champ', 'THE ROAD IS YOURS. Now all of them in gold?'));
  },
  roadButtons(R) {
    const g = this.g, again = (i) => () => { g.settings.boss = i; this.lobbyOpts.boss = i; g.startMatch(g.match.players); this.show('hud'); this.mode = 'match'; this.nav = null; }, L = [], more = R.won && R.boss + 1 < BOSSES.length;
    if (more) L.push(this.button('NEXT GIANT ▶', again(R.boss + 1))); L.push(this.button('AGAIN', again(R.boss)), this.button('THE ROAD', () => { this.slots = this.slots.map((s) => (s ? { ...s, ready: false } : null)); g.match = null; this.title(); this.roadScreen(more ? R.boss + 1 : R.boss); }), this.button('TITLE', () => { this.slots = [null, null, null, null]; g.match = null; this.title(); }));
    L[0].style.setProperty('--bg', '#4ad15a'); L[0].style.setProperty('--fg', '#fff'); return L;
  },
};
