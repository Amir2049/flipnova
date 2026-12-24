// Does the memory grow from game to game? Plays into every mini game again and again (one drawn picture each) and prints what the graphics side and the page hold.
//   node mizan/leak.mjs [--laps 3] [--lite 1] [--port 5195]
import { ensureServer, launch, arg } from './lib.mjs'; const srv = await ensureServer(+arg('port', 5173)), { browser, page, logs } = await launch({ width: 200, height: 100 });
await page.goto(`${srv.url}?mizan=1&quality=low&ode=1&seed=1&lite=${arg('lite', '1')}`); await page.waitForFunction(() => window.MIZAN?.ready, null, { timeout: 110000 }); const c = await page.context().newCDPSession(page); await c.send('HeapProfiler.enable');
await page.evaluate(async () => { const G = MIZAN.game; MIZAN.manual(true); await G.assets.all(); Object.assign(G.settings, { roundsToWin: 99, replays: false }); G.newParty('gems'); G.settings.roundsToWin = 99; MIZAN.start(['titan', 'croco', 'pulpo', 'hueso'].map((char, i) => ({ char, bot: true, name: 'P' + i }))); });
let first = null, last = null; for (let lap = 0; lap < +arg('laps', 3); lap++) {
  const r = await page.evaluate(() => { const G = MIZAN.game; for (const k of Object.keys(G.constructor.MINIS)) { G._nextParty(k); for (let i = 0; i < 40; i++) G.frame(1 / 60, i === 39); } const I = G.stage.renderer.info; let n = 0; G.scene.traverse(() => n++); return { geometries: I.memory.geometries, textures: I.memory.textures, programs: I.programs.length, scene: n, dom: document.querySelectorAll('*').length }; });
  await c.send('HeapProfiler.collectGarbage'); r.heapMB = +((await c.send('Runtime.getHeapUsage')).usedSize / 1e6).toFixed(1); console.log('lap', lap + 1, JSON.stringify(r)); first ||= lap === 1 ? r : null; last = r;
}
const bad = logs.filter((l) => /\[error\]|pageerror/i.test(l)); console.log('page errors', bad.length, bad[0] || ''); await browser.close(); srv.stop?.(); process.exit(0);
