// Two friends and the belt, online: two pages play one short title fight (nobody presses a button, so the bots win), then the same end won (forced on both),
// then a rematch. What each device writes down, and whether both played the same match.   node mizan/pair.mjs [--port 5195]
import path from 'path'; import { ensureServer, launch, arg, OUT } from './lib.mjs'; const srv = await ensureServer(+arg('port', 5173));
const A = await launch({ width: 844, height: 390 }), one = A.page, two = await one.context().newPage(), logs = A.logs, room = 'PAIR' + (Date.now() % 100); two.on('pageerror', (e) => logs.push('pageerror B ' + e.message));
const q = `${srv.url}?net=local&code=${room}&lag=60&`, up = (p) => p.waitForFunction(() => window.MIZAN?.game?.ui?.mode && MIZAN.game.ui.mode !== 'loading' && MIZAN.game.net, null, { timeout: 90000 });
const slow = (p, n) => p.evaluate((n) => { const g = MIZAN.game, r = g.render.bind(g); let i = 0; window.__draw = r; g.render = (dt) => { if (++i % n === 0) r(dt); }; }, n);
await one.goto(q + 'quality=low&lite=1'); await up(one); await slow(one, 240); await one.evaluate(() => { const U = MIZAN.game.ui; U.duoRoom(); MIZAN.game.net.host(); });
await one.waitForFunction(() => ['waiting', 'room'].includes(MIZAN.game.net.state)); await two.goto(q + 'quality=low&lite=1&room=' + room); await up(two); await slow(two, 150);
for (const p of [one, two]) await p.waitForFunction(() => MIZAN.game.net.state === 'room' && MIZAN.game.net.slots.length === 2 && MIZAN.game.net.slots.every(Boolean), null, { timeout: 45000 });
await one.evaluate(() => { const B = MIZAN.game.belt; B.d.fights = 9; MIZAN.game.net.setOpts({ rounds: 1, lives: 1 }); MIZAN.game.net.opts.rounds = 1; MIZAN.game.net.setSlot({ name: 'Ali', char: 0, ready: true }); }); await two.evaluate(() => MIZAN.game.net.setSlot({ name: 'Omar', char: 9, ready: true })); await one.waitForTimeout(500); await one.evaluate(() => MIZAN.game.net.start());
for (const p of [one, two]) await p.waitForFunction(() => MIZAN.game.net.on, null, { timeout: 40000 });
const see = (p) => p.evaluate(() => { const M = MIZAN.game.match, B = MIZAN.game.belt, N = MIZAN.game.net; return JSON.stringify({ two: !!M.two, who: MIZAN.game.fighters.map((f) => f.name + ':' + f.team), belt: M.belt, news: M.beltNews && [M.beltNews.kind, M.beltNews.away, M.beltNews.wearer], mine: B.mine, n: B.n, fights: B.d.fights, same: [...N.sums].filter(([t, h]) => N.theirs.has(t) && N.theirs.get(t) === h).length, all: [...N.sums].filter(([t]) => N.theirs.has(t)).length, re: N.resyncs, ui: MIZAN.game.ui.mode }); });
console.log(await see(one)); console.log(await see(two));
// nobody presses anything: the two bots win
for (const p of [one, two]) await p.waitForFunction(() => MIZAN.game.match?.beltNews, null, { timeout: 110000 }).catch(() => console.log('no end')); console.log('lost', await see(one)); console.log('lost', await see(two));
await two.waitForFunction(() => MIZAN.game.ui.mode === 'results', null, { timeout: 20000 }).catch(() => {}); await two.evaluate(() => window.__draw(1 / 60)); await two.waitForTimeout(1700); await two.screenshot({ path: path.join(OUT, 'pair_guest.png') });
console.log('before the forced part:', logs.filter((l) => /error|differ/i.test(l)));
// the same end, won (forced on both pages): what each device writes down
for (const p of [one, two]) await p.evaluate(() => { const G = MIZAN.game, M = G.match; M.beltNews = null; for (const f of G.fighters) if (f.team === 0) M.wins.set(f, 1); M.tot.set(1, { kos: 5 }); G._beltForTwo(0); }); console.log('won', await see(one)); console.log('won', await see(two));
await one.evaluate(() => MIZAN.game.net.rematch()); await one.waitForTimeout(4000); console.log('again', await see(one)); console.log('again', await see(two)); console.log(logs.filter((l) => /error|differ/i.test(l)).slice(0, 4)); await A.browser.close(); srv.stop?.(); process.exit(0);
