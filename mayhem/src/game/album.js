// THE CLAY ALBUM: three stars for every fighter. Win a match with him, ten knock-outs, and one feat of his own that asks
// you to play him his way. All three and he comes in GOLD, also online. Kept on this device; nothing that was
// earned is ever taken back. It only looks at the match, it never changes it.
const n = (k, need, line) => ({ k, need, line });
/** the feat: k is one of the counters of a round (fighter.js stats) */
export const FEATS = {
  titan: n('throws', 20, 'Throw 20 things or people'), relampago: n('taunts', 8, 'Finish 8 taunts'), cacto: n('taken', 6000, 'Take 6,000 damage'), yeti: n('sigs', 15, 'Use his signature 15 times'),
  robot: n('damage', 8000, 'Deal 8,000 damage'), hueso: n('toppled', 3, 'Bring down 3 giants'), croco: n('yanks', 2, 'Drag 2 people off the edge'), gallo: n('punches', 150, 'Throw 150 punches'),
  hongo: n('bombs', 25, 'Throw 25 bombs'), pulpo: n('saves', 6, 'Climb back from the edge 6 times'), buzo: n('wins', 3, 'Win 3 matches'), faraon: n('rounds', 8, 'Win 8 rounds'), calabaza: n('falls', 10, 'Fall off 10 times. Easy, no?'),
};
export const goalsOf = (c) => [n('wins', 1, 'Win a match'), n('kos', 10, '10 knock-outs'), FEATS[c]];
const KEYS = Object.keys(FEATS), COUNT = [...new Set(['wins', 'rounds', 'kos', ...Object.values(FEATS).map((f) => f.k)])], KEY = 'mayhem.album';
const store = typeof localStorage !== 'undefined' ? localStorage : null;

export class Album {
  constructor(S = store) { this.S = S; this.news = []; this.d = this._load(KEY) || this._load(KEY + '.bak') || this._clean({}); }
  _load(k) { try { const v = JSON.parse(this.S.getItem(k)); return v && typeof v === 'object' && v.v === 1 ? this._clean(v) : null; } catch { return null; } }
  _clean(v) {
    const f = {}; for (const c of KEYS) { const o = v.f?.[c]; if (o && typeof o === 'object') { f[c] = {}; for (const k of COUNT) if (Number.isFinite(o[k]) && o[k] > 0) f[c][k] = Math.min(1e7, o[k]); } }
    if (v.f?.hueso?.ghost >= 10) f.hueso = { ...f.hueso, toppled: Math.max(3, f.hueso?.toppled || 0) };      // his feat was another one before COLOSSUS: a star that was earned stays
    return { v: 1, trained: !!v.trained, played: Number.isFinite(v.played) ? Math.max(0, v.played) : 0, f };
  }
  save() { try { const was = this.S.getItem(KEY); if (was) this.S.setItem(KEY + '.bak', was); this.S.setItem(KEY, JSON.stringify(this.d)); this.kept = true; } catch { this.kept = false; } }
  has(c, i) { const g = goalsOf(c)[i]; return (this.d.f[c]?.[g.k] || 0) >= g.need; }
  stars(c) { return [0, 1, 2].filter((i) => this.has(c, i)).length; }
  gold(c) { return !!FEATS[c] && this.stars(c) === 3; }
  /** the colours he comes in: four, gold (three stars) and midnight (every mini game won once: miniBook.js) */
  palsOf(c) { return [0, 1, 2, 3, ...(this.gold(c) ? [4] : []), ...(this.road?.night(c) || this.book?.all ? [5] : [])]; }
  pals(c) { return this.palsOf(c).length; }
  /** the next colour, by steps; 0 when he does not have this one */
  turn(c, pal, by = 0) { const L = this.palsOf(c), i = L.indexOf(pal); return i < 0 ? 0 : L[(i + by + L.length) % L.length]; }
  get total() { return KEYS.reduce((a, c) => a + this.stars(c), 0); }
  progress(c, i) { const g = goalsOf(c)[i], v = Math.min(g.need, Math.floor(this.d.f[c]?.[g.k] || 0)); return { ...g, v, done: v >= g.need }; }
  /** a round of his ended: stats of that round, and did he win it */
  round(c, stats, won) { if (!FEATS[c]) return; this._add(c, { ...stats, wins: 0, rounds: won ? 1 : 0 }); }
  win(c) { if (FEATS[c]) this._add(c, { wins: 1 }); }
  match() { this.d.played++; this.save(); }
  train() { this.d.trained = true; this.save(); }
  _add(c, s) {
    const was = [0, 1, 2].map((i) => this.has(c, i)), o = (this.d.f[c] ||= {}); for (const k of COUNT) if (s[k] > 0) o[k] = Math.min(1e7, (o[k] || 0) + s[k]);
    [0, 1, 2].forEach((i) => { if (!was[i] && this.has(c, i)) this.news.push({ c, i, stars: this.stars(c), gold: false }); }); const last = this.news[this.news.length - 1]; if (last?.c === c && was.includes(false) && this.gold(c)) last.gold = true; this.save();
  }
}
