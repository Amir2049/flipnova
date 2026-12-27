// node tools/webcheck.cjs FILE.html OUTDIR [phone] : opens the one-file game in Chromium, presses real keys (or fingers), takes pictures, prints errors and the frame times.
const { chromium, devices } = require('playwright'); const [,, file, out, phone] = process.argv; require('fs').mkdirSync(out, { recursive: true });
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  const c = await b.newContext(phone ? { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 } : { viewport: { width: 640, height: 360 } }); const p = await c.newPage(); const log = [];
  p.on('console', m => log.push(m.type() + ' ' + m.text())); p.on('pageerror', e => log.push('PAGEERROR ' + e.message)); p.on('request', r => { if (!/^(file|data|blob):/.test(r.url())) log.push('NETWORK ' + r.url()); });
  const t0 = Date.now(); await p.goto('file://' + require('path').resolve(file)); await p.waitForFunction(() => { const s = document.getElementById('status'); return !s || getComputedStyle(s).visibility === 'hidden' || getComputedStyle(s).display === 'none'; }, null, { timeout: 45000 }); console.log('open ' + (Date.now() - t0) + ' ms'); await p.waitForTimeout(2500);
  await p.screenshot({ path: out + '/1_title.png' }); const s = p.viewportSize();
  const shot = (n) => p.screenshot({ path: out + '/' + n + '.png' }), wait = (ms) => p.waitForTimeout(ms);
  if (phone) { const cdp = await c.newCDPSession(p); const f = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts }), tap = async (x, y) => { await f('touchStart', [{ x, y, id: 0 }]); await wait(250); await f('touchEnd', []); };
    await tap(228, 236); await wait(1500); await shot('1b_how_hard'); await tap(s.width / 2, s.height * 0.45); await wait(6500); await shot('2_start');
    await f('touchStart', [{ x: 120, y: 280, id: 1 }]); await f('touchMove', [{ x: 170, y: 280, id: 1 }]); await wait(2500); await f('touchStart', [{ x: 170, y: 280, id: 1 }, { x: s.width - 170, y: s.height - 48, id: 2 }]); await wait(500); await shot('3_run_jump'); await f('touchEnd', []); await wait(600);
    await tap(s.width - 30, 26); await wait(900); await shot('4_pause'); }
  else { await p.keyboard.press('Enter', { delay: 250 }); await wait(4500); await shot('2_start'); await p.keyboard.down('KeyD'); await wait(2500); await p.keyboard.down('Space'); await wait(500); await shot('3_run_jump'); await p.keyboard.up('Space');
    // the window loses the focus while a key is down: the game must stop by itself, and the key must not stay down
    await p.evaluate(() => { document.getElementById('canvas').blur(); window.dispatchEvent(new Event('blur')); }); await wait(900); await shot('4_focus_lost'); await p.keyboard.up('KeyD'); await p.evaluate(() => { document.getElementById('canvas').focus(); window.dispatchEvent(new Event('focus')); });
    await p.keyboard.press('Escape', { delay: 250 }); await wait(1500); await shot('5_go_on'); }
  const ft = await p.evaluate(() => new Promise(r => { const a = []; let l = performance.now(); const f = (t) => { a.push(t - l); l = t; if (a.length < 40) requestAnimationFrame(f); else r(a.sort((x, y) => x - y)[20]); }; requestAnimationFrame(f); }));
  console.log('median frame ' + ft.toFixed(0) + ' ms (graphics drawn by the processor here)'); console.log(log.slice(0, 25).join('\n')); await b.close();
})().catch(e => { console.log('FAILED ' + e.message); process.exit(1); });
