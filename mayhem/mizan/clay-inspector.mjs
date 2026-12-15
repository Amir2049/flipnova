// MIZAN Clay Visual Inspector: renders assets under every light preset, with the clay shader and as plain
// glTF materials (baseline), measures each tile and writes an HTML contact sheet for a human reviewer.
//   node mizan/clay-inspector.mjs [--assets titan,relampago,props:barrel] [--presets studio,golden,overcast,dusk] [--view close]
// Metrics (object pixels only): specular = share of blown highlights (plastic tell), detail = mean |laplacian| of
// luminance (surface micro-relief: fingerprints, lumps), lumStd = tonal range, crushed = share of near-black.
import path from 'path'; import fs from 'fs';
import { ensureServer, launch, arg, ROOT } from './lib.mjs';

const assets = arg('assets', 'titan,relampago,props:barrel,props:crate,props:mushroom,props:bomb').split(',');
const presets = arg('presets', 'studio,golden,overcast,dusk').split(',');
const view = arg('view', 'close');
const out = path.resolve(ROOT, arg('out', 'out/inspector')); fs.mkdirSync(out, { recursive: true });
const TH = { specular: 0.02, crushed: 0.03, detailGainMin: 1.15 };   // clues, tuned on the reviewed art test

const srv = await ensureServer(+arg('port', 5173));
const { browser, page } = await launch({ width: 640, height: 480 });
const rows = [];
for (const a of assets) for (const mode of ['clay', 'plain']) {
  await page.goto(`${srv.url}lookdev.html?asset=${a}&loop=0&quality=high&view=${view}${mode === 'plain' ? '&plain=1' : ''}`);
  await page.waitForFunction(() => window.MIZAN_LOOKDEV?.ready, null, { timeout: 120000 });
  if (a.startsWith('props:')) await page.evaluate(() => { const L = window.MIZAN_LOOKDEV, c = L.stage.camera; c.position.set(1.2, 1.4, 2.4); c.lookAt(0, 0.45, 0); });
  for (const p of presets) {
    const m = await page.evaluate((p) => { const L = window.MIZAN_LOOKDEV; L.setPreset(p); L.render(); L.render(); return L.measure(); }, p);
    const file = `${a.replace(':', '-')}_${p}_${mode}.png`;
    await page.evaluate(() => window.MIZAN_LOOKDEV.render());
    await page.screenshot({ path: path.join(out, file) });
    rows.push({ asset: a, preset: p, mode, file, ...m });
    console.log(`${a.padEnd(15)} ${p.padEnd(9)} ${mode.padEnd(5)} spec ${m.specular} detail ${m.detail} lumStd ${m.lumStd} sat ${m.saturation} crushed ${m.crushed}`);
  }
}
await browser.close(); srv.stop();

// flags: compare every clay tile with its plain baseline
for (const r of rows.filter((r) => r.mode === 'clay')) {
  const base = rows.find((b) => b.mode === 'plain' && b.asset === r.asset && b.preset === r.preset);
  r.detailGain = base ? +(r.detail / Math.max(0.01, base.detail)).toFixed(2) : null;
  r.flags = [];
  if (r.specular > TH.specular) r.flags.push('hot highlights (plastic?)');
  if (r.crushed > TH.crushed) r.flags.push('crushed shadows');
  if (r.detailGain !== null && r.detailGain < TH.detailGainMin) r.flags.push('little surface detail vs plain');
}
fs.writeFileSync(path.join(out, 'metrics.json'), JSON.stringify(rows, null, 1));
const cell = (r) => `<figure><img src="${r.file}"><figcaption><b>${r.preset}</b> · ${r.mode}<br>spec ${r.specular} · detail ${r.detail}${r.detailGain ? ` (×${r.detailGain})` : ''}<br>
  lumStd ${r.lumStd} · sat ${r.saturation}${r.flags?.length ? `<br><span class=f>⚑ ${r.flags.join(', ')}</span>` : ''}</figcaption></figure>`;
const html = `<!doctype html><meta charset=utf-8><title>Clay Visual Inspector</title><style>
body{font:13px system-ui;background:#2b2320;color:#f3e9d8;margin:20px}h2{margin:28px 0 8px}figure{display:inline-block;margin:4px;background:#3a2f2a;border-radius:8px;padding:6px;vertical-align:top}
img{width:320px;border-radius:6px;display:block}figcaption{margin-top:4px;line-height:1.35}.f{color:#ffb35c}</style>
<h1>Clay Visual Inspector</h1><p>Generated ${new Date().toISOString()} from the real renderer (headless Chromium, SwiftShader). Every image here is an actual render.
The metrics are clues for whoever reviews the art and don't decide anything on their own. Thresholds: specular &gt; ${TH.specular}, crushed &gt; ${TH.crushed}, detail gain (clay vs plain) &lt; ×${TH.detailGainMin}.</p>
${assets.map((a) => `<h2>${a}</h2><div>${rows.filter((r) => r.asset === a && r.mode === 'clay').map(cell).join('')}</div><div>${rows.filter((r) => r.asset === a && r.mode === 'plain').map(cell).join('')}</div>`).join('')}`;
fs.writeFileSync(path.join(out, 'index.html'), html);
const flagged = rows.filter((r) => r.flags?.length);
console.log(`\nwrote ${path.relative(ROOT, path.join(out, 'index.html'))}; ${flagged.length} clay tile(s) flagged`);
flagged.forEach((r) => console.log(`  ⚑ ${r.asset} ${r.preset}: ${r.flags.join(', ')}`));
