// node mizan/lookdev-shot.mjs --asset pip --views game,close,face --presets studio --out out/lookdev
import path from 'path'; import fs from 'fs';
import { ensureServer, launch, arg, ROOT } from './lib.mjs';
const asset = arg('asset', 'pip'), views = arg('views', 'close,face,game').split(','), presets = arg('presets', 'studio').split(',');
const out = path.resolve(ROOT, arg('out', 'out/lookdev')); fs.mkdirSync(out, { recursive: true });
const extra = arg('extra', '');
const srv = await ensureServer(+arg('port', 5173));
const { browser, page, logs } = await launch({ width: +arg('w', 960), height: +arg('h', 720) });
await page.goto(`${srv.url}lookdev.html?asset=${asset}&loop=0&quality=${arg('quality', 'high')}${extra}`);
await page.waitForFunction(() => window.MIZAN_LOOKDEV?.ready, null, { timeout: 120000 });
for (const p of presets) for (const v of views) {
  await page.evaluate(([p, v]) => { const L = window.MIZAN_LOOKDEV; L.setPreset(p); L.setView(v); L.render(); L.render(); }, [p, v]);
  const f = path.join(out, `${asset.replace(/,/g, '+')}_${v}_${p}${arg('tag', '')}.png`);
  await page.screenshot({ path: f }); console.log('wrote', path.relative(ROOT, f));
}
console.log(JSON.stringify(await page.evaluate(() => window.MIZAN_LOOKDEV.stats())));
const errs = logs.filter((l) => /error/i.test(l)); if (errs.length) console.log(errs.slice(0, 10).join('\n'));
await browser.close(); srv.stop();
