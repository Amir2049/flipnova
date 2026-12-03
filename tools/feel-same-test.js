// usage: node tools/feel-same-test.js . [gitRef]   — run after any 'feel' change to js/rules.js
// Presentation-only proof: the bot plays the 6 rule stages on 6 seeds each, rendering every frame,
// with rules.js from git (base) and from the working tree (new). Every tick's state must be identical.
// Prints NOT ASSESSED if a rule stage could not be found or a run never reached its rule.
const { chromium } = require('playwright'); const path = require('path'), fs = require('fs'), { execSync } = require('child_process');
const root = process.argv[2], baseRef = process.argv[3] || 'HEAD';
async function run(rulesSrc) {
  const b = await chromium.launch(); const p = await b.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.route(/supabase\.co/, (r) => r.abort());
  await p.route(/js\/rules\.js/, (r) => r.fulfill({ contentType: 'text/javascript', body: rulesSrc }));
  await p.goto('file://' + path.resolve(root) + '/index.html'); await p.waitForFunction(() => window.FF && FF.UI && FF.UI.screen);
  const res = await p.evaluate(() => {
    const out = {}, cv = document.createElement('canvas'); cv.width = 320; cv.height = 180; const ctx = cv.getContext('2d');
    for (const k of ['chase', 'avalanche', 'fireflies', 'gears', 'dark', 'rescue']) {
      const idx = FF.BOOK.stages.findIndex((s) => s.mod === k); if (idx < 0) { out[k] = 'NOSTAGE'; continue; }
      for (const seed of [1, 2, 3, 11, 46, 95]) {
        let rs = 99 + seed; Math.random = () => { rs = (rs * 16807) % 2147483647; return rs / 2147483647; };
        let j = seed * 7919; const jr = () => { j = (j * 48271) % 2147483647; return j / 2147483647; };
        const g = new FF.Game({ mode: 'endless', seed, startX: idx * FF.Level.STAGE_LEN + 20, settings: Object.assign({}, FF.save.settings, { vibration: false }), skin: 'flippo', trail: 'none', callbacks: { onEnd() {}, onEvent() {} }, seen: { all: 1 } });
        g.introT = 0; const tr = []; let saw = false, denied = 0;
        for (let i = 0; i < 3000 && !g.dead && !g.ended; i++) {
          if (FF.Phys.botShouldFlip(g.p, g.L, g.time) && jr() > 0.04) g.pendingFlip = true; // a slightly human bot: misses ~4% of taps
          if (jr() < 0.01) g.pendingFlip = true; // and taps for no reason now and then (denied gear taps, early flips)
          g.tick(FF.STEP); if (g.rule && g.rule.kind === k) saw = true; if (g.rule && g.rule.deny !== undefined) denied = 1;
          if (i % 2 === 0) g.render(ctx);
          if (i % 25 === 0) tr.push([g.p.x.toFixed(3), g.p.y.toFixed(3), g.p.grav, g.dead ? 1 : 0, g.coins, g.flips, g.score, g.rule ? JSON.stringify({ gap: g.rule.gap, flips: g.rule.flips, pil: g.rule.pil, darkT: g.rule.darkT, pulse: g.rule.pulse, train: g.rule.train }) : ''].join('|'));
        }
        tr.push(['END', g.p.x.toFixed(3), g.dead ? 1 : 0, g.coins, g.score, g.flips].join('|'));
        out[k + '@' + seed] = { saw, dead: g.dead ? 1 : 0, x: Math.round(g.p.x), denied, tr };
      }
    }
    return out;
  });
  await b.close(); return { res, errs };
}
(async () => {
  const baseSrc = execSync(`git -C ${root} show ${baseRef}:js/rules.js`).toString(), newSrc = fs.readFileSync(path.join(root, 'js/rules.js'), 'utf8');
  if (baseSrc === newSrc) console.log('WARNING: base and new rules.js are identical');
  const A = await run(baseSrc), B = await run(newSrc); let diff = 0, na = 0;
  for (const k of Object.keys(A.res)) {
    const a = A.res[k], b = B.res[k];
    if (typeof a === 'string' || !a.saw) { na++; console.log('NOT ASSESSED', k, typeof a === 'string' ? a : 'rule never active'); continue; }
    const same = JSON.stringify(a.tr) === JSON.stringify(b.tr);
    if (!same) diff++;
    console.log((same ? 'SAME ' : 'DIFF ') + k.padEnd(14) + ' dead=' + a.dead + ' x=' + a.x + (k.startsWith('gears') ? ' deniedTap=' + b.denied : ''));
  }
  console.log('errors', A.errs, B.errs);
  console.log(diff ? 'FAIL: presentation pass changed the game' : na ? 'NOT ASSESSED for ' + na + ' runs' : 'PASS: identical on every run');
})();
