// node prototypes/korbag/test.js [shotDir] — real touch input, then bots of different skill in fast time.
const { chromium } = require('playwright'), path = require('path'), SH = process.argv[2], N = +process.env.N || 10; let bad = 0; const ck = (n, v) => { if (!v) bad++; console.log(v ? 'ok  ' : 'FAIL', n); };
(async () => {
  const b = await chromium.launch(), errs = []; const open = async (vp) => { const c = await b.newContext({ viewport: vp || { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 }); const p = await c.newPage(); p.on('pageerror', (e) => errs.push(e.message)); await p.goto('file://' + path.join(__dirname, 'index.html')); return p; };
  const touch = async () => {
    const p = await open(), cdp = await p.context().newCDPSession(p), T = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
    if (SH) await p.screenshot({ path: SH + '/k0.png' }); await T('touchStart', 200, 500);
    ck('one touch starts the game', await p.evaluate(() => K.G.mode === 'play')); const x0 = await p.evaluate(() => K.G.head.x);
    const t0 = Date.now(); let i = 0; while (Date.now() - t0 < 9000) { i++; const a = i * 0.42; await T('touchMove', 200 + Math.cos(a) * 62, 500 + Math.sin(a) * 62); await p.waitForTimeout(16); if (SH && i === 200) await p.screenshot({ path: SH + '/k1.png' }); }
    const r = await p.evaluate(() => ({ k: K.G.kills, m: K.G.mode, f: K.G.fused, x: K.G.head.x })); console.log('9s of real swinging', JSON.stringify(r)); ck('swinging a finger kills', r.k > 0 && r.x !== x0);
    await p.evaluate(() => { K.G.hp = 1; K.G.head.inv = 0; }); await T('touchEnd'); await p.waitForFunction(() => K.G.mode === 'dead', null, { timeout: 40000 }); await p.waitForTimeout(1300); if (SH) await p.screenshot({ path: SH + '/k9.png' });
    await T('touchStart', 200, 500); ck('one touch starts again', await p.evaluate(() => K.G.mode === 'play' && K.G.kills === 0)); await T('touchEnd');
    ck('best and plays are kept', await p.evaluate(() => JSON.parse(localStorage['korbag.v1']).plays === 1));
  };
  // still: never moves. panic: drags around with no plan. swing: circles. smart: circles, keeps away from the crowd, whips toward it.
  const bots = async (kind, shots) => { const p = await open(); const r = await p.evaluate(async ([kind, N, shots]) => {
    const out = [], pics = []; for (let k = 0; k < (shots ? 1 : N); k++) {
      K.reset(); const G = K.G; G.manual = true; G.mode = 'play'; G.held = true; K.greet(); let a = 0, cx = K.W / 2, cy = K.H / 2, n = 0, px = cx, py = cy, bites = 0, inv = 0; const wall = performance.now();
      while (G.mode === 'play' && G.t < 240 && performance.now() - wall < 20000) {
        if (kind === 'panic') { if (n % 40 === 0) { px = Math.random() * K.W; py = Math.random() * K.H; } G.tx += (px - G.tx) * 0.06; G.ty += (py - G.ty) * 0.06; }
        else if (kind !== 'still') { a += 0.075 + (kind === 'smart' ? 0.012 * Math.sin(n / 90) : 0); if (kind === 'smart' && n % 6 === 0) { let vx = 0, vy = 0; for (const e of G.en) { const dx = cx - e.x, dy = cy - e.y, d = Math.hypot(dx, dy) || 1, w = (e.t === 'boss' ? 6 : 1) / (d * d) * 9000; if (d < 190) { vx += dx / d * w; vy += dy / d * w; } } vx += (K.W / 2 - cx) * 0.012; vy += (K.H / 2 - cy) * 0.012; const m = Math.hypot(vx, vy) || 1, s = Math.min(m, 9); cx += vx / m * s; cy += vy / m * s; cx = Math.max(70, Math.min(K.W - 70, cx)); cy = Math.max(70, Math.min(K.H - 70, cy)); } const R = 46 + G.ch.length * 0.8; G.tx = cx + Math.cos(a) * R; G.ty = cy + Math.sin(a) * R; }
        K.advance(1 / 60); n++; if (G.head.inv > inv + 0.5) bites++; inv = G.head.inv;
        if (shots && [20, 45, 60, 100, 150].some((s) => G.t >= s && !pics.some((q) => q[0] === s))) { const s = [20, 45, 60, 100, 150].find((s) => G.t >= s && !pics.some((q) => q[0] === s)); K.draw(); pics.push([s, document.getElementById('c').toDataURL()]); }
      }
      out.push({ t: G.t, k: G.kills, l: G.long, f: G.fused, b: G.bossN - (G.boss ? 1 : 0), bites, bad: G.ch.some((c) => !isFinite(c.x)) }); }
    // cost of the heaviest frame
    K.reset(); const G = K.G; G.manual = true; G.mode = 'play'; G.t = 200; G.head.inv = 1e9; for (let i = 0; i < 1200; i++) { G.tx = 200 + Math.cos(i * 0.1) * 60; G.ty = 400 + Math.sin(i * 0.1) * 60; K.advance(1 / 60); } const t = performance.now(); for (let i = 0; i < 120; i++) { K.advance(1 / 60); K.draw(); } return { out, pics, ms: (performance.now() - t) / 120 };
  }, [kind, N, shots]);
    if (shots && SH) r.pics.forEach(([s, u]) => require('fs').writeFileSync(SH + '/k' + s + '.png', Buffer.from(u.split(',')[1], 'base64'))); if (shots) return;
    const m = (f) => { const v = r.out.map(f).sort((x, y) => x - y); return v[v.length >> 1]; }, o = { kind, sec: Math.round(m((x) => x.t)), min: Math.round(Math.min(...r.out.map((x) => x.t))), max: Math.round(Math.max(...r.out.map((x) => x.t))), kills: m((x) => x.k), long: m((x) => x.l), fused: m((x) => x.f), boss: m((x) => x.b), bites: m((x) => x.bites), ms: +r.ms.toFixed(1) }; console.log(JSON.stringify(o)); ck(kind + ': whip stays intact', !r.out.some((x) => x.bad)); return o; };
  const R = await Promise.all([bots('still'), bots('panic'), bots('swing'), bots('smart'), touch(), bots('smart', true)]);
  ck('skill pays: smart > swing > panic > still', R[3].kills > R[2].kills && R[2].kills > R[1].kills && R[1].kills > R[0].kills); ck('no page errors ' + errs.join('|'), !errs.length); await b.close(); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e.message); process.exit(1); });
