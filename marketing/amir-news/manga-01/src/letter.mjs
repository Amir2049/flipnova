import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const fs = require('fs');
const [,, img, spec, out] = process.argv;
const S = JSON.parse(fs.readFileSync(spec,'utf8'));
const b64 = fs.readFileSync(img).toString('base64');
const boxes = S.boxes.map(b=>`<div class="b ${b.t||"bub"}" style="left:${b.x}px;top:${b.y}px;width:${b.w}px;height:${b.h}px;font-size:${b.size||34}px">${b.text}</div>`).join('');
const html = `<!doctype html><html dir="rtl"><head><link href="https://fonts.googleapis.com/css2?family=Cairo:wght@700;900&display=swap" rel="stylesheet">
<style>body{margin:0}#p{position:relative;width:${S.w}px;height:${S.h}px;background:url(data:image/png;base64,${b64});background-size:cover}
.b{position:absolute;display:flex;align-items:center;justify-content:center;text-align:center;font-family:Cairo;font-weight:900;color:#111;line-height:1.25;box-sizing:border-box;padding:10px 14px}
.bub{background:#fff;border:3px solid #111;border-radius:50%/45%;box-shadow:2px 3px 0 rgba(0,0,0,.35)}
.cap{background:#fffbe9;border:3px solid #111;border-radius:4px;box-shadow:3px 3px 0 rgba(0,0,0,.4)}
.shout{background:#fff;border:4px solid #111;border-radius:18px}</style></head>
<body><div id="p">${boxes}</div></body></html>`;
const br = await chromium.launch(); const pg = await br.newPage({viewport:{width:S.w,height:S.h}});
await pg.setContent(html,{waitUntil:'networkidle'}); await pg.evaluate(()=>document.fonts.ready);
await pg.locator('#p').screenshot({path:out}); await br.close();
