// THE ARENAS of the fight: the floor stays where it is, and each has one loud machine that the fighters use on each other
// (machines.js). Data only, no drawing (render/venueSets.js) and no rules beyond numbers, so tests read it too.
// tip = one line for the round card; how = how you use it. A venue gives the same fields a map file has.
export const VENUES = {
  ring: { name: 'THE BIG RING', rule: 'Run into the ropes, bounce back and punch: LARIAT! A hard hit sends them over the top', color: '#ff4d5e', a: 8.5, b: 6.3, n: 7, machine: 'ropes', M: { x: 7.45, z: 5.25, over: 1.32, heights: [0.42, 0.8], top: 4.8, out: [9, 14], lift: 1.2, lariat: 1.4, power: 1.65, push: 4.5 } },
  station: { name: 'CLAY STATION', rule: 'Step on a red button to call the train. Do not stand on the track', color: '#ffb52e', a: 9.0, b: 6.4, n: 5, machine: 'train', M: { hw: 1.02, z: -0.3, warn: 1.7, speed: 25, len: 11, every: 15, first: 7, cool: 4.5, dmg: 170, push: 11.5, up: 6, ko: 1.2, far: 26, buttons: [[-6.6, 3.9], [6.6, -4.3]] } },
  yard: { name: 'THE WRECKING YARD', rule: 'Punch the big ball: it swings into whoever stands there', color: '#ff9a2e', a: 8.7, b: 6.5, n: 3.2, machine: 'ball', M: { r: 1.05, w: 1.35, damp: 0.13, kick: 9.5, top: 12.5, hurt: 2.7, dmg: [35, 15], push: [1.15, 2.5], up: 4.2, ko: 7, every: 9, first: 6, warn: 1.1, own: 8.6 } },
  pinball: { name: 'PINBALL', rule: 'Knock them into the bumpers. The flippers throw whoever stands on them', color: '#b06bff', a: 8.5, b: 6.4, n: 4.5, machine: 'pinball', M: { bumpers: [[0, -2.9], [-3.3, 0.1], [3.3, 0.1]], r: 0.82, kick: 8.8, soft: 4.8, up: 2.2, dmg: 32, flip: { z: 4.75, x: 3.9, len: 3.0, hw: 0.62, wait: 0.24, cool: 1.3, up: 8.6, back: 7.5, dmg: 25 }, ball: { r: 0.55, first: 6, every: 13, v: 8.5, dmg: 95, push: 8.5, up: 4, ko: 0.6, life: 9 } } },
  bull: { name: 'THE BULL', rule: 'Slap him and he charges where you point', color: '#e8573a', a: 8.6, b: 6.7, n: 2.5, machine: 'bull', M: { r: 0.95, look: [2.4, 1.6], paw: 0.95, speed: 12.5, run: 1.5, turn: 0.55, dizzy: 1.5, first: 5, dmg: 125, push: 10.5, up: 5, ko: 0.9, slapPaw: 0.22 } },
  ship: { name: 'THE CLAY PIRATES', rule: 'Punch a cannon and it fires. Watch out for the kraken', color: '#3cc2ff', a: 9.0, b: 5.9, n: 3.6, machine: 'ship', M: { guns: [{ x: -7.0, z: 1.9, yaw: 1.5708 }, { x: 7.0, z: -1.6, yaw: -1.5708 }], sweep: 0.42, sw: 0.7, fuse: 0.42, cool: 3.2, speed: 19, r: 0.62, dmg: 140, push: 11, up: 4.4, ko: 1, use: 1.5, arm: { first: 11, every: 13, warn: 1.5, hw: 1.0, dmg: 120 } } },
  factory: { name: 'THE STAMP FACTORY', rule: 'A button drops the stamp of its own colour', color: '#4fd08a', a: 8.6, b: 6.4, n: 6, machine: 'press', M: { stamps: [{ x: -4.1, z: -0.9 }, { x: 0, z: 1.3 }, { x: 4.1, z: -0.9 }], buttons: [[4.4, 4.2], [0, -4.7], [-4.4, 4.2]], r: 1.55, warn: 0.48, lie: 0.7, rise: 1.1, cool: 1.4, first: 6, every: 7, dmg: 190, ko: 0.9 } },
};
export const VENUE_KEYS = Object.keys(VENUES);
const post = (x, z, r = 0.17, h = 0.6) => ({ type: 'post', pos: [x, 0, z], rot: 0, col: { cyl: [r, h] } });
/** what stands there and does not move: the same shapes for both physics engines and for the bots */
const STANDS = {
  ring: (M) => [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([i, k]) => post(i * M.x, k * M.z, 0.2, 0.62)),
  station: () => [], yard: () => [], bull: () => [],
  pinball: (M) => M.bumpers.map(([x, z]) => post(x, z, M.r * 0.86, 0.5)),
  ship: (M) => [post(0, -3.3, 0.34, 2), ...M.guns.map((G) => ({ type: 'gun', pos: [G.x, 0, G.z], rot: G.yaw, col: { box: [0.45, 0.45, 0.62] } }))],
  factory: () => [],
};
const BOXES = {
  ring: [], station: [[-5.4, -4], [5.4, 4.2], [-1.2, 4.6]], yard: [[-5.6, 3.7], [5.6, -3.8], [-5.2, -3.9], [5.4, 3.8]], pinball: [], bull: [[-6, 0.4], [6, -0.4]], ship: [[-3.8, -3.6], [3.8, 3.6], [-4.4, 3.4]], factory: [[-6.6, 1.4], [6.6, 1.4]],
};
/** the same fields a map file has (maps/*.json) */
export function venueLayout(id) {
  const V = VENUES[id], sx = id === 'ring' ? 5 : V.a * 0.62, sz = V.b * 0.6;
  return { name: V.name, venue: id, island: { a: V.a, b: V.b, n: V.n }, islets: [], bridges: [], ring: null, killY: -7, static: STANDS[id](V.M), bouncers: [], seesaws: [], path: [], clayBeds: [], points: { flag: [0, 0, id === 'ship' ? 1 : 0] },
    spawns: [[-sx, 0, 1.6], [sx, 0, 1.6], [-sx * 0.55, 0, -sz], [sx * 0.55, 0, -sz]],
    dynamic: BOXES[id].map(([x, z], i) => ({ type: i & 1 ? 'barrel' : 'crate', pos: [x, 0.45, z], rot: 0.4 * i })), powerupZones: [{ rect: [[-V.a * 0.7, V.a * 0.7], [-V.b * 0.62, V.b * 0.62]], w: 1 }] };
}
