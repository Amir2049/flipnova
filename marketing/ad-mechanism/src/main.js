// FLIPNOVA "Inside One Flip" — Color-Coded Mechanism, 1080x1920
const cv = document.getElementById('c'), g = cv.getContext('2d');
await Promise.all(['650 60px Inter', '400 30px Inter', '600 30px Inter', '400 24px "Plex Mono"'].map(f => document.fonts.load(f)));
const film = await import('./film.js');
window.EV = film.events();
window.render = t => film.renderFilm(g, t);
window.DUR = film.DUR;
window.READY = true;
