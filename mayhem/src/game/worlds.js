// Clay worlds: each map belongs to one world. A world recolours the clay ground, sets the sky and light,
// and adds its own falling ambience (snow, embers, sand, sprinkles). No imports: node tests read it too.
export const WORLDS = {
  meadow: { label: 'CLAY MEADOW', grade: {}, grass: null, earth: null, preset: null, fall: null, under: null },
  frost: { label: 'FROST PEAKS', grade: { sat: 1.0, warm: -0.05, contrast: 1.06, bloom: 0.25, threshold: 0.96 }, grass: 0xeef4fb, earth: 0x8fa6bf, preset: 'frost', plants: false, fall: { color: 0xffffff, n: 500, speed: 1.2, size: 0.09, drift: 0.6 }, under: { color: 0x9fd8ff, emissive: 0x1d4a6e } },
  dunes: { label: 'SUN DUNES', grade: { sat: 1.12, warm: 0.1, contrast: 1.1, bloom: 0.3, threshold: 0.92 }, grass: 0xe8c27a, earth: 0xb4733f, preset: 'dunes', fall: { color: 0xf2d39a, n: 260, speed: 0.5, size: 0.06, drift: 2.2 }, under: { color: 0xd9a35c, emissive: 0x3a2410 } },
  lava: { label: 'LAVA FORGE', grade: { sat: 1.22, warm: 0.08, contrast: 1.14, vignette: 0.3, bloom: 0.35, threshold: 0.9 }, grass: 0xa68a7c, earth: 0x54403a, preset: 'lava', plants: false, fall: { color: 0xff8a3a, n: 320, speed: -0.9, size: 0.07, drift: 0.4, glow: true }, under: { color: 0x5a1406, emissive: 0xc8360a } },
  // the stages of COLOSSUS (stages.js, stageSets.js) bring their own scenery: only sky, light, what falls and the sea
  cake: { label: 'THE CAKE', grade: { sat: 1.2, warm: 0.03, contrast: 1.06, bloom: 0.3, threshold: 0.93 }, preset: 'party', plants: false, fall: { color: 0xffffff, n: 220, speed: 1.0, size: 0.09, drift: 0.6, rainbow: true }, under: { color: 1, emissive: 1 }, sea_look: { a: 0x6fc9e8, b: 0xc8f2ff, glow: 0xffffff, flow: 0.18, scale: 0.07, glowAmt: 0.35 } },
  volcano: { label: 'THE VOLCANO', grade: { sat: 1.2, warm: 0.06, contrast: 1.12, vignette: 0.4, bloom: 0.35, threshold: 0.88 }, preset: 'forge', plants: false, fall: { color: 0xff8a3a, n: 320, speed: -0.9, size: 0.07, drift: 0.4, glow: true }, under: { color: 1, emissive: 1 }, sea_look: { a: 0x5a1004, b: 0xe8500e, glow: 0xffc04a, flow: 0.35, scale: 0.11, glowAmt: 1.4 } },
  ice: { label: 'THE ICEBERG', grade: { sat: 1.1, warm: -0.04, contrast: 1.08, bloom: 0.25, threshold: 0.96 }, preset: 'frost', plants: false, fall: { color: 0xffffff, n: 420, speed: 1.2, size: 0.09, drift: 0.6 }, under: { color: 1, emissive: 1 }, sea_look: { a: 0x0f5f96, b: 0x3fa8d8, glow: 0xe8f8ff, flow: 0.25, scale: 0.09, glowAmt: 0.55 } },
  moon: { label: 'THE MOON', grade: { sat: 1.18, warm: 0, contrast: 1.12, vignette: 0.42, bloom: 0.35, threshold: 0.9 }, preset: 'space', plants: false, fall: { color: 0xfff2c0, n: 120, speed: 0.15, size: 0.06, drift: 0.3, glow: true }, under: null },
  jelly: { label: 'THE JELLY', grade: { sat: 1.28, warm: 0.02, contrast: 1.06, bloom: 0.35, threshold: 0.92 }, preset: 'candy', plants: false, fall: { color: 0xffffff, n: 200, speed: 0.8, size: 0.08, drift: 0.5, rainbow: true }, under: { color: 1, emissive: 1 }, sea_look: { a: 0x7a3fd0, b: 0xc79bff, glow: 0xffe0ff, flow: 0.2, scale: 0.08, glowAmt: 0.5 } },
  desert: { label: "THE WORM'S DESERT", grade: { sat: 1.16, warm: 0.08, contrast: 1.1, bloom: 0.3, threshold: 0.92 }, preset: 'dunes', plants: false, fall: { color: 0xf2d39a, n: 240, speed: 0.5, size: 0.06, drift: 2.2 }, under: { color: 1, emissive: 1 }, sea_look: { a: 0xc98a4a, b: 0xf0c27a, glow: 0xfff0c8, flow: 0.12, scale: 0.06, glowAmt: 0.25 } },
  // the arenas of the fight (venues.js, venueSets.js)
  ring: { label: 'THE BIG RING', grade: { sat: 1.16, warm: 0.02, contrast: 1.12, vignette: 0.34, bloom: 0.3, threshold: 0.92 }, preset: 'night', plants: false, fall: { color: 0xffe9a0, n: 90, speed: 0.25, size: 0.05, drift: 0.3, glow: true }, under: null },
  station: { label: 'CLAY STATION', grade: { sat: 1.18, warm: 0.02, contrast: 1.1, bloom: 0.25, threshold: 0.94 }, preset: 'studio', plants: false, fall: null, under: null },
  yard: { label: 'THE WRECKING YARD', grade: { sat: 1.18, warm: 0.05, contrast: 1.1, bloom: 0.25, threshold: 0.94 }, preset: 'dunes', plants: false, fall: null, under: null },
  pinball: { label: 'PINBALL', grade: { sat: 1.24, warm: 0, contrast: 1.14, vignette: 0.36, bloom: 0.45, threshold: 0.86 }, preset: 'arcade', plants: false, fall: { color: 0xffffff, n: 110, speed: 0.2, size: 0.06, drift: 0.4, rainbow: true, glow: true }, under: null },
  bull: { label: 'THE BULL', grade: { sat: 1.2, warm: 0.07, contrast: 1.1, bloom: 0.28, threshold: 0.93 }, preset: 'dunes', plants: false, fall: { color: 0xffd8a0, n: 120, speed: 0.4, size: 0.05, drift: 1.4 }, under: null },
  ship: { label: 'THE CLAY PIRATES', grade: { sat: 1.2, warm: 0.02, contrast: 1.1, bloom: 0.28, threshold: 0.94 }, preset: 'party', plants: false, fall: null, under: { color: 1, emissive: 1 }, sea_look: { a: 0x1478b8, b: 0x3fc0e0, glow: 0xe8fbff, flow: 0.3, scale: 0.09, glowAmt: 0.5 } },
  factory: { label: 'THE STAMP FACTORY', grade: { sat: 1.18, warm: 0.02, contrast: 1.12, vignette: 0.32, bloom: 0.28, threshold: 0.93 }, preset: 'hall', plants: false, fall: null, under: null },
  sky: { label: 'UP IN THE SKY', grade: { sat: 1.2, warm: 0.03, contrast: 1.06, bloom: 0.3, threshold: 0.93 }, preset: 'studio', plants: false, fall: { color: 0xffffff, n: 90, speed: 0.3, size: 0.07, drift: 1.2 }, under: null },
  candy: { label: 'CANDY CLAY', grade: { sat: 1.24, warm: 0.02, contrast: 1.05, bloom: 0.35, threshold: 0.92 }, grass: 0xf7a6c8, earth: 0x8a5a3c, preset: 'candy', plants: false, fall: { color: 0xffffff, n: 300, speed: 1.0, size: 0.08, drift: 0.5, rainbow: true }, under: { color: 0xff9ad0, emissive: 0x5a1a40 } },
};
// set dressing (tools/blender/build_world_props.py → world_props.glb): rim = small pieces on the island rims,
// sea = big pieces rising from the floor below. bg = clay colours for the background diorama (mountains, far isles, clouds, trees).
const DRESS = {
  frost: { rim: [['ice_crystal', 7, [0.5, 0.9]], ['snow_rock', 5, [0.6, 1.0]]], sea: [['ice_crystal', 16, [3, 5.5]], ['snow_rock', 8, [3, 5]]],
    bg: { grass: 0xf2f6fb, pine: 0x9db8c6, mountain: 0xa9b7c9, snow: 0xffffff, cloud: 0xffffff, trunk: 0x6a5a52, earth: 0xcfdcea }, sea_look: { a: 0x2d6f9e, b: 0x8fd0f0, glow: 0xe8f8ff, flow: 0.25, scale: 0.09, glowAmt: 0.6 } },
  dunes: { rim: [['cactus', 5, [0.5, 0.8]], ['mesa', 4, [0.45, 0.7]]], sea: [['mesa', 14, [3.5, 6]], ['cactus', 8, [2.5, 4]]],
    bg: { grass: 0xe8c27a, pine: 0x7f8f44, mountain: 0xc98a52, snow: 0xf2d6a0, cloud: 0xfff4e0, trunk: 0x8a5a32, earth: 0xd9955a }, sea_look: { a: 0xc98a4a, b: 0xf0c27a, glow: 0xfff0c8, flow: 0.12, scale: 0.06, glowAmt: 0.25 } },
  lava: { rim: [['magma_rock', 6, [0.5, 0.85]], ['basalt', 5, [0.5, 0.8]]], sea: [['basalt', 18, [3.5, 6.5]], ['magma_rock', 8, [3, 5]]],
    bg: { grass: 0x3e3230, pine: 0x2a2224, mountain: 0x3a2e30, snow: 0xff6a1a, cloud: 0x5a4a4a, trunk: 0x1e1818, earth: 0x4a3a38 }, sea_look: { a: 0x3a0a04, b: 0xc8360a, glow: 0xffb03a, flow: 0.35, scale: 0.11, glowAmt: 1.4 } },
  candy: { rim: [['gumdrop', 7, [0.5, 0.9]], ['lollipop', 5, [0.5, 0.75]]], sea: [['lollipop', 12, [3.5, 6]], ['gumdrop', 12, [3, 5]]],
    bg: { grass: 0xf7a6c8, pine: 0x7fd8c0, mountain: 0xc8a0e8, snow: 0xfff0f8, cloud: 0xffd8ec, trunk: 0xf7efe3, earth: 0x9a6a4a }, sea_look: { a: 0xd85a9a, b: 0xffb0d8, glow: 0xfff0fa, flow: 0.2, scale: 0.08, glowAmt: 0.5 } },
};
for (const [k, d] of Object.entries(DRESS)) Object.assign(WORLDS[k], d);

export const MAP_WORLD = {
  gran: 'meadow', meadow: 'meadow', clover: 'meadow', pines: 'meadow', hill: 'meadow',
  rink: 'frost', summit: 'frost', crown: 'frost', strip: 'frost',
  road: 'dunes', forts: 'dunes', bastion: 'dunes', range: 'dunes',
  pan: 'lava', dojo: 'lava', corners: 'lava',
  loop: 'candy', gridiron: 'candy',
  cake: 'cake', volcano: 'volcano', ice: 'ice', moon: 'moon', jelly: 'jelly', desert: 'desert',
  ring: 'ring', station: 'station', yard: 'yard', pinball: 'pinball', bull: 'bull', ship: 'ship', factory: 'factory', sky: 'sky',
};
export function worldOf(mapId) { return WORLDS[MAP_WORLD[mapId] || 'meadow']; }
export function worldKey(mapId) { return MAP_WORLD[mapId] || 'meadow'; }
