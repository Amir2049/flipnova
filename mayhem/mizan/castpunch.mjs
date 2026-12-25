// MIZAN: does every fighter's drawn fist land where the hit lands? One standing punch per character, in the
// game's own (ODE) physics: the gap between the drawn hand and the hitbox, at the hit and at its worst in flight.
//   node mizan/castpunch.mjs [--ode 0] [--chars mix:croco.titan.gallo.cacto:0000,…]
import { ensureServer, launch, arg } from './lib.mjs';
const srv = await ensureServer(+arg('port', 5173));
const { browser, page, logs } = await launch({ width: 640, height: 360 });
await page.goto(`${srv.url}?mizan=1&quality=low&seed=7${arg('ode', '1') === '1' ? '&ode=1' : ''}`);
await page.waitForFunction(() => window.MIZAN?.ready, null, { timeout: 180000 });
const only = arg('chars', '');
const res = await page.evaluate(async (only) => {
  const { CHARACTERS } = await import('/src/game/assets.js'), G = MIZAN.game, out = [];
  MIZAN.manual(true); G.settings.mode = 'elimination'; G.settings.kits = false;
  for (const c of only ? only.split(',') : Object.keys(CHARACTERS)) {
    MIZAN.start([{ char: c, dev: 'v0' }, { char: 'titan', dev: 'v1' }]); MIZAN.skipIntro(); MIZAN.step(2);
    for (const it of [...G.items.list]) if (it.kind !== 'bomb') G.items.remove(it);
    const f = G.fighters[0], v = G.fighters[1]; f.invuln = v.invuln = 0; f.anim.stepFps = 0;
    MIZAN.input('v0', {}); MIZAN.input('v1', {});
    MIZAN.place(0, 0, 4, 0); MIZAN.place(1, 0, 4.85, Math.PI);
    for (let i = 0; i < 6; i++) G.frame(1 / 60, false);
    const hp = v.hp; let at = null, max = 0;
    MIZAN.input('v0', { punch: true });
    for (let i = 0; i < 20; i++) {
      G.frame(1 / 60, false); if (i === 1) MIZAN.input('v0', {});
      if (f.punchMs * 1000 >= 88 && f.punchSteps > 0) {
        const gap = f.anim.bones[f.punchRight ? 'handR' : 'handL'].getWorldPosition(new MIZAN.THREE.Vector3()).distanceTo(f.fist);
        max = Math.max(max, gap); if (v.hp < hp && at === null) at = gap;
      }
    }
    out.push({ c, at, max, dmg: Math.round(hp - v.hp) });
  }
  return out;
}, only);
for (const r of res) console.log(`${r.c.padEnd(10)} at the hit ${r.at === null ? 'MISS' : (r.at * 100).toFixed(1) + ' cm'}, worst in flight ${(r.max * 100).toFixed(1)} cm, damage ${r.dmg}`);
const errs = logs.filter((l) => /\[error\]|pageerror/i.test(l)); console.log('page errors: ' + errs.length); errs.slice(0, 4).forEach((e) => console.log(e.slice(0, 300)));
await browser.close(); srv.stop(); process.exit(0);
