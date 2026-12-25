// How a body moves when it is hit: Ballistica's own push against ours, in the real physics core, and the numbers of feel.js
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { loadOdeSpaz } from '../src/game/odeSpaz.js'; import { FEEL, points, bump, powder } from '../src/game/feel.js';
const wasm = fs.readFileSync(new URL('../public/ode/ode.wasm', import.meta.url));
const dice = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;
/** a man stands, something hits him; the next three seconds: how far, how high, how many turns in the air, how hard his head hit */
async function send(hit, n = 8) {
  const R = dice(7), out = { far: 0, up: 0, turns: 0, bump: 0 };
  for (let i = 0; i < n; i++) {
    const w = await loadOdeSpaz(wasm); w.addPlane(0, 1, 0, 0); const s = w.addSpaz(0, 0, 0, R() * 360); for (let k = 0; k < 125; k++) w.step(); const a = w.read(s), p = [...a.torso.p]; hit(w, s, a, R); let up = 0;
    for (let k = 0; k < 375; k++) { w.step(); const b = w.read(s); up = Math.max(up, b.torso.p[1] - p[1]); if (!b.footing) out.turns += Math.hypot(...b.avel) * 0.008 / 6.2832 / n; out.bump += w.impact(s) / n; }
    const e = w.read(s); out.far += Math.hypot(e.torso.p[0] - p[0], e.torso.p[2] - p[2]) / n; out.up += up / n;
  } return out;
}
const limp = (w, s, sec = 0.9) => w.knockoutMsg(s, sec / 0.04 / 0.07);
test('a push at a point turns him over as often as Ballistica’s own bomb does; the same push on the whole man does not', async () => {
  const theirs = await send((w, s, a, R) => w.impulse(s, { p: [a.torso.p[0] - 0.6, 0.2, a.torso.p[2]], mag: 2000, radius: 2, rnd: Array.from({ length: 9 }, R) }));
  const stiff = await send((w, s) => { limp(w, s); w.addVel(s, 10, 7.5, 0); }), ours = await send((w, s, a, R) => { limp(w, s); w.tumble(s, 10, 7.5, 0, points('punch', R)); }), blast = await send((w, s, a, R) => { limp(w, s); w.tumble(s, 10, 7.5, 0, points('blast', R)); });
  assert.ok(theirs.turns > 1 && theirs.up > 1, JSON.stringify(theirs)); assert.ok(stiff.turns < 0.5, JSON.stringify(stiff)); for (const o of [ours, blast]) { assert.ok(o.turns > 0.9 && o.turns < 3, JSON.stringify(o)); assert.ok(Math.abs(o.far - stiff.far) < 3, `as far as before: ${o.far} ${stiff.far}`); assert.ok(o.bump > 0.2, 'and his head meets the floor'); }
});
test('walking, running and jumping never count as hitting his head', async () => {
  const w = await loadOdeSpaz(wasm); w.addPlane(0, 1, 0, 0); const s = w.addSpaz(0, 0, 0, 0); let n = 0; for (let i = 0; i < 1500; i++) { w.input(s, Math.sin(i / 90), Math.cos(i / 140), 1); if (i % 180 === 0) w.jump(s); w.step(); n += w.impact(s); } assert.equal(n, 0); });
test('the points: high for a blow, anywhere for a blast; the same dice give the same points', () => {
  const a = points('punch', dice(3)), b = points('punch', dice(3)); assert.deepEqual(a, b); assert.equal(a.length, 9); for (const i of [1, 4, 7]) assert.ok(a[i] > 0, 'above the middle'); assert.ok(points('blast', dice(3)).every((v) => Math.abs(v) <= FEEL.tumble.blast / 2)); });
test('a bump costs more the harder it is, up to a limit; only the fights have powder barrels', () => {
  assert.ok(bump(1)[0] < bump(3)[0]); assert.equal(bump(99)[0], FEEL.bump.most); assert.equal(bump(99)[1], FEEL.bump.koMost); assert.ok(powder({ slap: { on: true } }, 'barrel')); assert.ok(!powder({ slap: { on: false } }, 'barrel') && !powder({ slap: { on: true } }, 'crate')); });

test('ice: a man of ice breaks when he is slammed, not when he stands or slides', async () => {
  const drop = async (y) => { const w = await loadOdeSpaz(wasm); w.addPlane(0, 1, 0, 0); const s = w.addSpaz(0, 0, 0, 0); for (let k = 0; k < 125; k++) w.step(); w.frozen(s, true); let n = 0; for (let k = 0; k < 200; k++) { w.step(); n += w.shattered(s) ? 1 : 0; } if (y) w.addVel(s, 0, y, 0); for (let k = 0; k < 400; k++) { w.step(); n += w.shattered(s) ? 1 : 0; } return n; };
  assert.equal(await drop(0), 0); assert.ok(await drop(11) > 0); });
test('wings (Ballistica’s own flying): a press lifts him, no press lets him fall, and he stays on the line', async () => {
  const w = await loadOdeSpaz(wasm); w.addPlane(0, 1, 0, 0); const s = w.addSpaz(0, 0, 0, 0); w.canFly(s, true); for (let k = 0; k < 60; k++) w.step(); const y0 = w.read(s).torso.p[1]; let top = 0; for (let k = 0; k < 500; k++) { if (k % 32 === 0) w.fly(s); w.step(); top = Math.max(top, w.read(s).torso.p[1]); } const a = w.read(s); assert.ok(top > y0 + 1.5, `${y0} ${top}`); assert.ok(Math.abs(a.torso.p[2]) < 0.05); for (let k = 0; k < 700; k++) w.step(); assert.ok(w.read(s).torso.p[1] < y0 + 0.4); });
