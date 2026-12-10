const g = document.getElementById('c').getContext('2d');
await Promise.all(['300 60px Rajdhani', '500 30px Rajdhani', '600 30px Rajdhani', '20px STM'].map(f => document.fonts.load(f)));
const m = await import('./frame.js');
window.render = t => m.renderFrame(g, t); window.DUR = 4; window.READY = true;
