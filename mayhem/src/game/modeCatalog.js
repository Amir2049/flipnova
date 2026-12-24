// The mode list: label, one-line rule, kind and map. No imports, so every rules file can read it.
// every mode, its kind (free-for-all / two teams / co-op against bots) and its own map (src/game/maps/<map>.json)
export const MODES = {
  // the main game (feast.js). A new world every round, always in this order
  feast: { label: 'FEED THE BEAST', short: 'Throw them in his mouth · first to 7 bites wins', kind: 'ffa', map: 'cake', maps: ['cake', 'volcano', 'jelly', 'ice', 'moon', 'desert'] },
  // its sisters: the same beasts, other games (bebeast.js, wishes.js, raise.js)
  bebeast: { label: 'BE THE BEAST', short: 'Everybody has a turn as the monster · eat the others · most points wins', kind: 'ffa', map: 'cake', maps: ['cake', 'volcano', 'jelly', 'ice', 'moon', 'desert'] },
  wishes: { label: 'BEAST WISHES', short: 'Every beast wants something else · bring it to him', kind: 'ffa', map: 'cake', maps: ['cake', 'volcano', 'jelly', 'ice', 'moon', 'desert'] },
  raise: { label: 'RAISE YOUR BEAST', short: 'Feed your egg clay · then ride what hatched · the biggest wins', kind: 'ffa', map: 'cake', maps: ['cake', 'volcano', 'jelly', 'ice', 'moon', 'desert'] },
  colossus: { label: 'COLOSSUS', short: 'Punch clay off them · scoop it up · become the giant', kind: 'ffa', map: 'cake', maps: ['cake', 'volcano', 'jelly', 'ice', 'moon', 'desert'] },
  elimination: { label: 'ELIMINATION', short: 'Last one standing wins the round', kind: 'ffa', map: 'gran' },
  deathmatch: { label: 'DEATHMATCH', short: 'First to 5 KOs · instant respawn', kind: 'ffa', map: 'pines' },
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
  laststand: { label: 'LAST STAND', short: 'Bots never stop coming · score as much as you can', kind: 'coop', map: 'hill' },
  ninjafight: { label: 'NINJA FIGHT', short: 'Beat the ninja chargers as fast as you can', kind: 'coop', map: 'dojo' },
  runaround: { label: 'RUNAROUND', short: 'Stop the bots reaching the end · 10 lives', kind: 'coop', map: 'road' },
};
// The breaking stages are not only for the main game. These modes start on their own map and then go round the stages, one a round.
// back: seconds until a fallen piece grows again (nobody waits for his turn on a floor that has gone); none: the floor only gets smaller
const ROUNDS = {
  elimination: { on: ['cake', 'volcano', 'ice', 'jelly', 'desert', 'moon'] },
  deathmatch: { on: ['volcano', 'jelly', 'moon', 'cake', 'desert', 'ice'], back: 11 },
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
export const MODE_KEYS = Object.keys(MODES).filter((k) => k !== 'giantroad');
// What the lobby and the online room offer: the beast games (0 up to MAIN), the GIANT ROAD (-2), a playlist of mini games (-1), or one classic mode of your choice (MAIN and up).
export const MAIN = MODE_KEYS.indexOf('colossus');
export const isClassic = (m) => m >= MAIN;
export const gameLabel = (m) => (m === -2 ? 'GAME: GIANT ROAD' : m < 0 ? 'GAME: ★ MINI GAMES' : m < MAIN ? 'GAME: ' + MODES[MODE_KEYS[m]].label : 'GAME: CLASSIC');
export const nextGame = (m) => (m === -2 ? -1 : m < 0 ? MAIN : m < MAIN - 1 ? m + 1 : m < MAIN ? -2 : 0);
export const modeLabel = (m) => `${MODES[MODE_KEYS[m]].label}${{ ffa: '', team: ' · TEAMS', coop: ' · CO-OP' }[MODES[MODE_KEYS[m]].kind]}`;
export const nextClassic = (m) => (m + 1 >= MODE_KEYS.length ? MAIN : m + 1);
