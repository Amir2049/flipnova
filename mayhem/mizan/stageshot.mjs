// The six stages in the real game: a bot match on each, photographed at the start, broken up, and when the stage acts.
//   node mizan/stageshot.mjs [--stage cake|all] [--phone 1] [--seed 2] [--quick 1] [--port 5195]
import path from 'path'; import fs from 'fs';
import { ensureServer, launch, arg, ROOT } from './lib.mjs';
const out = path.join(ROOT, 'out/stages'), phone = arg('phone', '0') !== '0', quick = arg('quick', '0') !== '0'; fs.mkdirSync(out, { recursive: true });
const srv = await ensureServer(+arg('port', 5173)), { browser, page, logs } = await launch(phone ? { width: 844, height: 390 } : { width: 1280, height: 720 });
await page.goto(`${srv.url}?mizan=1&quality=high&ode=1&seed=${arg('seed', 2)}`); await page.waitForFunction(() => window.MIZAN?.ready, null, { timeout: 180000 });
const all = ['cake', 'volcano', 'jelly', 'ice', 'moon', 'desert'], want = arg('stage', 'all') === 'all' ? all : arg('stage', 'all').split(',');
for (const id of want) {
  await page.evaluate(([id, chars]) => { const G = MIZAN.game; MIZAN.manual(true); G.forceStage = id; Object.assign(G.settings, { mode: 'colossus', party: false, roundsToWin: 1 }); MIZAN.start(chars.map((c) => ({ char: c, bot: true, skill: 0.7 }))); MIZAN.skipIntro(); for (let i = 0; i < 300 && G.match.state !== 'fight'; i++) G.frame(1 / 60, false); }, [id, arg('chars', 'titan,croco,pulpo,yeti').split(',')]);
  const shot = async (n) => { await page.evaluate(() => MIZAN.step(1)); await page.screenshot({ path: path.join(out, `${phone ? 'phone_' : ''}${id}_${n}.png`) }); console.log('wrote', `${id}_${n}.png`); };
  const run = (s, stop = '') => page.evaluate(([n, stop]) => { const G = MIZAN.game; for (let i = 0; i < n; i++) { G.frame(1 / 60, false); if (stop && G.arena.slabs.life.phase === stop) return true; } return false; }, [Math.round(s * 60), stop]);
  await run(1.2); await shot('0_start'); if (quick) continue;
  if (['volcano', 'desert'].includes(id)) { await run(20, 'aim'); await run(0.9); await shot('1_aim'); await run(3, 'hit'); await run(0.3); await shot('2_hit'); }
  await run(30); await shot('3_broken'); console.log(id, JSON.stringify(await page.evaluate(() => { const G = MIZAN.game, c = {}; for (const e of G.events) c[e.type] = (c[e.type] || 0) + 1; return { t: +G.match.roundT.toFixed(1), left: +G.arena.slabs.F.left.toFixed(2), slab: c.slab, gone: c.floor_gone, stage: c.stage_hit, ledge: c.ledge_grab, simMs: MIZAN.perf().simMs }; })));
}
const errs = logs.filter((l) => /\[error\]|pageerror/i.test(l)); console.log('page errors: ' + errs.length); if (errs.length) console.log([...new Set(errs)].slice(0, 6).join('\n'));
await browser.close(); srv.close?.(); process.exit(0);
