const cv = document.getElementById('c'), g = cv.getContext('2d');
const data = await (await fetch('pixels.json')).json();
const m = await import('./frame.js');
const small = document.createElement('canvas'); small.width = m.NW; small.height = m.NH; const sg = small.getContext('2d');
window.render = t => { sg.putImageData(m.makeFrame(data, ['IF MAKING THIS GAME', 'WAS AN RPG...', 'THIS IS THE SAVE FILE.']), 0, 0); g.imageSmoothingEnabled = false; g.drawImage(small, 0, 0, 1080, 1920); };
window.DUR = 4; window.READY = true;
