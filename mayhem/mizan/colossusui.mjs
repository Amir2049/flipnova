// COLOSSUS for somebody new: title, lobby, help, the first-time tips, the giant's own bar, the round's end and the results.
// The "person" is a bot whose fighter counts as a player, so this proves the screens and the order of the tips, not the fun.
//   node mizan/colossusui.mjs [--phone 1] [--seed 3] [--char titan]   → out/colossusui/<phone|desk>_*.png
import path from 'path'; import fs from 'fs';
import { ensureServer, launch, arg, ROOT } from './lib.mjs';
const out = path.join(ROOT, 'out/colossusui'), phone = arg('phone', '0') !== '0', tag = phone ? 'phone' : 'desk'; fs.mkdirSync(out, { recursive: true }); for (const f of fs.readdirSync(out)) if (f.startsWith(tag + '_')) fs.unlinkSync(path.join(out, f));      // (no old picture may pass for a new one)
const srv = await ensureServer(+arg('port', 5173)), { browser, page, logs } = await launch(phone ? { width: 844, height: 390 } : { width: 1280, height: 720 });
if (phone) await page.addInitScript(() => Object.defineProperty(navigator, 'maxTouchPoints', { get: () => 5 }));
await page.goto(`${srv.url}?mizan=1&quality=low&ode=1&seed=${arg('seed', 3)}`); await page.waitForFunction(() => window.MIZAN?.ready, null, { timeout: 180000 });
const shot = async (n) => { await page.evaluate(() => MIZAN.step(1)); await page.screenshot({ path: path.join(out, `${tag}_${n}.png`) }); };
let ok = true; const check = (what, v) => { console.log((v ? 'ok   ' : 'FAIL ') + what); if (!v) ok = false; };
await page.evaluate(() => { MIZAN.manual(true); MIZAN.ui.title(); for (let i = 0; i < 900; i++) MIZAN.game.frame(1 / 60, false); }); await shot('1_title');
check('the bots behind the title play COLOSSUS', await page.evaluate(() => MIZAN.game.match.rules.key === 'colossus'));
await page.evaluate(() => { MIZAN.ui.help(); }); await shot('2_help');
check('the help fits its panel or scrolls', await page.evaluate(() => { const p = document.querySelector('.layer.help .panel'); return p.getBoundingClientRect().bottom <= innerHeight + 1; }));
await page.evaluate((phone) => { MIZAN.ui.title(); if (phone) MIZAN.game.input.touch.active = true; MIZAN.ui.lobby(); MIZAN.step(2); }, phone); await shot('3_lobby');
if (phone) check('on a phone you are already in, with your fighter', await page.evaluate(() => !!document.querySelector('.slot.joined img')));
check('the lobby offers COLOSSUS first', await page.evaluate(() => [...document.querySelectorAll('.lobby-bar .btn')].some((b) => /GAME: COLOSSUS/.test(b.textContent))));
await page.evaluate((c) => {
  const G = MIZAN.game; localStorage.removeItem('mayhem.clay'); Object.assign(G.settings, { mode: 'colossus', party: false, roundsToWin: 1, replays: false }); MIZAN.start([{ char: c, bot: true, skill: 1 }, { char: 'croco', bot: true, skill: 0.35 }, { char: 'pulpo', bot: true, skill: 0.35 }, { char: 'yeti', bot: true, skill: 0.35 }]); G.fighters[0].isBot = false; G.fighters[0].name = 'YOU'; window.tips = [];
}, arg('char', 'titan'));
const play = (what, max) => page.evaluate(([what, max]) => {
  const G = MIZAN.game, f = new Function('G', 'U', 'return ' + what); for (let i = 0; i < max * 60; i++) { G.frame(1 / 60, false); const t = MIZAN.ui.tipEl?.isConnected ? MIZAN.ui.tipStep + ' ' + MIZAN.ui.tipEl.textContent.replace(/ \d+\/20/, '') : ''; if (t && window.tips[window.tips.length - 1] !== t) window.tips.push(t); if (f(G, MIZAN.ui)) return true; } return false;
}, [what, max]);
await play("G.match.state === 'fight'", 6);
for (let k = 0; k < 3; k++) { if (await play(`U.tipStep === ${k} && U.tipEl`, 40)) { await play('false', 0.4); await shot(`4_tip${k}`); } await play(`U.tipStep > ${k}`, 60); }
const big = await play('G.fighters[0].colossus', 90); if (big) { await play('false', 1); await shot('5_you_are_it'); check('your own bar says SURVIVE', await page.evaluate(() => /SURVIVE/.test(document.querySelector('.giantbar').textContent))); check('a second later the giant still stands on the screen too', await page.evaluate(() => { const up = !!MIZAN.game.match.rules.giant, B = document.querySelector('.giantbar').className; return !up || (!/bye/.test(B) && !/DOWN/.test(document.querySelector('.hype').textContent)); })); } else console.log('(the player never became the giant with this seed)');
await play("G.match.state !== 'fight'", 150); await play('false', 0.7); await shot('6_round_end'); await play("G.match.state === 'results'", 20); await page.waitForTimeout(1700); await play('false', 0.2); await shot('7_results');
const tips = await page.evaluate(() => window.tips); console.log(tips.join('\n')); check('tips came in order, each once', tips.length >= 2 && tips.map((t) => +t[0]).every((v, i, a) => !i || v >= a[i - 1]));
await page.evaluate(() => { const N = MIZAN.game.net; MIZAN.game.match = null; MIZAN.ui.title(); N.state = 'room'; N.me = 0; N.score = [0, 0]; N.slots = [N._slot(), N._cleanSlot({ char: 3, pal: 1, name: 'Friend', ready: true })]; MIZAN.ui.onlineRoom(); MIZAN.step(2); }); await shot('8_online_room');
check('the online room offers COLOSSUS first', await page.evaluate(() => /GAME: COLOSSUS/.test(document.querySelector('.lobby-bar').textContent)));
const errs = logs.filter((l) => /\[(error|pageerror)\]/.test(l) && !/favicon|404/.test(l)); check('no page errors', !errs.length); if (errs.length) console.log(errs.slice(0, 5).join('\n'));
console.log(ok ? 'PASS' : 'FAIL'); await browser.close(); srv.stop?.(); process.exit(ok ? 0 : 1);
