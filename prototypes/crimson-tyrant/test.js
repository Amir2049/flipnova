// node prototypes/crimson-tyrant/test.js [shotDir] — real taps through the whole loop, then each power on its own.
const { chromium } = require('playwright'); const path = require('path'), SH = process.argv[2];
(async () => {
  const b = await chromium.launch(), errs = [], net = []; let bad = 0;
  const ck = (n, v) => { if (!v) bad++; console.log(v ? 'ok  ' : 'FAIL', n); };
  const open = async (vp) => { const c = await b.newContext({ viewport: vp || { width: 844, height: 390 }, hasTouch: true }); const p = await c.newPage(); p.on('pageerror', (e) => errs.push(e.message)); p.on('request', (r) => { if (/^http/.test(r.url())) net.push(r.url()); }); await p.goto('file://' + path.join(__dirname, 'index.html')); await p.waitForFunction(() => window.FF && FF.Rush); return p; };
  const shot = (p, n) => SH && p.screenshot({ path: path.join(SH, n + '.png') });
  const loop = async () => {
    const p = await open(); await p.waitForTimeout(400); await shot(p, '1-title');
    const shown = () => p.waitForSelector('#rush .rCards', { timeout: 40000 });
    await p.tap('[data-r=go]'); await p.waitForTimeout(4600); await shot(p, '2-fight');
    ck('fight starts from one tap', await p.evaluate(() => FF.UI.game.boss.mode === 'fight' || FF.UI.game.boss.mode === 'intro'));
    await p.evaluate(() => { const f = FF.Rush.run; f.hearts = 1; }); await shown(); await shot(p, '3-fall'); // stand still: the king wins this heart
    await p.waitForTimeout(500); await p.tap('.rCards button');
    ck('a fall gives a power and the fight goes on', await p.evaluate(() => FF.Rush.run.rush.powers.length === 1 && !FF.UI.game.paused));
    await p.waitForTimeout(300);
    await p.evaluate(() => { const f = FF.Rush.run; f.retries = 9; f.hearts = 1; f.rush.shield = 0; f.hp = 17; f.dim = 4; }); await shown(); await shot(p, '4-lost');
    ck('lost screen shows what was left', /فاضله/.test(await p.textContent('#rush h2')));
    const had = await p.evaluate(() => FF.Rush.run.rush.powers); const off = await p.$$eval('[data-p]', (e) => e.map((x) => x.dataset.p));
    ck('offers 3 powers not used last time', off.length === 3 && !off.some((x) => had.includes(x)));
    await p.waitForTimeout(500); await p.tap('.rCards button'); await p.waitForTimeout(500);
    ck('choosing starts the next fight with it', await p.evaluate(() => FF.Rush.log()[0].fights.length === 2 && FF.Rush.run.rush.powers.length === 1 && !FF.UI.game.ended));
    await p.tap('#pauseBtn'); await p.waitForTimeout(300); await p.tap('#pause [data-act=home]'); await p.waitForTimeout(300); await p.tap('[data-r=nums]'); await shot(p, '5-numbers');
    ck('numbers count both fights', (await p.textContent('.rTab td b')) === '2');
    await p.tap('[data-r=title]'); await p.tap('[data-r=new]'); await p.tap('[data-r=go]'); await p.waitForTimeout(400);
    ck('a new player is counted apart', await p.evaluate(() => FF.Rush.log().length === 2 && FF.Rush.log()[1].fights.length === 1));
    await p.reload(); await p.waitForFunction(() => window.FF && FF.Rush); ck('numbers survive a reload', await p.evaluate(() => FF.Rush.log().length === 2));
  };
  // a planning bot that misses some taps plays whole duels in fast time; own = the power it holds from the start
  const MISS = +process.env.MISS || 0.04;
  const duel = async (list) => { const p = await open(); const out = []; for (const own of list) out.push(await p.evaluate(([own, MISS]) => {
    const R = FF.Rush, r = { own, win: 0, falls: 0, secs: 0, picks: 0, stuck: 0 };
    FF.UI.sfx = null; R.auto = null;
    for (let k = 0; k < 4; k++) {
      R.level = 0; R.fight(own === 'none' ? null : own); const g = FF.UI.game, f = g.boss; f.botLate = true; g.sfx = () => {}; g.paused = true; let s = 7 + k, n = 0, skip = 0; const rnd = () => (s = (s * 48271) % 2147483647) / 2147483647;
      while (!g.ended && n < 60000) {
        if (own === 'none' && R.offer) { FF.Rush.offer = null; document.querySelector('#rush').classList.add('hidden'); }
        else if (R.offer && !g.ended) { const o = R.offer; R.offer = null; o.take(o.ids[0]); g.paused = true; r.picks++; }
        if (skip > 0) skip--; else if (!(n & 1) && !g.dead && !g.pendingFlip && f.botShouldFlip()) { if (rnd() < MISS) skip = 30; else g.botAct(); }
        if (f.botWantsUlt()) g.ultAct();
        if (g.dead) { g.end(); break; }
        g.paused = false; g.tick(FF.STEP); if (!R.offer) g.paused = true; n++; // (a paused game ignores taps)
      }
      if (n >= 60000) r.stuck++; r.win += f.won ? 1 : 0; r.falls += f.retries; r.secs += Math.round(f.t / 1.25);
    } r.secs = Math.round(r.secs / 4); return r; }, [own, MISS])); return out; };
  const [, ...d] = await Promise.all([loop(), duel(['none', null, 'blade']), duel(['echo', 'revenge', 'blast']), duel(['shield', 'glass'])]);
  for (const r of d.flat()) { console.log(JSON.stringify(r)); ck('duel ends with ' + (r.own || 'no power'), !r.stuck); }
  const s = await open({ width: 667, height: 320 }); ck('title fits a small phone', await s.evaluate(() => { const r = document.querySelector('.rFoot').getBoundingClientRect(); return r.bottom <= innerHeight && r.top >= 0; }));
  ck('no page errors: ' + errs.join(' | '), !errs.length); ck('no network: ' + net.slice(0, 2), !net.length);
  await b.close(); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e.message); process.exit(1); });
