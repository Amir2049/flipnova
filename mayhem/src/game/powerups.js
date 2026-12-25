// Bomb types and power-ups, ported from Ballistica (MIT, Eric Froemling and contributors):
//   bascenev1lib/actor/bomb.py      - bomb types, radius/magnitude multipliers, arming, sticky, ice freeze
//   bascenev1lib/actor/spaz.py      - power-up effects, 20 s wear-off, shield 650 hp + 500 spillover, curse 5 s
//   bascenev1/_powerup.py           - default power-up distribution
// Only rules and numbers are ported; every model, texture and sound is our own.

/** Bomb types (bomb.py). rMul/magMul multiply our base blast; fuse null = no fuse. */
export const BOMB_TYPES = {
  normal: { proto: 'bomb', fuse: 3.0, rMul: 1.0, magMul: 1.0 },
  ice: { proto: 'bomb_ice', fuse: 3.0, rMul: 1.2, magMul: 0.5, freeze: 5.0 },
  sticky: { proto: 'bomb_sticky', fuse: 3.0, rMul: 1.0, magMul: 1.0, sticky: true },
  impact: { proto: 'bomb_impact', fuse: 20.0, rMul: 0.7, magMul: 1.0, impact: true, warn: 1.7 },
  land_mine: { proto: 'land_mine', fuse: null, rMul: 0.7, magMul: 2.5, mine: true, armAfter: 1.25 },
};

export const WEAR_OFF = 20;            // POWERUP_WEAR_OFF_TIME = 20000 ms
export const SHIELD_HP = 650;          // shield_hitpoints_max
export const SHIELD_SPILLOVER = 500;   // max_shield_spillover_damage
export const CURSE_TIME = 5.0;         // curse_time
export const MINES_MAX = 3;            // set_land_mine_count(min(count + 3, 3))

/** Default distribution (_powerup.py), mapped to our kind names. */
export const POWERUP_DIST = [
  ['bombs', 3],    // triple_bombs
  ['ice', 3],      // ice_bombs
  ['gloves', 3],   // punch
  ['impact', 3],   // impact_bombs
  ['mines', 2],    // land_mines
  ['sticky', 3],   // sticky_bombs
  ['shield', 2],
  ['health', 1],
  ['curse', 1],
];

export const POWERUP_LABEL = {
  bombs: 'TRIPLE BOMBS!', ice: 'ICE BOMBS!', gloves: 'BOXING GLOVES!', impact: 'IMPACT BOMBS!', mines: 'LAND MINES!',
  sticky: 'STICKY BOMBS!', shield: 'SHIELD!', health: 'PATCHED UP!', curse: 'CURSED!',
};
export const POWERUP_COLOR = {
  bombs: 0x5a6aff, ice: 0x9fdcff, gloves: 0xff5a4a, impact: 0x4a4650, mines: 0xe8433a, sticky: 0x6fbf3a,
  shield: 0x62b6ee, health: 0x6fdc6a, curse: 0x8b52c4,
};

/** Pick a kind by weight (get_random_powerup_type). */
export function pickPowerup(rng, last = null) {
  const bag = [];
  for (const [k, w] of POWERUP_DIST) for (let i = 0; i < w; i++) bag.push(k);
  let k = rng.pick(bag);
  if (last === 'curse') return 'health';      // powerupbox.py: a curse is always followed by a cure
  // the original avoids giving the same curse/health twice in a row
  if ((k === 'curse' || k === 'health') && k === last) k = rng.pick(bag.filter((x) => x !== last));
  return k;
}

/** Apply a power-up to a fighter (spaz.py handlemessage(PowerupMessage)). */
export function applyPowerup(f, kind) {
  const b = f.buffs;
  switch (kind) {
    case 'bombs': b.bombs = WEAR_OFF; break;
    case 'gloves': b.gloves = WEAR_OFF; break;
    case 'ice': case 'sticky': case 'impact': b.type = kind; b.typeT = WEAR_OFF; break;
    case 'mines': b.mines = Math.min(b.mines + 3, MINES_MAX); break;
    case 'shield': b.shield = SHIELD_HP; break;
    case 'health': f.hp = 1000; b.curseT = 0; f.clay?.heal(); break;   // health also lifts a curse; the clay smooths out
    case 'curse': if (b.curseT <= 0) b.curseT = CURSE_TIME; break;
  }
}

/**
 * Shield absorbs a hit (spaz.py HitMessage). Returns the fraction of the hit that still lands
 * (0 = fully absorbed, 1 = no shield).
 */
export function shieldAbsorb(f, dmg) {
  const b = f.buffs;
  if (b.shield <= 0) return 1;
  b.shield -= dmg;
  if (b.shield > 0) return 0;
  const leftover = -b.shield;
  b.shield = 0;
  if (leftover <= SHIELD_SPILLOVER) return 0;   // a clean "shield pops" event
  return (leftover - SHIELD_SPILLOVER) / dmg;
}
