// PROTOTYPE - NOT FOR PRODUCTION
// Question: Can an arcade 5-a-side football game in the browser feel big, fast and legendary?
// Date: 2026-12-09
// Every tuning value lives here, each with value, min, max and step. The game reads them live through tune.X.
window.CONFIG = {
  seed: 11,
  volume: { value: 0.7, min: 0, max: 1, step: 0.05 },
  match_seconds: { value: 180, min: 30, max: 900, step: 10 },   // real seconds for the 90 minutes on the clock
  // players (metres, seconds)
  run_speed: { value: 6.4, min: 3, max: 12, step: 0.1 },
  sprint_speed: { value: 8.6, min: 4, max: 14, step: 0.1 },
  dribble_slow: { value: 0.88, min: 0.5, max: 1, step: 0.01 },   // speed share while carrying the ball
  accel: { value: 26, min: 5, max: 80, step: 1 },
  turn_rate: { value: 11, min: 2, max: 30, step: 0.5 },          // how fast a player turns to face where he runs (rad/s)
  control_radius: { value: 0.95, min: 0.4, max: 2, step: 0.05 },
  tackle_range: { value: 1.7, min: 0.8, max: 3, step: 0.05 },
  tackle_success: { value: 0.62, min: 0, max: 1, step: 0.01 },
  slide_speed: { value: 10.5, min: 4, max: 16, step: 0.1 },
  skill_time: { value: 0.38, min: 0.1, max: 1, step: 0.02 },     // the side-step skill move
  // ball
  gravity: { value: 13, min: 5, max: 20, step: 0.1 },            // a bit floatier than earth, for arcade arcs
  bounce: { value: 0.55, min: 0, max: 0.95, step: 0.01 },
  roll_friction: { value: 2.6, min: 0.5, max: 8, step: 0.1 },    // m/s² on the grass
  air_drag: { value: 0.012, min: 0, max: 0.05, step: 0.001 },
  curve: { value: 9, min: 0, max: 30, step: 0.5 },               // sideways pull of spin
  pass_speed_min: { value: 11, min: 5, max: 25, step: 0.5 },
  shot_speed_min: { value: 19, min: 10, max: 35, step: 0.5 },
  shot_speed_max: { value: 31, min: 15, max: 45, step: 0.5 },
  shot_charge: { value: 0.9, min: 0.2, max: 2, step: 0.05 },     // seconds to full power
  legend_speed: { value: 38, min: 20, max: 60, step: 0.5 },
  // AI
  cpu_skill: { value: 0.62, min: 0.1, max: 1, step: 0.01 },      // reaction, tackling and decision quality of the CPU team
  keeper_reach: { value: 2.3, min: 1, max: 4, step: 0.05 },
  keeper_reaction: { value: 0.16, min: 0, max: 0.6, step: 0.01 },
  // legend meter
  legend_per_pass: { value: 0.09, min: 0, max: 1, step: 0.01 },
  legend_per_tackle: { value: 0.14, min: 0, max: 1, step: 0.01 },
  legend_per_skill: { value: 0.12, min: 0, max: 1, step: 0.01 },
  legend_keeper_save: { value: 0.12, min: 0, max: 1, step: 0.01 },// chance the keeper stops a legend shot
  // feel
  bloom: { value: 0.55, min: 0, max: 2, step: 0.05 },
  shake_scale: { value: 1, min: 0, max: 2, step: 0.05 },
  hitstop: { value: 0.06, min: 0, max: 0.2, step: 0.01 },        // freeze on a hard shot
  slowmo_goal: { value: 0.35, min: 0.1, max: 1, step: 0.05 },
  replay_seconds: { value: 4.5, min: 0, max: 8, step: 0.5 },
  shadow_quality: { value: 2048, min: 512, max: 4096, step: 512 },
};
