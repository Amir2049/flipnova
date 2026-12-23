// The belt on everybody: all thirteen, three mixes and a giant, close up, from the game's own renderer. node mizan/beltshot.mjs [--port 5195] [--n 3]
import { ensureServer, launch, arg, OUT } from './lib.mjs'; const srv = await ensureServer(+arg('port', 5173)), { browser, page, logs } = await launch({ width: 420, height: 420 }), n = +arg('n', 3);
await page.goto(`${srv.url}?mizan=1&quality=high&ode=1`); await page.waitForFunction(() => window.MIZAN?.ready, null, { timeout: 120000 });
const R = await page.evaluate(async (n) => {
  const { wear } = MIZAN.beltTools, U = MIZAN.game.ui, G = MIZAN.game, T = G.scene.constructor, out = {}; const { charDef } = MIZAN.beltTools;
  for (const k of [...Object.keys(G.assets.chars), 'mix:titan.pulpo.titan.gallo:0000', 'mix:gallo.yeti.croco.hueso:1200', 'mix:buzo.hueso.robot.titan:0000']) { const m = G.assets.character(k, charDef(k).palettes[0]); wear(m, n); out[k] = MIZAN.beltTools.shoot(U, m); } return out;
}, n); const cells = Object.entries(R).map(([k, u]) => `<figure><img src="${u}"><figcaption>${k.slice(0, 22)}</figcaption></figure>`).join('');
await page.setViewportSize({ width: 1500, height: 1180 }); await page.setContent(`<style>body{margin:8px;background:#9fd3f2;font:14px sans-serif;display:grid;grid-template-columns:repeat(6,1fr);gap:4px}figure{margin:0;text-align:center}img{width:240px}</style>${cells}`); await page.screenshot({ path: OUT + '/belt/worn.png' }); console.log('errors', logs.filter((l) => /\[error\]|pageerror/.test(l)).slice(0, 3)); await browser.close(); process.exit(0);
