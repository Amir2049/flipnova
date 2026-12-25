// THE ARENAS of the fight: the floor stays where it is, and each has one loud machine that the fighters use on each other
// (machines.js). Data only, no drawing (render/venueSets.js) and no rules beyond numbers, so tests read it too.
// pads = the springs that throw you up (the island's mushrooms, in the clay of the place).
// tip = one line for the round card; how = how you use it. A venue gives the same fields a map file has.
export const VENUES = {
  ring: { name: 'THE BIG RING', rule: 'Run into the ropes, bounce back and punch: LARIAT! A hard hit sends them over the top', color: '#ff4d5e', a: 11.6, b: 8.7, n: 7, machine: 'ropes', pads: [[-7.8, -4.8], [7.8, 4.8]], M: { x: 10.5, z: 7.6, over: 1.32, heights: [0.42, 0.8], top: 4.8, out: [9, 14], lift: 1.2, lariat: 1.4, power: 1.65, push: 4.5 } },
  station: { name: 'CLAY STATION', rule: 'Step on a red button to call the train. Do not stand on the track', color: '#ffb52e', a: 12.2, b: 8.8, n: 5, machine: 'train', pads: [[9.2, 5.2], [-9.2, -5.4]], M: { hw: 1.02, z: -0.3, warn: 1.7, speed: 25, len: 11, every: 15, first: 7, cool: 4.5, dmg: 170, push: 11.5, up: 6, ko: 1.2, far: 31, buttons: [[-7.4, 4.6], [7.4, -5.2]] } },
  yard: { name: 'THE WRECKING YARD', rule: 'Punch the big ball: it swings into whoever stands there', color: '#ff9a2e', a: 12, b: 8.9, n: 3.2, machine: 'ball', pads: [[-8.6, 0.4], [8.6, -0.4]], M: { r: 1.2, w: 1.15, damp: 0.12, kick: 10.6, top: 13.5, hurt: 2.7, dmg: [35, 15], push: [1.15, 2.5], up: 4.2, ko: 7, every: 9, first: 6, warn: 1.1, own: 10 } },
  pinball: { name: 'PINBALL', rule: 'Knock them into the bumpers. The flippers throw whoever stands on them', color: '#b06bff', a: 11.8, b: 8.9, n: 4.5, machine: 'pinball', pads: [[-8.8, 3.6], [8.8, 3.6]], M: { bumpers: [[0, -4], [-4.5, 0.2], [4.5, 0.2], [-7.9, -4.2], [7.9, -4.2]], r: 0.92, kick: 8.8, soft: 4.8, up: 2.2, dmg: 32, flip: { z: 6.8, x: 4.7, len: 3.6, hw: 0.62, wait: 0.24, cool: 1.3, up: 8.6, back: 7.5, dmg: 25 }, ball: { r: 0.55, first: 6, every: 13, v: 9.5, from: [9, -6.1], dmg: 95, push: 8.5, up: 4, ko: 0.6, life: 9 } } },
  bull: { name: 'THE BULL', rule: 'Slap him and he charges where you point', color: '#e8573a', a: 12, b: 9, n: 2.6, machine: 'bull', pads: [[-8.4, -3.4], [8.2, 4.6]], M: { home: -4.6, r: 1.05, look: [2.4, 1.6], paw: 0.95, speed: 13.5, run: 1.8, turn: 0.55, dizzy: 1.5, first: 5, dmg: 125, push: 10.5, up: 5, ko: 0.9, slapPaw: 0.22 } },
  ship: { name: 'THE CLAY PIRATES', rule: 'Punch a cannon and it fires. Watch out for the kraken', color: '#3cc2ff', a: 12.4, b: 8.2, n: 3.6, machine: 'ship', pads: [[6.4, 4.9], [-6.4, -4.4]], M: { guns: [{ x: -9.8, z: 2.2, yaw: 1.5708 }, { x: 9.8, z: -1.8, yaw: -1.5708 }], sweep: 0.42, sw: 0.7, fuse: 0.42, cool: 3.2, speed: 21, r: 0.68, dmg: 140, push: 11, up: 4.4, ko: 1, use: 1.5, arm: { reach: 8.6, first: 11, every: 12, warn: 1.5, hw: 1.25, dmg: 120 } } },
  factory: { name: 'THE STAMP FACTORY', rule: 'A button drops the stamp of its own colour', color: '#4fd08a', a: 11.8, b: 8.8, n: 6, machine: 'press', pads: [[-9.3, -4.8], [9.3, -4.8]], M: { stamps: [{ x: -5.6, z: -1.2 }, { x: 0, z: 1.9 }, { x: 5.6, z: -1.2 }], buttons: [[6, 5.4], [0, -5.6], [-6, 5.4]], r: 1.8, warn: 0.48, lie: 0.7, rise: 1.1, cool: 1.4, first: 6, every: 7, dmg: 190, ko: 0.9 } },
  // seen from the side, for SKY FIGHT only (sky.js): isles = [x, y, half as wide]
  sky: { name: 'UP IN THE SKY', rule: 'JUMP again and again to fly. Fall on them, drop bombs, and mind the gaps', color: '#9ad8ff', a: 6.6, b: 2.3, n: 3, machine: 'none', only: 'sky', pads: [], M: { thick: 0.24, deep: 1.5, isles: [[-10.4, 1.5, 1.7], [10.4, 1.5, 1.7], [-5.2, 4, 1.8], [5.2, 4, 1.8], [0, 6.3, 1.6]] } },
};
/** the arenas a fight on the ground travels through */
export const VENUE_KEYS = Object.keys(VENUES).filter((k) => !VENUES[k].only);
const post = (x, z, r = 0.17, h = 0.6) => ({ type: 'post', pos: [x, 0, z], rot: 0, col: { cyl: [r, h] } });
/** what stands there and does not move: the same shapes for both physics engines and for the bots */
const STANDS = {
  ring: (M) => [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([i, k]) => post(i * M.x, k * M.z, 0.2, 0.62)),
  station: () => [], yard: () => [], bull: () => [],
  pinball: (M) => M.bumpers.map(([x, z]) => post(x, z, M.r * 0.86, 0.5)),
  ship: (M) => [post(0, -4.7, 0.34, 2), ...M.guns.map((G) => ({ type: 'gun', pos: [G.x, 0, G.z], rot: G.yaw, col: { box: [0.45, 0.45, 0.62] } }))],
  factory: () => [],
  sky: (M) => M.isles.map(([x, y, w]) => ({ type: 'isle', pos: [x, y - 2 * M.thick, 0], rot: 0, col: { box: [w, M.thick, M.deep] } })),
};
const BOXES = {
  ring: [], station: [[-6, -4.4], [5.6, 5.6], [-1.6, 6.3], [1.8, -5.8]], yard: [[-6.6, 5], [6.6, -5], [-6, -5.4], [6.2, 5.4]], pinball: [], bull: [[-7, 3.8], [7, -3.8]], ship: [[-3.4, -5.4], [2.6, 5.6], [-5.6, 4.4], [5, -5]], factory: [[-9, 2], [9, 2], [-2.6, 6.2]], sky: [],
};
/** the same fields a map file has (maps/*.json) */
export function venueLayout(id) {
  if (id === 'sky') return skyLayout(id);
  const V = VENUES[id], sx = V.a * 0.6, sz = V.b * 0.56;
  return { name: V.name, venue: id, island: { a: V.a, b: V.b, n: V.n }, islets: [], bridges: [], ring: null, killY: -7, static: STANDS[id](V.M), bouncers: V.pads.map(([x, z]) => ({ type: 'pad', pos: [x, 0, z], radius: 0.95, power: 14 })), seesaws: [], path: [], clayBeds: [], points: { flag: [0, 0, id === 'ship' ? 1 : 0] },
    spawns: [[-sx, 0, 2.4], [sx, 0, 2.4], [-sx * 0.55, 0, -sz], [sx * 0.55, 0, -sz]],
    dynamic: BOXES[id].map(([x, z], i) => ({ type: i & 1 ? 'barrel' : 'crate', pos: [x, 0.45, z], rot: 0.4 * i })), powerupZones: [{ rect: [[-V.a * 0.7, V.a * 0.7], [-V.b * 0.62, V.b * 0.62]], w: 1 }] };
}
function skyLayout(id) {
  const V = VENUES[id], I = V.M.isles; return { name: V.name, venue: id, side: true, island: { a: V.a, b: V.b, n: V.n }, islets: [], bridges: [], ring: null, killY: -7, static: STANDS[id](V.M), bouncers: [], seesaws: [], path: [], clayBeds: [], points: { flag: [0, 0, 0] },
    spawns: [[-4.6, 0, 0], [4.6, 0, 0], [-1.6, 0, 0], [1.6, 0, 0]], dynamic: [], powerupZones: [{ rect: [[-V.a * 0.8, V.a * 0.8], [-0.05, 0.05]], w: 3 }, ...I.map(([x, , w]) => ({ rect: [[x - w * 0.6, x + w * 0.6], [-0.05, 0.05]], w: 1 }))] };
}
