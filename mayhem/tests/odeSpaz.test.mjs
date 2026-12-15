import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { loadOdeSpaz, PROP } from '../src/game/odeSpaz.js';

const wasm = fs.readFileSync(new URL('../public/ode/ode.wasm', import.meta.url));
const steps = (w, n, f) => { for (let i = 0; i < n; i++) { f && f(i); w.step(); } };
const flat = (v) => Math.hypot(v[0], v[2]);

test('ODE spaz stands on its roller ball at the rig heights', async () => {
  const w = await loadOdeSpaz(wasm);
  w.addPlane(0, 1, 0, 0);
  const s = w.addSpaz(0, 0, 0, 0);
  steps(w, 125);
  const r = w.read(s);
  assert.equal(r.footing > 0, true);
  assert.equal(r.balance, 255);
  assert.ok(Math.abs(r.roller.p[1] - 0.3) < 0.02, `roller y ${r.roller.p[1]}`);
  assert.ok(r.head.p[1] > 0.8 && r.head.p[1] < 1.0, `head y ${r.head.p[1]}`);
  assert.ok(flat(r.torso.p) < 0.05);
});

test('ODE spaz walks, runs, stops, hops and gets knocked out', async () => {
  const w = await loadOdeSpaz(wasm);
  w.addPlane(0, 1, 0, 0);
  const s = w.addSpaz(0, 0, 0, 0);
  steps(w, 125);
  steps(w, 250, () => w.input(s, 1, 0, 0));
  let r = w.read(s);
  assert.ok(Math.abs(flat(r.vel) - 2.3) < 0.15, `walk ${flat(r.vel)}`);
  assert.ok(r.vel[0] > 0, 'stick right moves +x');
  steps(w, 375, () => w.input(s, 1, 0, 1));
  r = w.read(s);
  assert.ok(flat(r.vel) > 5.5, `run ${flat(r.vel)}`);
  steps(w, 125, () => w.input(s, 0, 1, 0));
  assert.ok(w.read(s).vel[2] < -1, 'stick up moves -z');
  steps(w, 125, () => w.input(s, 0, 0, 0));
  assert.ok(flat(w.read(s).vel) < 0.1, 'brakes stop it');
  w.jump(s);
  let peak = 0;
  steps(w, 150, () => { peak = Math.max(peak, w.read(s).roller.p[1]); });
  assert.ok(peak > 0.6, `hop peak ${peak}`);
  steps(w, 125, () => w.input(s, 1, 0, 0)); // a knockout always comes with motion: KO a walker
  w.knockout(s, 40);
  let low = 9;
  steps(w, 150, () => { low = Math.min(low, w.read(s).head.p[1]); });
  r = w.read(s);
  assert.ok(r.knockout > 0 && r.balance === 0 && low < 0.5, `knocked flat ${JSON.stringify([r.knockout, r.balance, low])}`);
  steps(w, 300);
  r = w.read(s);
  assert.equal(r.knockout, 0);
  assert.ok(r.head.p[1] > 0.8, 'back on its feet');
});

test('ODE props: a crate rests, is carried overhead on the pickup spring, and is thrown', async () => {
  const w = await loadOdeSpaz(wasm);
  w.addPlane(0, 1, 0, 0);
  const s = w.addSpaz(0, 0, 0, 90);                       // facing +x
  const c = w.addProp(PROP.BOX, 0.84, 0.84, 0.84, 1.2 / (5 * 0.84 ** 3), 0.7, 0.5, 0, 0);
  assert.ok(Math.abs(w.propMass(c) - 1.2) < 1e-3);
  steps(w, 125);
  assert.ok(Math.abs(w.readProp(c).p[1] - 0.42) < 0.02, `crate rests on its face ${w.readProp(c).p[1]}`);
  w.holdProp(s, c);
  steps(w, 150);
  const held = w.readProp(c).p[1] - w.read(s).torso.p[1];
  assert.ok(held > 0.7 && held < 1.1, `held ${held} above the torso`);
  assert.equal(w.isHolding(s), true);
  steps(w, 10, () => w.input(s, 1, 0, 0));
  w.throwHeld(s, false, false);
  steps(w, 375, () => w.input(s, 0, 0, 0));
  const p = w.readProp(c).p, r = w.read(s);
  assert.equal(w.isHolding(s), false);
  assert.ok(p[0] - r.torso.p[0] > 1.0, `landed ${p[0] - r.torso.p[0]} m in front`);
  assert.ok(Math.abs(p[1] - 0.42) < 0.03, 'and lies on the ground');
});

test('ODE props: the barrel rolls on its side and removing a held prop drops it', async () => {
  const w = await loadOdeSpaz(wasm);
  w.addPlane(0, 1, 0, 0);
  const b = w.addProp(PROP.BARREL, 0.4, 0.9, 0, 0.7, 0, 1, 0, 0);
  steps(w, 125);
  assert.ok(Math.abs(w.readProp(b).p[1] - 0.45) < 0.02, 'stands on its end');
  w.propSetPos(b, 0, 1, 0); w.propSetAVel(b, 6, 0, 0); w.propSetVel(b, 0, 0, 3);
  steps(w, 250);
  const z = w.readProp(b).p[2];
  assert.ok(z > 0.8, `tipped and rolled ${z} m`);
  const s = w.addSpaz(5, 0, 0, 0);
  const c = w.addProp(PROP.BOX, 0.84, 0.84, 0.84, 0.4, 5, 0.5, 0.7, 0);
  steps(w, 50);
  w.holdProp(s, c);
  steps(w, 10);
  w.removeProp(c);
  assert.equal(w.isHolding(s), false);
  steps(w, 10);
  assert.equal(w.addProp(PROP.BOX, 0.5, 0.5, 0.5, 1, 9, 1, 0, 0), c, 'slot reused');
});
