import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = new URL('..', import.meta.url).pathname;
const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/audio/manifest.json')));
const srcFiles = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => (d.isDirectory() ? srcFiles(path.join(dir, d.name)) : d.name.endsWith('.js') ? [path.join(dir, d.name)] : []));
const code = srcFiles(path.join(ROOT, 'src')).map((f) => fs.readFileSync(f, 'utf8')).join('\n');

test('every manifest file exists and is non-trivial', () => {
  for (const [ev, e] of Object.entries(manifest)) {
    assert.ok(e.files.length > 0, ev);
    for (const f of e.files) assert.ok(fs.statSync(path.join(ROOT, 'public', f)).size > 500, f);
  }
});

test('every event the game plays has sounds', () => {
  const used = new Set();
  for (const m of code.matchAll(/audio\.play\(([^,)\n]+)/g)) for (const q of m[1].matchAll(/'([a-z_]+)'/g)) used.add(q[1]);
  const missing = [...used].filter((e) => !manifest[e] && !['crate', 'barrel', 'bomb'].includes(e));
  assert.ok(used.size > 20, 'parser found the calls');
  assert.deepEqual(missing, []);
});

test('no music: no event or file is named like music', () => {
  for (const [ev, e] of Object.entries(manifest)) {
    assert.ok(!/music|theme|song|bgm|melody/i.test(ev), ev);
    for (const f of e.files) assert.ok(!/music|theme|song|bgm|melody/i.test(f), f);
  }
});

test('every audio source pack is listed in AUDIO_LICENSES.md', () => {
  const doc = fs.readFileSync(path.join(ROOT, 'docs/AUDIO_LICENSES.md'), 'utf8');
  for (const d of fs.readdirSync(path.join(ROOT, 'assets_src/audio/src'))) assert.ok(doc.includes('`' + d + '`'), d);
});

test('every one of the thirteen has a voice of his own: hurt, effort, scream', async () => {
  const { CHARACTERS } = await import('../src/game/cast.js'), keys = Object.keys(CHARACTERS); assert.equal(keys.length, 13);
  for (const k of keys) for (const e of ['hurt_vocal', 'effort_grunt', 'scream']) { const m = manifest[`${e}_${k}`]; assert.ok(m?.files.length && m.late, `${e}_${k}`); }
});

test('the announcer has every word he can say, spoken once at a time', async () => {
  const src = fs.readFileSync(path.join(ROOT, 'src/ui/announcer.js'), 'utf8'), words = new Set([...src.matchAll(/say\('([a-z_]+)'/g)].map((m) => m[1])); for (const w of src.matchAll(/\? '([a-z_]+)' : '([a-z_]+)'\)/g)) { words.add(w[1]); words.add(w[2]); } for (let i = 1; i < 6; i++) words.add('round_' + i); words.add('final_round');
  assert.ok(words.size > 12, [...words].join()); for (const w of words) assert.ok(manifest['say_' + w]?.files.length === 1 && manifest['say_' + w].late, w);
  const { Announcer } = await import('../src/ui/announcer.js'), said = [], g = { clock: 0, settings: {}, audio: { play: (e) => { said.push(e); return { alive: true, until: g.clock + 1 }; }, cut: (v) => { said.push('cut'); v.alive = false; } } }, A = new Announcer(g);
  assert.ok(A.say('round_1')); assert.ok(!A.say('round_2'), 'the same rank waits'); assert.ok(A.say('fight')); g.clock = 2; assert.ok(A.say('combo')); assert.deepEqual(said, ['say_round_1', 'cut', 'say_fight', 'cut', 'say_combo']); g.settings.announcer = false; assert.ok(!A.say('you_win'));
});
