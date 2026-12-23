// THE THIRTEEN COLOSSAL SIGNATURES, from the real game: the wind-up with its drawing on the ground, and the moment itself; and what they do.
//   node mizan/megashot.mjs [--who titan,yeti] [--shots 1] [--ode 1]      -> out/mega/<who>_{wind,go,go2}.png and one line of facts each
import path from 'path'; import fs from 'fs'; import { ensureServer, launch, arg, ROOT } from './lib.mjs';
const out = path.join(ROOT, 'out/mega'), shots = arg('shots', '1') !== '0'; fs.mkdirSync(out, { recursive: true }); const srv = await ensureServer(+arg('port', 5173)), { browser, page, logs } = await launch(shots ? { width: 960, height: 600 } : { width: 320, height: 200 });
await page.goto(`${srv.url}?mizan=1&quality=${shots ? 'high' : 'low'}&ode=${arg('ode', '1')}&seed=3`); await page.waitForFunction(() => window.MIZAN?.ready, null, { timeout: 90000 }); await page.addStyleTag({ content: '.hangtip { display: none !important; }' });
const all = 'titan,relampago,cacto,yeti,robot,hueso,croco,gallo,hongo,pulpo,buzo,faraon,calabaza'.split(','), who = arg('who', all.join(',')).split(','), foes = ['titan', 'croco', 'gallo'];
for (const k of who) {
  await page.evaluate(([k, foes]) => {
    const G = MIZAN.game; MIZAN.manual(true); Object.assign(G.settings, { mode: 'colossus', party: false, roundsToWin: 9, replays: false }); MIZAN.start([k, ...foes.map((c) => (c === k ? 'hueso' : c))].map((c, i) => ({ char: c, device: 'v' + i }))); MIZAN.skipIntro(); window.run = (s) => { for (let i = 0; i < Math.round(s * 60); i++) G.frame(1 / 60, false); }; run(0.6);
    const R = G.match.rules, f = G.fighters[0]; MIZAN.place(0, 0, 0, 4.6); [[-5, 3], [5, 3], [0, -5]].forEach(([x, z], i) => MIZAN.place(i + 1, x, 0, z)); R.clay.get(f).own = 25; run(3.2); MIZAN.place(0, 0, 0, 1.2, 0); run(1.6); [[-1.9, 3.4], [1.7, 4.2], [0, 5.4]].forEach(([x, z], i) => { MIZAN.place(i + 1, x, 0, z, 0); G.fighters[i + 1].invuln = 0; }); run(0.35); f.yaw = 0; f.faceNow(); f.sigSpot = null;
    f.sig.cd = 0; window.from = G.events.length; window.clay = G.fighters.map((x) => R.n(x)); MIZAN.input('v0', { punch: true }); run(1.02);
  }, [k, foes]);
  const shot = async (n) => { if (!shots) return; await page.evaluate(() => MIZAN.step(1)); await page.screenshot({ path: path.join(out, `${k}_${n}.png`) }); };
  await shot('wind'); await page.evaluate(() => { MIZAN.input('v0', {}); run(0.3); }); await shot('go'); await page.evaluate(() => run(0.35)); await shot('go2');
  const r = await page.evaluate(() => { const G = MIZAN.game, R = G.match.rules; run(2.6); const E = G.events.slice(from), n = (t) => E.filter((e) => e.type === t).length; return { fired: E.some((e) => e.type === 'sig' && e.mega), hits: n('sig_hit'), who: new Set(E.filter((e) => e.type === 'sig_hit' || e.type === 'spores' || e.type === 'bubble').map((e) => e.on || e.who)).size, falls: n('eliminated'), clay: clay.slice(1).reduce((a, x, i) => a + Math.max(0, x - R.n(G.fighters[i + 1])), 0), left: G.sigs.haz.length + G.sigs.shots.length, y: +G.fighters[0].center().y.toFixed(2), phase: G.fighters[0].sig.phase, cd: +G.fighters[0].sig.cd.toFixed(1), name: G.fighters[0].S.name }; });
  console.log(`${r.fired ? 'ok  ' : 'FAIL'} ${k.padEnd(10)} ${r.name.padEnd(24)} hits ${r.hits} on ${r.who} of 3, falls ${r.falls}, clay knocked off ${r.clay}, left over ${r.left}, stands at ${r.y}, ${r.phase || 'done'} ${r.cd}`);
}
const errs = logs.filter((l) => /\[error\]|pageerror/i.test(l)); console.log('page errors: ' + errs.length, errs.slice(0, 5).join('\n')); await browser.close(); srv.close?.(); process.exit(0);
