// The porter is a tool we rely on, so it gets real tests: port Python, RUN the JS, compare with Python's output.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';

const ROOT = new URL('..', import.meta.url).pathname;
const PY = `
class Base:
    speed = 2.0
    def __init__(self, name, hp=100):
        self.name = name
        self.hp = hp
    def hit(self, dmg):
        self.hp -= dmg
        return self.hp <= 0

class Brawler(Base):
    punchiness = 0.9
    def plan(self, dist, near_edge=False):
        if dist < 1.2 and not near_edge:
            mode = 'punch'
        elif dist > 9.0 or near_edge:
            mode = 'charge'
        else:
            mode = 'flee'
        return mode

def run():
    b = Brawler('titan')
    out = []
    for d in [0.5, 4.0, 12.0]:
        out.append(b.plan(d))
    out.append(b.plan(0.5, near_edge=True))
    total = 0
    for i in range(1, 5):
        total += i * i
    evens = [x * 2 for x in range(6) if x % 2 == 0]
    a, c = 3, 4
    dead = b.hit(40)
    name = f"{b.name}:{b.hp}"
    flag = None
    ok = flag is None and 2 <= a < c
    s = sum([1, 2, 3])
    return [out, total, evens, a + c, dead, name, ok, b.speed, b.punchiness, s, len(out), max(a, c), 7 // 2]

RESULT = run()
`;

test('py2js output runs and matches Python', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'py2js-'));
  const pyf = path.join(dir, 'sample.py'); fs.writeFileSync(pyf, PY);
  const js = execFileSync('python3', ['-I', path.join(ROOT, 'tools/port/py2js.py'), pyf], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  const want = JSON.parse(execFileSync('python3', ['-I', '-c', `import json,runpy; print(json.dumps(runpy.run_path(${JSON.stringify(pyf)})['RESULT']))`], { encoding: 'utf8' }));
  const got = new Function(js.replace(/^export /gm, '').replace(/^let RESULT;?$/m, '') + '\nreturn RESULT;')();
  assert.deepEqual(got, want);
});
