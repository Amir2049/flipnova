// Writes the per-mode map layouts to src/game/maps/<id>.json (same schema as src/game/arenaLayout.json, plus
// `points` for the modes). Blender (tools/blender/build_maps.py) builds each map's set from its file, and the
// game reads the same file for colliders, AI and the mode rules.
//   node tools/maps/make_maps.mjs
// Every point a mode uses is checked to stand on solid ground (ArenaShape), so a bad edit fails here.
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
import { ArenaShape } from '../../src/game/arenaShape.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const OUT = path.join(ROOT, 'src/game/maps');
fs.mkdirSync(OUT, { recursive: true });

const R = (a) => Math.round(a * 100) / 100;
const pine = (x, z, s = 1.1, rot = 0.3) => ({ type: 'pine', pos: [x, 0, z], rot, scale: s, col: { cyl: [0.3, 1.4] } });
const rock = (x, z, s = 1.0, rot = 0.4) => ({ type: 'rock', pos: [x, 0, z], rot, scale: s, col: { sphere: 0.6 } });
const crate = (x, z, rot = 0) => ({ type: 'crate', pos: [x, 0.45, z], rot });
const barrel = (x, z, rot = 0) => ({ type: 'barrel', pos: [x, 0.45, z], rot });
const shroom = (x, z) => ({ type: 'mushroom', pos: [x, 0, z], radius: 0.95, power: 15.5 });
const bed = (x, z, r = 1.2) => ({ pos: [x, 0, z], r });
const RING = { pos: [0, 0, -0.4], half: 3.4, n: 5, h: 0.4, skirt: 1.2, post: 2.7, ropes: { heights: [0.34, 0.62, 0.9], slowPass: 3.2, rebound: [5.5, 13.0], lift: 1.6 } };
const ringPosts = (R0) => [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sz], i) => ({ type: 'post', pos: [R0.pos[0] + sx * R0.post, R0.h + 0.02, R0.pos[2] + sz * R0.post], rot: 0, pad: i % 2, col: { cyl: [0.14, 0.42] } }));
const zone = (x0, x1, z0, z1, w = 1) => ({ rect: [[x0, x1], [z0, z1]], w });
const isl = (a, b, n, extra = {}) => ({ a, b, n, top: 0, rim: 0.35, depth: 6.5, ...extra });
const islet = (cx, cz, a, b, n = 2.4, depth = 3.8) => ({ c: [cx, cz], a, b, n, depth });
const bridge = (from, to, hw = 0.75) => ({ from, to, hw });

const MAPS = {
  // Deathmatch: a round meadow full of cover
  pines: {
    name: 'Pine Hollow', island: isl(11.5, 8.6, 2.3),
    static: [pine(-6.5, -3.5, 1.2), pine(-5.6, -4.6, 1.0), pine(6.2, 3.0, 1.2), pine(7.1, 2.0, 0.95), pine(0.4, -6.4, 1.1), pine(-1.2, 5.6, 1.05), rock(-3.0, 1.2, 1.2), rock(3.4, -2.0, 1.1), rock(8.0, -4.0, 1.0), rock(-8.6, 3.2, 1.0)],
    dynamic: [crate(-2.6, -2.0, 0.3), crate(2.4, 2.6, -0.4), barrel(-6.0, 1.8), barrel(5.4, -3.0)],
    bouncers: [shroom(0, 0.4)], clayBeds: [bed(-4.4, 4.4), bed(4.6, -5.0), bed(9.0, 1.0, 1.0)],
    spawns: [[-8.5, 0, 0], [8.5, 0, 0], [0, 0, -6.8], [0, 0, 6.6]],
    powerupZones: [zone(-8, 8, -6, 6)],
  },
  // King of the Ring: a small summit around the ring, four ledges on bridges
  summit: {
    name: 'Ring Summit', island: isl(8.6, 6.8, 2.6), ring: RING,
    islets: [islet(-14.5, -3.5, 2.6, 2.2), islet(14.5, -3.5, 2.6, 2.2)],
    bridges: [bridge([-12.0, -3.5], [-8.2, -3.5], 0.7), bridge([8.2, -3.5], [12.0, -3.5], 0.7)],
    static: [...ringPosts(RING), pine(-7.2, 3.6, 1.0), pine(7.4, 3.4, 1.0), rock(-14.6, -4.6, 0.9), rock(14.6, -4.6, 0.9)],
    dynamic: [crate(-5.8, 4.2, 0.2), barrel(5.8, 4.4)], bouncers: [], clayBeds: [bed(-6.0, -4.0, 1.0), bed(6.0, -4.2, 1.0)],
    spawns: [[-6.4, 0, 2.2], [6.4, 0, 2.2], [-14.5, 0, -3.0], [14.5, 0, -3.0]],
    powerupZones: [zone(-7, 7, -5.5, 5), zone(-16, -13, -5, -2, 0.5), zone(13, 16, -5, -2, 0.5)],
  },
  // Meteor Shower: a wide open pan, nowhere to hide
  pan: {
    name: 'Open Pan', island: isl(11.8, 6.6, 2.1),
    static: [rock(-10.4, -1.2, 0.9), rock(10.2, 1.4, 0.9)], dynamic: [], bouncers: [], clayBeds: [bed(-4.0, 0.0, 1.4), bed(4.2, 0.6, 1.4)],
    spawns: [[-6, 0, -2], [6, 0, -2], [-6, 0, 2.5], [6, 0, 2.5]], powerupZones: [zone(-8, 8, -4, 4)],
  },
  // Keep Away: a hub with three ledges, the flag in the middle
  clover: {
    name: 'Clover Rock', island: isl(7.0, 5.6, 2.4),
    islets: [islet(-13.6, 0.6, 3.2, 2.8), islet(13.6, 0.6, 3.2, 2.8), islet(0, -12.0, 3.4, 2.0, 2.6, 3.4)],
    bridges: [bridge([-10.4, 0.6], [-6.8, 0.6]), bridge([6.8, 0.6], [10.4, 0.6]), bridge([0, -9.9], [0, -5.5])],
    static: [pine(-4.6, -3.0, 1.0), pine(4.8, -3.2, 1.0), rock(-13.8, 2.6, 0.9), rock(13.6, 2.6, 0.9)],
    dynamic: [crate(-3.4, 3.2, 0.4), barrel(3.6, 3.4)], bouncers: [shroom(-13.6, -0.6), shroom(13.6, -0.6)], clayBeds: [bed(0, 3.6, 1.0)],
    spawns: [[-13.6, 0, 1.0], [13.6, 0, 1.0], [-4.6, 0, 2.0], [4.6, 0, 2.0]], powerupZones: [zone(-5, 5, -4, 4), zone(-15, -12, -1, 2, 0.5), zone(12, 15, -1, 2, 0.5)],
  },
  // Chosen One: a rounded diamond with a crown stand in the middle
  crown: {
    name: 'Crown Isle', island: isl(11.2, 8.4, 1.6),
    static: [pine(-5.4, -4.4, 1.1), pine(5.4, -4.4, 1.1), pine(-5.2, 3.8, 1.0), pine(5.4, 3.8, 1.0), rock(-8.4, 0.4, 0.9), rock(8.4, 0.2, 0.9)],
    dynamic: [crate(-2.6, 5.2, 0.2), crate(2.8, -5.4, -0.3)], bouncers: [shroom(0, -5.2)], clayBeds: [bed(-3.4, 0, 1.0), bed(3.4, 0, 1.0)],
    spawns: [[-8.6, 0, -1.6], [8.6, 0, -1.6], [0, 0, 5.8], [0, 0, -6.4]], powerupZones: [zone(-7, 7, -5, 5)],
  },
  // Capture the Flag: two fort islands, a midfield and two bridges
  forts: {
    name: 'Twin Forts', island: isl(4.6, 4.2, 2.4),
    islets: [islet(-13.2, 0, 4.8, 6.0, 2.6, 5.0), islet(13.2, 0, 4.8, 6.0, 2.6, 5.0)],
    bridges: [bridge([-8.6, -2.6], [-3.6, -2.6], 0.85), bridge([3.6, -2.6], [8.6, -2.6], 0.85), bridge([-8.6, 2.6], [-3.6, 2.6], 0.85), bridge([3.6, 2.6], [8.6, 2.6], 0.85)],
    static: [rock(-11.0, -3.6, 1.0), rock(-11.0, 3.6, 1.0), rock(11.0, -3.6, 1.0), rock(11.0, 3.6, 1.0), pine(-15.4, -4.4, 1.0), pine(15.4, 4.4, 1.0)],
    dynamic: [crate(0, -1.6, 0.4), barrel(0, 1.8)], bouncers: [shroom(0, 0)], clayBeds: [bed(-13.4, 3.8, 0.9), bed(13.4, -3.8, 0.9)],
    spawns: [[-14.2, 0, -2], [14.2, 0, -2], [-14.2, 0, 2], [14.2, 0, 2]], powerupZones: [zone(-3, 3, -3, 3), zone(-15, -11, -4, 4, 0.5), zone(11, 15, -4, 4, 0.5)],
  },
  // Assault: one long strip with a rock wall down the middle, a base at each end
  strip: {
    name: 'Split Rock', island: isl(14.6, 5.6, 3.2),
    static: [rock(0, -3.4, 1.4), rock(0, -1.2, 1.3), rock(0, 3.4, 1.4), rock(-6.4, 2.2, 1.0), rock(6.4, -2.2, 1.0), pine(-9.8, -3.6, 1.0), pine(9.8, 3.6, 1.0)],
    dynamic: [crate(-4.0, -1.0, 0.2), crate(4.0, 1.0, -0.3), barrel(-3.2, 3.0), barrel(3.2, -3.0)], bouncers: [], clayBeds: [bed(-7.0, -2.0, 1.0), bed(7.0, 2.0, 1.0)],
    spawns: [[-11.8, 0, -1.4], [11.8, 0, -1.4], [-11.8, 0, 1.6], [11.8, 0, 1.6]], powerupZones: [zone(-9, 9, -4, 4)],
  },
  // Conquest: a hub with two side islands; four flags
  corners: {
    name: 'Four Flags', island: isl(9.6, 6.8, 2.4),
    islets: [islet(-15.6, 0, 3.0, 2.8), islet(15.6, 0, 3.0, 2.8)],
    bridges: [bridge([-12.7, 0], [-9.4, 0], 0.8), bridge([9.4, 0], [12.7, 0], 0.8)],
    static: [pine(-6.0, -2.4, 1.0), pine(6.0, 2.4, 1.0), rock(-3.6, 1.6, 1.0), rock(3.6, -1.8, 1.0)],
    dynamic: [crate(-6.6, 3.4, 0.4), crate(6.6, -3.6, -0.2)], bouncers: [shroom(0, 0.2)], clayBeds: [bed(-2.4, -4.4, 1.0), bed(2.4, 4.4, 1.0)],
    spawns: [[-15.6, 0, -1], [15.6, 0, -1], [-15.6, 0, 1], [15.6, 0, 1]], powerupZones: [zone(-7, 7, -5, 5)],
  },
  // Hockey: a flat rink with a goal at each end
  rink: {
    name: 'Clay Rink', island: isl(12.4, 6.4, 6.0),
    static: [
      { type: 'post', pos: [-11.2, 0, -1.9], rot: 0, pad: 1, col: { cyl: [0.14, 0.42] } }, { type: 'post', pos: [-11.2, 0, 1.9], rot: 0, pad: 1, col: { cyl: [0.14, 0.42] } },
      { type: 'post', pos: [11.2, 0, -1.9], rot: 0, pad: 0, col: { cyl: [0.14, 0.42] } }, { type: 'post', pos: [11.2, 0, 1.9], rot: 0, pad: 0, col: { cyl: [0.14, 0.42] } }],
    dynamic: [], bouncers: [], clayBeds: [],
    spawns: [[-6, 0, -2], [6, 0, -2], [-6, 0, 2], [6, 0, 2]], powerupZones: [zone(-8, 8, -4.5, 4.5)],
  },
  // Football: a long mesa with an end zone at each end
  gridiron: {
    name: 'Gridiron Mesa', island: isl(14.4, 6.8, 5.0),
    static: [rock(-4.6, -5.0, 0.9), rock(4.6, 5.0, 0.9)], dynamic: [], bouncers: [], clayBeds: [bed(0, -4.6, 1.0), bed(0, 4.6, 1.0)],
    spawns: [[-9, 0, -2], [9, 0, -2], [-9, 0, 2], [9, 0, 2]], powerupZones: [zone(-9, 9, -5, 5)],
  },
  // Egg Hunt: a meadow with springs and soft clay
  meadow: {
    name: 'Egg Meadow', island: isl(11.6, 8.2, 2.0),
    static: [pine(-9.0, -2.6, 1.1), pine(9.0, 2.4, 1.1), pine(-1.2, -6.4, 1.0), rock(5.2, -5.2, 1.0), rock(-5.4, 5.0, 1.0)],
    dynamic: [crate(-3.0, -1.0, 0.3), barrel(3.4, 1.2)], bouncers: [shroom(-5.6, -1.6), shroom(5.6, 1.6)], clayBeds: [bed(-2.0, 3.8, 1.2), bed(2.4, -3.6, 1.2), bed(8.0, -3.2, 1.0)],
    spawns: [[-7, 0, 2], [7, 0, -2], [-2, 0, -5.4], [2, 0, 5.4]], powerupZones: [zone(-8, 8, -6, 6)],
  },
  // Race: four corner islands joined into a loop by long bridges
  loop: {
    name: 'Bridge Loop', island: null,
    islets: [islet(-12.2, -5.6, 3.6, 2.8), islet(12.2, -5.6, 3.6, 2.8), islet(12.2, 5.4, 3.6, 2.8), islet(-12.2, 5.4, 3.6, 2.8)],
    bridges: [bridge([-8.8, -5.6], [8.8, -5.6], 1.15), bridge([12.2, -2.9], [12.2, 2.7], 1.15), bridge([8.8, 5.4], [-8.8, 5.4], 1.15), bridge([-12.2, 2.7], [-12.2, -2.9], 1.15)],
    static: [pine(-13.8, -6.6, 1.0), pine(13.8, 6.4, 1.0)], dynamic: [], bouncers: [], clayBeds: [],
    spawns: [[-12.8, 0, -4.6], [-11.6, 0, -4.6], [-12.8, 0, -6.6], [-11.6, 0, -6.6]], powerupZones: [zone(-14, -10, -7, -4, 1), zone(10, 14, 4, 7, 1)],
  },
  // Target Practice: a shooting range, you stand at the back
  range: {
    name: 'Bomb Range', island: isl(11.0, 7.6, 2.6),
    static: [rock(-9.4, 1.0, 0.9), rock(9.4, 1.0, 0.9), pine(-7.6, -5.4, 1.0), pine(7.6, -5.4, 1.0)], dynamic: [], bouncers: [], clayBeds: [],
    spawns: [[-1.5, 0, 5.4], [1.5, 0, 5.4], [-3.5, 0, 5.4], [3.5, 0, 5.4]], powerupZones: [],
  },
  // Onslaught: a round keep; waves come in from every side
  bastion: {
    name: 'Bastion', island: isl(9.8, 8.0, 2.2),
    static: [rock(-4.4, -3.6, 1.0), rock(4.4, 3.6, 1.0), pine(-7.0, 4.2, 1.0), pine(7.0, -4.2, 1.0)],
    dynamic: [crate(-2.0, 2.6, 0.2), barrel(2.2, -2.4)], bouncers: [], clayBeds: [bed(0, 0, 1.2)],
    spawns: [[-1.2, 0, 1.0], [1.2, 0, 1.0], [-1.2, 0, -1.0], [1.2, 0, -1.0]], powerupZones: [zone(-6, 6, -5, 5)],
  },
  // The Last Stand: hold the front of a hill; they come from the back
  hill: {
    name: 'Last Hill', island: isl(11.2, 7.8, 2.8),
    static: [rock(-7.0, 2.0, 1.1), rock(7.0, 2.0, 1.1), pine(-9.4, -5.0, 1.0), pine(9.4, -5.0, 1.0)],
    dynamic: [crate(-3.0, 3.6, 0.2), crate(3.2, 3.4, -0.3)], bouncers: [], clayBeds: [bed(0, -2.0, 1.2)],
    spawns: [[-1.4, 0, 4.4], [1.4, 0, 4.4], [-3.0, 0, 5.4], [3.0, 0, 5.4]], powerupZones: [zone(-5, 5, 2, 6)],
  },
  // Ninja Fight: a dojo with a ring
  dojo: {
    name: 'Dojo Isle', island: isl(9.6, 7.2, 4.0), ring: RING,
    static: [...ringPosts(RING), pine(-8.0, -4.8, 1.0), pine(8.0, -4.8, 1.0)], dynamic: [barrel(-6.4, 4.2), barrel(6.4, 4.2)], bouncers: [], clayBeds: [bed(-6.4, -1.2, 1.0), bed(6.4, -1.2, 1.0)],
    spawns: [[-1.2, 0, 5.0], [1.2, 0, 5.0], [-3.0, 0, 5.4], [3.0, 0, 5.4]], powerupZones: [zone(-7, 7, -5, 5)],
  },
  // Runaround: they walk in from the left and try to reach the right ledge
  road: {
    name: 'Long Road', island: isl(8.8, 6.4, 2.6),
    islets: [islet(-15.4, 0, 3.0, 3.0), islet(15.4, 0, 3.0, 3.0)],
    bridges: [bridge([-12.5, -1.4], [-8.4, -1.4], 1.0), bridge([-12.5, 1.4], [-8.4, 1.4], 1.0), bridge([8.4, 0], [12.5, 0], 1.1)],
    static: [rock(-2.6, -3.8, 1.0), rock(2.4, 3.6, 1.0), pine(-6.4, 4.2, 1.0), pine(6.4, -4.4, 1.0)],
    dynamic: [crate(0, 0.2, 0.3)], bouncers: [], clayBeds: [bed(-4.0, 0, 1.0)],
    spawns: [[3.4, 0, -1.4], [3.4, 0, 1.4], [5.2, 0, -1.4], [5.2, 0, 1.4]], powerupZones: [zone(-6, 7, -4, 4)],
  },
};

// mode points (meters, game coords); see src/game/modes/
const POINTS = {
  pines: {},
  summit: { flag: [0, 0.4, -0.4] },
  pan: { meteorBox: [[-9.5, 9.5], [-5, 4.6]] },
  clover: { flag: [0, 0, 0] },
  crown: { flag: [0, 0, 0] },
  forts: { bases: [[-14.4, 0, 0], [14.4, 0, 0]], teamSpawns: [[[-14.6, 0, -2.4], [-14.6, 0, 2.4]], [[14.6, 0, -2.4], [14.6, 0, 2.4]]] },
  strip: { bases: [[-11.8, 0, 0], [11.8, 0, 0]], baseR: 1.0, teamSpawns: [[[-9.6, 0, -2.4], [-9.6, 0, 2.4]], [[9.6, 0, -2.4], [9.6, 0, 2.4]]] },
  corners: { flags: [[-15.6, 0, 0], [15.6, 0, 0], [0, 0, -4.8], [0, 0, 4.8]], teamSpawns: [[[-15.6, 0, -1.2], [-15.6, 0, 1.2]], [[15.6, 0, -1.2], [15.6, 0, 1.2]]] },
  rink: { flag: [0, 0, 0], goals: [{ x: [10.6, 12.4], z: [-1.8, 1.8] }, { x: [-12.4, -10.6], z: [-1.8, 1.8] }], teamSpawns: [[[-6, 0, -2], [-6, 0, 2]], [[6, 0, -2], [6, 0, 2]]] },
  gridiron: { flag: [0, 0, 0], goals: [{ x: [11.0, 14.4], z: [-6.6, 6.6] }, { x: [-14.4, -11.0], z: [-6.6, 6.6] }], teamSpawns: [[[-9.4, 0, -2.4], [-9.4, 0, 2.4]], [[9.4, 0, -2.4], [9.4, 0, 2.4]]] },
  meadow: { eggBox: [[-9.5, 9.5], [-6.5, 6.5]] },
  loop: { race: [[-12.2, -5.6], [0, -5.6], [12.2, -5.6], [12.2, 0], [12.2, 5.4], [0, 5.4], [-12.2, 5.4], [-12.2, 0]], raceR: 2.4, raceMines: [[-4.4, -5.6], [4.4, -5.6], [12.2, -1.4], [4.6, 5.4], [-4.6, 5.4], [-12.2, 1.2]] },
  range: { targetBox: { center: [0, 0, -1.0], rx: 7.6, rz: 4.2 }, spawnCenter: [0, 0, 5.2] },
  bastion: { spawnCenter: [0, 0, 0], ring: { center: [0, 0, 0], a: 8.0, b: 6.4 } },
  hill: { spawnCenter: [0, 0, 4.6], botSpawns: [[-5.0, 0, -5.6], [0, 0, -5.8], [5.0, 0, -5.6]] },
  dojo: { spawnCenter: [0, 0, 5.0], botSpawns: [[3.0, 0, -0.4], [-3.0, 0, -0.4], [5.2, 0, -3.0], [-5.2, 0, -3.0], [0, 0, -5.0], [0, 0, 1.6]] },
  road: { botStart: [-15.4, 0, 0], goal: { c: [15.4, 0, 0], r: 2.0 }, paths: [
    [[-15.4, -0.6], [-13.8, -1.0], [-8.2, -1.4], [-4.6, -3.2], [2.0, -3.6], [7.6, -1.0], [9.0, 0], [12.6, 0], [15.4, 0]],
    [[-15.4, 0], [-13.8, 1.0], [-8.2, 1.4], [-2.0, 0.2], [4.0, 0], [8.4, 0], [12.6, 0], [15.4, 0]],
    [[-15.4, 0.6], [-13.8, 1.0], [-8.2, 1.4], [-4.6, 3.4], [2.0, 4.0], [7.6, 1.0], [9.0, 0], [12.6, 0], [15.4, 0]]] },
};

let bad = 0;
for (const [id, m] of Object.entries(MAPS)) {
  const L = { name: m.name, notes: `Generated by tools/maps/make_maps.mjs (map ${id}).`, island: m.island, islets: m.islets || [], bridges: m.bridges || [], ring: m.ring || null,
    killY: -7.0, spawns: m.spawns, static: m.static || [], dynamic: m.dynamic || [], bouncers: m.bouncers || [], seesaws: m.seesaws || [], path: [],
    powerupZones: m.powerupZones || [], clayBeds: m.clayBeds || [], points: POINTS[id] || {} };
  const S = new ArenaShape(L);
  const check = (what, x, z, margin = 0.3) => { if (!S.inside(x, z, margin)) { console.error(`${id}: ${what} (${x}, ${z}) is not on solid ground`); bad++; } };
  L.spawns.forEach((p, i) => check('spawn ' + i, p[0], p[2]));
  L.dynamic.forEach((d, i) => check('dynamic ' + i, d.pos[0], d.pos[2], 0.5));
  L.static.forEach((d, i) => check('static ' + d.type + i, d.pos[0], d.pos[2], 0.1));
  L.bouncers.forEach((d, i) => check('bouncer ' + i, d.pos[0], d.pos[2], 0.8));
  L.clayBeds.forEach((d, i) => check('bed ' + i, d.pos[0], d.pos[2], d.r * 0.8));
  const P = L.points;
  if (P.flag) check('flag', P.flag[0], P.flag[2], 1);
  (P.flags || []).forEach((p, i) => check('flag ' + i, p[0], p[2], 0.8));
  (P.bases || []).forEach((p, i) => check('base ' + i, p[0], p[2], 1));
  (P.teamSpawns || []).flat().forEach((p, i) => check('team spawn ' + i, p[0], p[2], 0.5));
  (P.race || []).forEach((p, i) => check('race ' + i, p[0], p[1], 0.5));
  (P.raceMines || []).forEach((p, i) => check('race mine ' + i, p[0], p[1], 0.5));
  (P.botSpawns || []).forEach((p, i) => check('bot spawn ' + i, p[0], p[2], 0.8));
  (P.paths || []).forEach((pa, k) => pa.forEach((p, i) => check(`path ${k}.${i}`, p[0], p[1], 0.2)));
  if (P.spawnCenter) check('spawn centre', P.spawnCenter[0], P.spawnCenter[2], 1.5);
  if (P.goal) check('goal', P.goal.c[0], P.goal.c[2], 1);
  fs.writeFileSync(path.join(OUT, id + '.json'), JSON.stringify(L, (k, v) => (typeof v === 'number' ? R(v) : v), 1));
}
if (bad) { console.error(bad + ' bad points'); process.exit(1); }
console.log('wrote ' + Object.keys(MAPS).length + ' maps to ' + path.relative(ROOT, OUT));
