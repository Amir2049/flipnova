// FLIPNOVA "FLIP FRENZY" — Microgame Frenzy style, 1080x1920
const cv = document.getElementById('c'), g = cv.getContext('2d');
await Promise.all(['80px Titan', '40px Lilita', '40px VT', '40px Arch', '40px Gochi'].map(f => document.fonts.load(f)));
const film = await import('./film.js');
window.EV = film.events();
window.render = t => film.renderFilm(g, t);
window.DUR = film.DUR;
window.READY = true;
