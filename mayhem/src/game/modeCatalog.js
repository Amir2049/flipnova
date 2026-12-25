// The mode list: label, one-line rule, kind and map. No imports, so every rules file can read it.
// every mode, its kind (free-for-all / two teams / co-op against bots) and its own map (src/game/maps/<map>.json)
/** the arenas of the fight (venues.js and the first arena, 'gran'): the floor stays, a machine works. One a round */
export const ARENAS = ['ring', 'station', 'bull', 'pinball', 'yard', 'ship', 'factory', 'gran'];
export const MODES = {
  // the main game (feast.js). A new world every round, always in this order
  feast: { label: 'FEED THE BEAST', short: 'Throw them in his mouth · first to 7 bites wins', kind: 'ffa', map: 'cake', maps: ['cake', 'volcano', 'jelly', 'ice', 'moon', 'desert'] },
  // its sisters: the same beasts, other games (bebeast.js, wishes.js, raise.js)
  bebeast: { label: 'BE THE BEAST', short: 'Everybody has a turn as the monster · eat the others · most points wins', kind: 'ffa', map: 'cake', maps: ['cake', 'volcano', 'jelly', 'ice', 'moon', 'desert'] },
  wishes: { label: 'BEAST WISHES', short: 'Every beast wants something else · bring it to him', kind: 'ffa', map: 'cake', maps: ['cake', 'volcano', 'jelly', 'ice', 'moon', 'desert'] },
  raise: { label: 'RAISE YOUR BEAST', short: 'Feed your egg clay · then ride what hatched · the biggest wins', kind: 'ffa', map: 'cake', maps: ['cake', 'volcano', 'jelly', 'ice', 'moon', 'desert'] },
  colossus: { label: 'COLOSSUS', short: 'Punch clay off them · scoop it up · become the giant', kind: 'ffa', map: 'ring', maps: ['ring', 'bull', 'yard', 'factory', 'ship', 'station'] },
  elimination: { label: 'BRAWL', short: 'Last one standing wins the round', kind: 'ffa', map: 'ring', maps: ARENAS },
  deathmatch: { label: 'KO RUSH', short: 'First to 5 KOs · you come straight back', kind: 'ffa', map: 'bull', maps: ['bull', 'pinball', 'ship', 'station', 'yard', 'factory', 'gran'] },
  koth: { label: 'KING OF THE RING', short: 'Hold the ring alone for 30 s', kind: 'ffa', map: 'summit' },
  meteor: { label: 'METEOR SHOWER', short: 'Bombs rain down · dodge only · last one alive', kind: 'ffa', map: 'pan' },
  keepaway: { label: 'KEEP AWAY', short: 'Carry the flag for 30 s', kind: 'ffa', map: 'clover' },
  chosenone: { label: 'CHOSEN ONE', short: 'Touch the flag, then survive 30 s · kill the chosen one to take over', kind: 'ffa', map: 'crown' },
  ctf: { label: 'CAPTURE THE FLAG', short: 'Bring their flag home 3 times · yours must be home', kind: 'team', map: 'forts' },
  assault: { label: 'ASSAULT', short: 'Touch the enemy base 3 times', kind: 'team', map: 'strip' },
  conquest: { label: 'CONQUEST', short: 'Touch every flag · no flags, no respawns', kind: 'team', map: 'corners' },
  hockey: { label: 'HOCKEY', short: 'Punch the puck into their goal', kind: 'team', map: 'rink' },
  football: { label: 'FOOTBALL', short: 'Carry the ball into their end zone · 7 a touchdown', kind: 'team', map: 'gridiron' },
  egghunt: { label: 'EGG HUNT', short: 'Grab the most eggs in 60 s', kind: 'ffa', map: 'meadow' },
  race: { label: 'RACE', short: '3 laps round the islands · no shortcuts', kind: 'ffa', map: 'loop' },
  targets: { label: 'TARGET PRACTICE', short: 'Bomb the targets · bullseyes in a row score more', kind: 'ffa', map: 'range' },
  paint: { label: 'PAINT THE CLAY', short: 'Every step paints the clay your colour · most ground in 60 s wins', kind: 'ffa', map: 'meadow' },
  sumo: { label: 'CLAY SUMO', short: 'The ring shrinks · 1.5 s outside it and the clay swallows you', kind: 'ffa', map: 'crown' },
  hotclay: { label: 'HOT CLAY', short: 'Pass the burning clay by touch · whoever holds it when it pops is out', kind: 'ffa', map: 'pan' },
  freezetag: { label: 'FREEZE TAG', short: "IT freezes you with a touch · friends thaw you · last 60 s", kind: 'ffa', map: 'clover' },
  balloons: { label: 'BALLOON BRAWL', short: 'Hits pop your 3 balloons · last one flying wins', kind: 'ffa', map: 'gridiron' },
  gemrush: { label: 'GEM RUSH', short: 'Grab the gems the geyser spits · hit people to spill theirs', kind: 'ffa', map: 'dojo' },
  meltdown: { label: 'MELTDOWN', short: 'Every tile you touch cracks, then turns to lava · last one standing', kind: 'ffa', map: 'pan' },
  matrush: { label: 'MAT RUSH', short: 'Mats rise, one too few · stand on one when the stamp falls', kind: 'ffa', map: 'meadow' },
  rollingpin: { label: 'ROLLING PIN', short: 'Step on a pad to roll the pin · jump it or get flattened', kind: 'ffa', map: 'rink' },
  onslaught: { label: 'ONSLAUGHT', short: 'Survive the waves of bots together', kind: 'coop', map: 'bastion' },
  laststand: { label: 'LAST STAND', short: 'The bots never stop coming · how long can you hold out?', kind: 'coop', map: 'hill' },
  ninjafight: { label: 'NINJA FIGHT', short: 'Beat the ninja chargers as fast as you can', kind: 'coop', map: 'dojo' },
  runaround: { label: 'RUNAROUND', short: 'Stop the bots reaching the end · 10 lives', kind: 'coop', map: 'road' },
};
// The breaking stages are not only for the main game. These modes start on their own map and then go round the stages, one a round.
// back: seconds until a fallen piece grows again (nobody waits for his turn on a floor that has gone); none: the floor only gets smaller
const ROUNDS = {
  meteor: { on: ['moon', 'cake', 'volcano', 'ice'] },
  keepaway: { on: ['jelly', 'ice', 'cake', 'desert'], back: 9 },
  chosenone: { on: ['desert', 'moon', 'volcano', 'jelly'], back: 9 },
  hotclay: { on: ['volcano', 'ice', 'jelly', 'cake'] },
  freezetag: { on: ['ice', 'moon', 'cake'], back: 9 },
  balloons: { on: ['jelly', 'cake', 'moon', 'desert'], back: 12 },
};
for (const [k, r] of Object.entries(ROUNDS)) Object.assign(MODES[k], { maps: [MODES[k].map, ...r.on], back: r.back });
// the road of the thirteen giants (road.js): its own screen, its own maps; not one of the classic modes
MODES.giantroad = { label: 'GIANT ROAD', short: 'Thirteen giants, one after the other · alone or together', kind: 'boss', map: 'gran' };
/** who stands with whom in 2 VS 2: one number a player. Two people sit together and the game plays the other side; `apart` puts
 *  them on opposite sides, each with a bot. Alone you get a bot, three or four people alternate. Always two and two */
export function sides(players, apart = false) {
  const men = players.map((p, i) => (p.isBot ? -1 : i)).filter((i) => i >= 0), T = players.map((_, i) => i % 2); if (men.length === 0 || men.length > 2 || players.length < 3) return T;
  T.fill(1); T[men[0]] = 0; const mate = men.length === 2 && !apart ? men[1] : players.findIndex((p) => p.isBot); T[mate] = 0; return T;
}
MODES.teambrawl = { label: '2 VS 2', short: 'Two against two · the last team standing wins the round', kind: 'team', map: 'ring', maps: ARENAS };      // last, so that the numbers of the others stay
// the game this one comes from, as it was: fists, bombs and what lies in the boxes. No kits, no cards, no weapons, no surprises (plain)
MODES.classic = { label: 'OLD SCHOOL', short: 'Only fists, bombs and what is in the boxes · last one standing', kind: 'ffa', map: 'ring', maps: ARENAS, plain: true };
MODES.epic = { label: 'SLOW MOTION', short: 'The old school fight at half the speed · every flight is a film', kind: 'ffa', map: 'ring', maps: ARENAS, plain: true, slow: 0.5 };
MODES.sky = { label: 'SKY FIGHT', short: 'Everybody has wings · JUMP beats them, drop your bombs on their heads', kind: 'ffa', map: 'sky', plain: true };
/** SLOW MOTION: the same rules, the clock at this speed. No match longer than so many rounds */
export const SLOW = 0.5, SLOW_ROUNDS = 2;
/** the modes where the last one (or the last team) standing takes the round */
export const STAND = new Set(['elimination', 'teambrawl', 'classic', 'epic', 'sky']);
export const MODE_KEYS = Object.keys(MODES).filter((k) => k !== 'giantroad');
/** the fights on the menus: eight, each a different way to fight. rounds: never more than this many to win a match.
 *  The rest of MODES stays: the mini games are made of them, and their numbers are places in MODE_KEYS. Why these eight, with
 *  the measurements: docs/specs/2026-12-25-copied-and-modes-design.md. SLOW MOTION (settings.slow) is a switch on any of them */
export const FIGHTS = [
  { k: 'elimination', icon: '🥊', color: '#ff5a4a' }, { k: 'teambrawl', icon: '🤝', color: '#4fa8ff' }, { k: 'classic', icon: '👊', color: '#ff8a3a' }, { k: 'sky', icon: '🪽', color: '#9ad8ff' }, { k: 'deathmatch', icon: '💥', color: '#ffb02e', rounds: 1 }, { k: 'colossus', icon: '🗿', color: '#c46aff', rounds: 1 },
  { k: 'laststand', icon: '🛡️', color: '#4ad15a', rounds: 1 }, { k: 'giantroad', icon: '🏔️', color: '#e07a3a', rounds: 1 },
];
// THE FIGHT (elimination, 'BRAWL') is the game; the other FIGHTS and the MINI GAMES (minis.js) are one press behind it.
// Online, opts.mode is a place in MODE_KEYS, -1 = the mini games, -2 = the GIANT ROAD.
