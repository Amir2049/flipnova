// FLIPPO b67 "New Worlds" update film: a cinematic 16:9 motion-graphics trailer in the style of the launch trailer.
// Real gameplay from the real game (the game's bot plays each new world-rule stage of Endless), full-frame,
// with kinetic Bungee type, title cards, camera punches and tilts on every rule moment, RGB split, light leaks,
// varied transitions, a logo build at the end, and a sound-design bed (no music, no voice).
// usage: node tools/video/make-update-film.js <gameRoot> <out.mp4>      (FRAMES=0,100,... renders sample frames only)
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
(async () => {
  const [root, out] = process.argv.slice(2);
  const tmp = fs.mkdtempSync(path.join(path.dirname(path.resolve(out)), '.filmframes-'));
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.route(/supabase\.co/, (r) => r.abort());
  await p.goto('file://' + path.resolve(root) + '/index.html');
  await p.waitForFunction(() => window.FF && FF.UI && FF.UI.screen);
  await p.addStyleTag({ url: 'https://fonts.googleapis.com/css2?family=Bungee&display=swap' }).catch(() => {});
  await p.evaluate(() => document.fonts.load('400 100px Bungee')).catch(() => {});
  await p.waitForTimeout(800);
  const N = await p.evaluate(() => {
    FF.save.settings.lang = 'en';
    const FW = 1920, FH = 1080, FPS = 60, COL = FF.COLORS, NIGHT = '#05060d', AR = '"Bungee", "Cairo", sans-serif', font = FF.font;
    const mk = () => { const c = document.createElement('canvas'); c.width = FW; c.height = FH; return [c, c.getContext('2d')]; };
    const [cv, X] = mk(), [TC, TX] = mk(), [RC, RX] = mk(), [GC, GX] = mk(), [BC, BX] = mk();
    const gc = document.createElement('canvas'); gc.width = 320; gc.height = 180; const G = gc.getContext('2d'); G.imageSmoothingEnabled = false;
    let rs = 20261203; Math.random = () => { rs = (rs * 16807) % 2147483647; return rs / 2147483647; };
    const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
    const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), seg = (t, a, b) => clamp((t - a) / (b - a));
    const out3 = (k) => 1 - Math.pow(1 - k, 3), inOut = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2), spring = (k) => (k >= 1 ? 1 : 1 - Math.exp(-7 * k) * Math.cos(11 * k));
    FF.Game.prototype.renderHUD = function () {}; // a clean frame: the film draws its own type

    // ---------------- timeline ----------------
    const SH = (kind, len, lines, col, extra) => Object.assign({ type: 'shot', kind, len, lines, col }, extra || {});
    const CD = (len, lines, col) => ({ type: 'card', len, lines, col });
    const TL = [
      SH('chase', 2.0, [["IT'S COMING.", COL.hazard]], '#1aff7a', { warm: 0.86, cold: true }),
      CD(0.95, [['NEW', '#ffffff'], ['UPDATE', '#ff5ad1']], '#ff5ad1'),
      SH('chase', 2.6, [['COINS', COL.coin], ['PUSH IT BACK.', '#1aff7a']], '#1aff7a', { cont: true }),
      SH('avalanche', 2.6, [['EVERY FLIP', '#ffffff'], ['PLANTS ICE.', '#7fe8ff']], '#7fe8ff', { warm: 0.55 }),
      CD(0.95, [['EVERY WORLD', '#ffffff'], ['NEW RULES.', COL.coin]], COL.coin),
      SH('fireflies', 2.6, [['FLIP.', '#ffffff'], ['LIGHTS OUT.', '#d8ff5a']], '#d8ff5a', { warm: 0.35 }),
      SH('gears', 2.5, [['EVERY FLIP', '#ffffff'], ['COSTS A GEAR.', COL.coin]], COL.coin, { warm: 0.45 }),
      SH('dark', 2.5, [['FLIP', '#ffffff'], ['FOR LIGHT.', COL.blueLight]], COL.blueLight, { warm: 0.3 }),
      CD(0.95, [['SAVE', '#ffffff'], ['YOUR FRIENDS.', '#ff5ad1']], '#ff5ad1'),
      SH('rescue', 3.3, [['BRING THEM', '#ffffff'], ['HOME.', COL.perfect]], '#ff5ad1', { fast: 2, lines2: [['NEW SKIN', COL.perfect], ['UNLOCKED!', '#ffffff']] }),
      CD(0.85, [['READY?', COL.coin]], COL.coin),
      { type: 'montage', len: 1.9 },
      { type: 'end', len: 3.8 }
    ];
    let acc = 0; TL.forEach((s) => { s.t0 = acc; acc += s.len; });
    const DUR = acc, CUTS = TL.slice(1).map((s) => s.t0);
    const at = (t) => TL.find((s) => t >= s.t0 && t < s.t0 + s.len) || TL[TL.length - 1];
    const events = [], design = []; // game sounds, and the film's own sound design

    // ---------------- real gameplay: pick seeds where the bot gives a clean shot ----------------
    function makeGame(kind, seed) {
      const idx = FF.BOOK.stages.findIndex((s) => s.mod === kind);
      const g = new FF.Game({ mode: 'endless', seed, startX: idx * FF.Level.STAGE_LEN + 20, settings: Object.assign({}, FF.save.settings, { vibration: false, guides: false }), skin: 'flippo', trail: 'pixel', callbacks: { onEnd() {}, onEvent() {} }, seen: { all: 1 } });
      g.introT = 0; g.idx = idx; return g;
    }
    const botTick = (g) => { if (FF.Phys.botShouldFlip(g.p, g.L, g.time)) g.pendingFlip = true; g.tick(FF.STEP); };
    function prepare(sh) {
      for (let seed = 7 + Math.round(sh.t0 * 11); seed < 900; seed += 13) {
        const g = makeGame(sh.kind, seed), sx = g.L.stageStartX(g.idx + 1), ex = g.L.stageStartX(g.idx + 2);
        let n = 0;
        if (sh.kind === 'rescue') { // play the whole stage once: where does the bot pick a friend up, and does it reach HOME?
          const full = makeGame(sh.kind, seed); let pick = null, k = 0;
          while (!full.dead && k++ < 120 * 60){ botTick(full); const r = full.rule; if (r && r.train.length && pick === null) pick = full.p.x; if (r && r.saved) break; }
          if (full.dead || !full.rule || !full.rule.saved || pick === null) continue;
          sh.home = full.rule.home || full.p.x; sh.fast = 1;
          while (!g.dead && g.p.x < pick - 150 && n++ < 120 * 60) botTick(g);
        } else while (!g.dead && g.p.x < sx + (ex - sx) * sh.warm && n++ < 120 * 60) botTick(g);
        if (g.dead) continue;
        if (sh.kind === 'rescue'){ sh.seed = seed; sh.start = g.p.x; return; } // the jump cut reaches HOME (checked by the full run above)
        const total = (sh.len + (sh.kind === 'chase' ? TL[2].len : 0)) * (sh.fast || 1);
        const sim = makeGame(sh.kind, seed); let m = 0;
        while (!sim.dead && sim.p.x < g.p.x && m++ < 120 * 60) botTick(sim);
        for (let i = 0; i < total * 120 && !sim.dead; i++) botTick(sim);
        if (sim.dead) continue;

        sh.seed = seed; sh.start = g.p.x; return;
      }
      sh.seed = 7; sh.start = 0;
    }
    TL.filter((s) => s.type === 'shot' && !s.cont).forEach(prepare);
    TL.filter((s) => s.cont).forEach((s) => { const prev = TL[TL.indexOf(s) - 2]; s.seed = prev.seed; s.start = prev.start; });

    let game = null, curShot = null, rec = false, tNow = 0, lastCoinSnd = -1;
    const play0 = FF.audio.play.bind(FF.audio);
    FF.audio.play = (name) => { if (!rec) return; if (name === 'coin' && tNow - lastCoinSnd < 0.04) return; if (name === 'coin') lastCoinSnd = tNow; events.push([tNow, name]); };
    function enter(sh) {
      curShot = sh;
      if (sh.cont && game){ sh.ev = []; sh.flipsAt = []; rec = true; return; }
      rec = false; game = makeGame(sh.kind, sh.seed);
      while (!game.dead && game.p.x < sh.start) botTick(game);
      game.particles.length = 0; game.popups.length = 0; game.stageBanner = 0; game.worldBanner = 0;
      sh.ev = []; sh.flipsAt = []; game.__flips = game.flips; game.__coins = game.coins; game.__pil = 0; game.__dark = 0; game.__saved = 0; game.__train = 0;
      rec = true;
    }

    // ---------------- type and motion helpers (from the launch trailer) ----------------
    function text(str, x, y, size, color, o = {}) {
      X.save(); X.globalAlpha = o.alpha == null ? 1 : o.alpha; X.translate(x, y); X.scale(o.sx || 1, o.sy || o.sx || 1);
      X.font = `400 ${size}px ${AR}`; X.textAlign = o.align || 'center'; X.textBaseline = 'middle';
      if (o.stroke){ X.lineJoin = 'round'; X.lineWidth = o.stroke; X.strokeStyle = NIGHT; X.strokeText(str, 0, 0); }
      X.fillStyle = color; X.fillText(str, 0, 0); X.restore();
    }
    function slam(str, x, y, size, color, t0, t) {
      if (t < t0) return; const k = spring(seg(t, t0, t0 + 0.3)), d = Math.max(0, 1 - (t - t0) / 0.32), sc = (1.75 - 0.75 * clamp(k * 1.25)) * Math.min(1, k * 5);
      if (d > 0.02){ text(str, x - 26 * d, y - 15 * d, size, COL.blue, { sx: sc, alpha: 0.9 }); text(str, x + 26 * d, y + 15 * d, size, COL.purple, { sx: sc, alpha: 0.9 }); }
      text(str, x, y, size, color, { sx: sc, stroke: Math.round(size * 0.17) });
      X.font = `400 ${size}px ${AR}`; const tw = X.measureText(str).width, a = out3(seg(t, t0 + 0.1, t0 + 0.38)), bb = inOut(seg(t, t0 + 0.9, t0 + 1.15)), lw = tw * (a - bb);
      if (lw > 2){ const yy = y + size * 0.6; X.fillStyle = color; X.fillRect(x + tw / 2 - tw * bb - lw, yy, lw, Math.max(8, size * 0.07)); X.fillStyle = COL.blue; X.fillRect(x + tw / 2 - tw * bb - lw * 0.55, yy + Math.max(8, size * 0.07) + 8, lw * 0.55, Math.max(4, size * 0.035)); }
    }
    function lines(ls, t0, u, y0, size) { ls.forEach(([s, c], i) => slam(s, FW / 2, y0 + i * size * 1.12, size, c, t0 + i * 0.16, u)); }
    function ring(x, y, k, r0, r1, col, w) { if (k <= 0 || k >= 1) return; X.strokeStyle = col; X.lineWidth = w * (1 - k); X.beginPath(); X.arc(x, y, r0 + (r1 - r0) * out3(k), 0, 7); X.stroke(); }
    function burst(x, y, k, n, seed, reach) {
      if (k <= 0 || k >= 1) return; const cols = [COL.blue, COL.purple, COL.coin, COL.perfect, '#ffffff'];
      for (let i = 0; i < n; i++){ const an = i / n * 6.283 + seed, dd = reach * (0.55 + ((i * 37 + seed * 11) % 10) / 22) * out3(k), sz = (22 + (i * 13 % 20)) * (1 - k);
        X.save(); X.translate(x + Math.cos(an) * dd, y + Math.sin(an) * dd + 120 * k * k); X.rotate(an + k * 6); X.fillStyle = X.strokeStyle = cols[i % 5]; X.lineWidth = 6;
        if (i % 3 === 0) X.fillRect(-sz / 2, -sz / 2, sz, sz); else if (i % 3 === 1){ X.beginPath(); X.arc(0, 0, sz * 0.45, 0, 7); X.stroke(); } else X.fillRect(-sz * 0.8, -3, sz * 1.6, 6); X.restore(); }
    }
    function bigOutline(str, y, size, speed, t, col, dir) {
      X.save(); X.font = `400 ${size}px ${AR}`; X.textBaseline = 'middle'; X.textAlign = 'left'; const w = X.measureText(str + '  ').width, off = ((t * speed * dir) % w + w) % w;
      X.strokeStyle = col; X.lineWidth = 3; for (let x = -w + off; x < FW + w; x += w) X.strokeText(str, x, y); X.restore();
    }
    function brackets(k, col) { if (k <= 0) return; const m = 220 + (46 - 220) * out3(k), L = 90, T = 10;
      [[m, m, 1, 1], [FW - m, m, -1, 1], [m, FH - m, 1, -1], [FW - m, FH - m, -1, -1]].forEach(([bx, by, sx, sy]) => { X.fillStyle = col; X.fillRect(sx > 0 ? bx : bx - L, sy > 0 ? by : by - T, L, T); X.fillRect(sx > 0 ? bx : bx - T, sy > 0 ? by : by - L, T, L); }); }
    const snap = () => { TX.globalCompositeOperation = 'copy'; TX.drawImage(cv, 0, 0); TX.globalCompositeOperation = 'source-over'; };
    function rgbSplit(d) {
      if (d < 0.7) return; snap();
      for (const [c2, col] of [[RX, '#ff0000'], [GX, '#00ff00'], [BX, '#0000ff']]){ c2.globalCompositeOperation = 'copy'; c2.drawImage(TC, 0, 0); c2.globalCompositeOperation = 'multiply'; c2.fillStyle = col; c2.fillRect(0, 0, FW, FH); c2.globalCompositeOperation = 'source-over'; }
      X.save(); X.fillStyle = '#000'; X.fillRect(0, 0, FW, FH); X.globalCompositeOperation = 'lighter'; X.drawImage(RC, -d, -d * 0.25); X.drawImage(GC, 0, 0); X.drawImage(BC, d, d * 0.25); X.restore();
    }

    // ---------------- shots ----------------
    function shot(sh, u, t) {
      const steps = Math.round(2 * (sh.fast || 1));
      if (sh.kind === 'rescue' && !sh.jumped && u > 1.45 && game.rule && game.rule.home){ // jump cut: straight to the HOME run-in
        rec = false; let k = 0; while (!game.dead && game.p.x < game.rule.home - game.p.speed * 0.8 && k++ < 120 * 60) botTick(game); game.popups.length = 0; game.particles.length = 0; rec = true; sh.jumped = true; sh.jumpAt = u; design.push([t, 'whoosh']); }
      for (let k = 0; k < steps && !game.dead; k++) botTick(game);
      const r = game.rule;
      if (game.flips > game.__flips){ sh.flipsAt.push(u); game.__flips = game.flips; }
      if (sh.kind === 'rescue' && (game.rescued || 0) > game.__saved && !r){ sh.ev.push(u); sh.savedAt = u; design.push([t, 'boom']); game.__saved = game.rescued; }
      if (r) {
        if ((sh.kind === 'chase' || sh.kind === 'gears') && game.coins > game.__coins) sh.ev.push(u);
        if (sh.kind === 'avalanche' && r.pil && r.pil.length > game.__pil) sh.ev.push(u);
        if (sh.kind === 'fireflies' && r.darkT > 0 && !(game.__dark > 0)) sh.ev.push(u);
        if (sh.kind === 'dark' && r.pulse > 0.95) sh.ev.push(u);
        if (sh.kind === 'rescue' && r.train.length > game.__train) sh.ev.push(u);
        if (sh.kind === 'rescue' && (game.rescued || 0) > game.__saved){ sh.ev.push(u); sh.savedAt = u; design.push([t, 'boom']); }
        game.__coins = game.coins; game.__pil = r.pil ? r.pil.length : 0; game.__dark = r.darkT; game.__saved = game.rescued || 0; game.__train = r.train ? r.train.length : 0;
      }
      game.popups = game.popups.filter((q) => !/^(STAGE |SPEED )/.test(q.text)); // the film tells the stage story itself
      game.render(G);
      // camera: push-in at the cut, punch on rule moments, tilt on flips, always framed on Flippo
      let z = 1.32 + 0.2 * (1 - out3(seg(u, 0, 0.5))), rot = 0;
      for (const e of sh.ev){ const d = u - e; if (d >= 0 && d < 0.35) z += 0.16 * (1 - d / 0.35); }
      sh.flipsAt.forEach((f, i) => { const d = u - f; if (d >= 0 && d < 0.4) rot += (i % 2 ? -1 : 1) * 0.028 * Math.pow(1 - d / 0.4, 2) * Math.sin(Math.min(1, d / 0.05) * Math.PI / 2); });
      const px = (FF.PLAYER_X + 6 + 70) * 6, py = (game.p.y + 6) * 6;
      const fx = clamp(px, FW / (2 * z), FW - FW / (2 * z)), fy = clamp(py, FH / (2 * z), FH - FH / (2 * z));
      const shake = sh.ev.some((e) => u - e >= 0 && u - e < 0.14) ? 12 : 0;
      X.save(); X.fillStyle = NIGHT; X.fillRect(0, 0, FW, FH);
      X.translate(FW / 2 + (Math.random() - 0.5) * shake, FH / 2 + (Math.random() - 0.5) * shake); X.rotate(rot); X.scale(z, z); X.translate(-fx, -fy);
      X.imageSmoothingEnabled = false; X.filter = 'saturate(1.2) contrast(1.06)'; X.drawImage(gc, 0, 0, FW, FH); X.filter = 'none';
      const wu = sh.jumpAt !== undefined && u >= sh.jumpAt ? u - sh.jumpAt : u;
      if (wu < 0.12){ for (let k = 1; k <= 5; k++){ X.globalAlpha = 0.16 * (1 - wu / 0.12); X.drawImage(gc, -k * 40, 0, FW, FH); } X.globalAlpha = 1; } // whip smear
      X.restore();
      if (u > sh.len * 0.55 && !snaps[sh.kind]){ const c = document.createElement('canvas'); c.width = FW; c.height = FH; c.getContext('2d').drawImage(cv, 0, 0); snaps[sh.kind] = c; }
      // rule moments get a ring and a burst on Flippo's screen position
      const sxp = FW / 2 + (px - fx) * z, syp = FH / 2 + (py - fy) * z;
      sh.ev.forEach((e, i) => { ring(sxp, syp, (u - e) / 0.45, 30, 380, i % 2 ? COL.purple : sh.col, 16); });
      if (sh.savedAt !== undefined) burst(sxp, syp, (u - sh.savedAt) / 0.8, 26, 3, 700);
      // type
      const useL2 = sh.lines2 && sh.savedAt !== undefined, ls = useL2 ? sh.lines2 : sh.lines, ts = useL2 ? sh.savedAt : (sh.cold && t < 0.02 ? -1 : 0.08);
      X.fillStyle = 'rgba(5,6,13,.35)'; X.fillRect(0, 0, FW, ls.length > 1 ? 330 : 220);
      lines(ls, ts, u, ls.length > 1 ? 104 : 116, ls.length > 1 ? 108 : 130);
      // the stage name, as the game shows it
      const name = FF.BOOK.stages[game.idx].name, a = out3(seg(u, 0.15, 0.45)) * (1 - seg(u, sh.len - 0.25, sh.len - 0.05));
      if (a > 0){ X.font = `400 34px ${AR}`; const w = X.measureText(name).width + 150; X.fillStyle = 'rgba(5,6,13,.82)'; X.fillRect(56, FH - 140, w * a, 68); X.fillStyle = sh.col; X.fillRect(56, FH - 140, 10, 68);
        X.save(); X.beginPath(); X.rect(56, FH - 140, w * a, 68); X.clip(); X.textAlign = 'left'; X.textBaseline = 'middle'; X.fillStyle = COL.coin; X.fillText('NEW', 84, FH - 106); X.fillStyle = '#ffffff'; X.fillText(name, 190, FH - 106); X.restore(); }
    }
    function card(c, u) {
      X.fillStyle = NIGHT; X.fillRect(0, 0, FW, FH);
      X.save(); X.translate(FW / 2, FH / 2); X.rotate(-0.35); X.globalAlpha = 0.08; const so = (u * 260) % 120; X.fillStyle = c.col; for (let x = -1600 + so; x < 1600; x += 120) X.fillRect(x, -1200, 40, 2400); X.restore(); X.globalAlpha = 1;
      bigOutline('FLIPPO  ', 170, 210, 160, u, FF.rgba(c.col, 0.16), 1); bigOutline('FLIPPO  ', 910, 210, 160, u, FF.rgba(COL.purple, 0.12), -1);
      const pa = inOut(seg(u, 0, 0.22)); if (pa < 1){ X.save(); X.translate(FW / 2, FH / 2); X.rotate(-0.12); X.fillStyle = c.col; X.fillRect(-2400 + 4800 * pa - 1100, -230, 1100, 200); X.fillStyle = COL.purple; X.fillRect(2400 - 4800 * pa, 30, 1100, 200); X.restore(); }
      const sq = out3(seg(u, 0.05, 0.45)); if (sq > 0){ X.save(); X.translate(FW / 2, FH / 2); X.rotate(u * 0.6 + (1 - sq) * 1.5); X.strokeStyle = FF.rgba(c.col, 0.35); X.lineWidth = 8; const s2 = 200 + 560 * sq; X.strokeRect(-s2 / 2, -s2 / 2, s2, s2); X.restore(); }
      const n = c.lines.length, gap = 190;
      c.lines.forEach(([s, col], i) => { const t0 = 0.1 + i * 0.16, y = FH / 2 - (n - 1) * gap / 2 + i * gap; ring(FW / 2, y, (u - t0) / 0.5, 60, 900, i % 2 ? COL.purple : c.col, 22); burst(FW / 2, y, (u - t0) / 0.7, 18, 2 + i, 820); slam(s, FW / 2, y, n > 1 ? 150 : 200, col, t0, u); });
      brackets(seg(u, 0.05, 0.3), FF.rgba(c.col, 0.9));
      const o = seg(u, c.len - 0.12, c.len); if (o > 0){ X.globalAlpha = o; X.fillStyle = NIGHT; X.fillRect(0, 0, FW, FH); X.globalAlpha = 1; }
    }
    // a 6-flash montage of the new worlds, each a snapshot of its shot, with type stamps
    const snaps = {};
    function montage(u) {
      const kinds = ['chase', 'avalanche', 'fireflies', 'gears', 'dark', 'rescue'], i = Math.min(5, Math.floor(u / (1.9 / 6))), k = (u % (1.9 / 6)) / (1.9 / 6), sn = snaps[kinds[i]];
      X.fillStyle = NIGHT; X.fillRect(0, 0, FW, FH);
      if (sn){ const z = 1.25 + 0.15 * k; X.save(); X.translate(FW / 2, FH / 2); X.rotate((i % 2 ? -1 : 1) * 0.03); X.scale(z, z); X.drawImage(sn, -FW / 2, -FH / 2); X.restore(); }
      const name = ['GLITCH CHASE', 'AVALANCHE', 'FIREFLIES', 'WIND-UP', 'DEEP DARK', 'RESCUE RUN'][i];
      text(name, FW / 2, FH / 2, 150, '#ffffff', { stroke: 26, sx: 1.25 - 0.25 * out3(clamp(k * 3)) });
      if (k < 0.15){ X.globalAlpha = 0.5 * (1 - k / 0.15); X.fillStyle = '#ffffff'; X.fillRect(0, 0, FW, FH); X.globalAlpha = 1; }
    }
    function endCard(u) {
      X.fillStyle = NIGHT; X.fillRect(0, 0, FW, FH);
      const w = FF.makeCanvas(320, 180), wc = w.getContext('2d'); FF.drawWorld(wc, FF.worldById('neon'), 900 + u * 70, 30 + u, { edge: COL.purple }); X.imageSmoothingEnabled = false; X.globalAlpha = 0.5; X.drawImage(w, 0, 0, FW, FH); X.globalAlpha = 1;
      X.fillStyle = 'rgba(5,6,13,.45)'; X.fillRect(0, 0, FW, FH);
      bigOutline('NEW WORLDS  ', 120, 150, 120, u, FF.rgba(COL.blue, 0.14), 1);
      const lg = FF.makeCanvas(130, 50), lc = lg.getContext('2d'), fw = font.width('FLIPPO', 3);
      'FLIPPO'.split('').forEach((ch, k) => { const q = spring(seg(u, 0.05 + k * 0.07, 0.45 + k * 0.07)); if (q > 0) font.draw(lc, ch, Math.round(65 - fw / 2 + k * 18), Math.round(8 - (1 - q) * 30), { scale: 3, color: k >= 4 ? COL.coin : '#ffffff', outline: NIGHT }); });
      X.drawImage(lg, FW / 2 - 650, 150, 1300, 500);
      const sw = seg(u, 0.55, 1.2); if (sw > 0 && sw < 1){ const rr = out3(sw) * 1150, sz = 34 * (1 - sw); for (let k = 0; k < 44; k++){ const a = k / 44 * 6.283; X.fillStyle = [COL.blue, COL.purple, COL.coin][k % 3]; X.fillRect(FW / 2 + Math.cos(a) * rr - sz / 2, 380 + Math.sin(a) * rr * 0.62 - sz / 2, sz, sz); } }
      const bp = out3(seg(u, 0.6, 0.95)); X.fillStyle = COL.blue; X.fillRect(FW / 2 - 520 * bp, 560, 520 * bp, 16); X.fillStyle = COL.purple; X.fillRect(FW / 2, 560, 520 * bp, 16);
      slam('NEW WORLDS UPDATE', FW / 2, 650, 92, COL.perfect, 0.8, u);
      ['flippo', 'neon', 'robo', 'cat', 'slime', 'alien', 'ninja', 'ghost', 'knight'].forEach((id, k) => { const q = spring(seg(u, 1.1 + k * 0.05, 1.5 + k * 0.05)); if (q <= 0) return; const c = FF.makeCanvas(16, 20); FF.drawFlippo(c.getContext('2d'), 2, 4, { skin: id, face: 'joy', foot: -1, t: u }); X.drawImage(c, FW / 2 - 4.5 * 120 + k * 120 + 12, 740 + (1 - q) * 120 - Math.abs(Math.sin(u * 7 + k)) * 18, 96, 120); });
      const bq = spring(seg(u, 1.5, 1.85)); if (bq > 0){ X.save(); X.translate(FW / 2, 965); const pz = bq * (1 + 0.04 * Math.sin(Math.max(0, u - 1.85) * 7)); X.scale(pz, pz); X.fillStyle = '#157a3a'; X.fillRect(-300, -52, 600, 114); X.fillStyle = '#22c55e'; X.fillRect(-300, -60, 600, 110); text('PLAY FREE', -20, -5, 60, '#ffffff'); X.fillStyle = '#ffffff'; X.beginPath(); X.moveTo(220, -30); X.lineTo(262, -5); X.lineTo(220, 20); X.fill(); X.restore(); }
    }
    // ---------------- finishing: transitions, leaks, split, vignette, grain, signature ----------------
    const PAL = [COL.blue, COL.purple, COL.coin, COL.hazard];
    function transition(t) {
      CUTS.forEach((c, i) => { const d = t - c; if (d < -0.15 || d > 0.15) return; const kind = i % 4, cov = d < 0 ? seg(d, -0.15, 0) : 1 - seg(d, 0, 0.15), ph = d < 0 ? inOut(seg(d, -0.15, 0)) : inOut(seg(d, 0, 0.15));
        if (kind === 0){ X.save(); X.translate(FW / 2, FH / 2); X.rotate(-0.35); for (let k = 0; k < 4; k++){ const off = d < 0 ? -2600 + 2600 * inOut(clamp(ph * 1.25 - k * 0.08)) : 2600 * inOut(clamp(ph * 1.25 - (3 - k) * 0.08)); X.fillStyle = k === 3 ? NIGHT : PAL[k]; X.fillRect(off - 750 + (k - 1.5) * 60, -1400, 1500, 2800); } X.restore(); }
        else if (kind === 1){ for (let k = 0; k < 10; k++){ const bw = FW / 10, h = FH * inOut(clamp(cov * 1.4 - (k % 2 ? 0.25 : 0) - k * 0.015)); X.fillStyle = NIGHT; X.fillRect(k * bw, k % 2 ? 0 : FH - h, bw + 1, h); if (h > 4 && h < FH - 4){ X.fillStyle = PAL[k % 3]; X.fillRect(k * bw, k % 2 ? h - 8 : FH - h, bw + 1, 8); } } }
        else if (kind === 2){ snap(); for (let k = 0; k < 14; k++){ const y = Math.floor(hash(k + i * 31) * FH), h = 20 + hash(k * 7 + i) * 110, dx = (hash(k * 3 + i * 5 + Math.floor(t * 30)) - 0.5) * 420 * cov; X.drawImage(TC, 0, y, FW, h, dx, y, FW, h); if (k % 3 === 0){ X.globalAlpha = 0.55 * cov; X.fillStyle = PAL[k % 4]; X.fillRect(hash(k * 11 + i) * FW, y, 140 + 300 * cov, h * 0.4); X.globalAlpha = 1; } } if (cov > 0.8){ X.globalAlpha = (cov - 0.8) * 4; X.fillStyle = NIGHT; X.fillRect(0, 0, FW, FH); X.globalAlpha = 1; } }
        else { const rr = 1250 * (1 - inOut(cov)); X.save(); X.beginPath(); X.rect(0, 0, FW, FH); X.arc(FW / 2, FH / 2, Math.max(0.1, rr), 0, 7, true); X.fillStyle = NIGHT; X.fill('evenodd'); X.restore(); for (let k = 0; k < 3; k++){ X.strokeStyle = PAL[k]; X.lineWidth = 14 - k * 4; X.beginPath(); X.arc(FW / 2, FH / 2, Math.max(0.1, rr + 30 + k * 34), 0, 7); X.stroke(); } }
      });
    }
    const [VG, VGX] = mk(); { const g = VGX.createRadialGradient(FW / 2, FH / 2, FH * 0.42, FW / 2, FH / 2, FH * 1.05); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.5)'); VGX.fillStyle = g; VGX.fillRect(0, 0, FW, FH); VGX.fillStyle = 'rgba(0,0,0,.06)'; for (let y = 0; y < FH; y += 4) VGX.fillRect(0, y, FW, 2); }
    const GRAIN = Array.from({ length: 4 }, (_, k) => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), im = g.createImageData(256, 256); for (let i = 0; i < 65536; i++){ const v = hash(i * 1.37 + k * 999.1) * 255; im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = v; im.data[i * 4 + 3] = 255; } g.putImageData(im, 0, 0); return c; });
    function finish(t, sh) {
      let ca = 0; CUTS.forEach((c) => { const d = Math.abs(t - c); if (d < 0.14) ca = Math.max(ca, 22 * (1 - d / 0.14)); });
      if (sh && sh.ev) sh.ev.forEach((e) => { const d = t - sh.t0 - e; if (d >= 0 && d < 0.16) ca = Math.max(ca, 14 * (1 - d / 0.16)); });
      rgbSplit(ca);
      CUTS.forEach((c, i) => { const d = t - c; if (d < 0 || d > 0.7) return; const k = d / 0.7, lx = -400 + (FW + 800) * out3(k), col = PAL[i % 2], g = X.createRadialGradient(lx, FH * 0.3, 0, lx, FH * 0.3, 900); g.addColorStop(0, FF.rgba(col, 0.3 * (1 - k))); g.addColorStop(1, FF.rgba(col, 0)); X.save(); X.globalCompositeOperation = 'screen'; X.fillStyle = g; X.fillRect(0, 0, FW, FH); X.restore(); });
      transition(t);
      X.drawImage(VG, 0, 0);
      X.save(); X.globalAlpha = 0.045; X.globalCompositeOperation = 'overlay'; X.fillStyle = X.createPattern(GRAIN[Math.floor(t * 30) % 4], 'repeat'); X.translate(Math.floor(hash(t) * 256), Math.floor(hash(t + 1) * 256)); X.fillRect(-256, -256, FW + 512, FH + 512); X.restore();
      X.font = `400 40px ${AR}`; X.textAlign = 'right'; X.textBaseline = 'alphabetic'; X.globalAlpha = 0.9; X.fillStyle = '#ffffff'; X.fillText('AMIR', FW - 46, FH - 44); const aw = X.measureText('AMIR').width; X.globalAlpha = 1; X.fillStyle = COL.blue; X.fillRect(FW - 46 - aw, FH - 32, aw / 2, 6); X.fillStyle = COL.purple; X.fillRect(FW - 46 - aw / 2, FH - 32, aw / 2, 6);
    }
    // the film's own sounds: a riser into every card, an impact on it, a whoosh on every cut, a boom on the logo
    TL.forEach((s, i) => { if (s.type === 'card'){ design.push([s.t0 - 0.9, 'riser', 0.9]); design.push([s.t0 + 0.08, 'impact']); } if (i > 0) design.push([s.t0, 'whoosh']); if (s.type === 'end'){ design.push([s.t0 - 1.5, 'riser', 1.5]); design.push([s.t0 + 0.1, 'impact']); design.push([s.t0 + 0.85, 'boom']); design.push([s.t0 + 1.6, 'shimmer']); } if (s.type === 'montage') for (let k = 0; k < 6; k++) design.push([s.t0 + k * s.len / 6, 'hit']); });

    window.__frame = (i) => {
      const t = i / FPS; tNow = t; const s = at(t), u = t - s.t0;
      if (s.type === 'shot'){ if (curShot !== s) enter(s); shot(s, u, t); }
      else { rec = false; if (s.type === 'card') card(s, u); else if (s.type === 'montage') montage(u); else endCard(u); }
      finish(t, s.type === 'shot' ? s : null);
      return cv.toDataURL('image/png');
    };
    window.__audio = async () => {
      const wav = (buf) => { const L = buf.getChannelData(0), R = buf.numberOfChannels > 1 ? buf.getChannelData(1) : L, n = L.length, dv = new DataView(new ArrayBuffer(44 + n * 4)); const ws = (o, s2) => { for (let k = 0; k < s2.length; k++) dv.setUint8(o + k, s2.charCodeAt(k)); };
        ws(0, 'RIFF'); dv.setUint32(4, 36 + n * 4, true); ws(8, 'WAVE'); ws(12, 'fmt '); dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, 2, true); dv.setUint32(24, 44100, true); dv.setUint32(28, 176400, true); dv.setUint16(32, 4, true); dv.setUint16(34, 16, true); ws(36, 'data'); dv.setUint32(40, n * 4, true);
        for (let k = 0; k < n; k++){ dv.setInt16(44 + k * 4, clamp(L[k], -1, 1) * 32767, true); dv.setInt16(46 + k * 4, clamp(R[k], -1, 1) * 32767, true); }
        const by = new Uint8Array(dv.buffer); let s2 = ''; for (let k = 0; k < by.length; k += 32768) s2 += String.fromCharCode.apply(null, by.subarray(k, k + 32768)); return btoa(s2); };
      const game = await FF.audio.renderOffline(events.filter((e) => e[0] < DUR - 0.05), DUR, 44100);
      const oc = new OfflineAudioContext(2, Math.ceil(44100 * DUR), 44100), nb = oc.createBuffer(1, 88200, 44100), nd = nb.getChannelData(0); for (let k = 0; k < nd.length; k++) nd[k] = hash(k * 1.618) * 2 - 1;
      const out = oc.createDynamicsCompressor(); out.threshold.value = -12; out.ratio.value = 4; out.connect(oc.destination);
      const noise = (t0, len, type, f0, f1, q, pk, a) => { const s2 = oc.createBufferSource(), fl = oc.createBiquadFilter(), g = oc.createGain(); s2.buffer = nb; s2.loop = true; fl.type = type; fl.Q.value = q; fl.frequency.setValueAtTime(f0, t0); fl.frequency.exponentialRampToValueAtTime(f1, t0 + len); g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(pk, t0 + (a || 0.01)); g.gain.exponentialRampToValueAtTime(0.0001, t0 + len); s2.connect(fl).connect(g).connect(out); s2.start(Math.max(0, t0)); s2.stop(t0 + len + 0.05); };
      const thump = (t0, f0, f1, len, pk) => { const o = oc.createOscillator(), g = oc.createGain(); o.frequency.setValueAtTime(f0, t0); o.frequency.exponentialRampToValueAtTime(f1, t0 + len); g.gain.setValueAtTime(pk, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + len); o.connect(g).connect(out); o.start(t0); o.stop(t0 + len + 0.02); };
      for (const [t0, kind, len] of design){ if (t0 < 0 || t0 > DUR) continue;
        if (kind === 'whoosh'){ noise(t0 - 0.15, 0.4, 'bandpass', 500, 4500, 1.5, 0.35, 0.14); thump(t0, 120, 40, 0.35, 0.5); }
        if (kind === 'riser'){ const s2 = oc.createBufferSource(), fl = oc.createBiquadFilter(), g = oc.createGain(); s2.buffer = nb; s2.loop = true; fl.type = 'bandpass'; fl.Q.value = 1.2; fl.frequency.setValueAtTime(300, t0); fl.frequency.exponentialRampToValueAtTime(7000, t0 + len); g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.32, t0 + len - 0.01); g.gain.linearRampToValueAtTime(0.0001, t0 + len + 0.03); s2.connect(fl).connect(g).connect(out); s2.start(Math.max(0, t0)); s2.stop(t0 + len + 0.06); }
        if (kind === 'impact'){ thump(t0, 150, 28, 1.1, 0.9); noise(t0, 0.09, 'highpass', 3000, 1500, 0.6, 0.8, 0.001); noise(t0, 0.6, 'lowpass', 6000, 250, 0.7, 0.6, 0.002); noise(t0, 1.8, 'bandpass', 700, 120, 0.7, 0.2, 0.03); }
        if (kind === 'boom'){ thump(t0, 90, 26, 1.6, 1.0); noise(t0, 1.4, 'lowpass', 2000, 120, 0.7, 0.5, 0.005); }
        if (kind === 'hit'){ thump(t0, 130, 45, 0.25, 0.6); noise(t0, 0.06, 'highpass', 4000, 2500, 0.6, 0.4, 0.001); }
        if (kind === 'shimmer'){ noise(t0, 2.2, 'highpass', 3000, 9000, 0.6, 0.12, 0.05); } }
      const des = await oc.startRendering();
      return { game: wav(game), design: wav(des), n: events.length };
    };
    window.__seeds = TL.filter((s) => s.type === 'shot').map((s) => s.kind + ':' + s.seed);
    return Math.round(DUR * FPS);
  });
  const only = process.env.FRAMES ? process.env.FRAMES.split(',').map(Number) : null;
  for (let i = 0; i < N; i++){
    const url = await p.evaluate((i) => window.__frame(i), i);
    if (!only || only.includes(i)) fs.writeFileSync(path.join(tmp, 'f' + String(i).padStart(5, '0') + '.png'), Buffer.from(url.split(',')[1], 'base64'));
  }
  console.log('seeds', await p.evaluate(() => window.__seeds), errs);
  if (only){ console.log('samples in', tmp); await b.close(); return; }
  const a = await p.evaluate(() => window.__audio());
  fs.writeFileSync(path.join(tmp, 'game.wav'), Buffer.from(a.game, 'base64')); fs.writeFileSync(path.join(tmp, 'design.wav'), Buffer.from(a.design, 'base64'));
  await b.close();
  execFileSync('ffmpeg', ['-hide_banner', '-y', '-loglevel', 'error', '-framerate', '60', '-i', path.join(tmp, 'f%05d.png'), '-i', path.join(tmp, 'game.wav'), '-i', path.join(tmp, 'design.wav'),
    '-filter_complex', '[1]volume=1.0[g];[2]volume=0.9[d];[g][d]amix=inputs=2:normalize=0,acompressor=threshold=0.1:ratio=3:attack=5:release=120:makeup=2,loudnorm=I=-13:TP=-1.5:LRA=11:linear=false,alimiter=limit=0.84:level=false[a]', '-map', '0:v', '-map', '[a]',
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '12', '-tune', 'animation', '-x264-params', 'aq-mode=3', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '256k', '-shortest', '-movflags', '+faststart', out]);
  console.log(out, N + ' frames,', a.n + ' game sounds');
})();
