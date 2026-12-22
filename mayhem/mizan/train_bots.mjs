// MIZAN bot trainer: evolutionary search over BOT_TUNE (src/game/modesClay.js) in REAL headless rounds.
// Each candidate plays full rounds of a mini game with 4 bots on several seeds; fitness says how well the bots
// survive (meltdown: round length; rollingpin: pins dodged per flattening; matrush: rushes the round lasts). The best set is printed and saved.
//   node mizan/train_bots.mjs [--modes meltdown,rollingpin,matrush] [--pop 8] [--gens 3] [--seeds 3,5] [--ode 1]
import fs from 'fs'; import path from 'path';
import { ensureServer, launch, arg, ROOT } from './lib.mjs';

const SPACE = {
  rollingpin: { margin: [0.4, 1.6], lead: [0.1, 0.5], padRange: [4, 10] },
  matrush: { brawl: [1, 4], roamR: [1.5, 5], shove: [0.8, 2.2], hold: [0.2, 0.9] },
  meltdown: { edge: [0.8, 2.6], near: [0.35, 0.9], far: [0.5, 1.0], punch: [0.6, 2.5], reach: [3, 10], wSafe: [0, 3], wOwn: [0, 4], wDist: [0, 1], replan: [0.2, 1.2] },
};
const CAP = { rollingpin: 90, meltdown: 75, matrush: 90 };
const modes = arg('modes', 'meltdown,rollingpin,matrush').split(',');
const pop = +arg('pop', 8), gens = +arg('gens', 3), seeds = arg('seeds', '3,5,7,9,21,23').split(',').map(Number);
// validation seeds are never used by the search: a set only replaces the current one if it wins on these too
// (the first run picked noise: +60% on its 3 training seeds, about +1% on unseen ones)
const val = arg('val', '11,13,17,19').split(',').map(Number);
const prior = (() => { try { return JSON.parse(fs.readFileSync(path.join(ROOT, 'out/train/prior.json'), 'utf8')); } catch { return {}; } })();
let s = 99; const rnd = () => ((s = (s * 1103515245 + 12345) % 2147483648) / 2147483648);
const r3 = (v) => +v.toFixed(3);
const sample = (sp) => Object.fromEntries(Object.entries(sp).map(([k, [a, b]]) => [k, r3(a + rnd() * (b - a))]));
const mutate = (p, sp, k = 0.18) => Object.fromEntries(Object.entries(sp).map(([n, [a, b]]) => [n, r3(Math.min(b, Math.max(a, p[n] + (rnd() * 2 - 1) * k * (b - a))))]));

const srv = await ensureServer(+arg('port', 5173));
const { browser, page, logs } = await launch({ width: 640, height: 360 });
await page.goto(`${srv.url}?mizan=1&quality=low&seed=3${arg('ode', '') ? '&ode=1' : ''}`);
await page.waitForFunction(() => window.MIZAN?.ready, null, { timeout: 180000 });
const defaults = await page.evaluate(async () => (await import('/src/game/modesClay.js')).BOT_TUNE);

async function play(mode, tune, seed) {
  return page.evaluate(({ mode, tune, seed, cap }) => {
    const G = MIZAN.game; globalThis.__botTune = { [mode]: tune };
    G.rng = new G.rng.constructor(seed);
    G.settings.mode = mode; G.settings.roundTime = 120; MIZAN.manual(true);
    MIZAN.start(['titan', 'relampago', 'hueso', 'calabaza'].map((char) => ({ bot: true, char, skill: 0.8 })));
    MIZAN.skipIntro(); for (let i = 0; i < 30 && G.match.state !== 'fight'; i++) MIZAN.step(1); MIZAN.clearLogs();
    let t = 0; while (t < cap && G.match.state === 'fight') { G.frame(1 / 60, false); t += 1 / 60; }
    const ev = MIZAN.events(), n = (k) => ev.filter((e) => e.type === 'mode_' + k).length;
    globalThis.__botTune = null;
    return { t: +t.toFixed(1), bells: n('bell'), misses: n('miss'), stamped: n('stamped'), pins: n('pin'), flats: n('flat'), sizzles: n('sizzle'), deaths: ev.filter((e) => e.type === 'eliminated').length };
  }, { mode, tune, seed, cap: CAP[mode] });
}
// Fitness: higher = smarter bots. Rolling Pin needs pins to actually roll (no pins = no game), then dodges per flat.
const fit = (mode, rs) => {
  const m = (f) => rs.reduce((a, r) => a + f(r), 0) / rs.length;
  if (mode === 'meltdown') return r3(m((r) => r.t));
  // Mat Rush: a smart field fills every mat, so each stamp takes exactly one fighter (ratio 1). A miss (nobody on a
  // mat) is penalised: counting raw rushes was gamed by bots that never claimed a mat (10 misses in a 90 s round).
  if (mode === 'matrush') return r3(m((r) => (r.bells - r.misses) / Math.max(1, r.stamped) - 0.3 * r.misses));
  const pins = m((r) => r.pins), flats = m((r) => r.flats);
  return pins < 3 ? 0 : r3((pins + 1) / (flats + 1) + m((r) => r.t) / CAP.rollingpin);
};

const report = { date: new Date().toISOString(), engine: arg('ode', '') ? 'ode' : 'rapier', seeds, val, modes: {} };
for (const mode of modes) {
  const sp = SPACE[mode], tried = [];
  const evalOne = async (tune) => { const rs = []; for (const sd of seeds) rs.push(await play(mode, tune, sd)); const f = fit(mode, rs); tried.push({ tune, f, rs }); console.log(mode, f, JSON.stringify(tune), JSON.stringify(rs)); return f; };
  let popn = [defaults[mode], ...(prior[mode] ? [prior[mode]] : []), ...Array.from({ length: pop - 1 - (prior[mode] ? 1 : 0) }, () => sample(sp))];
  for (let g = 0; g < gens; g++) {
    for (const t of popn) await evalOne(t);
    const top = [...tried].sort((a, b) => b.f - a.f).slice(0, 2);
    console.log(`-- ${mode} gen ${g}: best ${top[0].f} ${JSON.stringify(top[0].tune)}`);
    popn = Array.from({ length: Math.max(2, pop >> 1) }, (_, i) => mutate(top[i % top.length].tune, sp, 0.2 / (g + 1)));
  }
  tried.sort((a, b) => b.f - a.f);
  const base = tried.find((x) => x.tune === defaults[mode]);
  // validation: the current set and the top 3 on seeds the search never saw
  const vf = async (tune) => { const rs = []; for (const sd of val) rs.push(await play(mode, tune, sd)); return { f: fit(mode, rs), rs }; };
  const vBase = await vf(defaults[mode]), cands = [];
  for (const c of tried.filter((x) => x !== base).slice(0, 3)) cands.push({ ...c, val: await vf(c.tune) });
  cands.sort((a, b) => b.val.f - a.val.f);
  const win = cands[0] && cands[0].val.f > vBase.f ? cands[0] : null;
  report.modes[mode] = { baseline: { tune: defaults[mode], f: base.f, val: vBase }, top: cands, accepted: win ? win.tune : null, evaluated: tried.length };
  console.log(`== ${mode}: current train ${base.f} val ${vBase.f} | best-on-val train ${cands[0]?.f} val ${cands[0]?.val.f} ${JSON.stringify(cands[0]?.tune)} -> ${win ? 'ACCEPT' : 'keep current'}`);
}
const errs = logs.filter((l) => /\[error\]|pageerror/i.test(l));
console.log('console errors: ' + errs.length); if (errs.length) console.log(errs.slice(0, 5).join('\n'));
const out = path.join(ROOT, 'out/train'); fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(out, `train_${report.engine}.json`), JSON.stringify(report, null, 1));
await browser.close(); srv.stop(); process.exit(0);
