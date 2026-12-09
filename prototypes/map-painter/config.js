// PROTOTYPE - NOT FOR PRODUCTION
// Question: Does "the line you draw becomes real", with little ink, make every line a magic decision?
// Date: 2026-12-09
// Every tuning value lives here, each with value, min, max and step. The game reads them live
// through tune.<name> (index.html).
window.CONFIG = {
  seed: 7, // every gameplay random call reads rng(), seeded from this (or ?seed= in the address)
  volume: { value: 0.6, min: 0, max: 1, step: 0.05 },
  music_volume: { value: 0.45, min: 0, max: 1, step: 0.05 },
  // the pen (map pixels; the map is 960 x 600)
  bridge_cost: { value: 1, min: 0.2, max: 3, step: 0.05 },   // ink per pixel of bridge line
  river_cost: { value: 1.4, min: 0.2, max: 3, step: 0.05 },  // ink per pixel of river line
  mount_cost: { value: 1, min: 0.2, max: 3, step: 0.05 },    // ink per pixel of mountain line
  house_cost: { value: 1, min: 0.2, max: 3, step: 0.05 },    // ink per pixel when drawing houses
  bridge_width: { value: 13, min: 6, max: 30, step: 1 },     // brush radius in pixels
  river_width: { value: 15, min: 6, max: 30, step: 1 },
  mount_width: { value: 14, min: 6, max: 30, step: 1 },
  min_stroke: { value: 14, min: 0, max: 60, step: 1 },       // shorter lines are ignored (a tap costs nothing)
  trace_tolerance: { value: 9, min: 3, max: 20, step: 1 },   // how close a house line must be to the dotted outline
  trace_needed: { value: 0.72, min: 0.3, max: 1, step: 0.01 },// share of an outline to cover before the house returns
  // the people (pixels per second)
  villager_speed: { value: 46, min: 10, max: 150, step: 1 },
  soldier_speed: { value: 50, min: 10, max: 150, step: 1 },
  catch_radius: { value: 11, min: 4, max: 30, step: 1 },
  home_radius: { value: 34, min: 10, max: 80, step: 1 },     // how close to the village counts as home
  // the king's eraser
  eraser_radius: { value: 46, min: 10, max: 120, step: 1 },
  eraser_period: { value: 9, min: 2, max: 30, step: 0.5 },   // seconds for one sweep there and back
  // story and help
  hint_time: { value: 35, min: 5, max: 200, step: 5 },       // seconds before the map shows a ghost line
  type_speed: { value: 38, min: 5, max: 200, step: 1 },      // letters per second in the map's words
  // feel
  shake_scale: { value: 1, min: 0, max: 2, step: 0.05 },
  glow_time: { value: 0.7, min: 0, max: 3, step: 0.05 },     // seconds a new line shines as it becomes real
};
