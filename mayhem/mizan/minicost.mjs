// What each mini game costs the processor of a phone: twelve seconds of play with bots, the processor N times slower, the light picture. Rules and drawing calls (the graphics chip is not in it).
//   node mizan/minicost.mjs [--throttle 4] [--only gems,hunt] [--s 12] [--lite 1] [--port 5195]
import { ensureServer, launch, arg } from './lib.mjs'; const srv = await ensureServer(+arg('port', 5173)), { browser, page, logs } = await launch({ width: 844, height: 390 });
await page.goto(`${srv.url}?mizan=1&quality=low&ode=1&seed=3&lite=${arg('lite', '1')}`); await page.waitForFunction(() => window.MIZAN?.ready, null, { timeout: 110000 });
await page.evaluate(async () => { const G = MIZAN.game; MIZAN.manual(true); await G.assets.all(); Object.assign(G.settings, { replays: false, roundsToWin: 99 }); }); const ALL = await page.evaluate(() => Object.keys(MIZAN.game.constructor.MINIS)), list = arg('only', '') ? arg('only', '').split(',') : ALL;
const c = await page.context().newCDPSession(page); await c.send('Emulation.setCPUThrottlingRate', { rate: +arg('throttle', 4) }); const tot = [];
for (const k of list) {
  const r = await page.evaluate(([k, s]) => {
    const G = MIZAN.game; Object.assign(G.settings, { party: true, mini: k, roundsToWin: 99 }); G.party = [k]; G.settings.mini = k; G.settings.mode = G.constructor.MINIS[k].mode; MIZAN.start(['titan', 'croco', 'pulpo', 'yeti'].map((char) => ({ char, bot: true, skill: 0.7 }))); MIZAN.skipIntro();
    const T = [], R = []; const real = G.stage.renderer.render; const P = G.render.bind(G); let calls = 0, tris = 0; for (let i = 0; i < s * 60; i++) { let t = performance.now(); G.frame(1 / 60, false); T.push(performance.now() - t); if (i % 60 === 0) { t = performance.now(); P(1 / 60); R.push(performance.now() - t); const I = G.stage.renderer.info.render; calls = Math.max(calls, I.calls); tris = Math.max(tris, I.triangles); } }
    const q = (a, p) => a.slice().sort((x, y) => x - y)[Math.floor(p * (a.length - 1))]; return { p50: q(T, 0.5), p95: q(T, 0.95), max: q(T, 1), calls, tris };
  }, [k, +arg('s', 12)]); tot.push(r); console.log(`${k.padEnd(7)} rules a tick: usual ${r.p50.toFixed(1)} ms, 1 in 20 ${r.p95.toFixed(1)} ms, worst ${r.max.toFixed(0)} ms | ${r.calls} calls, ${Math.round(r.tris / 1000)}k triangles`);
}
const bad = logs.filter((l) => /\[error\]|pageerror/i.test(l)); console.log('page errors', bad.length, bad[0] || ''); await browser.close(); srv.stop?.(); process.exit(0);
