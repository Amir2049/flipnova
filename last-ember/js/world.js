'use strict';
// World data: rooms laid out on one world tile grid (level-design skill: room graph + beats live
// next to the level as data, and the checks in tests/ read them).
(function () {
const G = window.G || (window.G = {});

// Tiles: '#' rock, '.' air, '=' one-way plank, '^' floor spikes, 'G' flag gate, 'g' arena gate, 'W' breakable wall
const WORLD = { x0: 0, y0: -16, w: 260, h: 60 };

const ZONES = [
  { name: 'أطلال الرماد', amb: .55, sky: ['#0d1020', '#1c2238'], far: '#161b30', mid: '#10142a', g: '#3a3f55', gd: '#262a3d', top: '#8a93b8', topd: '#4e5677', glow: '#ffb35c' },
  { name: 'جذور الفطر', amb: .7, sky: ['#04121a', '#0b2a33'], far: '#0b2028', mid: '#06161d', g: '#23434a', gd: '#163036', top: '#4fe0c8', topd: '#23907f', glow: '#5ff0e0' },
  { name: 'عرش الرماد', amb: .5, sky: ['#1a0806', '#3a140d'], far: '#2a0f0b', mid: '#1c0907', g: '#4a2f2a', gd: '#2f1d1a', top: '#ff8a4a', topd: '#9a4227', glow: '#ff6a2a' }
];

// Each room: id, name, zone, origin (world tiles), size, build(a) in local tiles.
// a.carve/box/row/set write tiles; a.ent adds entities; a.gate registers flag-driven tiles.
const ROOMS = [
  { id: 'start', name: 'مهد الجمرة', zone: 0, o: [0, 12], w: 30, h: 14, bench: true, build(a) {
    a.carve(1, 2, 28, 11); a.carve(29, 9, 29, 11);
    a.box(18, 10, 22, 11); a.row(9, 12, 9, '=');
    a.ent('bench', 5, 11); a.ent('sign', 10, 11, { text: 'اضغط {attack} للضرب و{jump} للقفز' });
    a.ent('sign', 25, 11, { text: 'اقترب من الفانوس واضغط {up} لتستريح وتحفظ' });
  }},
  { id: 'hall', name: 'قاعة الأطلال', zone: 0, o: [30, 12], w: 50, h: 14, build(a) {
    a.carve(1, 2, 48, 11); a.carve(0, 9, 0, 11); a.carve(49, 9, 49, 11);
    a.ent('crawler', 12, 11);
    a.box(16, 10, 17, 11);
    a.row(21, 26, 11, '^'); a.row(19, 28, 9, '=');
    a.ent('cache', 24, 8, { flag: 'cache_hall' });
    a.ent('crawler', 34, 11);
    a.box(43, 5, 46, 5); a.ent('vessel', 44, 4, { flag: 'vessel_hall' });
    a.ent('sign', 4, 11, { text: 'اضغط {down} في الهواء مع الضرب لترتدّ عن الأعداء والأشواك' });
  }},
  { id: 'well', name: 'البئر العميق', zone: 0, o: [80, 0], w: 24, h: 40, build(a) {
    a.carve(0, 21, 7, 23); a.carve(5, 24, 7, 24);
    a.carve(1, 25, 22, 37); a.carve(10, 0, 12, 24);
    a.carve(0, 35, 0, 37); a.carve(23, 35, 23, 37);
    a.row(5, 12, 27, '='); a.row(9, 12, 29, '='); a.row(13, 16, 32, '='); a.row(17, 20, 35, '=');
    a.row(10, 12, 12, '=');
    a.ent('crawler', 6, 37); a.ent('bat', 19, 25);
    a.ent('sign', 15, 37, { text: 'الطريق إلى الأعلى يحتاج إلى التشبّث بالجدران' });
  }},
  { id: 'shrine1', name: 'ضريح التشبّث', zone: 0, o: [60, 26], w: 20, h: 14, build(a) {
    a.carve(1, 4, 18, 11); a.carve(19, 9, 19, 11);
    a.box(12, 7, 13, 11); a.box(16, 5, 17, 11);
    a.ent('cache', 16, 4, { flag: 'cache_shrine1' });
    a.ent('shrine', 5, 11, { ability: 'wall' });
  }},
  { id: 'rest', name: 'ملاذ التاجر', zone: 0, o: [104, 24], w: 24, h: 16, bench: true, build(a) {
    a.carve(1, 2, 22, 13); a.carve(0, 11, 0, 13); a.carve(23, 11, 23, 13); a.carve(23, 4, 23, 6);
    a.box(19, 7, 22, 7); a.gate(23, 4, 23, 6, 'gate_rest', 'G');
    a.row(13, 15, 11, '='); a.row(16, 18, 8, '=');
    a.ent('bench', 4, 13); a.ent('merchant', 9, 13);
    a.ent('sign', 20, 6, { text: 'بوابة مغلقة من الجهة الأخرى' });
  }},
  { id: 'roots', name: 'جذور الفطر', zone: 1, o: [80, -16], w: 50, h: 16, build(a) {
    a.carve(1, 2, 48, 13); a.carve(10, 14, 12, 15); a.carve(49, 10, 49, 12);
    a.fill(6, 2, 6, 10, '#'); a.gate(6, 11, 6, 13, 'wall_roots', 'W');
    a.ent('cache', 3, 13, { flag: 'cache_roots' });
    a.box(18, 11, 24, 13); a.ent('spitter', 21, 10);
    a.ent('bat', 28, 3); a.ent('bat', 39, 3);
    a.row(30, 35, 13, '^'); a.row(29, 36, 11, '=');
    a.ent('crawler', 43, 13);
  }},
  { id: 'depths', name: 'أعماق الفطر', zone: 1, o: [130, -16], w: 40, h: 32, build(a) {
    a.carve(1, 1, 38, 29); a.carve(10, 30, 12, 31); a.carve(0, 10, 0, 12);
    a.box(1, 13, 14, 14); a.row(15, 17, 16, '=');
    a.box(18, 18, 33, 19);
    a.row(34, 37, 27, '='); a.row(34, 37, 24, '='); a.row(34, 37, 21, '=');
    a.box(22, 13, 26, 13); a.ent('vessel', 24, 12, { flag: 'vessel_depths' });
    a.ent('husk', 27, 17); a.ent('spitter', 20, 29); a.ent('bat', 26, 23); a.ent('crawler', 30, 29);
    a.ent('sign', 8, 29, { text: 'سقوط بلا عودة… استعد' });
  }},
  { id: 'shrine2', name: 'ضريح الاندفاع', zone: 1, o: [128, 16], w: 24, h: 16, build(a) {
    a.carve(1, 1, 22, 14); a.carve(12, 0, 14, 0); a.carve(0, 12, 0, 14);
    a.row(5, 8, 12, '='); a.row(15, 18, 12, '=');
    a.ent('lever', 2, 14, { flag: 'gate_rest' });
    a.arena('arena_shrine2', [['husk', 7, 14], ['husk', 17, 14]], ['shrine', 12, 14, { ability: 'dash' }]);
  }},
  { id: 'bridge', name: 'جسر الرماد', zone: 2, o: [128, 32], w: 60, h: 12, build(a) {
    a.carve(0, 1, 59, 11);
    a.box(0, 6, 3, 11); a.box(12, 6, 22, 11);
    a.box(26, 7, 27, 11); a.box(31, 6, 32, 11); a.box(36, 5, 37, 11);
    a.box(41, 6, 59, 11); a.row(45, 46, 5, '^');
    a.ent('sign', 2, 5, { text: 'هوّة واسعة: اقفز ثم اندفع بـ {dash}' });
    a.ent('husk', 18, 5); a.ent('bat', 30, 2); a.ent('spitter', 52, 5);
  }},
  { id: 'ante', name: 'ردهة العرش', zone: 2, o: [188, 32], w: 20, h: 12, bench: true, build(a) {
    a.carve(1, 2, 18, 5); a.carve(0, 3, 0, 5); a.carve(19, 3, 19, 5);
    a.ent('bench', 9, 5); a.ent('sign', 15, 5, { text: 'الحارس ينتظر خلف البوابة' });
  }},
  { id: 'throne', name: 'عرش الرماد', zone: 2, o: [208, 26], w: 32, h: 13, boss: true, build(a) {
    a.carve(1, 1, 30, 11); a.carve(0, 9, 0, 11); a.carve(31, 9, 31, 11);
    a.gate(1, 9, 1, 11, 'fight', 'g'); a.gate(30, 9, 30, 11, 'boss', 'G');
    a.row(7, 10, 9, '='); a.row(21, 24, 9, '=');
    a.ent('boss', 16, 11, { flag: 'boss' });
  }},
  { id: 'lantern', name: 'الفانوس العظيم', zone: 2, o: [240, 26], w: 20, h: 13, build(a) {
    a.carve(1, 1, 18, 11); a.carve(0, 9, 0, 11);
    a.ent('great', 13, 11);
  }}
];

// Room graph for the reachability check (exits as the player can use them).
const GRAPH = {
  start: { exits: [{ to: 'hall' }] },
  hall: { exits: [{ to: 'start' }, { to: 'well' }] },
  well: { exits: [{ to: 'hall' }, { to: 'shrine1' }, { to: 'rest' }, { to: 'roots', needs: 'wall' }] },
  shrine1: { exits: [{ to: 'well' }], grants: 'wall' },
  rest: { exits: [{ to: 'well' }, { to: 'bridge', needs: 'dash' }, { to: 'shrine2', needs: 'gate_rest' }] },
  roots: { exits: [{ to: 'well' }, { to: 'depths' }] },
  depths: { exits: [{ to: 'roots' }, { to: 'shrine2' }] },
  shrine2: { exits: [{ to: 'rest', needs: 'gate_rest' }], grants: ['dash', 'gate_rest'] },
  bridge: { exits: [{ to: 'rest' }, { to: 'ante' }] },
  ante: { exits: [{ to: 'bridge' }, { to: 'throne' }] },
  throne: { exits: [{ to: 'ante' }, { to: 'lantern', needs: 'boss' }], grants: 'boss' },
  lantern: { exits: [{ to: 'throne' }] }
};
// Golden path pacing (intensity 0..1). Checked by tests/run.js (pacing_problems).
const BEATS = [
  { room: 'start', type: 'teach', intensity: .1 }, { room: 'hall', type: 'teach', intensity: .35 },
  { room: 'well', type: 'explore', intensity: .3 }, { room: 'shrine1', type: 'rest', intensity: .1 },
  { room: 'roots', type: 'combat', intensity: .5 }, { room: 'depths', type: 'combat', intensity: .7 },
  { room: 'shrine2', type: 'arena', intensity: .8 }, { room: 'rest', type: 'rest', intensity: .15 },
  { room: 'bridge', type: 'gauntlet', intensity: .8 }, { room: 'ante', type: 'rest', intensity: .1 },
  { room: 'throne', type: 'climax', intensity: 1 }, { room: 'lantern', type: 'rest', intensity: 0 }
];
// Required gaps on the critical path, in tiles, and what crosses them (checked against measured reach).
const GAPS = [
  { room: 'hall', what: 'pillar step', up: 2, gap: 0, needs: 'jump' },
  { room: 'well', what: 'plank stairs', up: 3, gap: 0, needs: 'jump' },
  { room: 'rest', what: 'plank to shelf', up: 3, gap: 0, needs: 'jump' },
  { room: 'bridge', what: 'pillars', up: 1, gap: 3, needs: 'jump' },
  { room: 'bridge', what: 'chasm', up: 0, gap: 8, needs: 'dash' },
  { room: 'depths', what: 'stairs', up: 3, gap: 1, needs: 'jump' }
];

function buildWorld() {
  const W = WORLD.w, H = WORLD.h;
  const tiles = new Array(W * H).fill('#');
  const flagAt = new Map();
  const rooms = ROOMS.map(def => {
    const r = { def, id: def.id, name: def.name, zone: def.zone, x: def.o[0], y: def.o[1], w: def.w, h: def.h, ents: [], arena: null, bench: !!def.bench, boss: !!def.boss };
    const idx = (lx, ly) => { const wx = r.x + lx - WORLD.x0, wy = r.y + ly - WORLD.y0; return (wx < 0 || wy < 0 || wx >= W || wy >= H || lx < 0 || ly < 0 || lx >= r.w || ly >= r.h) ? -1 : wy * W + wx; };
    const a = {
      fill(x0, y0, x1, y1, c) { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const i = idx(x, y); if (i >= 0) tiles[i] = c; } },
      carve(x0, y0, x1, y1) { a.fill(x0, y0, x1, y1, '.'); },
      box(x0, y0, x1, y1) { a.fill(x0, y0, x1, y1, '#'); },
      row(x0, x1, y, c) { a.fill(x0, y, x1, y, c); },
      set(x, y, c) { a.fill(x, y, x, y, c); },
      gate(x0, y0, x1, y1, flag, c) { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const i = idx(x, y); if (i >= 0) { tiles[i] = c; flagAt.set(i, flag); } } },
      ent(t, x, y, p = {}) { r.ents.push({ t, x: r.x + x, y: r.y + y, ...p }); },
      arena(flag, foes, reward) { r.arena = { flag, foes: foes.map(([t, x, y]) => ({ t, x: r.x + x, y: r.y + y })), reward: { t: reward[0], x: r.x + reward[1], y: r.y + reward[2], ...reward[3] } }; }
    };
    def.build(a);
    return r;
  });
  return { tiles, flagAt, rooms, w: W, h: H, x0: WORLD.x0, y0: WORLD.y0 };
}

// Level-design Pattern 3: search (room, held keys) states.
function goalReachable(graph, start, goal, haveInit = {}) {
  const pending = [{ room: start, keys: { ...haveInit } }], seen = new Set();
  while (pending.length) {
    const s = pending.pop(), have = { ...s.keys }, info = graph[s.room] || {};
    [].concat(info.grants || []).forEach(k => { have[k] = true; });
    const id = s.room + '|' + Object.keys(have).sort().join(',');
    if (seen.has(id)) continue;
    seen.add(id);
    if (s.room === goal) return true;
    for (const e of info.exits || []) if (!e.needs || have[e.needs]) pending.push({ room: e.to, keys: have });
  }
  return false;
}
function pacingProblems(beats, high = .7, maxHighRun = 2) {
  const out = []; let run = 0;
  beats.forEach((b, i) => {
    run = b.intensity >= high ? run + 1 : 0;
    if (run > maxHighRun) out.push(`${b.room}: ${run} high-intensity beats in a row`);
    if (b.type === 'climax' && (i === 0 || beats[i - 1].type !== 'rest')) out.push(`${b.room}: no rest beat right before the climax`);
  });
  if (beats.length && beats[0].type !== 'teach') out.push(`${beats[0].room}: does not open with a teach beat`);
  return out;
}

G.WORLD = WORLD; G.ZONES = ZONES; G.ROOMS = ROOMS; G.GRAPH = GRAPH; G.BEATS = BEATS; G.GAPS = GAPS;
G.buildWorld = buildWorld; G.goalReachable = goalReachable; G.pacingProblems = pacingProblems;
})();
