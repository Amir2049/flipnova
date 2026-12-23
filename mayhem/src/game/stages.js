// The stages of COLOSSUS and of the belt: six lumps of clay, each cut into slabs (floor.js) and each alive in its own way.
// Data only, no drawing (render/slabMesh.js, render/stageSets.js) and no rules beyond numbers (stageLife.js), so tests read it too.
import { RNG } from '../core/rng.js';
import { cutSlabs, lump } from './floor.js';

export const STAGES = {
  cake: { color: '#ff8fb8', name: 'THE CAKE', rule: 'Big blows break the floor', seed: 11, a: 8.4, b: 6.5, n: 26, wob: 0.03, size: 2.35 },
  volcano: { color: '#ff7a33', name: 'THE VOLCANO', rule: 'It shoots at whoever has the most clay', other: 'It shoots at whoever is ahead', seed: 5, a: 8.7, b: 6.7, n: 13, wob: 0.12, size: 2.4, life: { first: 7, beat: 8, warn: 1.6, r: 1.25, dmg: 95 } },
  ice: { color: '#7fd0ff', name: 'THE ICEBERG', rule: 'Slippery! Broken ice freezes over again', seed: 8, a: 8.8, b: 6.8, n: 11, wob: 0.14, size: 2.3, floor: { back: 9 }, slip: 0.16 },
  moon: { color: '#cfc6ff', name: 'THE MOON', rule: 'Low gravity: everybody flies', seed: 4, a: 8.8, b: 6.7, n: 22, wob: 0.04, size: 2.5, gravity: -9 },
  jelly: { color: '#b98cff', name: 'THE JELLY', rule: 'It bounces. Slam to throw them sky high', seed: 21, a: 8.4, b: 6.5, n: 24, wob: 0.04, size: 2.5, bounce: { min: 3, k: 0.72, add: 2.4, max: 8.6 }, lift: 2.1 },
  desert: { color: '#ffc24a', name: "THE WORM'S DESERT", rule: 'He comes up under whoever is nearest the edge', seed: 15, a: 8.8, b: 6.8, n: 15, wob: 0.1, size: 2.4, life: { first: 8, beat: 10, hunt: 1.5, warn: 0.7, r: 1.2, dmg: 90 } },
};
export const STAGE_KEYS = Object.keys(STAGES);
export const HEART = 2.7;       // everything this near the middle never breaks

/** fresh slabs: always the same ones for the same stage */
export function slabsOf(id) { const S = STAGES[id], r = new RNG(S.seed); return cutSlabs(lump(S.a, S.b, S.n, S.wob, r), S.size, r, HEART); }

/** the same fields a map file has (maps/*.json), so everything that reads a map reads a stage */
export function layoutOf(id) {
  const S = STAGES[id], C = slabsOf(id), at = (x, z) => C.reduce((b, c) => { const d = (c.cx - x) * (c.cx - x) + (c.cz - z) * (c.cz - z); return d < b[0] ? [d, c] : b; }, [1e9, null])[1], p = (x, z, y = 0) => { const c = at(x, z); return [c.cx, y, c.cz]; };
  return { name: S.name, stage: id, slabs: true, island: null, islets: [], bridges: [], ring: null, killY: -7, static: [], bouncers: [], seesaws: [], path: [], clayBeds: [], points: { flag: [0, 0, 0] },
    spawns: [p(-S.a * 0.62, 0), p(S.a * 0.62, 0), p(0, S.b * 0.6), p(0, -S.b * 0.6)],
    dynamic: [[-0.45, -0.55], [0.45, -0.55], [-0.42, 0.55], [0.42, 0.55]].map(([x, z], i) => ({ type: i & 1 ? 'barrel' : 'crate', pos: p(x * S.a, z * S.b, 0.45), rot: 0.4 * i })),
    powerupZones: [{ rect: [[-5, 5], [-4, 4]], w: 1 }] };
}
