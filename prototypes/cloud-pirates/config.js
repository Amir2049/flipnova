// PROTOTYPE - NOT FOR PRODUCTION
// Question: Do firing crew members of different sizes, plus castles that hang from balloons, feel more fun than plain tower toppling?
// Date: 2026-12-08
// Every tuning value lives here, each with value, min, max and step. The game reads them live
// through tune.<name> (index.html); the tweak panel, an add-on, writes them back here.
window.CONFIG = {
  seed: 1, // every gameplay random call reads rng(), seeded from this (or ?seed= in the address)
  volume: { value: 0.5, min: 0, max: 1, step: 0.05 },

  // --- The shot ---
  gravity: { value: 1300, min: 400, max: 3000, step: 50 },          // px/s^2
  max_speed: { value: 1450, min: 600, max: 2200, step: 25 },        // px/s at full pull
  max_drag: { value: 170, min: 80, max: 300, step: 5 },             // screen px of pull for full power
  aim_preview: { value: 0.4, min: 0.2, max: 2, step: 0.05 },       // s of flight shown as dots
  restitution: { value: 0.32, min: 0, max: 0.9, step: 0.02 },       // bounce off blocks
  friction: { value: 0.82, min: 0.3, max: 1, step: 0.02 },          // tangential speed kept on contact

  // --- Damage ---
  impact_scale: { value: 600, min: 200, max: 1500, step: 25 },      // damage = mass * impact speed / this
  min_impact: { value: 70, min: 0, max: 300, step: 10 },            // px/s; slower touches do nothing
  hp_wood: { value: 2, min: 0.5, max: 8, step: 0.25 },
  hp_ice: { value: 0.8, min: 0.2, max: 4, step: 0.1 },
  hp_iron: { value: 6, min: 2, max: 20, step: 0.5 },
  iron_min_hit: { value: 2.2, min: 0, max: 8, step: 0.1 },          // smaller hits on iron do nothing
  golem_min_hit: { value: 3.6, min: 1, max: 10, step: 0.1 },        // steam golems ignore smaller hits
  shield_factor: { value: 0.25, min: 0, max: 1, step: 0.05 },       // a marine's shield keeps this much
  admiral_hp: { value: 6, min: 2, max: 20, step: 1 },
  barrel_radius: { value: 160, min: 60, max: 320, step: 10 },       // px
  barrel_damage: { value: 6, min: 1, max: 15, step: 0.5 },
  fall_damage_speed: { value: 520, min: 200, max: 1200, step: 20 }, // px/s; falling faster than this hurts

  // --- Castles ---
  tilt_angle: { value: 0.42, min: 0.1, max: 1.2, step: 0.02 },      // rad a deck tips when a balloon is lost
  tilt_speed: { value: 1.6, min: 0.3, max: 5, step: 0.1 },          // rad/s
  slide_speed: { value: 150, min: 0, max: 400, step: 10 },          // px/s things slide down a tipped deck
  deck_spin: { value: 0.7, min: 0, max: 3, step: 0.05 },            // rad/s a falling deck turns

  // --- Crew abilities ---
  split_spread: { value: 0.22, min: 0.05, max: 0.6, step: 0.01 },   // rad between Fitfit's three
  glide_time: { value: 1.3, min: 0.3, max: 3, step: 0.1 },          // s
  glide_gravity: { value: 0.12, min: 0, max: 1, step: 0.02 },       // share of gravity while gliding
  glide_speed: { value: 820, min: 300, max: 1500, step: 20 },       // px/s forward while gliding
  roll_boost: { value: 1.35, min: 1, max: 2.5, step: 0.05 },        // Barmil's speed on curling up
  roll_bounce: { value: 0.78, min: 0.3, max: 1, step: 0.02 },       // restitution while rolling
  roll_bounces: { value: 3, min: 1, max: 8, step: 1 },
  slam_speed: { value: 1500, min: 600, max: 2600, step: 50 },       // px/s straight down
  slam_power: { value: 1.6, min: 1, max: 3, step: 0.1 },            // damage multiplier while slamming
  slam_radius: { value: 120, min: 40, max: 260, step: 10 },         // shockwave on landing

  // --- Feel ---
  hitstop: { value: 0.05, min: 0, max: 0.2, step: 0.01 },           // s frozen on a big hit
  shake: { value: 12, min: 0, max: 30, step: 1 },                   // px at the biggest hit
  last_slowmo: { value: 0.35, min: 0.1, max: 1, step: 0.05 },       // time scale when the last enemy falls
  settle_time: { value: 0.7, min: 0.2, max: 3, step: 0.1 },         // s of calm before a shot is judged
  settle_max: { value: 4.5, min: 1, max: 10, step: 0.5 },           // s; judge anyway after this
  flight_zoom: { value: 0.85, min: 0.4, max: 1.4, step: 0.05 },

  // --- Crew: weight and size (size is the collision radius in px) ---
  fitfit_mass: { value: 1, min: 0.3, max: 4, step: 0.1 },
  fitfit_size: { value: 18, min: 10, max: 30, step: 1 },
  shara_mass: { value: 1.2, min: 0.3, max: 4, step: 0.1 },
  shara_size: { value: 20, min: 10, max: 32, step: 1 },
  barmil_mass: { value: 2.2, min: 0.5, max: 6, step: 0.1 },
  barmil_size: { value: 25, min: 14, max: 40, step: 1 },
  hamoud_mass: { value: 5, min: 1, max: 12, step: 0.25 },
  hamoud_size: { value: 36, min: 20, max: 56, step: 1 },

  // --- Enemies and balloons ---
  bot_hp: { value: 1, min: 0.25, max: 6, step: 0.25 },
  marine_hp: { value: 2, min: 0.5, max: 8, step: 0.25 },
  golem_hp: { value: 3, min: 1, max: 12, step: 0.5 },
  armor_hit: { value: 2.4, min: 0.5, max: 8, step: 0.1 },        // an iron-banded balloon pops only from a hit this hard
  move_amp: { value: 70, min: 0, max: 200, step: 5 },           // px the moving fortress rises and sinks
  move_speed: { value: 1.1, min: 0.2, max: 4, step: 0.1 },      // rad/s

  // --- The voyage: a sailing battle (after play) ---
  sail_speed: { value: 90, min: 0, max: 300, step: 5 },          // px/s the sky and clouds stream past
  drift_speed: { value: 26, min: 5, max: 80, step: 1 },          // px/s castles drift toward the ship
  ship_lift: { value: 230, min: 60, max: 500, step: 10 },        // px/s the ship climbs or sinks
  alt_min: { value: -170, min: -300, max: 0, step: 10 },         // highest the ship can climb (px)
  alt_max: { value: 70, min: 0, max: 150, step: 10 },            // lowest it can sink (px)
  stretch: { value: 0.14, min: 0, max: 0.4, step: 0.01 },       // crew stretch along flight at full speed
  squash: { value: 0.35, min: 0, max: 0.6, step: 0.01 },        // crew squash on a hard hit
  punch_zoom: { value: 0.05, min: 0, max: 0.15, step: 0.01 },   // camera zoom toward a hard hit
  foe_walk: { value: 22, min: 0, max: 60, step: 1 },      // px/s an enemy paces its floor
  foe_range: { value: 26, min: 0, max: 80, step: 2 },     // px an enemy strays from its post
  foe_hop: { value: 200, min: 0, max: 500, step: 10 },    // px/s jump when a crew member is in the air
  topple_dmg: { value: 1.2, min: 0, max: 5, step: 0.1 },  // hp a second an enemy loses lying knocked flat
  alarm_dist: { value: 260, min: 0, max: 600, step: 10 },  // px a crew member comes before an enemy panics
  throw_interval: { value: 4.2, min: 1.5, max: 10, step: 0.1 }, // s between a bomber's throws
  throw_windup: { value: 0.7, min: 0.2, max: 2, step: 0.05 },   // s a bomber winds up (your warning)
  fix_time: { value: 3.5, min: 1, max: 10, step: 0.1 },         // s a repairer needs per broken block
  wind_max: { value: 300, min: 0, max: 800, step: 10 },         // px/s^2 strongest wind on the crew in flight
  proj_density: { value: 2.5, min: 0.2, max: 4, step: 0.1 },
  block_density: { value: 0.7, min: 0.2, max: 4, step: 0.1 },
  blast_push: { value: 700, min: 0, max: 2000, step: 50 },
  phys_damage: { value: 1, min: 0.2, max: 4, step: 0.1 },
  ship_deck: { value: 0.62, min: 0.4, max: 0.8, step: 0.01 },  // where the painted ship's deck rail sits, as a share of its height
  hull: { value: 5, min: 1, max: 10, step: 1 },                  // hull planks; zero sinks the ship
  reload_time: { value: 0.9, min: 0.2, max: 3, step: 0.1 },      // s before the next crew member is in the cannon
  gun_hp: { value: 2.5, min: 0.5, max: 10, step: 0.25 },
  gun_warn: { value: 1.5, min: 0.4, max: 4, step: 0.1 },         // s a castle cannon glows before it fires
  gun_interval: { value: 5, min: 1.5, max: 12, step: 0.5 },      // s between its shots
  gun_first: { value: 3, min: 0.5, max: 10, step: 0.5 },         // s after it arrives before its first shot
  shell_time: { value: 1.8, min: 0.8, max: 3.5, step: 0.1 },     // s a cannonball flies to where the ship was
  shell_size: { value: 13, min: 6, max: 30, step: 1 },
  ram_damage: { value: 2, min: 0, max: 5, step: 1 },             // planks lost when a manned castle reaches the ship
  repair_on_clear: { value: 1, min: 0, max: 3, step: 1 },        // planks the Captain patches when a castle falls
};
