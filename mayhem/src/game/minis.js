// MINI GAMES: the second game of the title, after THE FIGHT. A match is a row of short games, a different one every round; whoever wins a game has a star, and
// the first one with three stars, alone in front, wins the match and wears the belt. Nobody waits long: a game is over in
// half a minute. Whoever is LAST picks the next game from three cards (twists.js Pick).
// Every game here is a rules class that exists already, played with short numbers (`set`), on a floor that suits it.
// Render-free, no imports: every rules file and the online handshake can read it. Numbers measured with mizan/minis.mjs.
//   mode: rules (modes.js) · maps: where, one after the other · tag: what sort of game (three cards are three sorts)
//   line: how to win, one sentence · keys: the buttons that matter and what they do here · time: seconds, then whoever is ahead wins
//   view: how many metres round me the camera keeps in the picture when one person plays (4.5)
//   sudden: seconds until every hit counts double and the floor breaks · items: power-ups fall
const F = (r, o) => { r.F = { ...r.F, ...o }; r.nextOpen = r.F.first; r.rest = 1e9; };      // the beast's clock (feast.js); nobody turns into a giant in half a minute
const wish = (win) => (r) => { F(r, { starve: 30, end: 45, first: 6, every: 11 }); r.winAt = win; };

export const MINIS = {
  gems: { mode: 'gemrush', name: 'GEM RUSH', line: 'Grab the most gems. Hit people and theirs fall out', icon: '💎', color: '#4ad0ff', tag: 'grab', keys: { move: 'run over gems', punch: 'spill theirs' }, maps: ['cake', 'dojo', 'desert'], time: 36, set: (r) => { r.length = 36; r.goldAt = 12; } },
  last: { arms: true, mode: 'elimination', name: 'LAST ONE STANDING', line: 'Knock everybody off. Last one left wins', icon: '🥊', color: '#ff5a4a', tag: 'fight', keys: { punch: 'hit', grab: 'pick up and throw', bomb: 'bomb' }, maps: ['bull', 'station', 'yard', 'pinball', 'ship', 'factory'], time: 50, sudden: 20, items: true, lives: 1 },
  melt: { mode: 'meltdown', view: 5.5, name: 'THE FLOOR IS LAVA', line: 'Every tile you touch melts. Do not stop, do not fall', icon: '🌋', color: '#ff7a3d', tag: 'run', keys: { move: 'keep moving', jump: 'jump the holes' }, maps: ['pan'], time: 45, set: (r) => { r.length = 45; } },
  bite: { mode: 'feast', name: 'FEED THE BEAST', line: 'Throw them in his mouth. First to 3 bites wins', icon: '👄', color: '#ff6aa8', tag: 'fight', keys: { punch: 'knock them in', grab: 'throw them in' }, maps: ['cake', 'desert', 'volcano', 'moon', 'ice', 'jelly'], time: 60, win: 3, set: (r) => { F(r, { win: 3, first: 5, every: 9, starve: 30, end: 45 }); } },
  mats: { mode: 'matrush', view: 7.5, name: 'ONE MAT TOO FEW', line: 'When the bell rings, stand on a mat', icon: '🟨', color: '#ffc22e', tag: 'run', keys: { move: 'get on a mat', punch: 'push them off' }, maps: ['meadow'], time: 60, set: (r) => { r.length = 60; } },
  hunt: { mode: 'bebeast', view: 6, name: 'ONE IS THE BEAST', line: 'The beast eats everybody. The others have two lives', icon: '🦖', color: '#7ee07a', tag: 'beast', keys: { move: 'run sideways', punch: 'he is stuck: hit him' }, maps: ['cake', 'volcano', 'jelly', 'ice', 'moon', 'desert'], time: 60, set: (r) => { r.hunt = true; r.T = 30; } },
  pop: { mode: 'balloons', name: 'BALLOON BRAWL', line: 'Every hit pops a balloon. Last one with a balloon wins', icon: '🎈', color: '#ff8ac0', tag: 'fight', keys: { punch: 'pop theirs', bomb: 'pop many' }, maps: ['pinball', 'bull', 'ring', 'yard'], time: 45, set: (r) => { r.length = 45; } },
  lamp: { mode: 'wishes', name: 'HOLD THE LAMP', line: 'Hold her lamp: a point every second. First to 10 wins', icon: '🏮', color: '#ffd84a', tag: 'grab', keys: { move: 'run into it', punch: 'make them drop it' }, maps: ['jelly'], time: 60, win: 10, set: wish(10) },
  pin: { mode: 'rollingpin', name: 'JUMP THE PIN', line: 'The rolling pin comes. Jump it or be flat', icon: '🪵', color: '#e8b27a', tag: 'run', keys: { jump: 'over the pin', move: 'on a pad: roll it' }, maps: ['rink'], time: 45, set: (r) => { r.length = 45; } },
  paint: { mode: 'paint', view: 6, name: 'PAINT THE CLAY', line: 'Walk to paint. Most of the ground wins', icon: '🎨', color: '#c46aff', tag: 'grab', keys: { move: 'paint', bomb: 'a big splash' }, maps: ['meadow'], time: 32, set: (r) => { r.length = 32; } },
  flies: { mode: 'wishes', name: 'CATCH THE FLIES', line: 'First to 10 flies. The golden one counts 3', icon: '🪰', color: '#8fdc5a', tag: 'grab', keys: { move: 'run into them', punch: 'push them away' }, maps: ['desert'], time: 60, win: 10, set: wish(10) },
  hot: { mode: 'hotclay', name: 'HOT POTATO', line: 'Touch somebody to pass it on. It goes off in your hands', icon: '🔥', color: '#ff6a2a', tag: 'chase', keys: { move: 'pass it, then run', jump: 'dodge' }, maps: ['station', 'factory', 'ring', 'ship'], time: 60, set: (r) => { r.short = 0.55; } },
  sumo: { mode: 'sumo', name: 'CLAY SUMO', line: 'Push them out of the ring. It gets smaller', icon: '⭕', color: '#ffb43a', tag: 'fight', keys: { punch: 'push', grab: 'carry them out' }, maps: ['crown'], time: 45, set: (r) => { r.r0 = 5.6; r.shrink = 32; r.inside = true; } },
  fish: { mode: 'wishes', name: 'FISH DINNER', line: 'Carry fish to his open mouth. First to 5 wins', icon: '🐟', color: '#6ab8ff', tag: 'grab', keys: { move: 'pick up, then to his mouth', punch: 'spill theirs' }, maps: ['ice'], time: 60, win: 5, set: (r) => { wish(5)(r); r.nextOpen = 3; } },
  rain: { mode: 'meteor', view: 5, name: 'BOMB RAIN', line: 'Bombs fall from the sky. Last one alive wins', icon: '☄️', color: '#8f9bff', tag: 'run', keys: { move: 'watch the shadows', jump: 'jump clear' }, maps: ['cake', 'moon', 'volcano', 'jelly'], time: 45, set: (r) => { r.meteorTime = 1.3; r.dropT = 1.2; } },
  dance: { mode: 'wishes', name: 'THE DANCE FLOOR', line: 'Be alone in the light. First to 10 wins', icon: '🕺', color: '#c9a2ff', tag: 'fight', keys: { move: 'into the light', punch: 'push them out' }, maps: ['moon'], time: 60, win: 10, set: wish(10) },
  freeze: { mode: 'freezetag', name: 'FREEZE TAG', line: 'One is IT and freezes the others. Touch a friend to thaw', icon: '❄️', color: '#9fe8ff', tag: 'chase', keys: { move: 'run', jump: 'dodge' }, maps: ['ship', 'bull', 'factory', 'pinball'], time: 30, set: (r) => { r.length = 30; } },
  puck: { mode: 'hockey', view: 5.5, name: 'CLAY HOCKEY', line: 'Two against two. First team with 2 goals wins', icon: '🏒', color: '#5aa0ff', tag: 'team', keys: { move: 'behind the puck', punch: 'shoot' }, maps: ['rink'], time: 40, team: true, set: (r) => { r.wide = 0.9; r.half = true; r.toWin = 2; r.wait = 0.8; } },
  race: { mode: 'race', view: 5, name: 'ONE LAP', line: 'Once round the islands. First one home wins', icon: '🏁', color: '#ffffff', tag: 'race', keys: { move: 'run', punch: 'push them off' }, maps: ['loop'], time: 45, set: (r) => { r.laps = 1; r.after = 1.2; } },
  hill: { arms: true, mode: 'koth', name: 'KING OF THE RING', line: 'Alone in the ring: a point every second. First to 6 wins', icon: '👑', color: '#ffe25a', tag: 'fight', keys: { punch: 'clear the ring', grab: 'throw them out' }, maps: ['summit'], time: 40, win: 6, set: (r) => { r.hold = 6; for (const f of r.fighters) r.remaining.set(f, 10); } },
};
// Three of them are off the list since 11.4 (measured, docs/specs/2026-12-25-copied-and-modes-design.md): in FREEZE TAG nobody is touched for a third of the
// time, the PIN flattens most people without anybody's doing, the FLIES are the GEMS once more. Their rules stay, and what was won in them counts.
export const OFF = new Set(['freeze', 'pin', 'flies']);
export const ALL_MINIS = Object.keys(MINIS), MINI_KEYS = ALL_MINIS.filter((k) => !OFF.has(k));
export const STARS = 3;                            // stars that win a match
export const MATCH = { pick: 5, bot: 0.7, show: 0.65, card: 3.3, first: 4.6, end: 2.4, go: 0.35, soon: 0.6 };     // seconds: a person chooses; a bot; the card that won; the card before a game (longer before the very first); after a game; everybody pressed: off we go, but not before `soon`

export const isMini = (k) => Object.hasOwn(MINIS, k);
export const stageOf = (k, round = 0) => { const L = MINIS[k].maps; return L[round % L.length]; };
/** the games in a new order; two of a sort never follow each other if it can be helped. rnd: () => 0..1 */
export function shuffle(rnd, first = null, keys = MINI_KEYS) {
  const bag = keys.slice(), out = []; for (let i = bag.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; }
  if (first && bag.includes(first)) out.push(...bag.splice(bag.indexOf(first), 1));
  while (bag.length) { const last = MINIS[out.at(-1)]?.tag, i = bag.findIndex((k) => MINIS[k].tag !== last); out.push(...bag.splice(Math.max(0, i), 1)); }
  return out;
}
/** the next cards: games not played yet, three different sorts. players: a team game needs four of them */
export function cards(list, played, players = 4, n = 3) {
  const fit = (k) => isMini(k) && !(MINIS[k].team && players !== 4), last = played.at(-1); let left = list.filter((k) => fit(k) && !played.includes(k)); if (left.length < n) left = [...left, ...list.filter((k) => fit(k) && k !== last && !left.includes(k))];
  const out = [], seen = new Set([MINIS[last]?.tag]); for (const k of left) if (out.length < n && !seen.has(MINIS[k].tag)) { out.push(k); seen.add(MINIS[k].tag); } for (const k of left) if (out.length < n && !out.includes(k)) out.push(k); return out;
}
/** who is the champion: at least so many stars, and more than anybody else; null: play on */
export function champion(wins, need = STARS) { const S = [...wins].sort((a, b) => b[1] - a[1]); return S.length && S[0][1] >= need && !(S.length > 1 && S[1][1] === S[0][1]) ? S[0] : null; }
