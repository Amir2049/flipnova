// AMIR animated banner (motion-logo-animation: ONE reveal technique = wordmark build-on stagger with a 1.04→1 settle,
// then a seamless idle loop; static end frame shipped as the fallback).
// Loop (8 s): 3 parallax pixel-star layers, the king bobbing with crown sparkles, a light sweep across AMIR, and a
// parade of the game's skins running along the floor that flip to the ceiling and back at fixed x zones — every
// motion is periodic in the loop length, so the last frame flows into the first.
// usage: node banner.js <outDir> <W> <H>
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const OUT = process.argv[2] || 'banner'; const W = +(process.argv[3] || 1800), H = +(process.argv[4] || 600);
const FPS = 30, LOOP = 90, INTRO = 24; // 3 s loop; the design is authored on a 240-unit clock and compressed into LOOP frames
fs.mkdirSync(OUT + '/f', { recursive: true });
(async () => {
  const b = await chromium.launch(); const p = await b.newPage(); await p.route('**/*supabase.co/**', (r) => r.abort());
  await p.goto('file:///tmp/claude-0/s/142319115971/scratchpad/latest/index.html'); await p.waitForTimeout(1500);
  await p.evaluate(async () => { for (const w of [700, 900]) await document.fonts.load(w + ' 100px Cairo', 'عربي'); });
  await p.evaluate(([W, H, LOOP]) => {
    const INK = '#05060d', GOLD = '#ffd23f', PU = '#b45cff', CY = '#27d7ff', TX = '#f2f4ff';
    const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); window.__c = c;
    const U = H / 600; // layout unit
    let sd = 11; const rnd = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
    const layers = [0.6, 1.2, 2.4].map((sp, li) => ({ sp, stars: Array.from({ length: 60 - li * 15 }, () => ({ x: rnd() * 600, y: rnd() * H, s: (li + 1) * 2 * U, c: [TX, GOLD, PU, CY][Math.floor(rnd() * 4)], a: 0.2 + rnd() * 0.4 + li * 0.1 })) }));
    const PAR = ['flippo', 'neon', 'cat', 'robo', 'candy', 'ghost', 'slime', 'ninja', 'bee', 'pengu', 'astro', 'gold'];
    const king = (cx, cy, s, face) => FF.drawFlippoBig(g, Math.round(cx - 10 * s), Math.round(cy - 12 * s), s, { skin: 'emperor', face: face || 'focus', t: 0 });
    const cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), seg = (t, a, b) => cl((t - a) / (b - a));
    const backOut = (x) => { const k = 1.7; return 1 + (k + 1) * Math.pow(x - 1, 3) + k * Math.pow(x - 1, 2); };
    const FLOOR = H - 34 * U, CEIL = 34 * U, KX = 330 * U * (W / H) / 3, LX = W * 0.6;
    window.drawBanner = (f, intro) => {
      const lt = (((f % LOOP) + LOOP) % LOOP) * 240 / LOOP, ph = (lt / 240) * Math.PI * 2, iv = intro === undefined ? 1 : intro; // iv: 0→1 during the reveal
      const bt = lt % 30, pulse = iv >= 1 ? Math.exp(-bt / 5) : 0, big = iv >= 1 && lt < 30 ? Math.exp(-lt / 6) : 0;
      const shx = big * 14 * U * Math.sin(lt * 2.9), shy = big * 10 * U * Math.cos(lt * 3.7);
      g.setTransform(1, 0, 0, 1, Math.round(shx), Math.round(shy)); g.imageSmoothingEnabled = false;
      const bgr = g.createLinearGradient(0, 0, W, H); bgr.addColorStop(0, '#1d0d3d'); bgr.addColorStop(0.5, '#0d0820'); bgr.addColorStop(1, '#05060d'); g.fillStyle = bgr; g.fillRect(-40, -40, W + 80, H + 80);
      // beat flash in the sky
      if (pulse > 0.05) { const fl = g.createRadialGradient(W * 0.6, H * 0.4, 0, W * 0.6, H * 0.4, W * 0.5); fl.addColorStop(0, 'rgba(180,92,255,' + 0.22 * pulse + ')'); fl.addColorStop(1, 'rgba(180,92,255,0)'); g.fillStyle = fl; g.fillRect(0, 0, W, H); }
      // parallax stars: each layer tiles every 600 px and moves a whole number of tiles per loop (seamless)
      layers.forEach((L, li) => { const off = (lt / 240) * 600 * (li + 1); L.stars.forEach((s) => { for (let x0 = -600; x0 < W + 600; x0 += 600) { const x = ((s.x - off) % 600 + 600) % 600 + x0; if (x < -10 || x > W + 10) continue; g.globalAlpha = s.a * (0.7 + 0.3 * Math.sin(ph * (li + 2) + s.x)); g.fillStyle = s.c; g.fillRect(Math.round(x), Math.round(s.y), s.s, s.s); } }); }); g.globalAlpha = 1;
      // meteors: 3 per loop, diagonal streaks across the sky
      for (let m = 0; m < 3; m++) { const mk = ((lt / 240) * 3 + m * 0.37) % 1; if (mk > 0.45) continue; const q = mk / 0.45, mx = W * (0.15 + 0.3 * m) + q * 700 * U, my = -40 * U + q * 360 * U; const mg = g.createLinearGradient(mx, my, mx - 220 * U, my - 110 * U); mg.addColorStop(0, 'rgba(255,255,255,0.95)'); mg.addColorStop(0.2, m % 2 ? 'rgba(39,215,255,0.6)' : 'rgba(255,210,63,0.6)'); mg.addColorStop(1, 'rgba(0,0,0,0)'); g.strokeStyle = mg; g.lineWidth = 5 * U; g.beginPath(); g.moveTo(mx, my); g.lineTo(mx - 220 * U, my - 110 * U); g.stroke(); g.fillStyle = '#fff'; g.fillRect(mx - 4 * U, my - 4 * U, 8 * U, 8 * U); }
      // speed streaks (whole screen widths per loop)
      for (let k2 = 0; k2 < 14; k2++) { const sy = CEIL + 30 * U + ((k2 * 151) % Math.round(FLOOR - CEIL - 60 * U)), spd = 2 + (k2 % 3), sx = W + 300 * U - (((lt / 240) * spd + k2 * 0.23) % 1) * (W + 600 * U), len = (120 + (k2 % 4) * 60) * U; g.fillStyle = 'rgba(255,255,255,' + (0.05 + 0.04 * (k2 % 3)) + ')'; g.fillRect(Math.round(sx), Math.round(sy), len, 3 * U); }
      // floor + ceiling, the game's colours
      g.save(); g.shadowBlur = (20 + 40 * pulse) * U; g.shadowColor = CY; g.fillStyle = CY; g.fillRect(0, FLOOR, W, 5 * U); g.shadowColor = PU; g.fillStyle = PU; g.fillRect(0, CEIL - 5 * U, W, 5 * U); g.restore();
      // parade: 12 skins spaced to tile 1800 px; 1 tile per loop; they flip up in a zone and back down later
      const sp = 1800 / PAR.length, sc = 4.4 * U;
      for (let i = 0; i < PAR.length; i++) for (let k = -1; k <= Math.ceil(W / 1800); k++) {
        const x = ((i * sp + (lt / 240) * 1800) % 1800) + k * 1800 - 60; if (x < -80 || x > W + 20) continue;
        const z1 = W * 0.38, z2 = W * 0.72, up = seg(x, z1, z1 + 70 * U) * (1 - seg(x, z2, z2 + 70 * U)), e = up * up * (3 - 2 * up);
        const bob = Math.abs(Math.sin(ph * 12 + i)) * 6 * U, yF = FLOOR - 6 * sc - bob, yC = CEIL + 6 * sc + bob, y = yF + (yC - yF) * e;
        g.save(); g.translate(x + 10 * sc, y); g.scale(1, Math.cos(Math.PI * e) || 0.2); FF.drawFlippoBig(g, -10 * sc, -12 * sc, sc, { skin: PAR[i], face: 'joy', t: 0 }); g.restore();
      }
      // the king: lands during the reveal, then bobs (2 bobs per loop) with a gold glow + crown sparkles
      const ks = 16 * U, kx = W * 0.2, kland = seg(iv, 0, 0.35), kyBase = H * 0.52, jk = iv >= 1 ? seg(lt, 192, 240) : 0, jE = jk * jk * (3 - 2 * jk);
      const ky = kland < 1 ? -200 * U + (kyBase + 200 * U) * kland * kland : kyBase + Math.sin(ph * 2) * 8 * U * (1 - jk) - Math.sin(Math.PI * jk) * 150 * U, krot = jE * Math.PI * 2;
      const gl = g.createRadialGradient(kx, kyBase, 0, kx, kyBase, 260 * U); gl.addColorStop(0, 'rgba(255,210,63,' + (0.28 + 0.08 * Math.sin(ph * 2)) * kland + ')'); gl.addColorStop(1, 'rgba(255,210,63,0)'); g.fillStyle = gl; g.fillRect(kx - 300 * U, kyBase - 300 * U, 600 * U, 600 * U);
      // rotating gold rays (8-fold, one 1/8 turn per loop = seamless)
      g.save(); g.translate(kx, kyBase); g.rotate(ph / 8); g.globalCompositeOperation = 'lighter';
      for (let r = 0; r < 8; r++) { g.rotate(Math.PI / 4); const rg = g.createLinearGradient(0, 0, 0, -420 * U); rg.addColorStop(0, 'rgba(255,210,63,' + 0.22 * kland + ')'); rg.addColorStop(1, 'rgba(255,210,63,0)'); g.fillStyle = rg; g.beginPath(); g.moveTo(0, 0); g.lineTo(-38 * U, -420 * U); g.lineTo(38 * U, -420 * U); g.closePath(); g.fill(); }
      g.restore();
      // shockwave ring from the king at the top of every loop
      if (iv >= 1 && lt < 24) { const k = lt / 24; g.save(); g.strokeStyle = 'rgba(255,210,63,' + (1 - k) * 0.8 + ')'; g.lineWidth = (14 * (1 - k) + 2) * U; g.beginPath(); g.arc(kx, kyBase, (60 + 360 * (1 - Math.pow(1 - k, 3))) * U, 0, Math.PI * 2); g.stroke(); g.restore(); }
      // rising embers (each rises a whole number of screen heights per loop = seamless)
      for (let e = 0; e < 40; e++) { const ex = ((e * 137.5) % 1) * 0 + ((e * 211) % W), sp2 = 1 + (e % 3), ey = H - (((lt / 240) * sp2 * H + e * 97) % H), sz = (2 + (e % 3)) * U; g.globalAlpha = 0.5 * (ey / H) * kland; g.fillStyle = e % 4 ? GOLD : '#fff'; g.fillRect(Math.round(ex + Math.sin(ph * sp2 + e) * 10 * U), Math.round(ey), sz, sz); } g.globalAlpha = 1;
      const sq = iv < 1 ? 1 - 0.22 * Math.exp(-(iv - 0.35) * 30) * (iv > 0.35 ? 1 : 0) : 1 - 0.25 * big * Math.cos(lt * 0.9) - 0.06 * pulse;
      g.save(); g.translate(kx, ky + 12 * ks); g.scale(1 / sq, sq); g.translate(-kx, -(ky + 12 * ks)); g.translate(kx, ky); g.rotate(krot); g.translate(-kx, -ky);
      if (jk > 0 && jk < 1) { g.globalAlpha = 0.3; for (let tr = 1; tr <= 3; tr++) { g.save(); g.translate(kx, ky + tr * 30 * U); g.rotate(-tr * 0.35); g.translate(-kx, -ky); king(kx, ky, ks); g.restore(); } g.globalAlpha = 1; }
      king(kx, ky, ks, jk > 0.1 && jk < 0.95 ? 'joy' : 'focus'); g.restore();
      for (let i = 0; i < 4; i++) { const a = (ph * 2 + i * 1.7) % (Math.PI * 2), k = Math.sin(a); if (k > 0.6 && iv >= 1) { g.fillStyle = i % 2 ? '#fff' : GOLD; const sx = kx + (-60 + i * 40) * U, sy = ky - 150 * U - i * 6 * U, s = 6 * U * (k - 0.6) / 0.4; g.fillRect(sx - s, sy - 1.5 * U, s * 2, 3 * U); g.fillRect(sx - 1.5 * U, sy - s, 3 * U, s * 2); } }
      // spinning pixel coins orbiting the wordmark
      if (iv >= 1) for (let k3 = 0; k3 < 6; k3++) { const a = ph + k3 * Math.PI / 3, ox = LX + Math.cos(a) * 520 * U, oy = H * 0.42 + Math.sin(a) * 150 * U, sw = Math.abs(Math.cos(ph * 4 + k3)) * 14 * U + 3 * U; g.save(); g.shadowColor = GOLD; g.shadowBlur = 16 * U; g.fillStyle = GOLD; g.fillRect(Math.round(ox - sw / 2), Math.round(oy - 14 * U), Math.round(sw), 28 * U); g.fillStyle = '#fff6c2'; g.fillRect(Math.round(ox - sw / 4), Math.round(oy - 9 * U), Math.max(2, Math.round(sw / 4)), 10 * U); g.restore(); }
      // confetti burst from the king on the landing
      if (iv >= 1 && lt < 70) { const q = lt / 70; for (let k4 = 0; k4 < 46; k4++) { const ang = k4 * 2.39996, v = (260 + (k4 * 37) % 300) * U, cx2 = kx + Math.cos(ang) * v * (1 - Math.pow(1 - q, 2)), cy2 = kyBase + Math.sin(ang) * v * 0.7 * (1 - Math.pow(1 - q, 2)) + 260 * U * q * q, cz = (5 + k4 % 4) * U; g.globalAlpha = 1 - q; g.fillStyle = [GOLD, CY, PU, '#ff3355', '#fff'][k4 % 5]; g.save(); g.translate(cx2, cy2); g.rotate(q * 10 + k4); g.fillRect(-cz, -cz / 2, cz * 2, cz); g.restore(); } g.globalAlpha = 1; }
      // wordmark build-on: A M I R drop in with a 0.08-step stagger and a 1.04→1 settle
      const WS = 30 * U, word = 'AMIR', ww = FF.font.width(word, WS), wx = LX - ww / 2, wy = H * 0.235;
      for (let i = 0; i < 4; i++) {
        const k = seg(iv, 0.3 + i * 0.08, 0.3 + i * 0.08 + 0.25); if (k <= 0) continue;
        const hop = iv >= 1 ? Math.sin(Math.PI * seg(lt, 96 + i * 7, 114 + i * 7)) * 46 * U : 0, s = backOut(k) * (1 + 0.05 * pulse + 0.12 * big), cx = wx + i * 6 * WS + 2.5 * WS, cy = wy + 3.5 * WS - hop, ca = (3 * pulse + 14 * big) * U;
        g.save(); g.globalAlpha = Math.min(1, k * 3); g.translate(cx, cy - (1 - k) * 120 * U); g.scale(s, s); g.shadowColor = 'rgba(255,210,63,' + (0.45 + 0.15 * Math.sin(ph * 2)) + ')'; g.shadowBlur = 40 * U;
        if (ca > 1) { g.save(); g.shadowBlur = 0; g.globalAlpha = 0.75; FF.font.draw(g, word[i], -2.5 * WS - ca, -3.5 * WS, { scale: WS, color: CY }); FF.font.draw(g, word[i], -2.5 * WS + ca, -3.5 * WS, { scale: WS, color: '#ff3355' }); g.restore(); }
        FF.font.draw(g, word[i], -2.5 * WS, -3.5 * WS, { scale: WS, color: GOLD, outline: INK }); g.restore();
      }
      // light sweep across AMIR once per loop (clipped to the letters' box)
      if (iv >= 1) { const sw = seg(lt, 60, 100); if (sw > 0 && sw < 1) { g.save(); g.beginPath(); g.rect(wx - 10 * U, wy - 10 * U, ww + 20 * U, 9 * WS); g.clip(); g.globalCompositeOperation = 'lighter'; const sx = wx - 200 * U + (ww + 400 * U) * sw, gr = g.createLinearGradient(sx - 90 * U, 0, sx + 90 * U, 0); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(wx - 10 * U, wy - 10 * U, ww + 20 * U, 9 * WS); g.restore(); } }
      if (iv >= 1 && lt >= 150 && lt < 158) { const gk = Math.floor(lt - 150); for (let sl = 0; sl < 6; sl++) { const syy = wy + ((sl * 53 + gk * 31) % Math.round(8 * WS)), sh = (8 + (sl * 7 + gk * 5) % 26) * U, dx = (((sl * 97 + gk * 61) % 70) - 35) * U; g.drawImage(c, wx - 20 * U, syy, ww + 40 * U, sh, wx - 20 * U + dx, syy, ww + 40 * U, sh); }
        g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.5; g.drawImage(c, wx - 20 * U, wy - 10 * U, ww + 40 * U, 9 * WS, wx - 20 * U + 9 * U, wy - 10 * U, ww + 40 * U, 9 * WS); g.restore(); }
      if (iv >= 1 && lt >= 148 && lt < 158) { const gk = Math.floor(lt - 148); [wx - 70 * U, wx + ww + 70 * U].forEach((bx, bi) => { if ((gk + bi) % 3 === 2) return; g.save(); g.strokeStyle = '#ffffff'; g.shadowColor = bi ? PU : CY; g.shadowBlur = 30 * U; g.lineWidth = 6 * U; g.beginPath(); let x = bx; g.moveTo(x, CEIL); for (let y = CEIL; y < FLOOR; y += 34 * U) { x = bx + (((y * 7 + gk * 53 + bi * 31) % 90) - 45) * U; g.lineTo(Math.round(x), Math.round(y)); } g.lineTo(bx, FLOOR); g.stroke(); g.restore(); }); if (gk < 2) { g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(-40, -40, W + 80, H + 80); } }
      // bars + taglines
      const bk = seg(iv, 0.62, 0.8), bw = ww * 0.47 * bk, by = wy + 8.6 * WS; g.fillStyle = CY; g.fillRect(LX - bw, by, bw, 0.6 * WS); g.fillStyle = PU; g.fillRect(LX, by, bw, 0.6 * WS);
      const tk = seg(iv, 0.75, 0.95); if (tk > 0) { g.globalAlpha = tk; const gw = FF.font.width('GAME DEV', 9 * U); g.save(); g.shadowColor = 'rgba(39,215,255,0.6)'; g.shadowBlur = 20 * U; FF.font.draw(g, 'GAME DEV', LX - gw / 2, by + 36 * U, { scale: 9 * U, color: TX, outline: INK }); g.restore();
        g.globalAlpha = 1; }
      if (iv < 1 && Math.abs(iv - 0.35) < 0.02) { g.fillStyle = 'rgba(255,255,255,0.3)'; g.fillRect(0, 0, W, H); }
      if (big > 0.6) { g.fillStyle = 'rgba(255,240,200,' + 0.35 * (big - 0.6) / 0.4 + ')'; g.fillRect(-40, -40, W + 80, H + 80); }
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.fillStyle = 'rgba(0,0,0,0.13)'; for (let yy = 0; yy < H; yy += Math.max(3, Math.round(3 * U))) g.fillRect(0, yy, W, Math.max(1, Math.round(U)));
      // vignette
      const v = g.createRadialGradient(W / 2, H / 2, H * 0.4, W / 2, H / 2, W * 0.6); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.45)'); g.fillStyle = v; g.fillRect(0, 0, W, H);
      return c.toDataURL('image/png');
    };
  }, [W, H, LOOP]);
  // intro (reveal, 1.5 s) then the loop; intro frames use the loop clock running backwards so frame INTRO == loop frame 0
  for (let f = 0; f < INTRO; f++) { const u = await p.evaluate(([f, i, n]) => drawBanner(f - n, i), [f, f / (INTRO - 1), INTRO]); fs.writeFileSync(path.join(OUT, 'f', 'i' + String(f).padStart(4, '0') + '.png'), Buffer.from(u.split(',')[1], 'base64')); }
  for (let f = 0; f < LOOP; f++) { const u = await p.evaluate((f) => drawBanner(f), f); fs.writeFileSync(path.join(OUT, 'f', 'l' + String(f).padStart(4, '0') + '.png'), Buffer.from(u.split(',')[1], 'base64')); }
  console.log('frames', INTRO + LOOP); await b.close();
})();
