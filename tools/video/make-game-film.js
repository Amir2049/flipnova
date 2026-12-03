// FLIPNOVA whole-game trailer (after the New Worlds update): the core, the worlds, the six new world rules, skins, CTA.
// Built on the update film's engine (real gameplay, the game's bot plays). Usage: node tools/video/make-game-film.js <gameRoot> <out.mp4>
// 16:9 cinematic trailer from real gameplay: the game's bot plays each new world-rule stage of Endless, and a
// beat finder searches the run for the moment each rule is visible as cause → effect (a coin pushes the glitch
// wall back, a pillar holds the avalanche, a flip darkens lit spikes, a gear is spent, a flip lights the dark,
// a lost friend is carried HOME). A tight camera (about 14x) tracks Flippo so the hero and the rule fill the frame.
// Clean image: no scanlines, grain, vignette or colour split (only a 3-frame glitch on cuts). The game's own
// popups are hidden except the ones that prove a rule. Captions sit on solid plates; sound design is effects only.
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
    const C = FF.C, F = FF.F;
    const cv = document.createElement('canvas'); cv.width = FW; cv.height = FH; const X = cv.getContext('2d');
    const tc = document.createElement('canvas'); tc.width = FW; tc.height = FH; const TX = tc.getContext('2d');
    const gc = document.createElement('canvas'); gc.width = 320; gc.height = 180; const G = gc.getContext('2d'); G.imageSmoothingEnabled = false;
    let rs = 20261203; Math.random = () => { rs = (rs * 16807) % 2147483647; return rs / 2147483647; };
    const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
    const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), seg = (t, a, b) => clamp((t - a) / (b - a));
    const out3 = (k) => 1 - Math.pow(1 - k, 3), inOut = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2), spring = (k) => (k >= 1 ? 1 : 1 - Math.exp(-7 * k) * Math.cos(11 * k));
    FF.Game.prototype.renderHUD = function () {};
    // the hero is drawn by the film, not by the 320x180 game: at 14x the game's landing squash (25%), its trail and the
    // flip-echo ghosts turn Flippo into a flattened brick with copies. We catch his draw call and redraw him crisp.
    const drawFlippo0 = FF.drawFlippo; let catchHero = false, hero = null;
    FF.drawFlippo = function (ctx, x, y, o) { if (catchHero && o && o.skin === 'flippo' && (o.alpha !== undefined || 'sx' in o)) { if (o.alpha === undefined) hero = { x, y, o }; return; } return drawFlippo0.apply(this, arguments); };
    const heroCv = document.createElement('canvas'); heroCv.width = 16; heroCv.height = 20; const HC = heroCv.getContext('2d');
    const upCv = document.createElement('canvas'); upCv.width = 16; upCv.height = 20; const UC = upCv.getContext('2d');
    function drawHero(sx, sy, S) { if (!hero) return; const o = hero.o; HC.clearRect(0, 0, 16, 20); drawFlippo0(HC, 2, 4, { skin: 'flippo', face: o.face, foot: o.foot });
      if (o.flipY) { // on the ceiling: feet stay up, but the face is drawn the right way up (upside-down at 14x reads as a broken face)
        UC.clearRect(0, 0, 16, 20); drawFlippo0(UC, 2, 4, { skin: 'flippo', face: o.face, foot: o.foot, flipY: true });
        const d = HC.getImageData(0, 0, 16, 20).data, rows = []; for (let r = 0; r < 20; r++) { let n = 0; for (let c = 0; c < 16; c++) if (d[(r * 16 + c) * 4 + 3] > 0) n++; if (n >= 11) rows.push(r); }
        const a0 = rows[0], a1 = rows[rows.length - 1], fa = 2 * 10 - 1 - a1 - 0; // rows mirror around the sprite centre (y = 10)
        UC.clearRect(0, 19 - a1, 16, a1 - a0 + 1); UC.drawImage(heroCv, 0, a0, 16, a1 - a0 + 1, 0, 19 - a1, 16, a1 - a0 + 1);
        HC.clearRect(0, 0, 16, 20); HC.drawImage(upCv, 0, 0); o.flipY0 = true; }
      const kx = 1 + clamp((o.sx || 1) - 1, -0.06, 0.06), ky = 1 + clamp((o.sy || 1) - 1, -0.06, 0.06);
      X.save(); X.imageSmoothingEnabled = false; X.translate(Math.round((hero.x + 6 - sx) * S), Math.round((hero.y + 6 - sy) * S)); X.scale(S * kx, S * ky); X.drawImage(heroCv, -8, -10); X.restore(); }

    // ---------------- timeline ----------------
    const SH = (kind, len, lead, cap, col, extra) => Object.assign({ type: 'shot', kind, len, lead, cap, col }, extra || {});
    const ST = (name, len, lead, cap, col, extra) => SH('st:' + name, len, lead, cap, col, extra);
    const W = '#ffffff';
    const TL = [
      ST('WARM UP', 2.4, 1.1, [['ONE TAP.', W, 1]], COL.blue, { cap2: [['FLIP', W, 0.7], ['GRAVITY.', COL.blue, 1]], cap2At: 1.1 }),
      ST('SAW FACTORY', 2.4, 1.0, [['DODGE', W, 0.7], ['EVERYTHING.', COL.hazard, 1]], COL.hazard),
      ST('LAVA RUN', 1.1, 0.5, [['EVERY STAGE', W, 0.7], ['A NEW WORLD.', COL.coin, 1]], COL.coin),
      ST('SKY TRIAL', 1.1, 0.5, [['EVERY STAGE', W, 0.7], ['A NEW WORLD.', COL.coin, 1]], COL.coin, { capIn: true }),
      ST('JUNGLE RUINS', 1.1, 0.5, [['EVERY STAGE', W, 0.7], ['A NEW WORLD.', COL.coin, 1]], COL.coin, { capIn: true }),
      { type: 'chapter', len: 1.0 },
      SH('chase', 2.1, 1.0, [['COINS', COL.coin, 0.7], ['PUSH IT BACK.', '#1aff7a', 1]], '#1aff7a', { isNew: true }),
      SH('avalanche', 2.0, 0.9, [['EVERY FLIP', W, 0.7], ['PLANTS ICE.', '#7fe8ff', 1]], '#7fe8ff', { isNew: true }),
      SH('fireflies', 2.0, 0.7, [['FLIP AND THE', W, 0.7], ['LIGHTS GO OUT.', '#d8ff5a', 1]], '#d8ff5a', { isNew: true }),
      SH('gears', 2.0, 0.6, [['EVERY FLIP', W, 0.7], ['COSTS A GEAR.', COL.coin, 1]], COL.coin, { isNew: true }),
      SH('dark', 2.1, 0.8, [['FLIP FOR', W, 0.7], ['LIGHT.', COL.blueLight, 1]], COL.blueLight, { isNew: true }),
      SH('rescue', 3.2, 0.6, [['SAVE YOUR', W, 0.7], ['FRIENDS.', '#ff5ad1', 1]], '#ff5ad1', { isNew: true, cap2: [['NEW SKIN', COL.perfect, 1], ['UNLOCKED!', W, 0.7]] }),
      { type: 'skins', len: 2.2 },
      { type: 'end', len: 3.0 }
    ];
    let acc = 0; TL.forEach((s) => { s.t0 = acc; acc += s.len; });
    const DUR = acc, CUTS = TL.slice(1).map((s) => s.t0);
    const at = (t) => TL.find((s) => t >= s.t0 && t < s.t0 + s.len) || TL[TL.length - 1];
    const events = [], design = [[0, 'impact']];

    // ---------------- the beat finder ----------------
    function makeGame(kind, seed) {
      const idx = kind.indexOf('st:') === 0 ? FF.BOOK.stages.findIndex((s) => s.name === kind.slice(3)) : FF.BOOK.stages.findIndex((s) => s.mod === kind);
      const g = new FF.Game({ mode: 'endless', seed, startX: idx * FF.Level.STAGE_LEN + 20, settings: Object.assign({}, FF.save.settings, { vibration: false, guides: false }), skin: 'flippo', trail: 'none', callbacks: { onEnd() {}, onEvent() {} }, seen: { all: 1 } });
      g.introT = 0; g.idx = idx; g.n = 0; return g;
    }
    const botTick = (g) => { if (FF.Phys.botShouldFlip(g.p, g.L, g.time)) g.pendingFlip = true; g.tick(FF.STEP); g.n++; };
    const spikeAhead = (g, a, b2) => g.L.near(g.p.x + a, g.p.x + b2).some((o) => o.t === 'spike');
    function beatAt(g, prev) { // is this tick the rule's cause → effect moment?
      if (g.kindWanted.indexOf('st:') === 0) return g.flips > prev.flips && g.L.near(g.p.x + 8, g.p.x + 60).length > 0; // classic: a flip right in front of a hazard
      const r = g.rule; if (!r || r.kind !== g.kindWanted) return false;
      if (r.kind === 'chase') return g.coins > prev.coins && r.gap > 10 && r.gap < 46;
      if (r.kind === 'avalanche') return r.hold > 0.4 && !(prev.hold > 0) && r.gap < 50;
      if (r.kind === 'fireflies') { if (!(g.flips > prev.flips)) return false; const floor = g.p.grav < 0; return g.L.near(g.p.x + 4, g.p.x + 46).some((o) => o.t === 'spike' && (floor ? o.y >= FF.MID : o.y < FF.MID)); } // lit spikes right ahead on the surface Flippo leaves
      if (r.kind === 'gears') return g.flips > prev.flips && r.flips <= 7 && r.flips >= 2;
      if (r.kind === 'dark') return g.flips > prev.flips && g.time - prev.lastFlip > 1.15;
      if (r.kind === 'rescue') return r.train.length > prev.train;
      return false;
    }
    function findBeat(sh) {
      for (let seed = 11; seed < 1200; seed += 7) {
        const g = makeGame(sh.kind, seed); g.kindWanted = sh.kind;
        const ex = g.L.stageStartX(g.idx + 2); let prev = { coins: 0, hold: 0, flips: 0, lastFlip: -9, train: 0 }, hit = null, saved = false, homeN = 0;
        while (!g.dead && g.p.x < ex && g.n < 120 * 60) {
          botTick(g);
          const r = g.rule;
          if (hit === null && g.n > sh.lead * 120 + 60 && beatAt(g, prev)) hit = g.n;
          if (g.flips > prev.flips) prev.lastFlip = g.time;
          prev.coins = g.coins; prev.hold = r && r.hold; prev.flips = g.flips; prev.train = r && r.train ? r.train.length : prev.train;
          if ((g.rescued || 0) > 0 && !saved) { saved = true; homeN = g.n; }
          if (hit !== null && sh.kind !== 'rescue' && g.n > hit + (sh.len - sh.lead + 0.6) * 120) break;
          if (sh.kind === 'rescue' && saved) break;
        }
        if (hit === null || g.dead) continue;
        if (sh.kind === 'rescue' && !saved) continue;
        sh.seed = seed; sh.startN = hit - Math.round(sh.lead * 120); sh.homeN = homeN; return;
      }
      sh.seed = 11; sh.startN = 0;
    }
    TL.filter((s) => s.type === 'shot').forEach(findBeat);

    // ---------------- live shot state ----------------
    let game = null, cur = null, rec = false, tNow = 0, lastCoin = -1, camY = 0, prevCap = null;
    const play0 = FF.audio.play.bind(FF.audio);
    FF.audio.play = (name) => { if (!rec) return; if (name === 'coin' && tNow - lastCoin < 0.05) return; if (name === 'coin') lastCoin = tNow; events.push([tNow, name]); };
    function enter(sh, t) {
      prevCap = cur && cur.type === 'shot' ? { cap: cur.capNow || cur.cap, col: cur.col } : null;
      cur = sh; rec = false; game = makeGame(sh.kind, sh.seed); game.kindWanted = sh.kind;
      while (!game.dead && game.n < sh.startN) botTick(game);
      game.popups.length = 0; game.particles.length = 0; game.stageBanner = 0; game.worldBanner = 0;
      sh.ev = []; sh.flipsAt = []; sh.gearPops = []; sh.prev = { coins: game.coins, hold: game.rule && game.rule.hold, flips: game.flips, lastFlip: game.time - 9, train: game.rule && game.rule.train ? game.rule.train.length : 0, gears: game.rule && game.rule.flips, rescued: game.rescued || 0 };
      camY = game.p.y + 6; rec = true; design.push([t, 'whoosh'], [t, 'bed', sh.len, sh.kind]);
    }

    // ---------------- type ----------------
    function text(str, x, y, size, color, o = {}) {
      X.save(); X.globalAlpha = o.alpha == null ? 1 : o.alpha; X.translate(x, y); X.scale(o.sx || 1, o.sx || 1);
      X.font = `400 ${size}px ${AR}`; X.textAlign = o.align || 'center'; X.textBaseline = 'middle';
      if (o.stroke) { X.lineJoin = 'round'; X.lineWidth = o.stroke; X.strokeStyle = NIGHT; X.strokeText(str, 0, 0); }
      X.fillStyle = color; X.fillText(str, 0, 0); X.restore();
    }
    // a caption: a solid plate that slides in, then each line slams in on it (left aligned, one position for the whole film)
    let heroY = FH * 0.7, capY = -1;
    function caption(lines, col, ts, u, k0) {
      if (u < ts) return; const k = out3(seg(u, ts, ts + 0.22)) * (k0 == null ? 1 : k0);
      const sizes = lines.map((l) => Math.round(108 * l[2])); X.font = `400 ${sizes[1] || sizes[0]}px ${AR}`;
      const w = Math.max(...lines.map((l, i) => { X.font = `400 ${sizes[i]}px ${AR}`; return X.measureText(l[0]).width; })) + 110, h = sizes.reduce((a, s2) => a + s2 * 1.08, 0) + 56;
      capY += ((heroY < FH * 0.45 ? FH - h - 150 : 56) - capY) * (capY < 0 ? 1 : 0.2); const x0 = 60 - (1 - k) * (w + 80), y0 = Math.round(capY);
      X.fillStyle = 'rgba(5,6,13,0.9)'; X.fillRect(x0, y0, w, h); X.fillStyle = col; X.fillRect(x0, y0, 14, h); X.fillRect(x0 + 14, y0 + h - 8, (w - 14) * out3(seg(u, ts + 0.1, ts + 0.45)), 8);
      let y = y0 + 30;
      lines.forEach(([s2, c], i) => { const sz = sizes[i], li = ts + 0.06 + i * 0.12, q = spring(seg(u, li, li + 0.3)), d = Math.max(0, 1 - (u - li) / 0.25);
        if (u >= li) { X.save(); X.beginPath(); X.rect(x0, y0, w, h); X.clip(); const sc = (1.5 - 0.5 * clamp(q * 1.2)) * Math.min(1, q * 5);
          if (d > 0.05) { text(s2, x0 + 50 - 14 * d, y + sz * 0.54, sz, COL.blue, { align: 'left', sx: sc, alpha: 0.85 }); text(s2, x0 + 50 + 14 * d, y + sz * 0.54, sz, COL.purple, { align: 'left', sx: sc, alpha: 0.85 }); }
          text(s2, x0 + 50, y + sz * 0.54, sz, c, { align: 'left', sx: sc }); X.restore(); }
        y += sz * 1.08; });
    }
    function flyThrough(pc, u) { // the outgoing caption scales past the camera as the next world arrives
      if (!pc || u > 0.06) return; const k = u / 0.06; X.save(); X.globalAlpha = 1 - k; X.translate(FW / 2, FH / 2); X.scale(1 + 2.4 * inOut(k), 1 + 2.4 * inOut(k)); X.translate(-FW / 2, -FH / 2);
      const big = pc.cap[pc.cap.length - 1]; text(big[0], FW / 2, FH / 2, 150, big[1], { stroke: 24 }); X.restore();
    }
    function stageLabel(sh, u) {
      const name = FF.BOOK.stages[game.idx].name, a = out3(seg(u, 0.2, 0.45));
      X.font = `400 56px ${AR}`; const w = X.measureText(name).width + (sh.isNew ? 240 : 150); const x0 = FW - 60 - w * a;
      X.fillStyle = 'rgba(5,6,13,0.9)'; X.fillRect(x0, FH - 170, w, 96); X.fillStyle = sh.col; X.fillRect(x0, FH - 170, 12, 96);
      X.save(); X.beginPath(); X.rect(x0, FH - 170, w, 96); X.clip(); X.textAlign = 'left'; X.textBaseline = 'middle';
      X.font = `400 30px ${AR}`; X.fillStyle = COL.coin; if (sh.isNew) X.fillText('NEW', x0 + 40, FH - 122); X.font = `400 56px ${AR}`; X.fillStyle = '#ffffff'; X.fillText(name, x0 + (sh.isNew ? 130 : 50), FH - 120); X.restore();
    }

    // ---------------- a gameplay shot ----------------
    let VW = 136, VH = 76.5, S = FW / VW; // ~14.1x (Deep Dark uses a wider view so the dark around the light reads)
    const snaps = {};
    function shot(sh, u, t) {
      const g = game, P = sh.prev;
      // jump cut in Rescue Run: from the pickup straight to the HOME run-in
      if (sh.kind === 'rescue' && !sh.jumped && u > 1.45) { rec = false; while (!g.dead && g.n < sh.homeN - 100) botTick(g); g.popups.length = 0; g.particles.length = 0; rec = true; sh.jumped = true; sh.jumpAt = u; camY = g.p.y + 6; design.push([t, 'whoosh']); }
      for (let k = 0; k < 2 && !g.dead; k++) {
        botTick(g); const r = g.rule;
        if (sh.kind.indexOf('st:') === 0 && beatAt(g, P)) { sh.ev.push(u); design.push([t, 'hit']); }
        if (r && r.kind === sh.kind) {
          if (beatAt(g, P)) { sh.ev.push(u); design.push([t, sh.kind]); const name = r.kind === 'rescue' ? FF.skinById(r.train[r.train.length - 1]).name : ''; if (name) sh.friend = name;
            const CO = { chase: 'PUSHED BACK!', rescue: name + ' JOINED!' }; if (CO[r.kind]) (sh.callouts = sh.callouts || []).push([u, CO[r.kind]]); }
          if (r.kind === 'gears') { const fl = g.flips > P.flips; if (fl) { sh.gearPops.push([u, P.gears - 1, -1]); design.push([t, 'gear']); }
            const up = r.flips - (fl ? P.gears - 1 : P.gears); if (up > 0) { sh.gearPops.push([u + (fl ? 0.22 : 0), r.flips - 1, 1, fl ? 'PERFECT +1' : 'COIN +1']); design.push([t + (fl ? 0.22 : 0), 'gearup']); } }
          P.hold = r.hold; P.train = r.train ? r.train.length : P.train; P.gears = r.flips;
        }
        if ((g.rescued || 0) > P.rescued) { P.rescued = g.rescued; sh.savedAt = u; sh.ev.push(u); design.push([t, 'boom']); sh.cap2 = [['NEW SKIN:', COL.perfect, 0.7], [sh.friend || 'UNLOCKED!', '#ffffff', 1]]; }
        if (g.flips > P.flips) { sh.flipsAt.push(u); P.lastFlip = g.time; }
        P.coins = g.coins; P.flips = g.flips;
      }
      g.popups.length = 0; // the film writes its own callouts (the game's text would be scaled 14x and cut)
      catchHero = true; hero = null; g.render(G); catchHero = false;
      // camera: tight, tracks Flippo (behind room for the chasers), punch-in on the beat, a small tilt on flips
      VW = sh.kind === 'dark' ? 196 : 136; VH = VW * 9 / 16; S = FW / VW;
      const back = 56; // the same screen spot for Flippo in every world: he is the persistent actor across the cuts
      const px = FF.PLAYER_X + 6, py = g.p.y + 6;
      camY += (clamp(py, C - 6 + VH / 2, F + 6 - VH / 2) - camY) * 0.2; camY = clamp(camY, py - VH * 0.32, py + VH * 0.32); // Flippo is never cut by the frame edge
      let z = 1 + 0.1 * (1 - out3(seg(u, 0, 0.5))), rot = 0;
      for (const e of sh.ev) { const d = u - e; if (d >= 0 && d < 0.5) z += 0.12 * Math.sin(Math.min(1, d / 0.08) * Math.PI / 2) * (1 - d / 0.5); }
      sh.flipsAt.forEach((f, i) => { const d = u - f; if (d >= 0 && d < 0.35) rot += (i % 2 ? -1 : 1) * 0.012 * Math.pow(1 - d / 0.35, 2); });
      const sx = clamp(px - back, 0, 320 - VW), sy = clamp(camY - VH / 2, 0, 180 - VH);
      X.save(); X.fillStyle = NIGHT; X.fillRect(0, 0, FW, FH);
      const ax = (px - sx) * S, ay = (py - sy) * S; heroY = ay; // Flippo on screen: zoom and tilt around him
      X.translate(ax, ay); X.rotate(rot); X.scale(z, z); X.translate(-ax, -ay);
      X.imageSmoothingEnabled = false; X.drawImage(gc, sx, sy, VW, VH, 0, 0, FW, FH); drawHero(sx, sy, S);
      X.restore();
      if (u > sh.len * 0.5 && !snaps[sh.kind]) { const c = document.createElement('canvas'); c.width = FW; c.height = FH; c.getContext('2d').drawImage(cv, 0, 0); snaps[sh.kind] = c; }
      // the rule's own read-out where the game hides it (Wind-Up: the gear count, big)
      if (sh.kind === 'gears' && g.rule && g.rule.kind === 'gears') {
        const n = g.rule.flips, x0 = FW - 60 - 14 * 46, y0 = FH - 300;
        X.fillStyle = 'rgba(5,6,13,0.9)'; X.fillRect(x0 - 30, y0 - 26, 14 * 46 + 60, 104);
        X.font = `400 30px ${AR}`; X.textAlign = 'left'; X.textBaseline = 'middle'; X.fillStyle = COL.coin; X.fillText('GEARS', x0 - 10, y0 - 2);
        for (let k = 0; k < 14; k++) { const on = k < n, gx = x0 + k * 46, gy = y0 + 36; X.fillStyle = on ? COL.coin : '#2a2f4a'; X.fillRect(gx, gy - 14, 32, 28); X.fillStyle = NIGHT; X.fillRect(gx + 11, gy - 4, 10, 8); }
        sh.gearPops.forEach(([e, k, sg, lab]) => { const d = (u - e) / 0.6; if (d < 0 || d > 1) return; const c2 = sg < 0 ? COL.hazard : COL.perfect, gx = x0 + k * 46, gy = y0 + 36 - 120 * out3(d); X.globalAlpha = 1 - d; X.fillStyle = c2; X.fillRect(gx, gy - 14, 32, 28); text(sg < 0 ? 'FLIP -1' : lab, gx + 16, gy - 44, 44, c2, { stroke: 9 }); X.globalAlpha = 1; });
      }
      (sh.callouts || []).forEach(([e, s2]) => { const d = u - e; if (d < 0 || d > 1.1) return; const q = spring(seg(d, 0, 0.3)), a = 1 - seg(d, 0.85, 1.1);
        X.save(); X.globalAlpha = a; X.translate(FW * 0.74, heroY + (heroY < FH * 0.5 ? 230 : -230) - 40 * out3(seg(d, 0, 1))); X.scale(q, q); X.font = `400 72px ${AR}`; const w = X.measureText(s2).width + 70;
        X.fillStyle = 'rgba(5,6,13,0.9)'; X.fillRect(-w / 2, -58, w, 116); X.fillStyle = sh.col; X.fillRect(-w / 2, 50, w, 8); text(s2, 0, -2, 72, '#ffffff'); X.restore(); });
      // captions, stage label, the outgoing caption flying through
      const two = sh.cap2 && ((sh.cap2At !== undefined && u >= sh.cap2At) || (sh.savedAt !== undefined));
      sh.capNow = two ? sh.cap2 : sh.cap;
      if (two) caption(sh.cap2, sh.col, sh.cap2At !== undefined ? sh.cap2At : sh.savedAt, u); else caption(sh.cap, sh.col, t < 0.02 || sh.capIn ? -1 : 0.05, u);
      stageLabel(sh, u);

      if (sh.jumpAt !== undefined && u - sh.jumpAt < 0.06) { X.fillStyle = 'rgba(255,255,255,0.5)'; X.fillRect(0, 0, FW, FH); }
    }
    function chapter(u) { // NEW UPDATE: the six new worlds slam in as a wall of tiles that collapses into the first one
      X.fillStyle = NIGHT; X.fillRect(0, 0, FW, FH);
      const k = out3(seg(u, 0, 0.35)), cols = ['#1aff7a', '#7fe8ff', '#d8ff5a', COL.coin, COL.blueLight, '#ff5ad1'];
      for (let i = 0; i < 6; i++) { const q = spring(seg(u, 0.04 * i, 0.3 + 0.04 * i)), x = 160 + (i % 3) * 540, y = 180 + Math.floor(i / 3) * 420; X.globalAlpha = 0.9 * (1 - seg(u, 0.7, 1)); X.fillStyle = cols[i]; X.fillRect(x + 200 * (1 - q), y, 500 * q, 12); X.globalAlpha = 1; }
      text('NEW UPDATE', FW / 2, FH / 2 - 110, 70, COL.coin, { stroke: 14, sx: 1.3 - 0.3 * k });
      text('6 NEW WORLDS', FW / 2, FH / 2 + 40, 190, '#ffffff', { stroke: 30, sx: 1.25 - 0.25 * spring(seg(u, 0.08, 0.45)) });
      text('IN ENDLESS MODE', FW / 2, FH / 2 + 190, 56, COL.perfect, { stroke: 12, alpha: seg(u, 0.25, 0.45) });
    }
    function skinsScene(u) { // carousel emphasis: skins orbit, the bright one in front changes
      X.fillStyle = NIGHT; X.fillRect(0, 0, FW, FH);
      const w = FF.makeCanvas(320, 180), wc = w.getContext('2d'); FF.drawWorld(wc, FF.worldById('candy'), 600 + u * 200, 20 + u, { edge: COL.purple }); X.imageSmoothingEnabled = false; X.globalAlpha = 0.35; X.drawImage(w, 0, 0, FW, FH); X.globalAlpha = 1;
      const ids = ['flippo', 'neon', 'robo', 'cat', 'slime', 'alien', 'ninja', 'ghost', 'knight', 'sir'].map(FF.skinById).filter((v, i, a) => a.indexOf(v) === i).map((v) => v.id);
      const n = ids.length, rot = u * 1.6, items = ids.map((id, i) => { const a = (i / n) * Math.PI * 2 + rot; return { id, a, z: Math.cos(a) }; }).sort((p, q) => p.z - q.z);
      for (const it of items) { const sc = 9 + 9 * (it.z + 1) / 2, x = FW / 2 + Math.sin(it.a) * 640, y = FH * 0.56 - (it.z + 1) * 20; const c = FF.makeCanvas(16, 20); FF.drawFlippo(c.getContext('2d'), 2, 4, { skin: it.id, face: it.z > 0.8 ? 'joy' : 'run', foot: Math.floor(u * 8) & 1 });
        X.globalAlpha = 0.35 + 0.65 * (it.z + 1) / 2; X.drawImage(c, x - 8 * sc, y - 10 * sc, 16 * sc, 20 * sc); X.globalAlpha = 1; }
      caption([['WIN NEW', '#ffffff', 0.7], ['SKINS.', COL.perfect, 1]], COL.perfect, 0.05, u);
    }
    function endCard(u) {
      X.fillStyle = NIGHT; X.fillRect(0, 0, FW, FH);
      const w = FF.makeCanvas(320, 180), wc = w.getContext('2d'); FF.drawWorld(wc, FF.worldById('neon'), 900 + u * 120, 30 + u, { edge: COL.purple }); X.imageSmoothingEnabled = false; X.globalAlpha = 0.6; X.drawImage(w, 0, 0, FW, FH); X.globalAlpha = 1;
      X.fillStyle = 'rgba(5,6,13,0.4)'; X.fillRect(0, 0, FW, FH);
      const lg = FF.makeCanvas(170, 50), lc = lg.getContext('2d'), fw = font.width('FLIPNOVA', 3);
      'FLIPNOVA'.split('').forEach((ch, k) => { const q = spring(seg(u, 0.02 + k * 0.05, 0.35 + k * 0.05)); if (q > 0) font.draw(lc, ch, Math.round(85 - fw / 2 + k * 18), Math.round(8 - (1 - q) * 30), { scale: 3, color: k >= 4 ? COL.coin : '#ffffff', outline: NIGHT }); });
      const lz = 1 + 0.03 * Math.sin(u * 3); X.save(); X.translate(FW / 2, 340); X.scale(lz, lz); X.drawImage(lg, -850, -230, 1700, 500); X.restore();
      const bp = out3(seg(u, 0.35, 0.65)); X.fillStyle = COL.blue; X.fillRect(FW / 2 - 520 * bp, 560, 520 * bp, 16); X.fillStyle = COL.purple; X.fillRect(FW / 2, 560, 520 * bp, 16);
      if (u > 0.45) text('ONE TAP  •  6 NEW WORLDS  •  FREE', FW / 2, 640, 64, COL.perfect, { stroke: 14, sx: 1.3 - 0.3 * out3(seg(u, 0.45, 0.7)) });
      ['flippo', 'neon', 'robo', 'cat', 'slime', 'alien', 'ninja', 'ghost', 'knight'].forEach((id, k) => { const q = spring(seg(u, 0.55 + k * 0.04, 0.9 + k * 0.04)); if (q <= 0) return; const c = FF.makeCanvas(16, 20); FF.drawFlippo(c.getContext('2d'), 2, 4, { skin: id, face: Math.floor(u * 4 + k) % 3 ? 'run' : 'joy', foot: 1 & Math.floor(u * 10 + k), t: u }); X.drawImage(c, FW / 2 - 4.5 * 120 + k * 120 + 12, 720 + (1 - q) * 120 - Math.abs(Math.sin(u * 8 + k)) * 26, 96, 120); });
      const bq = spring(seg(u, 0.8, 1.1)); if (bq > 0) { X.save(); X.translate(FW / 2, 960); const pz = bq * (1 + 0.05 * Math.sin(Math.max(0, u - 1.1) * 9)); X.scale(pz, pz); X.fillStyle = '#157a3a'; X.fillRect(-360, -52, 720, 114); X.fillStyle = '#22c55e'; X.fillRect(-360, -60, 720, 110); text('PLAY FREE  ·  NO ADS', 0, -5, 52, '#ffffff'); X.restore(); }
    }
    // 3-frame glitch on every cut (the only post effect)
    function cutGlitch(t) {
      CUTS.forEach((c, i) => { const d = t - c; if (d < 0 || d >= 3 / FPS) return; TX.globalCompositeOperation = 'copy'; TX.drawImage(cv, 0, 0); TX.globalCompositeOperation = 'source-over';
        for (let k = 0; k < 9; k++) { const y = Math.floor(hash(k + i * 31 + d * 60) * FH), h = 30 + hash(k * 7 + i) * 120, dx = (hash(k * 3 + i * 5 + d * 90) - 0.5) * 260; X.drawImage(tc, 0, y, FW, h, dx, y, FW, h); if (k % 3 === 0) { X.fillStyle = [COL.blue, COL.purple, COL.coin][k % 3]; X.globalAlpha = 0.5; X.fillRect(hash(k * 11 + i) * FW, y, 300, h * 0.35); X.globalAlpha = 1; } } });
    }
    function sign() { X.font = `400 40px ${AR}`; X.textAlign = 'right'; X.textBaseline = 'alphabetic'; X.fillStyle = '#ffffff'; X.fillText('AMIR', FW - 46, FH - 30); const aw = X.measureText('AMIR').width; X.fillStyle = COL.blue; X.fillRect(FW - 46 - aw, FH - 22, aw / 2, 6); X.fillStyle = COL.purple; X.fillRect(FW - 46 - aw / 2, FH - 22, aw / 2, 6); }
    // sound design: whoosh per cut, an impact on frame 0 and on the logo, a riser into the end, a hit per montage flash
    const ch = TL.find((s) => s.type === 'chapter'), sk = TL.find((s) => s.type === 'skins'), e = TL.find((s) => s.type === 'end');
    design.push([ch.t0, 'whoosh'], [ch.t0 + 0.05, 'impact'], [ch.t0 + 0.12, 'boom'], [ch.t0, 'bed', ch.len, 'dark'], [sk.t0, 'whoosh'], [sk.t0 + 0.1, 'cta'], [sk.t0, 'bed', sk.len, 'x']);
    for (let k = 0; k < 5; k++) design.push([sk.t0 + 0.4 + k * 0.35, 'gearup']);
    design.push([e.t0 - 0.9, 'riser', 0.9], [e.t0, 'impact'], [e.t0 + 0.45, 'boom'], [e.t0 + 0.8, 'cta'], [e.t0 + 1.2, 'tail']);

    window.__frame = (i) => {
      const t = i / FPS; tNow = t; const s = at(t), u = t - s.t0;
      if (s.type === 'shot') { if (cur !== s) enter(s, t); shot(s, u, t); }
      else { if (cur !== s) { prevCap = null; cur = s; rec = false; } if (s.type === 'chapter') chapter(u); else if (s.type === 'skins') skinsScene(u); else endCard(u); }
      cutGlitch(t); sign();
      return cv.toDataURL('image/png');
    };
    window.__audio = async () => {
      const wav = (buf) => { const L = buf.getChannelData(0), R = buf.numberOfChannels > 1 ? buf.getChannelData(1) : L, n = L.length, dv = new DataView(new ArrayBuffer(44 + n * 4)); const ws = (o, s2) => { for (let k = 0; k < s2.length; k++) dv.setUint8(o + k, s2.charCodeAt(k)); };
        ws(0, 'RIFF'); dv.setUint32(4, 36 + n * 4, true); ws(8, 'WAVE'); ws(12, 'fmt '); dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, 2, true); dv.setUint32(24, 44100, true); dv.setUint32(28, 176400, true); dv.setUint16(32, 4, true); dv.setUint16(34, 16, true); ws(36, 'data'); dv.setUint32(40, n * 4, true);
        for (let k = 0; k < n; k++) { dv.setInt16(44 + k * 4, clamp(L[k], -1, 1) * 32767, true); dv.setInt16(46 + k * 4, clamp(R[k], -1, 1) * 32767, true); }
        const by = new Uint8Array(dv.buffer); let s2 = ''; for (let k = 0; k < by.length; k += 32768) s2 += String.fromCharCode.apply(null, by.subarray(k, k + 32768)); return btoa(s2); };
      const gameBuf = await FF.audio.renderOffline(events.filter((ev) => ev[0] < DUR - 0.05), DUR, 44100);
      const oc = new OfflineAudioContext(2, Math.ceil(44100 * DUR), 44100), nb = oc.createBuffer(1, 88200, 44100), nd = nb.getChannelData(0); for (let k = 0; k < nd.length; k++) nd[k] = hash(k * 1.618) * 2 - 1;
      const comp = oc.createDynamicsCompressor(); comp.threshold.value = -12; comp.ratio.value = 4; comp.connect(oc.destination);
      const noise = (t0, len, type, f0, f1, q, pk, a) => { if (t0 < 0) { len += t0; t0 = 0; if (len <= 0.02) return; } const s2 = oc.createBufferSource(), fl = oc.createBiquadFilter(), g = oc.createGain(); s2.buffer = nb; s2.loop = true; fl.type = type; fl.Q.value = q; fl.frequency.setValueAtTime(f0, t0); fl.frequency.exponentialRampToValueAtTime(f1, t0 + len); g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(pk, t0 + (a || 0.01)); g.gain.exponentialRampToValueAtTime(0.0001, t0 + len); s2.connect(fl).connect(g).connect(comp); s2.start(Math.max(0, t0)); s2.stop(t0 + len + 0.05); };
      const tone = (t0, f0, f1, len, pk, type) => { if (t0 < 0) { len += t0; t0 = 0; if (len <= 0.02) return; } const o = oc.createOscillator(), g = oc.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f0, t0); o.frequency.exponentialRampToValueAtTime(f1, t0 + len); g.gain.setValueAtTime(pk, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + len); o.connect(g).connect(comp); o.start(t0); o.stop(t0 + len + 0.02); };
      for (const [t0, kind, len, extra] of design) { if (t0 < 0 || t0 > DUR) continue;
        if (kind === 'whoosh') { noise(t0 - 0.14, 0.36, 'bandpass', 500, 4200, 1.5, 0.3, 0.12); tone(t0, 120, 40, 0.3, 0.45); }
        if (kind === 'impact') { tone(t0, 150, 28, 1.0, 0.9); noise(t0, 0.09, 'highpass', 3000, 1500, 0.6, 0.7, 0.001); noise(t0, 0.6, 'lowpass', 6000, 250, 0.7, 0.55, 0.002); }
        if (kind === 'boom') { tone(t0, 90, 26, 1.4, 1.0); noise(t0, 1.2, 'lowpass', 2000, 120, 0.7, 0.45, 0.005); }
        if (kind === 'hit') { tone(t0, 130, 45, 0.25, 0.55); noise(t0, 0.06, 'highpass', 4000, 2500, 0.6, 0.35, 0.001); }
        if (kind === 'bed') { noise(t0, len, 'lowpass', 900, 500, 0.7, 0.07, 0.15); tone(t0, extra === 'dark' ? 55 : 82, extra === 'dark' ? 52 : 80, len, 0.09, 'sine'); }
        if (kind === 'gear') { noise(t0, 0.05, 'bandpass', 3200, 3000, 6, 0.6, 0.001); tone(t0, 1400, 900, 0.07, 0.25, 'square'); }
        if (kind === 'gearup') { tone(t0, 880, 1320, 0.12, 0.22, 'square'); }
        if (kind === 'tail') { noise(t0, DUR - t0 + 0.1, 'bandpass', 2400, 900, 2, 0.12, 0.3); tone(t0, 330, 300, DUR - t0, 0.12, 'triangle'); }
        if (kind === 'riser') { noise(t0, len, 'bandpass', 300, 7000, 1.2, 0.3, len * 0.9); }
        if (kind === 'cta') { tone(t0, 660, 660, 0.12, 0.25, 'square'); tone(t0 + 0.1, 990, 990, 0.25, 0.22, 'square'); }
        // each world's signature accent on its rule beat
        if (kind === 'chase') { noise(t0, 0.35, 'bandpass', 3000, 300, 2, 0.4, 0.005); tone(t0, 400, 80, 0.3, 0.35, 'sawtooth'); }
        if (kind === 'avalanche') { noise(t0, 0.5, 'highpass', 6000, 1200, 0.8, 0.5, 0.002); tone(t0, 1800, 600, 0.25, 0.2, 'triangle'); }
        if (kind === 'fireflies') { for (let k = 0; k < 5; k++) tone(t0 + k * 0.04, 1200 + k * 240, 1200 + k * 240, 0.12, 0.12, 'sine'); }
        if (kind === 'gears') { for (let k = 0; k < 3; k++) noise(t0 + k * 0.045, 0.04, 'bandpass', 2600, 2600, 4, 0.5, 0.001); }
        if (kind === 'dark') { tone(t0, 220, 880, 0.6, 0.3, 'sine'); noise(t0, 0.6, 'bandpass', 600, 5000, 1, 0.2, 0.2); }
        if (kind === 'rescue') { tone(t0, 880, 880, 0.1, 0.22, 'square'); tone(t0 + 0.09, 1320, 1320, 0.18, 0.2, 'square'); } }
      const des = await oc.startRendering();
      return { game: wav(gameBuf), design: wav(des), n: events.length };
    };
    window.__seeds = TL.filter((s) => s.type === 'shot').map((s) => s.kind + ':' + s.seed + '@' + s.startN);
    return Math.round(DUR * FPS);
  });
  const only = process.env.FRAMES ? process.env.FRAMES.split(',').map(Number) : null;
  for (let i = 0; i < N; i++) {
    const url = await p.evaluate((i) => window.__frame(i), i);
    if (!only || only.includes(i)) fs.writeFileSync(path.join(tmp, 'f' + String(i).padStart(5, '0') + '.png'), Buffer.from(url.split(',')[1], 'base64'));
  }
  console.log('seeds', await p.evaluate(() => window.__seeds), errs);
  if (only) { console.log('samples in', tmp); await b.close(); return; }
  const a = await p.evaluate(() => window.__audio());
  fs.writeFileSync(path.join(tmp, 'game.wav'), Buffer.from(a.game, 'base64')); fs.writeFileSync(path.join(tmp, 'design.wav'), Buffer.from(a.design, 'base64'));
  await b.close();
  execFileSync('ffmpeg', ['-hide_banner', '-y', '-loglevel', 'error', '-framerate', '60', '-i', path.join(tmp, 'f%05d.png'), '-i', path.join(tmp, 'game.wav'), '-i', path.join(tmp, 'design.wav'),
    '-filter_complex', '[1]volume=1.0[g];[2]volume=0.9[d];[g][d]amix=inputs=2:normalize=0,acompressor=threshold=0.1:ratio=3:attack=5:release=120:makeup=2,loudnorm=I=-13:TP=-1.5:LRA=11:linear=false,alimiter=limit=0.84:level=false[a]', '-map', '0:v', '-map', '[a]',
    '-c:v', 'libx264', '-preset', 'slow', '-b:v', '16M', '-maxrate', '24M', '-bufsize', '32M', '-tune', 'animation', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '256k', '-shortest', '-movflags', '+faststart', out]);
  console.log(out, N + ' frames,', a.n + ' game sounds');
})();
