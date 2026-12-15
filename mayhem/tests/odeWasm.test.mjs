import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

test('Ballistica ODE as WebAssembly matches the native build bit for bit', async () => {
  const noop = () => 0;
  const { instance } = await WebAssembly.instantiate(fs.readFileSync(new URL('../public/ode/ode.wasm', import.meta.url)),
    { wasi_snapshot_preview1: new Proxy({}, { get: () => noop }) });
  const e = instance.exports, p = e.ode_malloc(4096), n = e.ode_selftest(p);
  const got = new Float32Array(e.memory.buffer, p, n);
  const want = fs.readFileSync(new URL('./fixtures/ode_native_selftest.txt', import.meta.url), 'utf8').trim().split('\n').map(Number);
  assert.equal(n, want.length);
  for (let i = 0; i < n; i++) assert.equal(got[i], Math.fround(want[i]), `value ${i}`);
});
