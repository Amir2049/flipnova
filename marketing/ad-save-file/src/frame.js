// "Save File 66" — 16-bit Pixel RPG style frame. Native 180×320, scaled ×6 to 1080×1920.
// Font and Flippo sprite are the game's own (pixels.json). Every LV line is a real build note from the code / git log.
export const NW = 180, NH = 320;
const PAL = { ink: '#181425', navy: '#262b44', slate: '#3a4466', steel: '#5a6988', mist: '#8b9bb4', fog: '#c0cbdc', white: '#ffffff',
  box0: '#0b1a40', box1: '#124e89', box2: '#1d6fb8', gold: '#feae34', amber: '#f77622', cyan: '#2ce8f5', sky: '#0099db', green: '#63c74d', red: '#e43b44' };
const B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const bay = (x, y) => (B4[(y & 3) * 4 + (x & 3)] + .5) / 16;
const hex = c => { const n = parseInt(c.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };

export function makeFrame(data, lines = []) {
  const img = new ImageData(NW, NH), D = img.data;
  const set = (x, y, c) => { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= NW || y >= NH) return; const i = (y * NW + x) * 4, k = hex(c); D[i] = k[0]; D[i + 1] = k[1]; D[i + 2] = k[2]; D[i + 3] = 255; };
  const rect = (x, y, w, h, c) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) set(x + i, y + j, c); };
  const G = data.glyphs;
  const text = (s, x, y, c, sh = PAL.ink) => { let cx = x; for (const ch of s) { const g = G[ch]; if (g) for (let j = 0; j < 7; j++) for (let i = 0; i < 5; i++) if (g[j][i] === '#') { if (sh) set(cx + i + 1, y + j + 1, sh); set(cx + i, y + j, c); } cx += ch === ' ' ? 4 : 6; } return cx; };
  const tw = s => [...s].reduce((a, ch) => a + (ch === ' ' ? 4 : 6), 0);
  // the 16-bit box skin: ink / white / silver border, dithered dark-blue fill
  const box = (x, y, w, h, dim) => {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) set(x + i, y + j, bay(i, j) < j / h * .7 ? PAL.box1 : PAL.box0);
    if (dim) for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if ((i + j) % 2) set(x + i, y + j, PAL.navy);
    const ring = (o, c) => { for (let i = o; i < w - o; i++) { set(x + i, y + o, c); set(x + i, y + h - 1 - o, c); } for (let j = o; j < h - o; j++) { set(x + o, y + j, c); set(x + w - 1 - o, y + j, c); } };
    ring(0, PAL.ink); ring(1, dim ? PAL.mist : PAL.white); ring(2, dim ? PAL.steel : PAL.fog);
    for (const [a, b] of [[0, 0], [w - 1, 0], [0, h - 1], [w - 1, h - 1]]) set(x + a, y + b, PAL.navy);
  };
  const sprite = (px, ox, oy, s = 1) => { for (const [x, y, c] of px) for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) set(ox + x * s + i, oy + y * s + j, c); };

  // night sky: dithered gradient + stars
  for (let y = 0; y < NH; y++) for (let x = 0; x < NW; x++) { const k = y / 190; set(x, y, bay(x, y) < k ? (bay(x, y) < k - .5 ? PAL.slate : PAL.navy) : PAL.ink); }
  for (let i = 0; i < 46; i++) { const x = (i * 97) % NW, y = (i * 53) % 150; set(x, y, i % 5 ? PAL.mist : PAL.white); }
  // ground: stone tiles
  for (let y = 170; y < NH; y++) for (let x = 0; x < NW; x++) { const tx = (x + (Math.floor((y - 170) / 8) % 2) * 6) % 12, ty = (y - 170) % 8; set(x, y, tx === 0 || ty === 0 ? PAL.ink : (bay(x, y) < .25 ? PAL.steel : PAL.slate)); }
  // save point: a crystal on a pedestal with a dithered glow
  const cx = 104, cy = 138;
  for (let y = cy - 30; y < cy + 34; y++) for (let x = cx - 30; x < cx + 30; x++) { const d = Math.hypot(x - cx, (y - cy) * 1.1) / 30; if (d < 1 && bay(x, y) > d * 1.1 + .1) set(x, y, d < .5 ? PAL.sky : PAL.box2); }
  const crystal = [[0, -18], [9, -2], [0, 16], [-9, -2]];
  for (let y = -18; y <= 16; y++) for (let x = -9; x <= 9; x++) {
    const top = y < -2, k = top ? (y + 18) / 16 : (16 - y) / 18, inside = Math.abs(x) <= k * 9;
    if (!inside) continue; const edge = Math.abs(x) > k * 9 - 1.2;
    set(cx + x, cy + y, edge ? PAL.ink : x < 0 ? (top ? PAL.white : PAL.cyan) : (top ? PAL.cyan : PAL.sky));
  }
  rect(cx - 12, 160, 24, 4, PAL.fog); rect(cx - 10, 164, 20, 7, PAL.mist); rect(cx - 12, 171, 24, 2, PAL.ink);
  // Flippo (the game's own skin, 1:1 pixels) beside the crystal, looking at it
  const fl = data.skins[0].px;
  sprite(fl, 52, 170 - 18, 1);
  // "SAVE" sparkles
  for (const [x, y] of [[80, 100], [126, 108], [118, 146], [86, 150]]) { set(x, y, PAL.white); set(x - 1, y, PAL.cyan); set(x + 1, y, PAL.cyan); set(x, y - 1, PAL.cyan); set(x, y + 1, PAL.cyan); }

  // top window: title
  box(6, 6, 168, 28);
  const T = 'SAVE FILE 66'; text(T, 90 - tw(T) / 2, 12, PAL.gold); text('FLIPNOVA', 90 - tw('FLIPNOVA') / 2, 22, PAL.fog);

  // save slots (real build notes)
  const slots = [
    ['LV 37', 'FUN FIRST', 'BOSS GOT KINDER', true],
    ['LV 56', 'TOO FAST?', 'SPEED NOW BUILDS', true],
    ['LV 60', 'WORLD 1', 'WAS 72 S. CUT DOWN', true],
    ['LV 66', 'FINAL BUILD', 'WEB + ANDROID', false],
  ];
  let y = 174;
  slots.forEach(([lv, a, b, dim]) => {
    box(10, y, 160, 24, dim);
    text(lv, 22, y + 4, dim ? PAL.mist : PAL.gold); text(a, 62, y + 4, dim ? PAL.fog : PAL.white); text(b, 62, y + 13, dim ? PAL.mist : PAL.cyan);
    if (!dim) text('>', 13, y + 8, PAL.white);
    y += 25;
  });
  // dialog box (the subtitle) with a 32x32 portrait of Flippo (his own skin, doubled, cropped to the face)
  box(4, 274, 172, 42);
  rect(9, 279, 32, 32, PAL.navy);
  for (const [x, yy, c] of fl) { const X = (x - 4) * 2 + 9 + 4, Y = (yy - 6) * 2 + 279 + 4; if (X >= 9 && X < 41 && Y >= 279 && Y < 311) { set(X, Y, c); set(X + 1, Y, c); set(X, Y + 1, c); set(X + 1, Y + 1, c); } }
  text(lines[0] || '', 46, 282, PAL.white); text(lines[1] || '', 46, 292, PAL.white); text(lines[2] || '', 46, 302, PAL.gold);
  return img;
}
export { PAL };
