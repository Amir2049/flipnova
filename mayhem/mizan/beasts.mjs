// The six beasts side by side, close up, in the game's own light: front with the mouth shut, open, and from the side.
//   node mizan/beasts.mjs [--kinds worm,dragon] [--hat chef] [--skin plum]      needs the dev server (it loads the module by itself)
import { ensureServer, launch, arg, OUT } from './lib.mjs';
import fs from 'fs'; import path from 'path';
const srv = await ensureServer(5173), dir = path.join(OUT, 'beasts'); fs.mkdirSync(dir, { recursive: true });
const { browser, page, logs } = await launch({ width: 1500, height: 900 }); await page.goto(`${srv.url}?mizan=1&quality=medium&ode=1&seed=1`); await page.waitForFunction(() => window.MIZAN?.ready, null, { timeout: 180000 });
await page.evaluate(async ([kinds, hat, skin]) => {
  const G = MIZAN.game; MIZAN.manual(true); G.forceStage = 'cake'; G.settings.mode = 'feast'; MIZAN.start([{ char: 'titan' }, { char: 'croco' }]); MIZAN.skipIntro(); MIZAN.step(2);
  const M = await import('/src/render/beast.js'), K = kinds ? kinds.split(',') : Object.keys(M.KINDS); document.querySelectorAll('.hud, .banner, .cards, .timer').forEach((e) => { e.style.display = 'none'; }); const st = document.createElement('style'); st.textContent = 'body > *:not(canvas):not(:has(canvas)) { display: none !important }'; document.head.append(st); window.B = K.map((k, i) => { const b = new M.BeastMesh(skin, hat || null, k); G.scene.add(b.root); b.at = [(i % 3 - 1) * 7.6, 60 - 7.6 * Math.floor(i / 3), 0]; return b; });
}, [arg('kinds', ''), arg('hat', ''), arg('skin', 'plum')]);
for (const [name, yaw, open] of [['shut', -0.35, 0.05], ['open', 0.3, 0.95], ['side', 1.25, 0.45]]) {
  await page.evaluate(([yaw, open]) => { for (const b of B) { const [x, y, z] = b.at; Object.assign(b.P, { x, y, z, yaw, open, pitch: 0.08, bx: x, by: y - 4.2, bz: z - 9, lid: 0.12, tongue: open > 0.9 ? 0.6 : 0 }); b.set(b.P); b.root.visible = true; } MIZAN.cam({ pos: [0, 60.5, 33], look: [0, 56.6, 0] }); MIZAN.step(1); }, [yaw, open]);
  const f = path.join(dir, `${name}.png`); await page.screenshot({ path: f }); console.log(f);
}
console.log(logs.filter((l) => /\[error\]|pageerror/i.test(l)).slice(0, 4).join('\n')); await browser.close(); srv.stop?.(); process.exit(0);
