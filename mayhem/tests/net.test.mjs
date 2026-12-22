import { test } from 'node:test'; import assert from 'node:assert/strict';
import { DET, NATIVE } from '../src/net/detmath.js'; import { Lockstep, pack, unpack } from '../src/net/lockstep.js'; import { RNG } from '../src/core/rng.js';
test('net: the portable maths agrees with the browser\'s own', () => {
  const r = new RNG(5), near = (a, b, k, x) => assert.ok(Object.is(a, b) || Math.abs(a - b) <= 4e-15 * Math.max(1, Math.abs(b)), `${k}(${x}) ${a} ${b}`);
  for (let i = 0; i < 40000; i++) { const x = r.range(-60, 60), y = r.range(-60, 60), u = r.range(-1, 1), p = r.range(0.001, 40);
    for (const k of ['sin', 'cos', 'atan']) near(DET[k](x), NATIVE[k](x), k, x); for (const k of ['asin', 'acos']) near(DET[k](u), NATIVE[k](u), k, u); near(DET.atan2(y, x), NATIVE.atan2(y, x), 'atan2', [y, x]); near(DET.log(p), NATIVE.log(p), 'log', p); near(DET.hypot(x, y, u), NATIVE.hypot(x, y, u), 'hypot', x);
    const e = r.range(-30, 5), z = r.range(-3, 6); assert.ok(Math.abs(DET.exp(e) / NATIVE.exp(e) - 1) < 1e-14); assert.ok(Math.abs(DET.pow(p, z) / NATIVE.pow(p, z) - 1) < 1e-13); if (Math.abs(NATIVE.cos(x)) > 0.01) assert.ok(Math.abs(DET.tan(x) - NATIVE.tan(x)) < 1e-10); }
  for (const [y, x] of [[0, -1], [-0, -1], [0, 1], [1, 0], [-1, 0], [0, 0]]) assert.ok(Object.is(DET.atan2(y, x), NATIVE.atan2(y, x)), y + ',' + x); assert.equal(DET.exp(0), 1); assert.equal(DET.log(1), 0); assert.equal(DET.pow(0, 2), 0); assert.equal(DET.pow(-2, 3), -8); assert.equal(DET.sin(0), 0);
});
test('net: buttons survive the trip', () => { const s = unpack(pack({ mx: 0.5, mz: -1, punch: true, walk: true })); assert.ok(Math.abs(s.mx - 0.5) < 0.005); assert.equal(s.mz, -1); assert.ok(s.punch && s.walk && s.any && !s.jump); const n = unpack(pack({})); assert.ok(n.mx === 0 && n.mz === 0 && !n.any); assert.equal(unpack('x').mx, 0); });
test('net: over a line that loses a third and shuffles the rest, both play exactly the same ticks', () => {
  const r = new RNG(9), post = []; let now = 0; const mk = (me) => new Lockstep(me, 4, (p) => { if (r.next() > 0.33) post.push({ at: now + 1 + Math.floor(r.range(0, 7)), to: 1 - me, p: JSON.parse(JSON.stringify(p)) }); }), A = mk(0), Z = mk(1), log = [[], []];
  for (now = 0; now < 5000; now++) { for (let i = post.length - 1; i >= 0; i--) if (post[i].at <= now) { const m = post.splice(i, 1)[0]; [A, Z][m.to].receive(m.p); }
    [A, Z].forEach((L, i) => { if (now % 97 === 0 && i === 0) L.cmd({ k: 'x', n: now }); L.sample({ mx: r.range(-1, 1), jump: r.next() < 0.3 }); if (L.ready) log[i].push(JSON.stringify(L.take())); else L.flush(); }); }
  const n = Math.min(log[0].length, log[1].length); assert.ok(n > 1500, 'played ' + n); assert.deepEqual(log[0].slice(0, n), log[1].slice(0, n)); assert.ok(log[0].join('').includes('"k":"x"'));
});
test('net: the backup route cuts its packets right, however the socket slices them', async () => {
  const { publishPacket, reader, readPublish, packet } = await import('../src/net/relay.js'); const got = [], big = 'é'.repeat(9000), r = new RNG(3); const all = [publishPacket('a/b', 'hi'), packet(0xd0, []), publishPacket('a/b', big), publishPacket('t', '{"x":1}')], one = new Uint8Array(all.reduce((n, p) => n + p.length, 0)); let k = 0; for (const p of all) { one.set(p, k); k += p.length; }
  const read = reader((type, b) => got.push(type === 0x30 ? readPublish(b) : type)); for (let i = 0; i < one.length;) { const n = 1 + Math.floor(r.next() * 700); read(one.slice(i, i + n)); i += n; } assert.deepEqual(got, [['a/b', 'hi'], 0xd0, ['a/b', big], ['t', '{"x":1}']]);
});
