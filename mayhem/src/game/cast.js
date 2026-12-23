// The cast: thirteen clay fighters, one clay but thirteen different creatures, all sculpted by script
// (tools/blender/build_cast_clay.py) and driven by the Ballistica-ported movement, punch, grab/throw and knockout
// code. Palette keys are the model's part names (material `<key>_<part>`); `tint` would multiply every material.
export const CHARACTERS = {
  titan: { name: 'TITAN', file: 'models/cast/titan.glb', tagline: 'Walrus moustache. Immovable.', speed: 0.97, power: 1.25, mass: 1.25, girth: 1.25, scale: 1.0,
    palettes: [{}, { trunks: 0x2a5bd0, band: 0xe8c440 }, { trunks: 0xb8322c, band: 0xeee6d4 }, { trunks: 0x26262c, band: 0x8a4fc0 }] },
  relampago: { name: 'RAYO', file: 'models/cast/relampago.glb', tagline: 'Big head. Bigger ego. Lands on faces.', speed: 1.1, power: 1.0, mass: 0.92, scale: 1.0,
    palettes: [{}, { mask: 0xc8322e, tights: 0xc8322e, glove: 0x2f5fb8 }, { mask: 0x2a2a32, tights: 0x2a2a32 }, { mask: 0x2f8a58, tights: 0x2f8a58 }] },
  cacto: { name: 'CACTO', file: 'models/cast/cacto.glb', tagline: 'Free hugs. Bring tweezers.', speed: 1.0, power: 1.0, mass: 1.05, scale: 1.0,
    palettes: [{}, { skin: 0x3f8f96, petal: 0xf0b030, boot: 0x2f5fb8 }, { skin: 0x8aa63a, petal: 0xe8e4f4, boot: 0x2a2a32 }, { skin: 0x8a5fa8, petal: 0xf6d050, boot: 0x2f8a58 }] },
  yeti: { name: 'YETI', file: 'models/cast/yeti.glb', tagline: 'One eye on you. It is the only one.', speed: 0.99, power: 1.15, mass: 1.2, girth: 1.2, scale: 1.0,
    palettes: [{}, { fur: 0xb86a3a, skin: 0xe0b080 }, { fur: 0x9a78c8, skin: 0xf0a8b8 }, { fur: 0x4a4e58, skin: 0x8ab84a }] },
  robot: { name: 'TORNILLO', file: 'models/cast/robot.glb', tagline: 'Warranty void. So are you.', speed: 1.02, power: 1.06, mass: 1.1, scale: 1.0,
    palettes: [{}, { shell: 0x3f8fa8, glow: 0xffd060 }, { shell: 0xc8423a, glow: 0x9ae8ff }, { shell: 0x6a9a48, glow: 0xff9ac0 }] },
  hueso: { name: 'HUESO', file: 'models/cast/hueso.glb', tagline: 'Dead. Dressed for the party.', speed: 1.1, power: 0.95, mass: 0.85, scale: 1.0,
    palettes: [{}, { hat: 0xb8322c, band: 0x2a2a32, bow: 0x2a2a32, boot: 0x2a2a32 }, { hat: 0x6a4a9c, band: 0xe0508a, bow: 0xe0508a, boot: 0x4a3060 }, { hat: 0x3f7a3a, band: 0xe07a22, bow: 0xe07a22, boot: 0x5a3826 }] },
  croco: { name: 'CROCO', file: 'models/cast/croco.glb', tagline: 'Smiles with all of them.', speed: 0.98, power: 1.1, mass: 1.15, girth: 1.1, scale: 1.0,
    palettes: [{}, { skin: 0x3f8f96, ridge: 0x235a62, trunks: 0xe0b03a, scarf: 0xc8323c }, { skin: 0xc08a3a, ridge: 0x7a5220, trunks: 0x2f5fb8, scarf: 0x2f8a58 }, { skin: 0xb04a6a, ridge: 0x702a42, trunks: 0x2a2a32, scarf: 0xf0e6d0 }] },
  gallo: { name: 'GALLO', file: 'models/cast/gallo.glb', tagline: 'Up at five. Angry by six.', speed: 1.12, power: 0.95, mass: 0.94, scale: 1.0,
    palettes: [{}, { body: 0xa8482a, hackle: 0xe6b03c, tail: 0x2a4a3a }, { body: 0x3a3a44, hackle: 0xc8c4b8, tail: 0x8a2a3a }, { body: 0x5f8fb8, hackle: 0xf0e6d0, tail: 0x2a3a6a }] },
  hongo: { name: 'HONGO', file: 'models/cast/hongo.glb', tagline: 'Wizard. Do not lick.', speed: 1.02, power: 1.06, mass: 1.05, scale: 1.0,
    palettes: [{}, { cap: 0x8a4fc0, robe: 0x2f7a5a }, { cap: 0xe0a030, robe: 0x8a2f3a }, { cap: 0x2f7fb8, robe: 0x4a4e58 }] },
  pulpo: { name: 'PULPO', file: 'models/cast/pulpo.glb', tagline: 'Captain. The ship was not his.', speed: 1.02, power: 1.1, mass: 1.12, scale: 1.0,
    palettes: [{}, { skin: 0x8a5fb8, spot: 0x5a3a8a, coat: 0xa8322c, hat: 0x2a2a32 }, { skin: 0x3fa08a, spot: 0x226a5c, coat: 0x4a3a2c, hat: 0x3a2a20 }, { skin: 0xe0a040, spot: 0xa86a20, coat: 0x2f5a3a, hat: 0x1f3a28 }] },
  buzo: { name: 'BUZO', file: 'models/cast/buzo.glb', tagline: 'Lead boots. Brass opinions.', speed: 0.98, power: 1.15, mass: 1.25, girth: 1.15, scale: 1.0,
    palettes: [{}, { suit: 0x4a7a9a, rubber: 0x22384a, hose: 0x22384a }, { suit: 0x8a9a5a, brass: 0x9a9fa4 }, { suit: 0xb8503a, rubber: 0x2a2a32, hose: 0x2a2a32, brass: 0xb87a4a }] },
  faraon: { name: 'FARAON', file: 'models/cast/faraon.glb', tagline: 'Slept 4,000 years. Woke up like this.', speed: 1.04, power: 1.02, mass: 0.95, scale: 1.0,
    palettes: [{}, { blue: 0xa8322c }, { blue: 0x2f7a5a, turq: 0xc23a30 }, { blue: 0x2a2a32, turq: 0x7a48b8 }] },
  calabaza: { name: 'CALABAZA', file: 'models/cast/calabaza.glb', tagline: 'The crows filed a complaint.', speed: 1.06, power: 1.02, mass: 0.97, scale: 1.0,
    palettes: [{}, { skin: 0xe8dcc0, shirt: 0x4a3a6a, glow: 0x9aff70 }, { skin: 0x7a9a48, shirt: 0xb8702a }, { skin: 0xd8502a, shirt: 0x3a5a4a, denim: 0x5a4030 }] },
};

// the fifth colour of everyone, for three stars in the album: the same clay beaten out of gold. Face and deep holes stay
export const GOLD = { gold: true };
// the sixth: midnight clay, for a gold medal against him on the Giant Road (roadBook.js)
export const NIGHT = { night: true };
for (const c of Object.values(CHARACTERS)) c.palettes.push(GOLD, NIGHT);
