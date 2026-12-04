const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1600, height: 1000 } });
  p.on('pageerror', (e) => console.log('ERR', e.message)); p.on('console', (m) => { if (m.type() === 'error') console.log('console', m.text().slice(0, 300)); });
  await p.goto('http://127.0.0.1:9000/'); console.log('opened'); await new Promise(() => {}); })();
