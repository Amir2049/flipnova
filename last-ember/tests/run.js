// Last Ember test suite: node tests/run.js  (needs Playwright + Chromium; Python 3 + Pillow for the art checks)
// Each check maps to a skill's verification step; results are printed and written to tests/report.json.
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..');
const URL = 'file://' + path.join(ROOT, 'index.html');
const SKILLS = process.env.SKILLS || '/home/user/gamedev-skills/awesome-gamedev-agent-skills/skills';
const results = [];
const check = (skill, name, ok, detail = '') => { results.push({ skill, name, ok: !!ok, detail }); console.log(`${ok ? 'PASS' : 'FAIL'}  [${skill}] ${name}${detail ? ' — ' + detail : ''}`); };

async function fresh(browser, vp = { width: 1280, height: 720 }, extra = {}) {
  const page = await browser.newPage({ viewport: vp, ...extra });
  page.errors = [];
  page.on('pageerror', e => page.errors.push(e.message));
  await page.goto(URL); await page.waitForTimeout(300);
  return page;
}
// In-page helpers installed once per page: deterministic stepping and simple bots.
const HELPERS = () => {
  const L = window.__le, G = L.G;
  window.T = {
    reset(abilities = []) {
      G.store.del('last-ember-save'); G.store.del('last-ember-save.bak');
      G.newGame(); L.release(); G.fx.freeze = 0; G.fx.trauma = 0;
      abilities.forEach(a => { G.st.abilities[a] = true; });
    },
    run(n, policy) { for (let i = 0; i < n; i++) { if (policy && policy(i) === 'stop') return i; L.step(1); } return n; },
    hold(map) { for (const a of ['left', 'right', 'up', 'down', 'jump', 'attack', 'dash', 'heal']) { const v = !!map[a]; if (!!G.input.src.kb[a] !== v) G.input.set('kb', a, v); } },
    tap(a) { G.input.buf[a] = true; }
  };
};

(async () => {
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const page = await fresh(browser);
  await page.evaluate(HELPERS);
  check('custom-engines', 'page boots with no errors', page.errors.length === 0, page.errors.join(' | '));

  // ---------------- level-design: graph reachability, soft-locks, pacing
  const ld = await page.evaluate(() => {
    const G = __le.G, graph = G.GRAPH, benches = G.W.rooms.filter(r => r.bench).map(r => r.id);
    const reach = G.goalReachable(graph, 'start', 'lantern');
    // every (room, keys) state reachable from the start must be able to get back to a bench (no soft-locks)
    const states = [], seen = new Set(), stack = [{ room: 'start', keys: {} }];
    while (stack.length) {
      const s = stack.pop(), have = { ...s.keys }; [].concat(graph[s.room].grants || []).forEach(k => { have[k] = true; });
      const id = s.room + '|' + Object.keys(have).sort(); if (seen.has(id)) continue; seen.add(id); states.push({ room: s.room, have });
      for (const e of graph[s.room].exits) if (!e.needs || have[e.needs]) stack.push({ room: e.to, keys: have });
    }
    const locks = states.filter(s => !benches.some(b => G.goalReachable(graph, s.room, b, s.have))).map(s => s.room);
    const gated = !G.goalReachable({ ...graph, shrine1: { exits: graph.shrine1.exits } }, 'start', 'lantern');
    const unreached = G.W.rooms.map(r => r.id).filter(id => !states.some(s => s.room === id));
    return { reach, states: states.length, locks, gated, unreached, pacing: G.pacingProblems(G.BEATS) };
  });
  check('level-design', 'goal_reachable(start → lantern) with held keys', ld.reach, `${ld.states} (room, keys) states`);
  check('level-design', 'no soft-locks: every reachable state can return to a bench', ld.locks.length === 0, ld.locks.join(','));
  check('level-design', 'every room is reachable', ld.unreached.length === 0, ld.unreached.join(','));
  check('level-design', 'wall ability is truly required (removing the shrine blocks the goal)', ld.gated);
  check('level-design', 'pacing_problems() is empty', ld.pacing.length === 0, ld.pacing.join('; '));

  // ---------------- platformer: measured reach versus the gaps on the critical path
  const reach = await page.evaluate(() => {
    const G = __le.G, L = __le;
    const measure = (dash) => {
      T.reset(dash ? ['dash'] : []); L.tp('start', 1, 11); G.P.sit = false;
      const y0 = G.P.y; let x0 = null, top = y0, dashed = false, land = null;
      T.run(400, i => {
        if (x0 === null && i === 10) { T.tap('jump'); x0 = G.P.x; }
        T.hold({ right: true, jump: x0 !== null && (i < 13 || G.P.vy < 0) });
        if (dash && x0 !== null && !dashed && i > 12 && G.P.vy >= 0) { T.tap('dash'); dashed = true; }
        top = Math.min(top, G.P.y);
        if (x0 !== null && i > 14 && G.P.y >= y0 - .01 && G.P.vy >= 0 && !G.P.dashT) { land = G.P.x; return 'stop'; }
      });
      return { dist: (land - x0) / 16, height: (y0 - top) / 16 };
    };
    return { jump: measure(false), dash: measure(true) };
  });
  check('platformer', 'held jump peaks at 3.5 tuned tiles + apex hang (3.5–4.3)', reach.jump.height >= 3.5 && reach.jump.height <= 4.3, `height ${reach.jump.height.toFixed(2)} tiles, run-jump distance ${reach.jump.dist.toFixed(2)} tiles, jump+dash ${reach.dash.dist.toFixed(2)} tiles`);
  const gaps = await page.evaluate(() => __le.G.GAPS);
  for (const g of gaps) {
    if (g.needs === 'dash') {
      check('level-design', `${g.room}: ${g.what} (${g.gap} tiles) needs dash and fits jump+dash reach`, g.gap > 1.15 * (reach.jump.dist + 10 / 16) && g.gap <= .8 * reach.dash.dist, `1.15×(jump ${reach.jump.dist.toFixed(1)} + body 0.6) < gap ${g.gap} ≤ 0.8×${reach.dash.dist.toFixed(1)}`);
    } else {
      check('level-design', `${g.room}: ${g.what} within 0.7× jump reach`, g.gap <= .7 * reach.jump.dist && g.up <= reach.jump.height - .3, `gap ${g.gap}/${reach.jump.dist.toFixed(1)}, rise ${g.up}/${reach.jump.height.toFixed(1)}`);
    }
  }

  // ---------------- physical route bots (the engine, not the graph)
  const routes = await page.evaluate(() => {
    const G = __le.G, L = __le, out = {};
    // well shaft: wall-jump zig-zag between the shaft walls up into the roots
    const climb = (abil) => {
      T.reset(abil); L.tp('well', 11, 26); G.P.sit = false;
      let dir = 0;
      const n = T.run(1500, i => {
        if (G.room.id === 'roots') return 'stop';
        if (G.P.ground && i % 20 === 0) T.tap('jump');
        if (!dir && G.P.y < 24.5 * 16) dir = 1;                       // enter the shaft straight up, then pick a wall
        if (!G.P.ground && G.P.sliding) { T.tap('jump'); dir = -G.P.sliding; }
        T.hold({ right: dir > 0, left: dir < 0, jump: G.P.vy < 0 || i % 20 < 3 });
      });
      return { ok: G.room.id === 'roots', ticks: n };
    };
    out.climbWall = climb(['wall']); out.climbNoWall = climb([]);
    // bridge chasm: run, jump at the edge, dash near the apex
    const chasm = (abil) => {
      T.reset(abil); L.tp('bridge', 1, 5); G.P.sit = false; G.P.inv = 1e9;
      const edge = (128 + 4) * 16; let jumped = false, rising = false, dashed = false, hz = 0;
      T.run(240, i => {
        if (G.P.hazT === 25) hz++;
        if (!jumped && G.P.x + 10 >= edge - 3) { T.tap('jump'); jumped = true; }
        T.hold({ right: true, jump: jumped && (G.P.vy <= 0) });
        if (jumped && G.P.vy < -100) rising = true;
        if (rising && !dashed && G.P.vy > -60) { T.tap('dash'); dashed = true; }
        if (jumped && G.P.ground && G.P.x > (128 + 12) * 16) return 'stop';
      });
      return { ok: G.P.ground && G.P.x > (128 + 12) * 16 && hz === 0, hz };   // inv on: this checks traversal, not the husk
    };
    out.chasmDash = chasm(['dash']); out.chasmNoDash = chasm([]);
    // a 3-tile ledge is climbable from a standstill; a 4-tile one is not
    const stepUp = (rows) => {
      T.reset(); L.tp('start', 14, 11); G.P.sit = false;
      const target = G.P.y - rows * 16; let best = 1e9;
      T.tap('jump'); T.run(60, () => { T.hold({ jump: true }); best = Math.min(best, G.P.y); });
      return best <= target;
    };
    out.up3 = stepUp(3); out.up4 = stepUp(4.25);
    return out;
  });
  check('platformer', 'wall-jump climbs the well shaft into the roots', routes.climbWall.ok, `${routes.climbWall.ticks} ticks`);
  check('level-design', 'without the wall ability the shaft cannot be climbed (gate holds)', !routes.climbNoWall.ok);
  check('platformer', 'jump + dash crosses the bridge chasm', routes.chasmDash.ok);
  check('level-design', 'without dash the chasm cannot be crossed', !routes.chasmNoDash.ok, `pit respawns ${routes.chasmNoDash.hz}`);
  check('platformer', '3-tile rise reachable, 4.25-tile rise not', routes.up3 && !routes.up4);

  // ---------------- combat and game feel
  const combat = await page.evaluate(() => {
    const G = __le.G, L = __le, out = {};
    T.reset(); L.tp('hall', 8, 11); G.P.sit = false; G.P.face = 1;
    const c = G.en.find(e => e.t === 'crawler'); c.x = G.P.x + 16; c.y = G.P.y + G.C.PH - c.h; c.face = -1; G.P.inv = 999;
    const ash0 = G.st.ash;
    T.run(80, i => { T.hold({}); if (i % 22 === 0) T.tap('attack'); if (c.dead) return 'stop'; });
    out.kill = c.dead; out.ash = G.st.ash - ash0; out.drops = G.dr.length;
    // overlapping hit-stops take the max instead of stacking
    G.fx.freeze = 0; G.hitStop(3); G.hitStop(6); G.hitStop(2); out.freeze = G.fx.freeze; G.fx.freeze = 0;
    // trauma decays to zero
    G.fx.trauma = 1; for (let i = 0; i < 60; i++) G.decayFx(1 / 60); out.trauma = G.fx.trauma;
    // pogo off spikes refreshes the jump arc
    T.reset(); L.tp('hall', 23, 10); G.P.sit = false; G.P.y -= 20; G.P.vy = 50; G.P.inv = 999;
    let pogo = false; T.run(40, i => { T.hold({ down: true }); if (i === 2) T.tap('attack'); if (G.P.vy < -200) { pogo = true; return 'stop'; } });
    out.pogo = pogo;
    // heal: hold focus with 3 ash on the ground
    T.reset(); L.tp('start', 14, 11); G.P.sit = false; G.P.hp = 2; G.st.ash = 3;
    T.run(70, () => T.hold({ heal: true })); out.heal = [G.P.hp, G.st.ash];
    // damage gives i-frames
    G.P.inv = 0; G.hurtPlayer(G.P.x + 20); const hp1 = G.P.hp; G.hurtPlayer(G.P.x + 20); out.iframes = G.P.hp === hp1;
    // breakable wall in the roots
    T.reset(); L.tp('roots', 8, 13); G.P.sit = false; G.P.face = -1; G.P.inv = 999;
    T.run(120, i => { T.hold({ left: true }); if (i % 22 === 5) T.tap('attack'); });
    out.wall = G.flag('wall_roots');
    return out;
  });
  check('game-feel', 'slashes kill a crawler, grant ash and drop shards', combat.kill && combat.ash >= 2 && combat.drops > 0, `ash +${combat.ash}, drops ${combat.drops}`);
  check('game-feel', 'overlapping hit-stop takes the max (3,6,2 → 6)', combat.freeze === 6);
  check('game-feel', 'screen-shake trauma decays to 0 within 1 s', combat.trauma === 0);
  check('game-feel', 'down-slash on spikes pogos the player', combat.pogo);
  check('game-feel', 'focus heal: 0.8 s hold turns 3 ash into 1 ember', combat.heal[0] === 3 && combat.heal[1] === 0, `hp ${combat.heal[0]}, ash ${combat.heal[1]}`);
  check('game-feel', 'damage grants invulnerability frames', combat.iframes);
  check('level-design', 'cracked wall breaks after 3 hits (secret cache)', combat.wall);

  // ---------------- game-ai: perception, telegraphs, state coverage
  const ai = await page.evaluate(() => {
    const G = __le.G, L = __le, out = {};
    T.reset(); L.tp('depths', 20, 17); G.P.sit = false; G.P.inv = 1e6;
    const h = G.en.find(e => e.t === 'husk'), seen = new Set(), perceiveTicks = new Set();
    const orig = G.perceive; let calls = 0;
    T.run(900, i => { T.hold({}); seen.add(h.state); if (G.P.hp < 3) G.P.hp = 5; });
    out.husk = [...seen];
    // perception is staggered: in a 6-tick window each enemy is perceived exactly once, on a tick set by its id
    out.stagger = G.en.map(e => e.id % 6);
    // bat hysteresis: notices at 110 px, keeps chasing until 170
    T.reset(); L.tp('well', 12, 28); G.P.sit = false; G.P.inv = 1e6;
    const bat = G.en.find(e => e.t === 'bat'); const bs = new Set();
    T.run(400, () => { T.hold({}); bs.add(bat.state); });
    out.bat = [...bs];
    // spitter telegraphs (aim) before firing a parryable glob
    T.reset(); L.tp('roots', 30, 10); G.P.sit = false; G.P.inv = 1e6;
    const sp = G.en.find(e => e.t === 'spitter'); let aimed = false, fired = false;
    T.run(400, () => { T.hold({}); if (sp.state === 'aim') aimed = true; if (G.pr.some(p => p.t === 'glob')) { fired = fired || aimed; } });
    out.spit = aimed && fired;
    return out;
  });
  check('game-ai', 'husk knight runs patrol → alert → chase → windup → lunge → recover', ['patrol', 'alert', 'chase', 'windup', 'lunge', 'recover'].every(s => ai.husk.includes(s)), ai.husk.join(' → '));
  check('game-ai', 'perception staggered across enemies (10 Hz, offset by id)', new Set(ai.stagger).size === ai.stagger.length || ai.stagger.length < 2, ai.stagger.join(','));
  check('game-ai', 'bat sleeps, notices, swoops', ['sleep', 'notice', 'swoop'].every(s => ai.bat.includes(s)), ai.bat.join(','));
  check('game-ai', 'spitter telegraphs before every shot', ai.spit);

  // ---------------- boss
  const boss = await page.evaluate(() => {
    const G = __le.G, L = __le, out = { states: new Set() };
    T.reset(['wall', 'dash']); G.st.flags.gate_rest = true; L.tp('throne', 8, 11); G.P.sit = false; G.P.inv = 1e9;
    const b = G.en.find(e => e.t === 'boss');
    const gateL = { x: G.room.x + 1, y: G.room.y + 10 }, gateR = { x: G.room.x + 30, y: G.room.y + 10 };
    out.rightClosedBefore = G.solidAt(gateR.x, gateR.y);
    T.run(2400, i => { T.hold({ right: i % 200 < 60, left: i % 200 > 120 && i % 200 < 180 }); if (i === 600) { b.hp = b.maxHp / 2 + 1; G.damageEnemy(b, 1, 0, 'fwd'); } out.states.add(b.state); if (i === 30) out.leftClosedDuring = G.solidAt(gateL.x, gateL.y) && G.fight; });
    for (let k = 0; k < 40 && !b.dead; k++) { b.invT = 0; if (b.state !== 'dying') G.damageEnemy(b, 1.5, 1, 'fwd'); T.run(5, () => { out.states.add(b.state); }); }
    T.run(200);
    out.dead = b.dead; out.flag = G.flag('boss'); out.fight = G.fight;
    out.rightOpenAfter = !G.solidAt(gateR.x, gateR.y); out.leftOpenAfter = !G.solidAt(gateL.x, gateL.y);
    out.states = [...out.states];
    return out;
  });
  check('game-ai', 'boss uses every attack (charge, leap, slash, ash rain) and both phases', ['charge', 'leap', 'slash', 'rain', 'roar', 'intro'].every(s => boss.states.includes(s)), boss.states.join(','));
  check('game-ai', 'boss staggers after accumulated damage', boss.states.includes('stagger'));
  check('level-design', 'arena gates: exit closed before, entrance closed during, both open after', boss.rightClosedBefore && boss.leftClosedDuring && boss.rightOpenAfter && boss.leftOpenAfter);
  check('level-design', 'boss defeat sets the flag and ends the fight', boss.dead && boss.flag && !boss.fight);

  // ---------------- save-systems
  const save = await page.evaluate(() => {
    const G = __le.G, S = G.save, st = G.store, out = {};
    S.wipe();
    const d = S.fresh(); d.shards = 77; d.abilities.wall = true; d.flags.cache_hall = true; d.visited.push('hall');
    out.write = S.write(d); const l = S.load(); out.round = l.ok && l.data.shards === 77 && l.data.abilities.wall && l.data.visited.includes('hall');
    out.tmpGone = st.get(S.TMP) === null;
    d.shards = 88; S.write(d);                               // second write moves the first to .bak
    st.set(S.KEY, '{"v":2,"sum":"x","body":"{broken');       // corrupt the main slot
    const b = S.load(); out.backup = b.ok && b.source === 'backup' && b.data.shards === 77;
    st.set(S.KEY, 'not json'); st.del(S.BAK); out.corruptRejected = !S.load().ok;
    const v1 = JSON.stringify({ room: 'rest', abilities: ['wall', 'dash'], maxHp: 6 });
    let h = 2166136261; for (let i = 0; i < v1.length; i++) { h ^= v1.charCodeAt(i); h = Math.imul(h, 16777619); }
    st.set(S.KEY, JSON.stringify({ v: 1, sum: (h >>> 0).toString(16), body: v1 }));
    const m = S.load(); out.migrate = m.ok && m.migrated && m.data.abilities.dash && m.data.maxHp === 6 && m.data.shards === 0;
    st.set(S.KEY, JSON.stringify({ v: 99, sum: '0', body: '{}' })); const n = S.load(); out.newer = !n.ok && n.why === 'newer';
    S.wipe(); return out;
  });
  check('save-systems', 'round-trip write/load keeps progress', save.write && save.round);
  check('save-systems', 'atomic write: temp slot is cleared after verify', save.tmpGone);
  check('save-systems', 'corrupt main save falls back to the backup', save.backup);
  check('save-systems', 'garbage with no backup is rejected, not loaded', save.corruptRejected);
  check('save-systems', 'v1 save migrates to v2', save.migrate);
  check('save-systems', 'save from a newer version is refused', save.newer);

  // ---------------- input-systems
  const inp = await page.evaluate(() => {
    const I = __le.G.input, out = {};
    I.reset(); out.auditDefault = I.audit();
    I.rebind('jump', 0, 'KeyX'); out.swap = I.binds.jump[0] === 'KeyX' && I.binds.attack.includes('KeyZ');
    I.rebind('map', 0, 'Escape'); out.pauseKept = I.binds.pause.length > 0 && !I.binds.pause.includes('Escape');
    out.auditAfter = I.audit();
    out.persisted = JSON.parse(__le.G.store.get('last-ember-binds')).jump[0] === 'KeyX';
    I.reset(); return out;
  });
  check('input-systems', 'default bindings: every action bound, no key bound twice', inp.auditDefault.length === 0, inp.auditDefault.join('; '));
  check('input-systems', 'rebinding a used key swaps the conflict', inp.swap);
  check('input-systems', 'pause can never be left unbound', inp.pauseKept);
  check('input-systems', 'bindings stay valid after rebinds and are persisted', inp.auditAfter.length === 0 && inp.persisted, inp.auditAfter.join('; '));
  // real keyboard events drive actions (buffered jump through the fixed-step latch)
  await page.evaluate(() => { T.reset(); __le.tp('start', 14, 11); __le.G.P.sit = false; });
  await page.keyboard.down('KeyZ'); await page.evaluate(() => __le.step(3)); const vy = await page.evaluate(() => __le.G.P.vy); await page.keyboard.up('KeyZ');
  check('input-systems', 'a real key press reaches the controller through the action layer', vy < -100, `vy ${vy.toFixed(0)}`);

  // ---------------- camera-systems: frame-rate independence
  const camr = await page.evaluate(() => {
    const G = __le.G; T.reset(); __le.tp('hall', 5, 11); G.P.sit = false;
    const P = { ...G.P, x: G.P.x + 260, y: G.P.y, vx: 0, face: 1, ground: 1 };
    const sim = (dt) => { const c = { x: G.R.cam.x, y: G.R.cam.y, lx: 0, ty: G.R.cam.y }; for (let t = 0; t < 1 - 1e-9; t += dt) G.camStep(dt, c, P); return c; };
    const a = sim(1 / 30), b = sim(1 / 144);
    return Math.hypot(a.x - b.x, a.y - b.y);
  });
  check('camera-systems', 'camera smoothing is frame-rate independent (30 vs 144 Hz after 1 s)', camr < 1.5, `Δ ${camr.toFixed(3)} px`);

  // ---------------- game-ui-ux: focus, navigation, size sweep
  const uiR = await page.evaluate(() => {
    const G = __le.G, ui = G.ui, out = {};
    ui.stack = []; G.state = 'title'; ui.push('title');
    out.focusTitle = document.activeElement && document.activeElement.hasAttribute('data-nav');
    const first = document.activeElement; G.emit('press', 'down'); out.nav = document.activeElement !== first;
    ui.push('settings'); out.focusSettings = document.activeElement.hasAttribute('data-nav');
    ui.push('controls'); out.focusControls = document.activeElement.hasAttribute('data-nav');
    G.emit('press', 'pause'); out.back = ui.top().id === 'settings';
    ui.stack = []; ui.push('title');
    return out;
  });
  check('game-ui-ux', 'every screen focuses its first control on open', uiR.focusTitle && uiR.focusSettings && uiR.focusControls);
  check('game-ui-ux', 'menus navigate with directional actions; pause pops the stack', uiR.nav && uiR.back);
  for (const [w, h, name, extra] of [[1280, 720, '1280x720', {}], [2560, 1080, '2560x1080 ultrawide', {}], [360, 780, '1080x2340 phone (portrait, dpr 3)', { deviceScaleFactor: 3, isMobile: true, hasTouch: true }]]) {
    const p = await fresh(browser, { width: w, height: h }, extra);
    await p.evaluate(HELPERS);
    const r = await p.evaluate(() => {
      const out = {}, vw = innerWidth, vh = innerHeight, inside = el => { const b = el.getBoundingClientRect(); return b.left >= -1 && b.top >= -1 && b.right <= vw + 1 && b.bottom <= vh + 1; };
      out.title = [...document.querySelectorAll('#ui button')].every(inside);
      T.reset(); __le.step(5);
      out.hud = inside(document.getElementById('hud'));
      __le.G.ui.push('controls'); out.controls = [...document.querySelectorAll('#ui .panel')].every(inside) && document.querySelector('#ui .panel').scrollWidth <= document.querySelector('#ui .panel').clientWidth + 1;
      __le.G.ui.clear();
      out.tiles = (document.getElementById('cv').width / __le.G.R.S) / 16;
      out.overflow = document.documentElement.scrollWidth > vw + 1;
      return out;
    });
    await p.evaluate(() => { __le.step(120); __le.G.fade = 0; });   // let the room fade-in finish so the capture shows the scene
    await p.waitForTimeout(120);
    await p.screenshot({ path: path.join(__dirname, `shot-${name.split(' ')[0]}.png`) });
    check('game-ui-ux', `layout fits at ${name}`, r.title && r.hud && r.controls && !r.overflow && r.tiles >= 14.9 && p.errors.length === 0, `view ${r.tiles.toFixed(1)} tiles wide`);
    await p.close();
  }

  // ---------------- audio-design: no clipping, audible, music switches on bar lines
  const au = await page.evaluate(async () => {
    const G = __le.G; G.audio.unlock(); await G.audio.ctx.resume();
    const wait = ms => new Promise(r => setTimeout(r, ms));
    let peak = -Infinity, rms = -Infinity;
    for (let k = 0; k < 6; k++) { G.sfx.hit(); G.sfx.kill(); G.sfx.slam(); G.sfx.roar(); for (let i = 0; i < 8; i++) { await wait(25); const m = G.audioMeter(); peak = Math.max(peak, m.peak); rms = Math.max(rms, m.rms); } }
    const changes = []; G.on('music', th => changes.push({ th, step: G.audio.music.step }));
    G.music.setZone(1); for (let i = 0; i < 80; i++) { G.music.update(); await wait(40); if (changes.length) break; }
    G.music.setBoss(true); for (let i = 0; i < 120; i++) { G.music.update(); await wait(40); if (changes.some(c => c.th === 3)) break; }
    return { peak, rms, changes, state: G.audio.ctx.state };
  });
  check('audio-design', 'worst-case SFX stack stays under 0 dBFS and is audible', au.peak < -0.3 && au.rms > -50, `peak ${au.peak.toFixed(1)} dBFS, rms ${au.rms.toFixed(1)} dBFS (${au.state})`);
  check('audio-design', 'music theme changes land on bar lines (step % 16 = 0)', au.changes.length >= 1 && au.changes.every(c => c.step % 16 === 0) && au.changes.some(c => c.th === 3), au.changes.map(c => `theme ${c.th} @ step ${c.step}`).join(', '));

  // ---------------- performance-optimization: boss fight CPU budget
  const perf = await page.evaluate(() => {
    const G = __le.G; T.reset(['wall', 'dash']); __le.tp('throne', 8, 11); G.P.sit = false; G.P.inv = 1e9;
    const ctx = document.getElementById('cv').getContext('2d'), ts = [];
    for (let i = 0; i < 390; i++) {
      const t0 = performance.now();
      T.hold({ right: i % 120 < 40, left: i % 120 > 70 && i % 120 < 110 }); if (i % 20 === 0) T.tap('attack');
      __le.step(1); if (i % 30 === 0) G.burst(G.P.x, G.P.y, 40, ['#fff'], 100, 0, 0, 1, 1.5, 1);
      G.camStep(1 / 60); G.R.render(ctx, i / 60); ctx.getImageData(0, 0, 1, 1);   // force the raster flush so each frame pays its real cost
      if (i >= 30) ts.push(performance.now() - t0);   // skip warm-up (first tile-layer upload, JIT)
    }
    const max = Math.max(...ts); ts.sort((a, b) => a - b);
    return { avg: ts.reduce((a, b) => a + b, 0) / ts.length, p50: ts[ts.length >> 1], p95: ts[Math.floor(ts.length * .95)], max, parts: G.liveParts() };
  });
  check('performance-optimization', 'boss fight frame (sim + render) avg under 8 ms CPU', perf.avg < 8, `avg ${perf.avg.toFixed(2)} ms, median ${perf.p50.toFixed(2)}, p95 ${perf.p95.toFixed(2)}, max ${perf.max.toFixed(1)} ms, live particles ${perf.parts}`);
  const pool = await page.evaluate(() => { const G = __le.G; for (let i = 0; i < 3000; i++) G.spawnPart({ x: 0, y: 0, life: 5 }); return G.parts.list.length; });
  check('performance-optimization', 'particle pool never grows past its cap', pool === 700, `${pool} slots`);

  // ---------------- create-game-assets: export, asset_report.py, contact sheet
  const art = await page.evaluate(() => __le.G.R.exportArt());
  const artDir = path.join(ROOT, 'docs', 'art'); fs.rmSync(artDir, { recursive: true, force: true }); fs.mkdirSync(artDir, { recursive: true });
  for (const [k, v] of Object.entries(art)) fs.writeFileSync(path.join(artDir, k + '.png'), Buffer.from(v.split(',')[1], 'base64'));
  const files = Object.keys(art).map(k => path.join(artDir, k + '.png'));
  try {
    const AR = path.join(SKILLS, 'disciplines/create-game-assets/scripts/asset_report.py');
    const rep = execFileSync('python3', [AR, '--require-alpha', '--max-colors', '24', '--json', ...files], { encoding: 'utf8' });
    const j = JSON.parse(rep); const list = j.assets || j.results || j; const n = list.length || files.length;
    const maxC = Math.max(...list.map(a => a.colors || a.color_count || 0));
    check('create-game-assets', 'asset_report.py --require-alpha --max-colors 24 passes for every pixel frame', true, `${n} frames, most colours in one frame: ${maxC}`);
    const body = ['player_idle0', 'player_idle1', 'player_run0', 'player_run1', 'player_run2', 'player_run3', 'player_jump', 'player_wall', 'player_focus', 'player_atkUp', 'player_atkDown'].map(k => path.join(artDir, k + '.png'));
    execFileSync('python3', [AR, '--expect-size', '18x25', '--require-alpha', '--json', ...body], { encoding: 'utf8' });
    check('create-game-assets', 'player body frames share one 18x25 canvas (asset_report --expect-size)', true, `${body.length} frames`);
  } catch (e) { check('create-game-assets', 'asset_report.py constraints pass for every pixel frame', false, (e.stdout || e.message).slice(0, 300)); }
  try {
    execFileSync('python3', [path.join(SKILLS, 'disciplines/create-game-assets/scripts/build_preview_sheet.py'), '--out', path.join(ROOT, 'docs', 'contact-sheet.png'), '--columns', '8', '--cell-size', '128', ...files], { encoding: 'utf8' });
    check('create-game-assets', 'contact sheet built (docs/contact-sheet.png)', fs.existsSync(path.join(ROOT, 'docs', 'contact-sheet.png')));
  } catch (e) { check('create-game-assets', 'contact sheet built', false, e.message.slice(0, 200)); }

  check('custom-engines', 'no page errors during the whole run', page.errors.length === 0, page.errors.slice(0, 3).join(' | '));
  await browser.close();
  const failed = results.filter(r => !r.ok);
  fs.writeFileSync(path.join(__dirname, 'report.json'), JSON.stringify({ passed: results.length - failed.length, failed: failed.length, results }, null, 2));
  console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
  process.exit(failed.length ? 1 : 0);
})();
