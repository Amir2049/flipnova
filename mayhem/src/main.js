import './net/detmath.js';     // first: every later module sees the same Math on every browser
import '@fontsource/lilita-one/400.css';
import '@fontsource/nunito/700.css';
import '@fontsource/nunito/800.css';
import '@fontsource/nunito/900.css';
import './ui/style.css';
import { Game } from './game/game.js';
import { UI } from './ui/ui.js';
import { installMizan } from './tools/mizanApi.js';
import { installTouch } from './ui/touch.js';
import { Online } from './net/online.js';

const q = new URLSearchParams(location.search);
const canvas = document.getElementById('game');
const game = new Game(canvas, { graphics: q.get('quality') || (q.get('mizan') ? matchMedia('(pointer: coarse)').matches ? 'medium' : 'high' : null), keep: !!q.get('mizan'), seed: +(q.get('seed') || 1234), settings: { fistsOnly: q.get('fists') === '1', ode: q.get('ode') === '1' || location.hash === '#ode' || (!q.get('mizan') && q.get('ode') !== '0' && location.hash !== '#rapier') } });
const ui = new UI(game, document.getElementById('ui'));
new Online(game, ui);
installMizan(game, ui);
installTouch(game, ui);
addEventListener('resize', () => game.stage?.resize());
game.init((p) => ui.progress(p)).then(() => {
  if (q.get('mizan')) { window.MIZAN.ready = true; return; }
  ui.title();
  if (q.get('room')) { game.net.join(q.get('room')); if (q.get('net') !== 'local') history.replaceState(null, '', location.pathname); }      // a friend's link
}).catch((e) => { console.error(e); document.querySelector('.loading').textContent = 'Failed to load: ' + e.message; });
