// On-screen controls for phones/tablets (Android target): virtual stick + 4 action buttons.
export function installTouch(game, ui) {
  addEventListener('touchstart', function first() {
    removeEventListener('touchstart', first);
    game.input.touch.active = true;
    const L = ui.layers.touch;
    L.innerHTML = `<div class="touch on"><div class="stick"><i></i></div>
      <div class="tb" data-k="jump" style="right:4%;bottom:8%;background:#4ad15a">JUMP</div>
      <div class="tb" data-k="punch" style="right:13%;bottom:14%;background:#e8473a">PUNCH</div>
      <div class="tb" data-k="grab" style="right:4%;bottom:24%;background:#3d8bff">GRAB</div>
      <div class="tb" data-k="bomb" style="right:13%;bottom:30%;background:#3a2418">BOMB</div>
      <div class="tb" data-k="start" style="right:2%;top:2%;width:56px;height:56px;background:#3a2418">II</div></div>`;
    const T = game.input.touch, stick = L.querySelector('.stick'), knob = stick.querySelector('i');
    let sid = null, cx = 0, cy = 0;
    stick.addEventListener('touchstart', (e) => { const t = e.changedTouches[0]; sid = t.identifier; const r = stick.getBoundingClientRect(); cx = r.left + r.width / 2; cy = r.top + r.height / 2; e.preventDefault(); });
    addEventListener('touchmove', (e) => { for (const t of e.changedTouches) if (t.identifier === sid) { let dx = (t.clientX - cx) / 60, dy = (t.clientY - cy) / 60; const m = Math.hypot(dx, dy); if (m > 1) { dx /= m; dy /= m; } T.mx = dx; T.mz = dy; knob.style.transform = `translate(${dx * 45}px,${dy * 45}px)`; } }, { passive: false });
    addEventListener('touchend', (e) => { for (const t of e.changedTouches) if (t.identifier === sid) { sid = null; T.mx = T.mz = 0; knob.style.transform = ''; } });
    L.querySelectorAll('.tb').forEach((b) => { const k = b.dataset.k; b.addEventListener('touchstart', (e) => { T[k] = true; e.preventDefault(); }); b.addEventListener('touchend', () => { T[k] = false; }); });
    L.classList.add('on');
  }, { passive: true });
}
