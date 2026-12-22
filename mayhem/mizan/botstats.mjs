// MIZAN bot behaviour stats: N seconds of 4-bot matches (lives 99 so nobody runs out), counts what bots do.
//   node mizan/botstats.mjs --seconds 90 --seed 3 [--ode 1] [--chars titan,yeti,gallo,buzo]
import { ensureServer, launch, arg } from './lib.mjs';
const secs = +arg('seconds', 90);
const srv = await ensureServer(+arg('port', 5173));
const { browser, page } = await launch({ width: 480, height: 270 });
await page.goto(`${srv.url}?mizan=1&quality=low&seed=${arg('seed', 3)}${arg('ode', '') ? '&ode=1' : ''}`);
await page.waitForFunction(() => window.MIZAN?.ready, null, { timeout: 180000 });
const r = await page.evaluate(([secs, chars]) => {
  const G = MIZAN.game; G.settings.lives = 99; G.settings.roundTime = 9999;
  MIZAN.manual(true);
  MIZAN.start(chars.map((char, i) => ({ bot: true, char, pal: chars.indexOf(char) === i ? 0 : 1, skill: 0.8 })));
  MIZAN.skipIntro(); MIZAN.clearLogs();
  for (let i = 0; i < secs * 60; i++) G.frame(1 / 60, false);
  const ev = MIZAN.events(), au = MIZAN.audioLog();
  const el = ev.filter((e) => e.type === 'eliminated');
  const cnt = (n) => au.filter((e) => e.event === n).length;
  const st = G.fighters.map((f) => f.stats);
  const by = Object.fromEntries(G.fighters.map((f) => [f.charKey, { used: ev.filter((e) => e.type === 'sig' && e.who === f.name).length, hits: ev.filter((e) => e.type === 'sig_hit' && e.who === f.name).length, bubbled: ev.filter((e) => e.type === 'bubble' && e.by === f.name).length, spored: ev.filter((e) => e.type === 'spores' && e.by === f.name).length, kos: f.stats.kos, falls: f.stats.falls }]));
  return { signatures: by, sigCancels: ev.filter((e) => e.type === 'sig_cancel').length, combos: ev.filter((e) => e.type === 'combo').length, taunts: ev.filter((e) => e.type === 'taunt').length, tauntsFinished: ev.filter((e) => e.type === 'taunt_done').length, simSeconds: +G.time.toFixed(1), eliminations: el.length, selfFalls: el.filter((e) => !e.by).length, knockedOff: el.filter((e) => e.by).length,
    jumps: cnt('jump'), punchSwings: cnt('punch_swing'), punchHits: cnt('punch_hit') + cnt('punch_hit_heavy'), throws: cnt('throw'), explosions: cnt('explosion'),
    bombsThrown: st.reduce((s, x) => s + (x.bombs || 0), 0), grabsThrows: st.reduce((s, x) => s + (x.throws || 0), 0), ropeBounces: ev.filter((e) => e.type === 'rope').length, slams: ev.filter((e) => e.type === 'slam').length, slamHits: ev.filter((e) => e.type === 'slam').reduce((s, e) => s + e.hits, 0), bedsShaped: ev.filter((e) => e.type === 'clay' && e.state !== 'soft').length, springLaunches: ev.filter((e) => e.type === 'spring').length, traitDrops: ev.filter((e) => e.type === 'trait_drop').length, steals: ev.filter((e) => e.type === 'trait_steal').length, reclaims: ev.filter((e) => e.type === 'trait_back' && e.cause === 'reclaim').length, bounceSlams: ev.filter((e) => e.type === 'slam' && e.bounce).length, blobsLostToVoid: ev.filter((e) => e.type === 'trait_back' && e.cause === 'void').length, blobsExpired: ev.filter((e) => e.type === 'trait_back' && e.cause === 'expired').length };
}, [secs, arg('chars', 'titan,relampago,titan,relampago').split(',')]);
console.log(JSON.stringify(r));
const m = r.simSeconds / 60;
console.log(`per minute: jumps ${(r.jumps / m).toFixed(1)}, punches ${(r.punchSwings / m).toFixed(1)} (hits ${(r.punchHits / m).toFixed(1)}), self-falls ${(r.selfFalls / m).toFixed(1)}, knocked off by others ${(r.knockedOff / m).toFixed(1)}, bombs ${(r.explosions / m).toFixed(1)}, rope bounces ${(r.ropeBounces / m).toFixed(1)}`);
await browser.close(); srv.stop();
