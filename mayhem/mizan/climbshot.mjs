// CLIMBING, close up, from the real game: on the back, at the top, a blow on the head, in his fist, thrown, and three at once.
//   node mizan/climbshot.mjs [--giant titan] [--riders hueso,croco,gallo] [--ode 1] [--phone 1]      -> out/climb/<giant>_*.png
import path from 'path'; import fs from 'fs'; import { ensureServer, launch, arg, ROOT } from './lib.mjs';
const out = path.join(ROOT, 'out/climb'); fs.mkdirSync(out, { recursive: true }); const srv = await ensureServer(+arg('port', 5173)), { browser, page, logs } = await launch({ width: 960, height: 720 }), G0 = arg('giant', 'titan'), who = arg('riders', 'hueso,croco,gallo').split(',');
await page.goto(`${srv.url}?mizan=1&quality=high&ode=${arg('ode', '1')}&seed=3`); await page.waitForFunction(() => window.MIZAN?.ready, null, { timeout: 90000 });
await page.evaluate(([G0, who]) => {
  const G = MIZAN.game; MIZAN.manual(true); Object.assign(G.settings, { mode: 'colossus', party: false, roundsToWin: 9, replays: false }); MIZAN.start([G0, ...who].map((c, i) => ({ char: c, device: 'v' + i }))); MIZAN.skipIntro(); window.run = (s) => { for (let i = 0; i < Math.round(s * 60); i++) G.frame(1 / 60, false); }; run(1);
  const R = G.match.rules; MIZAN.place(0, 3, 0, 5.4); who.forEach((_, i) => MIZAN.place(i + 1, -6, 0, -2 + 2 * i)); G.fighters[0].yaw = 0.5; G.fighters[0].faceNow(); R.clay.get(G.fighters[0]).own = 14; R.clay.get(G.fighters[0]).skin = [1, 2, 3, 1, 2, 3, 1, 2]; run(3);
  window.at = () => { const p = G.fighters[0].center(), a = G.fighters[0].yaw; return { p, a }; }; window.look = (side = 2.3, up = 2, d = 5.2) => { const { p, a } = at(); d *= 1.55; up += 0.9; MIZAN.cam({ pos: [p.x + Math.sin(a + side) * d, p.y + up, p.z + Math.cos(a + side) * d], look: [p.x, p.y + 1.35, p.z] }); };
  window.press = (i, k) => { MIZAN.input('v' + i, { [k]: true }); run(0.06); MIZAN.input('v' + i, {}); }; window.board = (i) => { const f = G.fighters[i], g = G.fighters[0]; g.climbs; G.climbs.mount(f, g, i - 1, 0); };
}, [G0, who]);
await page.addStyleTag({ content: '.hud, .layer.hud, .hype, .giantbar, .hangtip, .toast { display: none !important; }' });
const shot = async (n, side, up, d) => { await page.evaluate(([a, b, c]) => { look(a, b, c); MIZAN.step(1); }, [side, up, d]); await page.screenshot({ path: path.join(out, `${G0}_${n}.png`) }); }, go = (f, a) => page.evaluate(f, a);
await go(() => { board(1); run(0.45); }); await shot('1_back', 2.3, 1.4, 4.4); await go(() => { board(2); board(3); run(1.2); }); await shot('2_three', 2.5, 2, 4.8); await shot('2_front', 0.5, 1.6, 5);
await go(() => { press(1, 'punch'); run(0.05); }); await shot('3_wind', 1.6, 2.2, 4.2); await go(() => run(0.05)); await shot('3_blow', 1.6, 2.2, 4.2);
await go(() => { press(0, 'grab'); run(0.2); }); await shot('4_reach', 0.7, 1.8, 5); await go(() => run(0.35)); await shot('5_fist', 0.7, 1.8, 5.4); await go(() => run(0.35)); await shot('6_thrown', 1.6, 2.2, 7);
const errs = logs.filter((l) => /\[error\]|pageerror/i.test(l)); console.log(G0, await go(() => MIZAN.game.fighters.map((f) => f.state + (f.ride ? ' u' + f.ride.u.toFixed(2) : '')).join(', ')), 'page errors: ' + errs.length, errs.slice(0, 3).join('\n')); await browser.close(); srv.close?.(); process.exit(0);
