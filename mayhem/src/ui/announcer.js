// THE ANNOUNCER: a voice that says the round, the fight, a double, who won (recorded by a person, CC0: docs/AUDIO_LICENSES.md).
// One word at a time: a more important one cuts the one before, a less important one is dropped. Only listens; decides nothing.
const RANK = { round: 1, combo: 2, multi_kill: 3, fight: 4, sudden_death: 5, time: 5, flawless_victory: 6, its_a_tie: 6, winner: 7, you_win: 7, you_lose: 7 };
export class Announcer {
  constructor(g) { this.g = g; this.now = null; this.rank = 0; this.until = 0; }
  get on() { const g = this.g; return g.settings.announcer !== false && !g.attract && !g.training; }
  say(word, rank = RANK[word] ?? RANK.round, vol = 1) {
    const g = this.g, t = g.clock || 0; if (!this.on) return false; if (t < this.until && rank <= this.rank) return false;
    if (this.now?.alive) g.audio.cut(this.now, 0.06); this.now = g.audio.play(`say_${word}`, { vol }); if (!this.now) return false;
    this.rank = rank; this.until = this.now.until; return true;
  }
  round(r) {
    const g = this.g, M = g.match, need = g.settings.roundsToWin; if (!M || g.mini || M.rules?.coop || M.rules?.boss || need < 2) return;
    const last = [...M.wins.values()].filter((n) => n >= need - 1).length > 1; this.say(last ? 'final_round' : `round_${Math.min(5, r)}`);
  }
  hype(h) { if (h.key === 'triple') this.say('multi_kill'); else if (h.key === 'double') this.say('combo'); else if (h.key === 'sudden') this.say('sudden_death'); }
  /** a round is over. w: who won it, null: nobody */
  over(w, m) {
    const g = this.g, R = m.result || {}; if (g.mini || R.coop || R.boss !== undefined || R.how) return;
    if (!w && R.team === undefined) this.say('its_a_tie'); else if (w && R.team === undefined && !(w.stats.taken > 0) && w.stats.falls === 0 && w.stats.kos > 0) this.say('flawless_victory'); else if (m.roundT > g.settings.roundTime) this.say('time');
  }
  results(d) {
    const g = this.g, R = d.result || {}; if (R.coop || R.boss !== undefined) return; const me = g.net?.on ? g.fighters[g.net.me] : g.fighters.filter((f) => !f.isBot && !f.enemy).length === 1 ? g.fighters.find((f) => !f.isBot && !f.enemy) : null;
    if (!me) this.say('winner'); else this.say((d.team !== undefined ? me.team === d.team : d.champion === me) ? 'you_win' : 'you_lose');
  }
}
