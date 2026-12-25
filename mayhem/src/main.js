import './net/detmath.js';     // first: every later module sees the same Math on every browser
import '@fontsource/lilita-one/400.css';
import '@fontsource/nunito/700.css';
import '@fontsource/nunito/800.css';
import '@fontsource/nunito/900.css';
import './ui/style.css';
import { chooseLite } from './render/lite.js';
import { Game } from './game/game.js';
import { everyMap } from './game/assets.js';
import { UI } from './ui/ui.js';
import { installMizan } from './tools/mizanApi.js';
import { installTouch } from './ui/touch.js';
import { Online } from './net/online.js';

const q = new URLSearchParams(location.search);
if (q.get('mizan')) everyMap();
chooseLite(q, !!window.MAYHEM_LITE);      // before anything is drawn or loaded (render/lite.js)
const canvas = document.getElementById('game');
const game = new Game(canvas, { graphics: q.get('quality') || (q.get('mizan') ? matchMedia('(pointer: coarse)').matches ? 'medium' : 'high' : null), keep: !!q.get('mizan'), quick: !q.get('mizan') && q.get('whole') !== '1', seed: +(q.get('seed') || 1234), settings: { fistsOnly: q.get('fists') === '1', ode: q.get('ode') === '1' || location.hash === '#ode' || (!q.get('mizan') && q.get('ode') !== '0' && location.hash !== '#rapier') } });
window.GAME = game;      // for the measuring scripts (mizan/stalls.mjs)
const ui = new UI(game, document.getElementById('ui'));
new Online(game, ui);
installMizan(game, ui);
installTouch(game, ui);
addEventListener('resize', () => game.stage?.resize());
const dared = !!q.get('belt') && game.belt.accept(q.get('belt'));      // a friend's challenge: his fighter is loaded first
game.init((p) => ui.progress(p), q.get('mizan') ? null : () => { ui.title(); ui.layers.loading.classList.add('on'); ui.layers.loading.style.zIndex = 90; }).then(() => {
  if (q.get('mizan')) { window.MIZAN.ready = true; return; }
  ui.layers.loading.classList.remove('on'); game.assets.all((hurry) => game.calm(hurry)).catch(() => { /* asked again when it is needed */ });
  if (q.get('room')) { game.net.join(q.get('room')); if (q.get('net') !== 'local') history.replaceState(null, '', location.pathname); }      // a friend's link
  else if (q.get('belt')) { history.replaceState(null, '', location.pathname); if (dared) ui.beltCard(); }
}).catch((e) => { console.error(e); document.querySelector('.loading').textContent = 'Failed to load: ' + e.message; });
