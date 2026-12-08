// PROTOTYPE - NOT FOR PRODUCTION
// Question: Do floors with their own physics rule, taught then twisted, make satisfying aha puzzles in a short session?
// Date: 2026-12-08
// Every tuning value lives here, each with value, min, max and step. The game reads them live
// through tune.<name> (index.html); the tweak panel, an add-on, writes them back here.
window.CONFIG = {
  seed: 1, // every gameplay random call reads rng(), seeded from this (or ?seed= in the address)
  volume: { value: 0.5, min: 0, max: 1, step: 0.05 },
  // movement (metres, seconds)
  walk_speed: { value: 4.2, min: 2, max: 8, step: 0.1 },      // m/s
  run_speed: { value: 6.6, min: 3, max: 12, step: 0.1 },      // m/s with Shift
  ground_accel: { value: 42, min: 5, max: 120, step: 1 },     // m/s² toward the wanted speed on the ground
  air_accel: { value: 14, min: 0, max: 60, step: 1 },         // m/s² in the air
  gravity: { value: 22, min: 5, max: 50, step: 0.5 },         // m/s² along the zone's arrow
  jump_speed: { value: 8, min: 3, max: 15, step: 0.1 },       // m/s, a short hop (about 1.45 m)
  max_fall: { value: 28, min: 5, max: 60, step: 1 },          // m/s
  crate_friction: { value: 9, min: 0, max: 40, step: 0.5 },   // m/s² a pushed crate slows by
  // camera
  cam_dist: { value: 5.2, min: 2, max: 12, step: 0.1 },       // metres behind the courier
  cam_pitch: { value: 0.32, min: -0.4, max: 1.2, step: 0.02 },// radians, starting tilt
  cam_turn: { value: 2.4, min: 0.5, max: 6, step: 0.1 },      // rad/s with the arrow keys
  mouse_turn: { value: 0.006, min: 0.001, max: 0.02, step: 0.001 }, // rad per pixel dragged
  roll_speed: { value: 3.2, min: 0.5, max: 12, step: 0.1 },   // rad/s the camera rolls to a new up
  fov: { value: 62, min: 40, max: 90, step: 1 },              // degrees
  // the rules
  use_radius: { value: 3.4, min: 1, max: 5, step: 0.1 },      // metres from a switch to press it
  echo_seconds: { value: 6, min: 2, max: 12, step: 0.5 },     // longest recording
  timer_door: { value: 2.5, min: 0.5, max: 10, step: 0.1 },   // seconds a timed door stays open
  door_speed: { value: 4, min: 0.5, max: 20, step: 0.5 },     // door opens / closes per second (fraction)
  void_depth: { value: 14, min: 4, max: 40, step: 1 },        // metres out of a room before you are put back
  hint_time: { value: 90, min: 10, max: 300, step: 5 },       // seconds in a room before the Attendant hints
  line_time: { value: 4.2, min: 1, max: 10, step: 0.1 },      // seconds each subtitle stays
  // feel (game-feel pass): every strength can be turned down or off
  shake_scale: { value: 1, min: 0, max: 2, step: 0.05 },      // 0 turns camera shake off
  flash_scale: { value: 1, min: 0, max: 1.5, step: 0.05 },    // 0 turns screen flashes off
  fov_kick: { value: 12, min: 0, max: 30, step: 1 },          // degrees added on a gravity change, easing back
  slowmo_time: { value: 0.22, min: 0, max: 1, step: 0.02 },   // real seconds of slow motion on a gravity change
  slowmo_scale: { value: 0.35, min: 0.1, max: 1, step: 0.05 },// game speed during it
  squash: { value: 0.28, min: 0, max: 0.6, step: 0.02 },      // landing squash / jump stretch
  music_volume: { value: 0.55, min: 0, max: 1, step: 0.05 },  // the floor's music, under the sounds
  ride_time: { value: 5.5, min: 1, max: 15, step: 0.5 },      // seconds of each elevator ride
};
