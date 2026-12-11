// Renders the caption / title / end-card overlays as transparent 1920x1080 PNGs (film sits letterboxed
// 1920x804 inside, bars 138 px). Usage: node overlays.mjs <outdir> [chrome-path]
import { createRequire } from 'module';
const { chromium } = createRequire(import.meta.url)('playwright');   // run with NODE_PATH=$(npm root -g)
import fs from 'fs';

const out = process.argv[2];
fs.mkdirSync(out, { recursive: true });

// id, film frames [a, b] (24 fps, 1-based, b inclusive), kind, text
export const CAPS = [
  ['title', 1, 40, 'title', ''],
  ['agent', 14, 40, 'tag', 'العميل AMIR'],
  ['c1', 46, 88, 'cap', 'ملف سري اتسرق…'],
  ['c2', 92, 118, 'cap', 'جوّاه… اللعبة الجاية'],
  ['c4', 333, 358, 'big', 'ومسكه!'],
  ['c5', 398, 418, 'big', 'الملف… فاضي!'],
  ['c6', 462, 515, 'cap', 'علشان اللعبة الجاية… لسه محدش اخترعها'],
  ['end', 631, 678, 'end', 'اكتبولي في الكومنتات: أعمل لعبة عن إيه؟'],
];

const html = (kind, text) => `<!doctype html><html><head><meta charset="utf-8">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cairo:wght@700;900&family=Anton&display=block">
<style>
html,body{margin:0;width:1920px;height:1080px;background:transparent;overflow:hidden}
.cap{position:absolute;left:0;right:0;bottom:30px;text-align:center;direction:rtl;font:900 66px Cairo;color:#fff;
  text-shadow:0 4px 0 #000,0 0 22px rgba(0,0,0,.95)}
.cap::after{content:'';display:block;margin:-4px auto 0;width:140px;height:8px;background:#e0262e;transform:skewX(-20deg)}
.big{position:absolute;left:0;right:0;top:600px;text-align:center;direction:rtl;font:900 150px Cairo;color:#ffd34a;
  -webkit-text-stroke:6px #000;paint-order:stroke fill;text-shadow:0 10px 0 #000,0 0 40px rgba(0,0,0,.9)}
.tag{position:absolute;right:120px;bottom:210px;direction:rtl;font:900 50px Cairo;color:#f0c46a;padding:10px 26px;
  border-right:8px solid #d33;background:linear-gradient(270deg,rgba(0,0,0,.72),rgba(0,0,0,0));text-shadow:0 2px 0 #000}
.title{position:absolute;left:0;right:0;top:4px;text-align:center}
.title b{display:block;font:400 58px Anton;letter-spacing:10px;color:#f0c46a;text-shadow:0 3px 0 #000}
.title i{display:block;font-style:normal;direction:rtl;font:700 32px Cairo;color:#e8e2d6;margin-top:-10px;text-shadow:0 2px 0 #000}
.endbg{position:absolute;left:0;right:0;bottom:0;height:420px;background:linear-gradient(0deg,rgba(0,0,0,.9),rgba(0,0,0,0))}
.end{position:absolute;left:0;right:0;top:770px;text-align:center;direction:rtl}
.end .q{font:900 72px Cairo;color:#fff;text-shadow:0 4px 0 #000,0 0 30px rgba(0,0,0,.8)}
.end .s{font:400 46px Anton;letter-spacing:8px;color:#f0c46a;margin-top:8px}
</style></head><body>${
  kind === 'cap' ? `<div class="cap">${text}</div>` :
  kind === 'big' ? `<div class="big">${text}</div>` :
  kind === 'tag' ? `<div class="tag">${text}</div>` :
  kind === 'title' ? `<div class="title"><b>AMIR NEWS · ISSUE 02</b><i>العملية: الفكرة الجاية</i></div>` :
  `<div class="endbg"></div><div class="end"><div class="q">${text}</div><div class="s">AMIR NEWS · 02</div></div>`
}</body></html>`;

const browser = await chromium.launch(process.argv[3] ? { executablePath: process.argv[3] } : {});
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
for (const [id, , , kind, text] of CAPS) {
  await page.setContent(html(kind, text), { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: `${out}/${id}.png`, omitBackground: true });
}
await browser.close();
fs.writeFileSync(`${out}/caps.json`, JSON.stringify(CAPS));
console.log('overlays', CAPS.length);
