// FLIPPO — 25.2 s 16:9 ad. Beat grid 100 BPM @ 30 fps = 18 frames a beat (beat-sync-editing).
// Shots by role (code-game-trailer): hook → mechanic → worlds → escalation → hero → claim → end.
// 3D shots are HyperFrames registry blocks (gallery-tunnel, cuboid-carousel, extruded-logo) captured
// by their own timelines; gameplay is the game's own renderer + bot; Arabic type is mask-revealed
// per line (kinetic-typography) in Cairo, one accent colour (motion-art-direction: "Energetic").
(function () {
  'use strict';
  const W = 1920, H = 1080, FPS = 30, B = 18, BEATS = 47, N = BEATS * B;
  const C = document.createElement('canvas'); C.width = W; C.height = H; const g = C.getContext('2d');
  let seed = 991; Math.random = function () { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const hs = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  const cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), seg = (t, a, b) => cl((t - a) / (b - a)), lerp = (a, b, k) => a + (b - a) * k;
  const expoOut = (x) => (x >= 1 ? 1 : 1 - Math.pow(2, -10 * x)), p2io = (x) => (x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2), p3in = (x) => x * x * x;
  const CY = '#27d7ff', PU = '#b45cff', YE = '#ffd23f', RE = '#ff3355', TX = '#f2f4ff', MU = '#a7aed8';
  // shot table in beats
  const S = {}; let b0 = 0;
  [['hook', 5], ['howto', 5], ['mech', 6], ['worlds', 9], ['esc', 4], ['hero', 6], ['claim', 5], ['end', 7]].forEach(([k, n]) => { S[k] = { a: b0 * B, b: (b0 + n) * B }; b0 += n; });
  const CUES = []; const cue = (f, name, vol) => CUES.push({ t: f / FPS, f, name, vol: vol || 1 });

  // ---------- game footage
  const gc = document.createElement('canvas'); gc.width = FF.W; gc.height = FF.H; const gx = gc.getContext('2d');
  function Shot(o) { this.gm = new FF.Game({ mode: o.mode || 'demo', seed: o.seed, startX: o.startX || 0, boss: o.boss, settings: FF.save.settings, skin: 'flippo', trail: 'pixel', silent: true, callbacks: { onEnd() {}, onEvent() {} } }); this.gm.worldBanner = 0; for (let i = 0; i < (o.pre || 0) * FPS; i++) this.step(); this.fl = false; }
  Shot.prototype.step = function () { const gm = this.gm, gr = gm.p.grav; if (gm.boss && gm.boss.botShouldFlip()) gm.botAct(); gm.update(1 / FPS); this.fl = gm.p.grav !== gr; };
  Shot.prototype.frame = function (slow) { this.acc = (this.acc || 0) + (slow || 1); let fl = false; while (this.acc >= 1) { this.acc -= 1; this.step(); fl = fl || this.fl; } this.flipped = fl; gx.clearRect(0, 0, gc.width, gc.height); this.gm.render(gx); return gc; };
  const shots = {}; const shot = (k, o) => shots[k] || (shots[k] = new Shot(o));
  const sc = [0, 1, 2].map(() => Object.assign(document.createElement('canvas'), { width: FF.W, height: FF.H })), so = Object.assign(document.createElement('canvas'), { width: FF.W, height: FF.H });
  function split(src, dx) { const cols = ['#f00', '#0f0', '#00f'], off = [dx, 0, -dx]; sc.forEach((c, i) => { const x = c.getContext('2d'); x.globalCompositeOperation = 'source-over'; x.drawImage(src, 0, 0); x.globalCompositeOperation = 'multiply'; x.fillStyle = cols[i]; x.fillRect(0, 0, c.width, c.height); }); const o = so.getContext('2d'); o.globalCompositeOperation = 'source-over'; o.fillStyle = '#000'; o.fillRect(0, 0, so.width, so.height); o.globalCompositeOperation = 'lighter'; sc.forEach((c, i) => o.drawImage(c, off[i], 0)); o.globalCompositeOperation = 'source-over'; return so; }
  function full(img, o) { o = o || {}; g.save(); g.imageSmoothingEnabled = !o.pixel ? true : false; g.translate(W / 2 + (o.dx || 0), H / 2 + (o.dy || 0)); g.rotate(o.rot || 0); g.scale(o.s || 1, o.s || 1); if (o.filter) g.filter = o.filter; g.globalAlpha = o.a === undefined ? 1 : o.a; g.drawImage(img, -W / 2, -H / 2, W, H); g.restore(); }

  // ---------- kinetic type: per-line mask reveal (rise from 110% inside a clip), RTL Cairo
  function line(txt, cx, cy, size, color, k, o) {
    o = o || {};
    g.save(); g.font = (o.w || 900) + ' ' + size + 'px Cairo'; g.direction = 'rtl'; g.textAlign = 'center'; g.textBaseline = 'middle';
    const tw = g.measureText(txt).width, hh = size * 0.78;
    g.beginPath(); g.rect(cx - tw / 2 - 40, cy - hh, tw + 80, hh * 2.05); g.clip();
    const y = cy + (1 - expoOut(k)) * hh * 2.1 - (o.out ? p3in(o.out) * hh * 2.1 : 0);
    if (o.shadow) { g.fillStyle = 'rgba(0,0,0,0.55)'; g.fillText(txt, cx + 6, y + 8); }
    g.fillStyle = color; g.fillText(txt, cx, y); g.restore();
    return tw;
  }
  function band(y0, y1, a) { const gr = g.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, 'rgba(5,6,13,' + a + ')'); gr.addColorStop(1, 'rgba(5,6,13,0)'); g.fillStyle = gr; g.fillRect(0, Math.min(y0, y1), W, Math.abs(y1 - y0)); }

  let shake = 0, flash = 0, flashCol = '#fff';
  const grains = [0, 1, 2, 3].map((n) => { const c = document.createElement('canvas'); c.width = 480; c.height = 270; const x = c.getContext('2d'); const d = x.createImageData(480, 270); for (let i = 0; i < d.data.length; i += 4) { const v = Math.floor(hs(i * 0.37 + n * 991) * 255); d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 16; } x.putImageData(d, 0, 0); return c; });
  function finish(f) { g.save(); g.globalCompositeOperation = 'overlay'; g.drawImage(grains[f % 4], 0, 0, W, H); g.restore(); const v = g.createRadialGradient(W / 2, H / 2, H * 0.45, W / 2, H / 2, W * 0.62); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.5)'); g.fillStyle = v; g.fillRect(0, 0, W, H); }

  // ======================================================== SHOTS
  function hook(f, blk) {
    const lt = f - S.hook.a;
    // the corridor turns over on beat 3 (the flip) — whip with motion trail
    const k = p2io(seg(lt, 3 * B - 4, 3 * B + 5)); const rot = Math.PI * k, moving = k > 0 && k < 1;
    if (moving) for (let i = 3; i >= 1; i--) full(blk, { rot: Math.PI * p2io(seg(lt - i, 3 * B - 4, 3 * B + 5)), a: 0.18, s: 1.08 });
    full(blk, { rot, s: 1 + 0.08 * Math.sin(Math.PI * k), filter: moving ? 'blur(3px)' : null });
    if (lt === 3 * B - 4) { cue(f, 'flip', 1); shake = 14; }
    band(0, 520, 0.85);
    line('ضغطة واحدة…', W / 2, 250, 150, TX, lt === 0 ? 1 : 1, { shadow: true });
    line('والدنيا تتقلب', W / 2, 430, 150, YE, seg(lt, 2 * B, 2 * B + 12), { shadow: true });
  }
  // "How to play": vector scene from Motion Canvas (VideoZero skills); taps land on the beat
  function howto(f, blk) {
    const lt = f - S.howto.a, k = seg(lt, 0, 6);
    full(blk, { s: lerp(0.7, 1, expoOut(k)), filter: k < 1 ? 'blur(' + (1 - k) * 12 + 'px)' : null });
    if (lt === 36 || lt === 63) cue(f, 'tap', 0.8);
    if (lt === 42 || lt === 69) cue(f, 'flip', 0.6);
  }
  let mFlip = 0, mFlipF = -99;
  function mech(f) {
    const lt = f - S.mech.a;
    const s = shot('neon', { seed: 4242, startX: 0, pre: 1.0 });
    const src = s.frame();
    if (s.flipped) { mFlip = s.gm.p.grav < 0 ? 1 : 0; mFlipF = lt; cue(f, 'flip', 0.75); }
    full(src, { pixel: true, s: lerp(1.12, 1, expoOut(seg(lt, 0, 12))) });
    const col = mFlip ? PU : CY;
    g.fillStyle = col; g.fillRect(0, 0, W, 10); g.fillRect(0, H - 10, W, 10);
    band(0, 330, 0.8);
    const sw = seg(lt, mFlipF, mFlipF + 8);
    const t1 = mFlip ? 'البنفسجي = سقف' : 'الأزرق = أرض', t0 = mFlip ? 'الأزرق = أرض' : 'البنفسجي = سقف';
    if (mFlipF > 0 && sw < 1) line(t0, W / 2, 175, 120, mFlip ? CY : PU, 1, { out: sw });
    line(t1, W / 2, 175, 120, col, mFlipF > 0 ? sw : seg(lt, 2, 14), { shadow: true });
    // flash in from white on the first frame (cut on the beat)
    if (lt < 4) { g.fillStyle = 'rgba(255,255,255,' + (1 - lt / 4) + ')'; g.fillRect(0, 0, W, H); }
    if (lt === 0) cue(f, 'world', 0.9);
  }
  function worlds(f, blk) {
    const lt = f - S.worlds.a;
    full(blk, { dx: lt < 6 ? (1 - expoOut(lt / 6)) * -700 : 0, filter: lt < 5 ? 'blur(' + (12 - lt * 2) + 'px)' : null });
    band(0, 340, 0.7);
    line('عالم ورا عالم', W / 2, 150, 110, TX, seg(lt, 3, 15), { shadow: true });
    line('12 عالم… منهم 3 جداد', W / 2, 262, 60, YE, seg(lt, 4 * B, 4 * B + 12), { w: 800, shadow: true });
    if (lt === 0) cue(f, 'whoosh', 1);
  }
  const ESC = [['glitch', 12000, 'أسرع.', '#3dff9a'], ['volcano', 15000, 'أصعب.', '#ff5a2a'], ['ocean', 18000, 'أخطر.', CY], ['ice', 24000, 'أحلى.', YE]];
  function esc(f) {
    const lt = f - S.esc.a, i = Math.min(3, Math.floor(lt / B)), e = ESC[i], since = lt - i * B;
    const s = shot('e' + i, { seed: 300 + i * 7, startX: e[1], pre: 2.2 });
    let src = s.frame(); if (since < 4) src = split(src, (4 - since) * 1.5);
    full(src, { pixel: true, s: 1 + 0.07 * (1 - expoOut(since / 8)) });
    if (since === 0) { cue(f, 'hit', 0.9); shake = 8; }
    g.save(); g.fillStyle = 'rgba(5,6,13,0.35)'; g.fillRect(0, 0, W, H); g.restore();
    const k = seg(since, 0, 5);
    g.save(); g.translate(W / 2, H / 2); g.scale(lerp(1.5, 1, expoOut(k)), lerp(1.5, 1, expoOut(k))); g.globalAlpha = cl(k * 3);
    g.font = '900 260px Cairo'; g.direction = 'rtl'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillText(e[2], 10, 14); g.fillStyle = e[3]; g.fillText(e[2], 0, 0); g.restore();
  }
  function hero(f) {
    const lt = f - S.hero.a;
    if (lt < B) { // the break: one beat of black and silence before the payoff (soundtrack: "use a break")
      g.fillStyle = '#030208'; g.fillRect(0, 0, W, H);
      line('وفي الآخر…', W / 2, H / 2, 110, TX, seg(lt, 2, 12), { w: 800 });
      return;
    }
    const s = shot('boss', { mode: 'boss', boss: 'tyrant', seed: 7, pre: window.BOSS_PRE || 32.6 });
    const src = s.frame(lt < B + 20 ? 0.5 : 1); // slow motion into the slam, then real speed
    if (lt === B) { cue(f, 'boom', 1); shake = 30; flash = 0.7; flashCol = '#ff5a2a'; }
    full(lt < B + 3 ? split(src, 3) : src, { pixel: true, s: lerp(1.15, 1.02, expoOut(seg(lt, B, B + 14))) });
    band(0, 430, 0.97);
    const k = seg(lt, B, B + 6);
    g.save(); g.translate(W / 2, 175); const z = lerp(1.6, 1, expoOut(k)); g.scale(z, z); g.globalAlpha = cl(k * 3);
    g.font = '900 150px Cairo'; g.direction = 'rtl'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillText('الطاغية القرمزي', 8, 10); g.fillStyle = '#ff5a2a'; g.fillText('الطاغية القرمزي', 0, 0); g.restore();
    g.save(); g.globalAlpha = seg(lt, B + 8, B + 16); g.font = '900 44px Cinzel'; g.textAlign = 'center'; g.fillStyle = '#ffb08a'; g.fillText('THE CRIMSON TYRANT', W / 2, 300); g.restore();
  }
  function claim(f, blk) {
    const lt = f - S.claim.a;
    full(blk, { filter: 'blur(10px) brightness(0.45)', s: 1.05 });
    line('ببلاش.', W / 2, 330, 230, YE, seg(lt, 1, 13), { shadow: true });
    line('من غير إعلانات.', W / 2, 600, 100, TX, seg(lt, 22, 34), { w: 800, shadow: true });
    line('ومن غير ما تشتري حاجة.', W / 2, 740, 100, TX, seg(lt, 40, 52), { w: 800, shadow: true });
    [1, 22, 40].forEach((d) => { if (lt === d) cue(f, 'coin', 0.8); });
    if (lt < 5) { g.fillStyle = 'rgba(3,2,8,' + (1 - lt / 5) + ')'; g.fillRect(0, 0, W, H); }
  }
  function end(f, blk) {
    const lt = f - S.end.a;
    full(blk, { filter: lt < 5 ? 'blur(' + (10 - lt * 2) + 'px)' : null });
    if (lt === 0) cue(f, 'logo', 1);
    // Flippo — the game's own sprite, lands on the logo
    const fy = lerp(-200, 205, expoOut(seg(lt, 6, 22)));
    g.save(); g.imageSmoothingEnabled = false; FF.drawFlippoBig(g, W / 2 - 70, fy, 7, {}); g.restore();
    const ck = expoOut(seg(lt, 2 * B, 2 * B + 10));
    if (ck > 0) {
      const pw = 760, ph = 130, px = W / 2 - pw / 2, py = 760 + (1 - ck) * 30;
      g.save(); g.globalAlpha = ck; g.fillStyle = 'rgba(0,0,0,0.5)'; rr(px, py + 12, pw, ph, 26); g.fill(); g.fillStyle = YE; rr(px, py, pw, ph, 26); g.fill(); g.restore();
      g.save(); g.globalAlpha = ck; g.font = '900 72px Cairo'; g.direction = 'rtl'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#1a0b00'; g.fillText('العب دلوقتي — ببلاش', W / 2, py + ph / 2 + 4); g.restore();
      if (lt === 2 * B) cue(f, 'cta', 0.9);
    }
    line('على المتصفح والأندرويد', W / 2, 960, 50, MU, seg(lt, 3 * B, 3 * B + 12), { w: 700 });
    if (lt > N - S.end.a - 14) { g.fillStyle = 'rgba(0,0,0,' + seg(lt, N - S.end.a - 14, N - S.end.a) + ')'; g.fillRect(0, 0, W, H); }
  }
  function rr(x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }

  function frame(f, blk) {
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.filter = 'none'; g.fillStyle = '#05060d'; g.fillRect(0, 0, W, H);
    let sx = 0, sy = 0; if (shake > 0.5) { sx = (hs(f * 3.1) - 0.5) * shake * 2; sy = (hs(f * 7.7) - 0.5) * shake * 2; shake *= 0.8; } else shake = 0;
    g.save(); g.translate(sx, sy);
    if (f < S.howto.a) hook(f, blk); else if (f < S.mech.a) howto(f, blk); else if (f < S.worlds.a) mech(f); else if (f < S.esc.a) worlds(f, blk); else if (f < S.hero.a) esc(f); else if (f < S.claim.a) hero(f); else if (f < S.end.a) claim(f, blk); else end(f, blk);
    g.restore();
    const wf = f - (S.esc.a - 13); if (window.__WIPE && wf >= 0 && wf < window.__WIPE.length) { g.drawImage(window.__WIPE[wf], 0, 0, W, H); if (wf === 0) cue(f, 'wipe', 1); }
    if (flash > 0.02) { g.globalAlpha = flash; g.fillStyle = flashCol; g.fillRect(0, 0, W, H); g.globalAlpha = 1; flash *= 0.62; }
    finish(f);
  }
  // which block frame each ad frame needs (node feeds it)
  function blockFor(f) {
    if (f < S.howto.a) return ['tunnel', f];
    if (f < S.mech.a) return ['howto', Math.min(85, Math.max(0, f - S.howto.a - 7))];
    if (f >= S.worlds.a && f < S.esc.a) return ['cuboid12', Math.min(143, Math.round((f - S.worlds.a) * 0.89))];
    if (f >= S.claim.a && f < S.end.a) return ['tunnel2', f - S.claim.a];
    if (f >= S.end.a) return ['logo', f - S.end.a];
    return null;
  }
  window.AD2 = {
    N, FPS, B, S, CUES, blockFor,
    async render(f, b64) { let blk = null; if (b64) { const r = await fetch('data:image/jpeg;base64,' + b64); blk = await createImageBitmap(await r.blob()); } frame(f, blk); if (blk) blk.close(); return C.toDataURL('image/jpeg', 0.93); }
  };
})();
