// cast-amir.js: the two characters of AMIR NEWS issue 02, built on the same rig (new DESIGNS + HAIR entries).
//   amir   — Agent AMIR: charcoal suit, red tie, black hair, amber eyes.
//   shadow — the rival agent who steals the NEXT GAME file: black uniform, silver hair, red eyes.
DESIGNS.amir = {
  ...DESIGNS.ren, name: 'amir', line: '#1d1622', lineSoft: '#5a4658', hairStyle: 'amir',
  hair: { b: '#26222e', s: '#15121b', h: '#4a4258', spec: '#9a8fb4', line: '#120f18' },
  iris: { top: '#4a2a0c', mid: '#c27a1e', bot: '#ffd27a', pupil: '#1e1006' },
  blazer: { b: '#2c2d38', s: '#1b1c25', h: '#4a4c5e' }, shirt: { b: '#f6f7fc', s: '#cfd3e6' }, tie: { b: '#d23240', s: '#951f2c' },
  pants: { b: '#2a2b36', s: '#1a1b23', h: '#41435a' }, shoe: { b: '#1e1e26', s: '#121218', h: '#4a4a5a' }, shoeAcc: '#e0b24a',
};
HAIR.amir = HAIR.ren;
DESIGNS.shadow = {
  ...DESIGNS.hina, name: 'shadow', line: '#1b1426', lineSoft: '#55466a', hairStyle: 'shadow',
  hair: { b: '#c9cbe0', s: '#8f92b2', h: '#eef0ff', spec: '#ffffff', line: '#3a3656' },
  iris: { top: '#3a0612', mid: '#c0203a', bot: '#ff8a9a', pupil: '#16030a' },
  cardigan: { b: '#2a2836', s: '#1a1824', h: '#46425a' }, collar: { b: '#3a3850', s: '#2a283a' }, ribbon: { b: '#9c3cff', s: '#6a20b8' },
  skirt: { b: '#1c1b26', s: '#111018', h: '#34324a' }, sock: { b: '#15141c', s: '#0c0b12' }, shoe: { b: '#2a2430', s: '#17131c', h: '#4c4456' },
};
HAIR.shadow = HAIR.hina;
const amir = (x, y, u, o) => drawChar(DESIGNS.amir, x, y, u, o);
const shadow = (x, y, u, o) => drawChar(DESIGNS.shadow, x, y, u, o);

// the secret file: a manila folder held by its edge, red TOP SECRET band
PROPS.folder = (s, line) => {
  const w = .78 * s, h = .56 * s; G.save(); G.translate(w / 2 - .08 * s, 0);
  const tab = polyPath([[-w / 2 + .06 * s, -h / 2], [-w / 2 + .1 * s, -h / 2 - .07 * s], [-w / 2 + .3 * s, -h / 2 - .07 * s], [-w / 2 + .34 * s, -h / 2]]);
  const P = polyPath([[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]]);
  drawGroup([{ path: tab, b: tone('#e2b866'), s: tone('#b88a3c'), d: .03 * s }, { path: P, b: tone('#f0c878'), s: tone('#c99a48'), h: tone('#fff0c8'), d: .06 * s, r: .02 * s }], line, .018 * s);
  G.save(); G.rotate(-.12); G.fillStyle = tone('#d8283a'); G.fillRect(-w * .42, -h * .08, w * .84, h * .2);
  G.fillStyle = '#fff6e8'; G.font = `900 ${.085 * s}px "Anton", sans-serif`; G.textAlign = 'center'; G.textBaseline = 'middle'; G.fillText('TOP SECRET', 0, h * .02); G.restore();
  G.restore();
};
