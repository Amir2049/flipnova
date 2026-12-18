// Clay worlds: each map belongs to one world. A world recolours the clay ground, sets the sky and light,
// and adds its own falling ambience (snow, embers, sand, sprinkles). No imports: node tests read it too.
export const WORLDS = {
  meadow: { label: 'CLAY MEADOW', grass: null, earth: null, preset: null, fall: null, under: null },
  frost: { label: 'FROST PEAKS', grass: 0xeef4fb, earth: 0x8fa6bf, preset: 'frost', plants: false, fall: { color: 0xffffff, n: 500, speed: 1.2, size: 0.09, drift: 0.6 }, under: { color: 0x9fd8ff, emissive: 0x1d4a6e } },
  dunes: { label: 'SUN DUNES', grass: 0xe8c27a, earth: 0xb4733f, preset: 'dunes', fall: { color: 0xf2d39a, n: 260, speed: 0.5, size: 0.06, drift: 2.2 }, under: { color: 0xd9a35c, emissive: 0x3a2410 } },
  lava: { label: 'LAVA FORGE', grass: 0x5a4a48, earth: 0x2e2422, preset: 'lava', plants: false, fall: { color: 0xff8a3a, n: 320, speed: -0.9, size: 0.07, drift: 0.4, glow: true }, under: { color: 0xff5a1a, emissive: 0xff3a00 } },
  candy: { label: 'CANDY CLAY', grass: 0xf7a6c8, earth: 0x8a5a3c, preset: 'candy', fall: { color: 0xffffff, n: 300, speed: 1.0, size: 0.08, drift: 0.5, rainbow: true }, under: { color: 0xff9ad0, emissive: 0x5a1a40 } },
};
export const MAP_WORLD = {
  gran: 'meadow', meadow: 'meadow', clover: 'meadow', pines: 'meadow', hill: 'meadow',
  rink: 'frost', summit: 'frost', crown: 'frost', strip: 'frost',
  road: 'dunes', forts: 'dunes', bastion: 'dunes', range: 'dunes',
  pan: 'lava', dojo: 'lava', corners: 'lava',
  loop: 'candy', gridiron: 'candy',
};
export function worldOf(mapId) { return WORLDS[MAP_WORLD[mapId] || 'meadow']; }
export function worldKey(mapId) { return MAP_WORLD[mapId] || 'meadow'; }
