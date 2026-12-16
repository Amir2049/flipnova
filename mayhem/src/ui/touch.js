// On-screen controls for phones and tablets.
// Left half of the screen: a floating stick that appears wherever the thumb lands.
// Right side: four buttons in a diamond like a gamepad's face buttons (grab top, punch left,
// bomb right, jump bottom), the layout arena brawlers use on phones. II pauses.
// The first touch also goes full screen and asks for landscape (where the browser allows it).
export function installTouch(game, ui) {
  const coarse = matchMedia('(pointer: coarse)').matches;
  if (coarse) document.documentElement.classList.add('touchdev');
  addEventListener('touchstart', function first() {
    removeEventListener('touchstart', first);
    document.documentElement.classList.add('touchdev');
    game.input.touch.active = true;
    try {
      const d = document.documentElement, fs = d.requestFullscreen || d.webkitRequestFullscreen;
      const p = fs && fs.call(d, { navigationUI: 'hide' });
      if (p && p.then) p.then(() => screen.orientation?.lock?.('landscape').catch(() => {})).catch(() => {});
    } catch { /* not allowed here: play as is */ }
    build(game, ui);
  }, { passive: true });
}

function build(game, ui) {
  const L = ui.layers.touch, T = game.input.touch;
  L.innerHTML = `<div class="touch on">
    <div class="pad"></div><div class="stick"><i></i></div>
    <div class="dia">
      <div class="tb act grab" data-k="grab"><b>GRAB</b><small>throw</small></div>
      <div class="tb act punch" data-k="punch"><b>PUNCH</b></div>
      <div class="tb act bomb" data-k="bomb"><b>BOMB</b></div>
      <div class="tb act jump" data-k="jump"><b>JUMP</b></div>
    </div>
    <div class="tb pause" data-k="start"><b>II</b></div></div>`;
  const pad = L.querySelector('.pad'), stick = L.querySelector('.stick'), knob = stick.querySelector('i');
  const R = 58;   // stick travel in px
  let sid = null, cx = 0, cy = 0;
  const release = () => { sid = null; T.mx = T.mz = 0; knob.style.transform = ''; stick.classList.remove('live'); };
  pad.addEventListener('touchstart', (e) => {
    e.preventDefault();
    if (sid !== null) return;
    const t = e.changedTouches[0]; sid = t.identifier; cx = t.clientX; cy = t.clientY;
    stick.style.left = cx + 'px'; stick.style.top = cy + 'px'; stick.classList.add('live');
  }, { passive: false });
  pad.addEventListener('touchmove', (e) => {
    e.preventDefault();
    for (const t of e.changedTouches) {
      if (t.identifier !== sid) continue;
      let dx = (t.clientX - cx) / R, dy = (t.clientY - cy) / R;
      const m = Math.hypot(dx, dy);
      if (m > 1) {   // past the rim: drag the base along, so the thumb never runs out of stick
        cx += (dx / m) * (m - 1) * R; cy += (dy / m) * (m - 1) * R; dx /= m; dy /= m;
        stick.style.left = cx + 'px'; stick.style.top = cy + 'px';
      }
      const d = Math.hypot(dx, dy) < 0.15 ? 0 : 1;   // a small dead zone
      T.mx = dx * d; T.mz = dy * d;
      knob.style.transform = `translate(${dx * R}px,${dy * R}px)`;
    }
  }, { passive: false });
  const end = (e) => { for (const t of e.changedTouches) if (t.identifier === sid) release(); };
  pad.addEventListener('touchend', end); pad.addEventListener('touchcancel', end);

  L.querySelectorAll('.tb').forEach((b) => {
    const k = b.dataset.k, ids = new Set();
    const up = () => { T[k] = ids.size > 0; b.classList.toggle('down', T[k]); };
    b.addEventListener('touchstart', (e) => {
      e.preventDefault();
      for (const t of e.changedTouches) ids.add(t.identifier);
      up();
      if (k === 'punch' || k === 'jump') navigator.vibrate?.(12);
    }, { passive: false });
    const off = (e) => { for (const t of e.changedTouches) ids.delete(t.identifier); up(); };
    b.addEventListener('touchend', off); b.addEventListener('touchcancel', off);
  });
  addEventListener('blur', () => { release(); for (const k of ['jump', 'punch', 'grab', 'bomb', 'start']) T[k] = false; });
  if (ui.current === 'hud') ui.show('hud');   // already in a match: show the controls now
}
