// The same moment drawn full and light (src/render/lite.js), next to each other, and what each costs.
//   node mizan/lite.mjs [--stage cake] [--mode feast] [--at 4] [--lite 0,1] [--phone 1] [--port 5173]     -> out/lite/<stage>_<0|1>.png
import fs from 'fs'; import { ensureServer, launch, arg } from './lib.mjs'; const srv = await ensureServer(+arg('port', 5173)), stage = arg('stage', 'cake'), mode = arg('mode', 'feast'), phone = arg('phone', 0); fs.mkdirSync('out/lite', { recursive: true });
for (const l of arg('lite', '0,1').split(',')) {
  const { browser, page, logs } = await launch(phone ? { width: 844, height: 390 } : { width: 1280, height: 640 }); await page.goto(`${srv.url}?mizan=1&ode=1&lite=${l}&quality=high`); await page.waitForFunction(() => window.MIZAN?.ready, null, { timeout: 110000 });
  const r = await page.evaluate(async ([mode, stage, at, cast]) => {
    const G = MIZAN.game, I = G.stage.renderer.info; MIZAN.manual(true); await G.assets.all(); G.forceStage = stage; Object.assign(G.settings, { mode, party: false, roundsToWin: 99, replays: false }); MIZAN.start(cast.map((char) => ({ char, bot: true, skill: 0.6 }))); MIZAN.skipIntro(); for (let k = 0; k < at * 60; k++) G.frame(1 / 60, false);
    I.autoReset = false; I.reset(); G.render(1 / 60); return { calls: I.render.calls, triangles: I.render.triangles, programs: I.programs.length, textures: I.memory.textures };
  }, [mode, stage, +arg('at', 4), arg('cast', 'titan,croco,hongo,robot').split(',')]);
  await page.screenshot({ path: `out/lite/${stage}_${l}.png` }); const bad = logs.filter((x) => /\[error\]|pageerror|THREE/i.test(x)); console.log(l === '1' ? 'light' : 'full ', JSON.stringify(r), bad.length ? bad.slice(0, 3).join('\n').slice(0, 3000) : 'no errors'); await browser.close();
}
srv.stop?.(); process.exit(0);
