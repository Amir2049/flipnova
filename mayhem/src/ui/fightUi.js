// THE FIGHT on the screen: one press on the title and you are in a brawl for the belt; the list of the other fights; what an
// arena's machine does, in one line and one picture, before the round. Rules: modes.js, venues.js, machines.js.
import { MODES, MODE_KEYS, FIGHTS, SLOW_ROUNDS } from '../game/modeCatalog.js';
import { TEAM_NAMES } from '../game/modes.js';
import { MINI_KEYS } from '../game/minis.js';
import { VENUES } from '../game/venues.js';
import { settingsOf, PLAIN, DEFAULTS, turn } from '../game/options.js';
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const ICON = { ring: '🥊', station: '🚂', yard: '🏗️', pinball: '🎯', bull: '🐂', ship: '🏴‍☠️', factory: '🟥', sky: '🪽', gran: '🏝️' }, OLD = { name: 'THE CLAY ISLAND', rule: 'Mushrooms throw you up, the ropes throw you back, the bridges are narrow', color: '#4ad15a' };
/** round wins that end a match, and lives a round. One place, so that the title, the lobby and a room online say the same */
export const FIGHT = { rounds: 3, lives: 2 };
const PARTY = { k: 'minis', icon: '🎲', color: '#4fb8ff', label: 'MINI GAMES', short: `${MINI_KEYS.length} short games, another one every round` };

export const fightUi = {
  /** the numbers of a fight. O: what has been chosen (options.js); without it everything as usual, only the bots are the chosen ones */
  fightSet(k, O = null) {
    const S = this.g.settings, L = MODES[k].maps, F = FIGHTS.find((f) => f.k === k) || {}; Object.assign(S, O ? settingsOf(O) : { ...PLAIN, lives: DEFAULTS.lives, roundsToWin: DEFAULTS.rounds }); S.bots = this.set.bots; S.party = false; S.mini = null; S.mode = k; S.step = this.g.steps.level; S.roundsToWin = Math.min(S.roundsToWin, F.rounds || 9, S.slow ? SLOW_ROUNDS : 9); if (k !== 'teambrawl') S.apart = false; S.tour = L ? Math.floor(Math.random() * L.length) : 0;
  },
  /** FIGHT: one press on the title. k: another one of the fights */
  startFight(k = 'elimination', O = null) {
    const g = this.g, need = [this._self().key, g.belt.rival.key]; if (!this._ready(need) || (k !== 'elimination' && !g.assets.whole)) { this.whole(() => this.startFight(k, O)); return; }
    g.practice = false; this.fightSet(k, O); const belt = k === 'elimination', P = this._seats(); if (MODES[k].kind === 'coop') P.splice(2); g.startMatch(belt ? P : P.map((p) => ({ ...p, belt: undefined })), { title: belt }); this.mode = 'match'; this.nav = null; this.show('hud');
  },
  sideWord(apart) { return apart ? 'SIDES: EACH WITH A BOT' : 'SIDES: YOU TWO TOGETHER'; },
  /** who won a team round, as the people in it would say it */
  teamWins(t) { const g = this.g, M = g.match, P = g.fighters.filter((f) => !f.enemy && f.team === t), us = P.filter((f) => !f.isBot); if (!M || g.settings.mode !== 'teambrawl') return `${TEAM_NAMES[t]} TEAM WINS`; if (M.duo) return t === 0 ? 'YOU TWO WIN' : 'THE BOTS WIN'; const me = this._onlyMe(); return me ? (us.includes(me) ? 'YOUR TEAM WINS' : 'THEY WIN') : `${TEAM_NAMES[t]} TEAM WINS`; },
  /** 2 VS 2 with a friend: the lobby of this screen, or a room online, already set to it */
  duoLobby() { this.lobbyOpts.mode = MODE_KEYS.indexOf('teambrawl'); this.lobbyOpts.apart = false; this.lobby(); },
  duoRoom() { this.g.net.setOpts({ mode: MODE_KEYS.indexOf('teambrawl'), apart: false }); this.onlineRoom(); },
  /** a change from the belt: the mini games and the other fights. BRAWL is the big button of the title */
  fightsScreen() {
    const L = this.layers.album; L.innerHTML = ''; const p = el('div', 'panel gamespanel fights'), grid = el('div', 'ggrid'), cards = [];
    for (const F of [PARTY, ...FIGHTS.slice(1)]) { const M = MODES[F.k] || F, b = el('button', 'gcard', `<i>${F.icon}</i><span><b>${M.label}</b><small>${M.short}</small></span>`); b.style.setProperty('--tc', F.color); b.onclick = () => { this.g.audio.resume(); this.g.audio.play('ui_click'); if (F === PARTY) { this.layers.album.classList.remove('on'); this.startMinis(); } else if (F.k === 'giantroad') { this.layers.album.classList.remove('on'); this.whole(() => this.roadScreen(this.g.road.next)); } else this.startFight(F.k, this.set); }; b.onmouseenter = () => { if (this.nav) { this.nav.i = cards.indexOf(b); this._focus(); } }; grid.append(b); cards.push(b); }
    const row = el('div', 'row-btns'), back = this.button('◀ BACK', () => this.title(), 'small'), rules = this.button(this.rulesWord(this.set, 'classic'), () => this.rulesScreen({ mode: 'classic', back: () => this.fightsScreen() }), 'small'), bots = this.button(this.botsWord(this.set), () => { this.setRules(turn(this.set, 'bots')); bots.textContent = this.botsWord(this.set); }, 'small'); row.append(back, bots, rules); p.append(el('h2', '', 'MORE GAMES'), grid, row); L.append(p); this.mode = 'album'; this.show('album', 'title'); this.layers.title.classList.remove('on'); this.setNav([...cards, back, bots, rules], 2);
  },
  /** before a round: where it is, and what that place does to you */
  arenaCard(r) {
    const g = this.g, id = g.arena.mapId, V = VENUES[id] || (id === 'gran' ? OLD : null), K = MODES[g.settings.mode], M = g.match; if (!V) return false; this.cardEl?.remove(); const E = (this.cardEl = el('div', 'minicard arena')); E.style.setProperty('--tc', V.color); const need = g.settings.roundsToWin;
    E.innerHTML = `<div class="mc"><i>${ICON[id]}</i><div><small></small><b>${V.name}</b><p>${V.rule}</p></div></div>`; const top = need > 1 ? [...M.wins].filter(([, n]) => n >= need - 1).map(([f]) => f) : [], s = E.querySelector('small'); s.textContent = r > 1 && top.length && !M.rules.coop ? `MATCH POINT: ${top.map((f) => f.name).join(', ')}` : r > 1 ? `ROUND ${r}` : K.label === 'BRAWL' && M.title ? 'TITLE FIGHT · LAST ONE STANDING WINS THE ROUND' : M.two ? 'TITLE FIGHT · YOU TWO AGAINST THEM' : `${K.label} · ${K.short.toUpperCase()}`; if (r > 1 && top.length) s.className = 'mp';
    if (r > 1 && !M.rules.coop) E.append(this._board()); this.layers.hud.append(E); this.bannerT = 0; if (this.bannerEl) this.bannerEl.style.display = 'none'; this.countdown = M.introT; return true;
  },
  /** what a lobby or a room says about the chosen game */
  playLine(mode, stars, O) { let rounds = O.rounds; const slow = O.slow; if (mode === -1) return `A different mini game every round · first to ${stars} ${stars === 1 ? 'star' : 'stars'} wins`; const M = MODES[MODE_KEYS[mode]], F = FIGHTS.find((f) => f.k === MODE_KEYS[mode]); if (slow) rounds = Math.min(rounds, SLOW_ROUNDS); return `${M.short}${M.kind === 'coop' || F?.rounds === 1 ? '' : ` · first to ${rounds} ${rounds === 1 ? 'round' : 'rounds'}`}`; },
  /** the two lines over a lobby: the game, and what has been changed about it */
  playLines(mode, stars, O) { const x = mode >= 0 ? this.rulesLine(O, MODE_KEYS[mode]) : ''; return this.playLine(mode, stars, O) + (x ? `<br><span class="changed">${x}</span>` : ''); },
  playName(mode) { return mode === -1 ? 'MINI GAMES' : MODES[MODE_KEYS[mode]].label; },
  /** the next game in a lobby or a room: the fights, then the mini games */
  nextPlay(mode) { const L = [...FIGHTS.filter((f) => f.k !== 'giantroad').map((f) => MODE_KEYS.indexOf(f.k)), -1]; return L[(L.indexOf(mode) + 1) % L.length]; },
};
