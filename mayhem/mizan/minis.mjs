// Every mini game (minis.js) once or more, played by bots: how long, who wins, how long nothing happens. One line a round.
//   node mizan/minis.mjs [--only sumo,gems] [--seed 1] [--n 2] [--max 110] [--port 5195] [--ode 1]
import { ensureServer, launch, arg } from './lib.mjs'; const srv = await ensureServer(+arg('port', 5173)), { browser, page, logs } = await launch({ width: 320, height: 180 });
await page.goto(`${srv.url}?mizan=1&quality=low&ode=${arg('ode', '1')}&seed=${arg('seed', 1)}`); await page.waitForFunction(() => window.MIZAN?.ready, null, { timeout: 110000 });
const ALL = await page.evaluate(async () => Object.keys((await import('/src/game/minis.js').catch(() => null))?.MINIS || MIZAN.game.constructor.MINIS || {})), list = arg('only', '') ? arg('only', '').split(',') : ALL;
for (const mode of list) for (let i = 0; i < +arg('n', 2); i++) {
  const r = await page.evaluate(([mode, i, max]) => {
    const G = MIZAN.game; MIZAN.manual(true); Object.assign(G.settings, { mini: mode, party: true, roundsToWin: 99, replays: false }); G.party = [mode]; const M = G.constructor.MINIS[mode];
    const T = ['titan', 'croco', 'pulpo', 'yeti', 'gallo', 'robot', 'hueso', 'buzo'], maps = M.maps; G.forceStage = maps[i % maps.length];
    MIZAN.start(T.slice(i % 5, (i % 5) + 4).map((char) => ({ char, bot: true, skill: 0.6 }))); MIZAN.skipIntro(); const m = G.match, from = G.events.length; let k = 0, w = 0, last = 0, gap = 0, out = 0; const quiet = /^(step|jump|land|land_|foot|swing|punch|slab|hop|ui|taunt)/;
    for (; k < 60 * max && (m.state === 'intro' || m.state === 'fight'); k++) { const n = G.events.length, t = performance.now(); G.frame(1 / 60, false); w += performance.now() - t; if (G.events.slice(n).some((e) => !quiet.test(e.type))) { gap = Math.max(gap, k - last); last = k; } out += G.fighters.filter((f) => !f.enemy && !f.alive && f.lives <= 0 && !f.ghost).length; }
    const c = {}; for (const e of G.events.slice(from)) c[e.type] = (c[e.type] || 0) + 1; const top = Object.entries(c).sort((a, b) => b[1] - a[1]).filter(([k]) => k.startsWith('mode_')).slice(0, 6).map(([k, v]) => k.slice(5) + ' ' + v).join(', ');
    return `${mode.padEnd(12)} ${(G.arena.layout.stage || G.arena.mapId).padEnd(9)} ${(k / 60).toFixed(0).padStart(4)}s ${m.state === 'roundEnd' ? '' : 'NOT OVER '}won ${m.result?.team !== undefined ? 'team ' + m.result.team : m.winner?.name || '-'} (${m.result?.how || ''}) waiting ${(out / 60).toFixed(0)}s gap ${(gap / 60).toFixed(1)}s hits ${c.punch_hit || c.hit || 0} falls ${c.fall || c.eliminated || 0} ${(w / k).toFixed(1)}ms | ${top}`;
  }, [mode, i, +arg('max', 110)]); console.log(r);
}
const bad = logs.filter((l) => /\[error\]|pageerror/i.test(l)); console.log('page errors', bad.length, bad[0] || ''); await browser.close(); srv.stop?.(); process.exit(0);
