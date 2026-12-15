// MIZAN recorder: deterministic gameplay video of the REAL game with its REAL audio.
//   node mizan/record.mjs --seconds 20 --fps 30 --players bot:titan,bot:relampago,bot:titan,bot:relampago --tag match
// Frames: screenshot after each fixed 1/fps step. Audio: the game's own audio event log (exact file, pitch,
// gain, pan per voice) re-rendered by WebAudio's OfflineAudioContext in the page, then muxed with ffmpeg.
import path from 'path'; import fs from 'fs'; import { execFileSync } from 'child_process';
import { ensureServer, launch, arg, ROOT } from './lib.mjs';

const secs = +arg('seconds', 20), fps = +arg('fps', 30), tag = arg('tag', 'match');
const out = path.resolve(ROOT, arg('out', 'out/video')); fs.mkdirSync(out, { recursive: true });
const frameDir = path.join(out, `${tag}_frames`); fs.rmSync(frameDir, { recursive: true, force: true }); fs.mkdirSync(frameDir);
const players = arg('players', 'bot:titan,bot:relampago,bot:titan,bot:relampago').split(',').map((s, i) => { const [k, c, pal] = s.split(':'); return { bot: k === 'bot', char: c, pal: +(pal || (i >> 1)), skill: 0.8 }; });
const W = +arg('w', 1280), H = +arg('h', 720);

const srv = await ensureServer(+arg('port', 5173));
const { browser, page } = await launch({ width: W, height: H });
await page.goto(`${srv.url}?mizan=1&quality=${arg('quality', 'high')}&seed=${arg('seed', 2024)}${arg('fists', '') ? '&fists=1' : ''}${arg('ode', '') ? '&ode=1' : ''}`);
await page.waitForFunction(() => window.MIZAN?.ready, null, { timeout: 180000 });
await page.evaluate(([p, ev]) => { MIZAN.manual(true); MIZAN.start(p); if (ev) (0, eval)(ev); }, [players, arg('eval', '')]);   // --eval: optional staging (say so when showing the video)
const t0 = await page.evaluate(() => MIZAN.clock());
const N = Math.round(secs * fps), wall = Date.now();
for (let i = 0; i < N; i++) {
  await page.evaluate((dt) => MIZAN.step(1, dt), 1 / fps);
  await page.screenshot({ path: path.join(frameDir, `f${String(i).padStart(5, '0')}.jpg`), type: 'jpeg', quality: 90 });
  if (i % (fps * 5) === 0) console.log(`frame ${i}/${N}  (${((Date.now() - wall) / 1000).toFixed(0)}s)`);
}
const t1 = await page.evaluate(() => MIZAN.clock());
const { b64, voices } = await page.evaluate(([a, b]) => MIZAN.renderAudio(a, b), [t0, t1]);
const wav = path.join(out, `${tag}.wav`); fs.writeFileSync(wav, Buffer.from(b64, 'base64'));
const events = await page.evaluate(() => MIZAN.events());
fs.writeFileSync(path.join(out, `${tag}_events.json`), JSON.stringify({ events, audio: await page.evaluate(() => MIZAN.audioLog()) }, null, 1));
await browser.close(); srv.stop();
const mp4 = path.join(out, `${tag}.mp4`);
execFileSync('ffmpeg', ['-y', '-hide_banner', '-loglevel', 'error', '-framerate', String(fps), '-i', path.join(frameDir, 'f%05d.jpg'), '-i', wav,
  '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '20', '-preset', 'medium', '-c:a', 'aac', '-b:a', '160k', '-shortest', mp4]);
fs.rmSync(frameDir, { recursive: true, force: true });
console.log(`wrote ${path.relative(ROOT, mp4)}  (${N} frames, audio ${(t1 - t0).toFixed(2)}s, ${voices} voices re-rendered from the game log)`);
