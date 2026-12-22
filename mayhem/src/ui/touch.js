// On-screen controls for phones and tablets.
// Left half of the screen: a floating stick that appears wherever the thumb lands.
// Right side: four buttons in a diamond like a gamepad's face buttons (grab top, punch left,
// bomb right, jump bottom), the layout arena brawlers use on phones. II pauses.
// Built on Pointer Events (every current mobile browser and in-app viewer has them), and switched
// on at load on any device with a touch screen, not only after a first touch.
export function installTouch(game, ui) {
  const touchy = navigator.maxTouchPoints > 0 || 'ontouchstart' in window || matchMedia('(pointer: coarse)').matches;
  const on = () => {
    if (!game.input) { setTimeout(on, 100); return; }   // the game is still loading (UI timer, not a game timer)
    if (game.input.touch.active) return;
    document.documentElement.classList.add('touchdev');
    game.input.touch.active = true;
    build(game, ui);
  };
  if (touchy) on();
  addEventListener('pointerdown', function first(e) {
    if (e.pointerType === 'mouse') return;
    removeEventListener('pointerdown', first, true);
    on();
    try {   // full screen + landscape where the browser allows it (needs this user gesture)
      const d = document.documentElement, fs = d.requestFullscreen || d.webkitRequestFullscreen;
      const p = fs && fs.call(d, { navigationUI: 'hide' });
      if (p && p.then) p.then(() => screen.orientation?.lock?.('landscape').catch(() => {})).catch(() => {});
    } catch { /* not allowed here: play as is */ }
  }, true);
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
    <div class="tb taunt" data-k="taunt"><b>TAUNT</b></div>
    <div class="tb pause" data-k="start"><b>II</b></div></div>`;
  const pad = L.querySelector('.pad'), stick = L.querySelector('.stick'), knob = stick.querySelector('i');
  const R = 58;   // stick travel in px
  let sid = null, cx = 0, cy = 0;
  const release = () => { sid = null; T.mx = T.mz = 0; knob.style.transform = ''; stick.classList.remove('live'); };
  pad.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    if (sid !== null) return;
    sid = e.pointerId; cx = e.clientX; cy = e.clientY;
    try { pad.setPointerCapture(sid); } catch { /* fine without */ }
    stick.style.left = cx + 'px'; stick.style.top = cy + 'px'; stick.classList.add('live');
  });
  pad.addEventListener('pointermove', (e) => {
    if (e.pointerId !== sid) return;
    let dx = (e.clientX - cx) / R, dy = (e.clientY - cy) / R;
    const m = Math.hypot(dx, dy);
    if (m > 1) {   // past the rim: drag the base along, so the thumb never runs out of stick
      cx += (dx / m) * (m - 1) * R; cy += (dy / m) * (m - 1) * R; dx /= m; dy /= m;
      stick.style.left = cx + 'px'; stick.style.top = cy + 'px';
    }
    const d = Math.hypot(dx, dy) < 0.15 ? 0 : 1;   // a small dead zone
    T.mx = dx * d; T.mz = dy * d;
    knob.style.transform = `translate(${dx * R}px,${dy * R}px)`;
  });
  const end = (e) => { if (e.pointerId === sid) release(); };
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) pad.addEventListener(ev, end);

  L.querySelectorAll('.tb').forEach((b) => {
    const k = b.dataset.k, ids = new Set();
    const up = () => { T[k] = ids.size > 0; b.classList.toggle('down', T[k]); };
    b.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      ids.add(e.pointerId);
      try { b.setPointerCapture(e.pointerId); } catch { /* fine without */ }
      up();
      if (k === 'punch' || k === 'jump') navigator.vibrate?.(12);
    });
    const off = (e) => { ids.delete(e.pointerId); up(); };
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(ev, off);
  });
  addEventListener('blur', () => { release(); for (const k of ['jump', 'punch', 'grab', 'bomb', 'taunt', 'start']) T[k] = false; });
  if (ui.current === 'hud') ui.show('hud');   // already in a match: show the controls now
}
