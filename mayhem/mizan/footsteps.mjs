// MIZAN footstep check: real 4-bot rounds, then how many footsteps are requested and actually voiced per second,
// and how loud the footsteps are on their own against the whole mix (offline re-render of the round's own sound
// log, ffmpeg EBU R128). Footsteps should sit under the fight, not be a constant clatter.
//   node mizan/footsteps.mjs [--modes deathmatch,ninjafight,elimination] [--secs 8] [--warm 3] [--seed 7]
// -> out/footsteps/<mode>.{mix,steps,rest}.wav and a table on stdout
import path from 'path'; import fs from 'fs'; import { spawnSync } from 'child_process';
import { ensureServer, launch, arg, ROOT } from './lib.mjs';

const modes = arg('modes', 'deathmatch,ninjafight,elimination').split(','), secs = +arg('secs', 8), warm = +arg('warm', 3);
const OUT = path.join(ROOT, 'out/footsteps'); fs.mkdirSync(OUT, { recursive: true });
const PLAYERS = ['titan', 'relampago', 'hueso', 'calabaza'].map((char, i) => ({ bot: true, char, pal: i >> 1, skill: 0.85 }));

const lufs = (f) => {   // integrated loudness (LUFS); -70, the gate floor, for silence
  const s = spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-i', f, '-af', 'ebur128', '-f', 'null', '-'], { encoding: 'utf8' }).stderr;
  const m = s.match(/Integrated loudness:\s*\n\s*I:\s*(-?[\d.]+|-inf)/);
  return m ? (m[1] === '-inf' ? -70 : +m[1]) : NaN;
};
// level of each 100 ms window, dBFS RMS (16-bit stereo WAV as MIZAN.renderAudio writes it)
const windows = (b) => {
  const pcm = new Int16Array(b.buffer, b.byteOffset + 44, (b.length - 44) >> 1), n = Math.floor(44100 * 0.1) * 2, out = [];
  for (let i = 0; i + n <= pcm.length; i += n) { let e = 0; for (let j = i; j < i + n; j++) e += (pcm[j] / 32768) ** 2; out.push(10 * Math.log10(e / n + 1e-12)); }
  return out;
};

const srv = await ensureServer(+arg('port', 5173));
const { browser, page, logs } = await launch({ width: 480, height: 270 });
await page.goto(`${srv.url}?mizan=1&quality=low&seed=${arg('seed', 7)}`);
await page.waitForFunction(() => window.MIZAN?.ready, null, { timeout: 180000 });

const rows = [];
for (const mode of modes) {
  const r = await page.evaluate(async ([mode, warm, secs, players]) => {
    const G = MIZAN.game; MIZAN.manual(true); G.settings.mode = mode; G.settings.roundTime = 120;
    MIZAN.start(players); MIZAN.skipIntro();
    for (let i = 0; i < 40 && G.match.state !== 'fight'; i++) MIZAN.step(1);
    for (let t = 0; t < warm; t += 1 / 60) G.frame(1 / 60, false);
    MIZAN.clearLogs(); const c0 = MIZAN.clock();
    for (let t = 0; t < secs; t += 1 / 60) G.frame(1 / 60, false);
    const c1 = MIZAN.clock(), A = G.audio, all = A.log.slice();
    const steps = all.filter((e) => e.event === 'footstep');
    const render = async (keep) => { A.log.length = 0; A.log.push(...all.filter(keep)); const r = await MIZAN.renderAudio(c0, c1); A.log.length = 0; A.log.push(...all); return r.b64; };
    return {
      fighters: G.fighters.length, simSecs: +(c1 - c0).toFixed(2),
      requested: steps.length, voiced: steps.filter((e) => e.file).length, other: all.filter((e) => e.event !== 'footstep' && e.file).length,
      meanGain: +(steps.filter((e) => e.file).reduce((s, e) => s + e.gain, 0) / Math.max(1, steps.filter((e) => e.file).length)).toFixed(3),
      mix: await render(() => true), steps: await render((e) => e.event === 'footstep'), rest: await render((e) => e.event !== 'footstep'),
    };
  }, [mode, warm, secs, PLAYERS]);
  const L = {}, W = {};
  for (const k of ['mix', 'steps', 'rest']) { const f = path.join(OUT, `${mode}.${k}.wav`), b = Buffer.from(r[k], 'base64'); fs.writeFileSync(f, b); L[k] = lufs(f); W[k] = windows(b); }
  // the complaint is the gaps between hits: in how many 100 ms windows are the footsteps louder than everything else?
  const d = W.steps.map((v, i) => v - W.rest[i]), onTop = d.filter((x, i) => x > 0 && W.steps[i] > -60).length / d.length;
  const med = [...d].sort((a, b) => a - b)[d.length >> 1];
  rows.push({ mode, fighters: r.fighters, secs: r.simSecs, 'requested/s': +(r.requested / r.simSecs).toFixed(1), 'voiced/s': +(r.voiced / r.simSecs).toFixed(1),
    'other sfx/s': +(r.other / r.simSecs).toFixed(1), 'step gain': r.meanGain, 'mix LUFS': L.mix, 'steps LUFS': L.steps, 'rest LUFS': L.rest, 'steps under rest (LU)': +(L.rest - L.steps).toFixed(1),
    'steps on top (% of 100 ms)': Math.round(onTop * 100), 'median steps-rest (dB)': +med.toFixed(1) });
}
console.table(rows);
const errs = logs.filter((l) => /\[error\]|pageerror/i.test(l)); console.log('page errors: ' + errs.length); if (errs.length) console.log(errs.slice(0, 5).join('\n'));
await browser.close(); srv.stop(); process.exit(0);
