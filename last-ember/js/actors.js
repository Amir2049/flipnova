'use strict';
// Actors: tile collision, player controller (platformer skill constants), combat, enemy FSMs with
// staggered perception (game-ai skill), the Ash Warden boss, projectiles, drops and interactables.
(function () {
const G = window.G;
const TS = 16, DT = 1 / 60, NEVER = -1e9;
// platformer skill: jump_tuner.py --height 3.5 --apex-time 0.36 --tile 16 --tick 60 --run-speed 7 --integrator half
const C = G.C = {
  RUN: 112, ACC: 1700, DEC: 2300, AIRM: .65,
  G_RISE: 864, G_FALL: 1555, VJ: 311, CUT: .5, HANG: .5, HANG_V: .4 * 311, MAXF: 320,
  COY: 6, BUF: 7, WALL_COY: 6, SLIDE: 64, WJ_X: 140, WJ_Y: 278, WLOCK: 8,
  DASH_V: 320, DASH_T: 12, DASH_BUF: 5, DASH_END: .55, DASH_CD: 24,
  PW: 10, PH: 14, INV: 60, HEAL_T: 48, ASH_MAX: 9, ASH_COST: 3
};

// ---------- tiles
G.tileAt = (tx, ty) => {
  const w = G.W, x = tx - w.x0, y = ty - w.y0;
  if (x < 0 || x >= w.w || y < 0) return '#';
  if (y >= w.h) return '.';
  return w.tiles[y * w.w + x];
};
G.flag = f => !!(G.st && (G.st.flags[f] || G.st.abilities[f]));
G.solidAt = (tx, ty) => {
  const c = G.tileAt(tx, ty);
  if (c === '#') return true;
  if (c === 'G' || c === 'W') { const w = G.W, i = (ty - w.y0) * w.w + (tx - w.x0); return !G.flag(w.flagAt.get(i)); }
  if (c === 'g') return !!G.fight;
  return false;
};
function boxSolid(x, y, w, h) {
  const x0 = Math.floor(x / TS), x1 = Math.floor((x + w - .001) / TS), y0 = Math.floor(y / TS), y1 = Math.floor((y + h - .001) / TS);
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) if (G.solidAt(tx, ty)) return true;
  return false;
}
G.boxSolid = boxSolid;
const overlap = G.overlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
G.roomAt = (px, py) => { const tx = px / TS, ty = py / TS; return G.W.rooms.find(r => tx >= r.x && tx < r.x + r.w && ty >= r.y && ty < r.y + r.h) || null; };
// Line of sight by marching a ray through the tile grid (half-tile steps).
G.los = (x0, y0, x1, y1) => {
  const d = Math.hypot(x1 - x0, y1 - y0), n = Math.ceil(d / 6);
  for (let i = 1; i < n; i++) { const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n; if (G.solidAt(Math.floor(x / TS), Math.floor(y / TS))) return false; }
  return true;
};

// Generic body move for enemies/drops: axis-separated, lands on planks when falling.
function bodyMove(e, dx, dy, planks = true) {
  let hx = false, hy = false;
  if (dx) {
    e.x += dx;
    if (boxSolid(e.x, e.y, e.w, e.h)) { e.x = dx > 0 ? Math.floor((e.x + e.w) / TS) * TS - e.w - .001 : (Math.floor(e.x / TS) + 1) * TS + .001; if (boxSolid(e.x, e.y, e.w, e.h)) e.x -= dx; hx = true; }
  }
  e.ground = false;
  if (dy) {
    const pb = e.y + e.h; e.y += dy;
    if (dy > 0) {
      const ty = Math.floor((e.y + e.h - .001) / TS), x0 = Math.floor(e.x / TS), x1 = Math.floor((e.x + e.w - .001) / TS);
      for (let tx = x0; tx <= x1; tx++) if (G.solidAt(tx, ty) || (planks && G.tileAt(tx, ty) === '=' && pb <= ty * TS + .01)) { e.y = ty * TS - e.h; hy = true; e.ground = true; break; }
    } else if (boxSolid(e.x, e.y, e.w, e.h)) { e.y = (Math.floor(e.y / TS) + 1) * TS; hy = true; }
  }
  return { hx, hy };
}
G.bodyMove = bodyMove;

// ---------- player
G.newPlayer = (x, y) => ({
  x, y, vx: 0, vy: 0, face: 1, ground: 0, lastGround: NEVER, lastPress: NEVER, lastWall: NEVER, lastDash: NEVER, wallSide: 0, lock: 0,
  dashT: 0, dashX: 0, dashes: 1, dashCd: 0, cut: 0, drop: 0, sliding: 0, prevJump: false,
  hp: G.st.maxHp, inv: 0, atkT: 0, atkCd: 0, atkDir: 'fwd', hitSet: null, healT: 0, sit: false,
  safe: { x, y }, anim: 0, sx: 1, sy: 1, dead: 0, deadT: 0, hazT: 0, ghosts: [], near: null
});
function pMoveX(P, dx) {
  const ox = P.x; P.x += dx;
  if (!boxSolid(P.x, P.y, C.PW, C.PH)) return false;
  if (P.dashT > 0) for (let o = 1; o <= 5; o++) if (!boxSolid(P.x, P.y - o, C.PW, C.PH)) { P.y -= o; return false; }   // dash ledge nudge
  if (dx > 0) P.x = Math.floor((P.x + C.PW) / TS) * TS - C.PW; else P.x = (Math.floor(P.x / TS) + 1) * TS;
  if (boxSolid(P.x, P.y, C.PW, C.PH)) P.x = ox;
  P.vx = 0; return true;
}
function pMoveY(P, dy) {
  const prevBottom = P.y + C.PH;
  P.y += dy; P.ground = 0;
  if (dy > 0) {
    const ty = Math.floor((P.y + C.PH - .001) / TS), x0 = Math.floor(P.x / TS), x1 = Math.floor((P.x + C.PW - .001) / TS);
    for (let tx = x0; tx <= x1; tx++) {
      if (G.solidAt(tx, ty) || (G.tileAt(tx, ty) === '=' && !P.drop && prevBottom <= ty * TS + .01)) { P.y = ty * TS - C.PH; P.vy = 0; P.ground = 1; return 'floor'; }
    }
  } else if (dy < 0 && boxSolid(P.x, P.y, C.PW, C.PH)) {
    for (let o = 1; o <= 4; o++) for (const s of [-1, 1]) if (!boxSolid(P.x + s * o, P.y, C.PW, C.PH)) { P.x += s * o; return 'nudge'; }   // corner correction
    P.y = (Math.floor(P.y / TS) + 1) * TS; P.vy = 0; P.cut = 1; return 'ceil';
  }
  return null;
}
const wallAt = (P, side) => { const x = side > 0 ? P.x + C.PW + .5 : P.x - .5; return G.solidAt(Math.floor(x / TS), Math.floor((P.y + 2) / TS)) && G.solidAt(Math.floor(x / TS), Math.floor((P.y + C.PH - 3) / TS)); };

G.attackBox = P => {
  if (P.atkDir === 'up') return { x: P.x - 7, y: P.y - 24, w: C.PW + 14, h: 26 };
  if (P.atkDir === 'down') return { x: P.x - 7, y: P.y + C.PH - 2, w: C.PW + 14, h: 24 };
  return P.face > 0 ? { x: P.x + C.PW - 2, y: P.y - 4, w: 28, h: C.PH + 8 } : { x: P.x - 26, y: P.y - 4, w: 28, h: C.PH + 8 };
};

G.playerStep = function () {
  const P = G.P, I = G.input, held = I.held, pr = I.pressed, tick = G.tick;
  if (P.dead) { if (--P.deadT <= 0) G.respawnAtBench(); return; }
  if (P.hazT > 0) { if (--P.hazT === 0) { P.x = P.safe.x; P.y = P.safe.y; P.vx = P.vy = 0; P.dashT = 0; G.fade = 1; G.snapCam(); } return; }
  const inX = (held.right ? 1 : 0) - (held.left ? 1 : 0);
  const hasWall = G.flag('wall'), hasDash = G.flag('dash');
  if (pr.jump) P.lastPress = tick;
  if (pr.dash && hasDash) P.lastDash = tick;
  const released = P.prevJump && !held.jump; P.prevJump = held.jump;
  if (P.inv > 0) P.inv--;
  if (P.atkCd > 0) P.atkCd--;
  if (P.dashCd > 0) P.dashCd--;
  if (P.drop > 0) P.drop--;
  if (P.sit && (inX || pr.jump || pr.attack || pr.dash)) P.sit = false;
  if (P.sit) { P.vx = 0; return; }

  if (P.ground) { P.lastGround = tick; if (P.dashT === 0) P.dashes = 1; }
  const side = hasWall && !P.ground ? (wallAt(P, 1) ? 1 : wallAt(P, -1) ? -1 : 0) : 0;
  if (side && tick > P.lock) { P.wallSide = side; P.lastWall = tick; }
  if (held.down && !inX && P.ground && pr.jump) {
    const under = G.tileAt(Math.floor((P.x + 5) / TS), Math.floor((P.y + C.PH + 1) / TS));
    if (under === '=') { P.drop = 10; P.ground = 0; P.y += 1; P.lastPress = NEVER; P.lastGround = NEVER; }
  }

  // focus/heal: hold while grounded, costs ash, locks movement (risk/reward)
  const canHeal = held.heal && P.ground && P.dashT === 0 && P.atkT === 0 && G.st.ash >= C.ASH_COST && P.hp < G.st.maxHp;
  if (canHeal) {
    P.healT++; P.vx *= .7;
    if (P.healT % 8 === 1) G.sfx.charge();
    if (tick % 2 === 0) { const a = Math.random() * 6.28; G.spawnPart({ x: P.x + 5 + Math.cos(a) * 16, y: P.y + 7 + Math.sin(a) * 16, vx: -Math.cos(a) * 60, vy: -Math.sin(a) * 60, life: .25, col: '#ffcf6b', size: 1.4, glow: 1 }); }
    if (P.healT >= C.HEAL_T) {
      P.healT = 0; P.hp++; G.st.ash -= C.ASH_COST; G.sfx.heal(); G.feedback('small');
      G.ring(P.x + 5, P.y + 7, '#ffcf6b', 26); G.burst(P.x + 5, P.y + 7, 18, ['#ffcf6b', '#fff3c4', '#ff8a3a'], 80, 30, 0, .6, 1.6, 1);
      G.emit('hp'); G.emit('ash');
    }
  } else P.healT = 0;

  // attack: forward / up / down (down = pogo)
  if (pr.attack && P.atkCd === 0 && P.dashT === 0 && P.healT === 0) {
    P.atkDir = held.up ? 'up' : (held.down && !P.ground) ? 'down' : 'fwd';
    P.atkT = 10; P.atkCd = 20; P.hitSet = new Set(); P.atkAlt = !P.atkAlt; G.sfx.swing();
  }
  if (P.atkT > 0) { P.atkT--; if (P.atkT >= 4) G.resolveAttack(P); }

  // dash (horizontal; one in the air, refilled on landing or pogo)
  if (tick - P.lastDash <= C.DASH_BUF && P.dashes > 0 && P.dashT === 0 && P.dashCd === 0 && P.healT === 0) {
    const dx = inX || P.face;
    P.dashes = 0; P.dashT = C.DASH_T; P.dashCd = C.DASH_CD; P.dashX = dx; P.lastDash = NEVER; P.cut = 1; P.face = dx;
    P.vx = dx * C.DASH_V; P.vy = 0; P.sx = 1.35; P.sy = .7;
    G.hitStop(2); G.fx.trauma = Math.min(1, G.fx.trauma + .15); G.sfx.dash();
    G.ring(P.x + 5, P.y + 7, '#ffb35c', 18); G.burst(P.x + 5, P.y + 7, 10, ['#ffb35c', '#fff3c4'], 80, 0, 0, .35, 1.5, 1);
  }
  // jump resolver: ground/coyote, then wall
  if (tick - P.lastPress <= C.BUF && P.healT === 0) {
    if (tick - P.lastGround <= C.COY) {
      P.vy = -C.VJ; P.cut = 0; P.lastPress = P.lastGround = NEVER; P.ground = 0;
      if (P.dashT > 0) { P.dashT = 0; P.vx = P.dashX * C.DASH_V * .7; }
      if (!held.jump) { P.vy *= C.CUT; P.cut = 1; }
      P.sx = .75; P.sy = 1.3; G.sfx.jump(); G.burst(P.x + 5, P.y + C.PH, 6, ['#c9c3b8', '#8d8a99'], 45, 10, 60, .35);
    } else if (tick - P.lastWall <= C.WALL_COY && P.wallSide) {
      P.dashT = 0; P.vy = -C.WJ_Y; P.vx = -P.wallSide * C.WJ_X; P.face = -P.wallSide; P.lock = tick + C.WLOCK; P.cut = 0; P.dashes = 1;
      P.lastPress = P.lastWall = NEVER; P.sx = .75; P.sy = 1.28; G.sfx.wall();
      G.burst(P.wallSide > 0 ? P.x + C.PW : P.x, P.y + 7, 7, ['#c9c3b8', '#ffb35c'], 55, 0, 60, .35);
    }
  }
  if (released && P.vy < 0 && !P.cut && !P.dashT) { P.vy *= C.CUT; P.cut = 1; }

  const wasAir = !P.ground, impact = P.vy;
  let hit;
  if (P.dashT > 0) {
    P.dashT--; P.vx = P.dashX * C.DASH_V; P.vy = 0;
    if (tick % 2 === 0) P.ghosts.push({ x: P.x, y: P.y, f: P.face, life: .3 });
    if (P.dashT === 0) { P.vx *= C.DASH_END; P.cut = 1; }
    pMoveX(P, P.vx * DT); hit = pMoveY(P, .01);
  } else {
    if (tick > P.lock && P.healT === 0) {
      const target = inX * C.RUN;
      let a = (inX ? (Math.sign(inX) !== Math.sign(P.vx) && P.vx ? C.DEC : C.ACC) : C.DEC) * (P.ground ? 1 : C.AIRM);
      if (!P.ground && Math.abs(P.vx) > C.RUN && Math.sign(inX) === Math.sign(P.vx)) a = 260;
      if (P.vx < target) P.vx = Math.min(target, P.vx + a * DT); else if (P.vx > target) P.vx = Math.max(target, P.vx - a * DT);
      if (inX && P.atkT === 0) P.face = inX;
    }
    let g = P.vy > 0 ? C.G_FALL : C.G_RISE;
    if (held.jump && Math.abs(P.vy) < C.HANG_V && !P.ground) g *= C.HANG;
    const vy0 = P.vy; P.sliding = 0;
    P.vy = Math.min(vy0 + g * DT, Math.max(C.MAXF, vy0));
    if (!P.ground && side && inX === side && P.vy > 0) {
      P.sliding = side; P.dashes = 1; if (P.vy > C.SLIDE) P.vy = Math.max(C.SLIDE, P.vy - 1400 * DT);
      if (tick % 4 === 0) G.burst(side > 0 ? P.x + C.PW : P.x, P.y + 4, 1, ['#c9c3b8'], 10, 0, 0, .3);
    }
    pMoveX(P, P.vx * DT); hit = pMoveY(P, (vy0 + P.vy) / 2 * DT);
  }
  if (hit === 'floor' && wasAir && impact > 120) {
    const s = Math.min(1, impact / 400); P.sx = 1 + .35 * s; P.sy = 1 - .3 * s;
    G.burst(P.x + 5, P.y + C.PH, 3 + Math.round(6 * s), ['#c9c3b8', '#8d8a99'], 45, 15, 60, .35);
    if (s > .5) G.sfx.land();
  }
  P.sx += (1 - P.sx) * .2; P.sy += (1 - P.sy) * .2;
  P.anim += Math.abs(P.vx) > 10 && P.ground ? 2 : 1;
  for (const gh of P.ghosts) gh.life -= DT;
  P.ghosts = P.ghosts.filter(g => g.life > 0);
  // ember head trails sparks
  if (tick % 3 === 0) G.spawnPart({ x: P.x + 5 + (Math.random() - .5) * 3, y: P.y + 2, vx: -P.vx * .15 + (Math.random() - .5) * 10, vy: -22 - Math.random() * 18, g: -20, life: .35, col: Math.random() < .5 ? '#ffb35c' : '#ff6a2a', size: 1.1, glow: 1 });

  // last safe ground (for spike/pit respawn): solid floor, no spikes nearby
  if (P.ground && !P.drop) {
    const fy = Math.floor((P.y + C.PH + 1) / TS), cx = Math.floor((P.x + 5) / TS), ry = Math.floor((P.y + C.PH - 1) / TS);
    let ok = G.solidAt(cx, fy) && G.solidAt(Math.floor(P.x / TS), fy) && G.solidAt(Math.floor((P.x + C.PW) / TS), fy);
    for (let d = -1; d <= 1 && ok; d++) if (G.tileAt(cx + d, ry) === '^') ok = false;
    if (ok && G.room && !G.fight) P.safe = { x: P.x, y: P.y };
  }
  // hazards
  const pb = { x: P.x, y: P.y, w: C.PW, h: C.PH };
  if (G.room && P.y > (G.room.y + G.room.h) * TS) return G.hazard();
  {
    const x0 = Math.floor(P.x / TS), x1 = Math.floor((P.x + C.PW - .001) / TS), y0 = Math.floor(P.y / TS), y1 = Math.floor((P.y + C.PH - .001) / TS);
    for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++)
      if (G.tileAt(tx, ty) === '^' && overlap(pb, { x: tx * TS + 2, y: ty * TS + 8, w: 12, h: 8 })) return G.hazard();
  }
  // interactables in reach
  P.near = null;
  for (const o of G.props) {
    if (!o.interact || o.hidden) continue;
    if (Math.abs(o.x + o.w / 2 - (P.x + 5)) < 16 && Math.abs(o.y + o.h - (P.y + C.PH)) < 10) { P.near = o; break; }
  }
  if (P.near && pr.up && P.ground && P.atkT === 0) G.interact(P.near);
};

G.hurtPlayer = function (fromX, dmg = 1) {
  const P = G.P;
  if (P.inv > 0 || P.dead || P.hazT || G.ending) return false;
  P.hp -= dmg; P.inv = C.INV; P.healT = 0; P.sit = false; P.dashT = 0; P.atkT = 0;
  const d = Math.sign(P.x + 5 - fromX) || -P.face;
  P.vx = d * 160; P.vy = -200; P.lock = G.tick + 10;
  G.feedback('large'); G.fx.flashCol = '#ff6a4a'; G.sfx.hurt();
  G.burst(P.x + 5, P.y + 7, 20, ['#ff6a2a', '#ffb35c', '#2a1d2e'], 110, 30, 220, .6, 2, 1);
  G.emit('hp');
  if (P.hp <= 0) { G.killPlayer(); }
  return true;
};
G.hazard = function () {
  const P = G.P;
  if (P.hazT || P.dead) return;
  const live = P.inv > 0 ? true : (P.inv = 0, G.hurtPlayer(P.x + 5 - P.face));
  if (!P.dead) { P.inv = C.INV; P.hazT = 26; P.vx = P.vy = 0; G.fade = .9; }
  return live;
};
G.killPlayer = function () {
  const P = G.P;
  P.dead = 1; P.deadT = 100; P.hp = 0; G.st.deaths++; G.fight = false;
  G.music.setBoss(false); G.sfx.kill();
  G.ring(P.x + 5, P.y + 7, '#ff6a2a', 40, .6);
  G.burst(P.x + 5, P.y + 7, 40, ['#ff6a2a', '#ffb35c', '#fff3c4', '#3a3348'], 150, 40, 200, 1.2, 2, 1);
  G.emit('died');
};

// ---------- combat resolution
G.resolveAttack = function (P) {
  const box = G.attackBox(P), dmg = G.st.blade > 1 ? 1.5 : 1;
  let landed = false, pogo = false;
  for (const e of G.en) {
    if (e.dead || P.hitSet.has(e) || !overlap(box, e) || e.invT > 0) continue;
    P.hitSet.add(e); landed = true;
    G.damageEnemy(e, dmg, P.atkDir === 'fwd' ? P.face : 0, P.atkDir);
    if (P.atkDir === 'down') pogo = true;
  }
  for (const pj of G.pr) {
    if (pj.dead || !pj.parry || P.hitSet.has(pj) || !overlap(box, pj)) continue;
    P.hitSet.add(pj); pj.dead = true; landed = true; G.burst(pj.x + 3, pj.y + 3, 8, ['#c7ff6b', '#fff'], 70, 0, 100, .4); if (P.atkDir === 'down') pogo = true;
  }
  for (const o of G.props) {
    if (o.t === 'cache' && !o.hidden && !P.hitSet.has(o) && overlap(box, o)) { P.hitSet.add(o); G.breakCache(o); landed = true; }
  }
  // breakable walls and spike pogo (tile hits)
  const x0 = Math.floor(box.x / TS), x1 = Math.floor((box.x + box.w) / TS), y0 = Math.floor(box.y / TS), y1 = Math.floor((box.y + box.h) / TS);
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
    const c = G.tileAt(tx, ty);
    if (c === '^' && P.atkDir === 'down') pogo = true;
    if (c === 'W' && G.solidAt(tx, ty) && !P.hitSet.has('w')) {
      P.hitSet.add('w'); landed = true;
      const f = G.W.flagAt.get((ty - G.W.y0) * G.W.w + (tx - G.W.x0));
      G.wallHits[f] = (G.wallHits[f] || 0) + 1;
      G.burst(tx * TS + 8, ty * TS + 8, 10, ['#8a93b8', '#3a3f55'], 80, 20, 300, .5, 2);
      G.sfx.hit(); G.feedback('small'); G.hitStop(3);
      if (G.wallHits[f] >= 3) { G.st.flags[f] = true; G.sfx.wallbreak(); G.feedback('medium'); G.burst(tx * TS + 8, ty * TS + 24, 40, ['#8a93b8', '#3a3f55', '#4e5677'], 140, 40, 400, .9, 2.5); G.toast('جدار متصدّع… انهار'); }
    }
  }
  if (pogo) { P.vy = -C.VJ * .95; P.cut = 0; P.dashes = 1; P.ground = 0; P.lastGround = NEVER; G.sfx.wall(); P.hitSet.add('pogo'); P.atkT = Math.min(P.atkT, 3); }
  if (landed && P.atkDir === 'fwd' && !P.hitSet.has('recoil')) { P.hitSet.add('recoil'); P.vx = -P.face * 90; P.lock = G.tick + 4; }
};
G.damageEnemy = function (e, dmg, dir, kind) {
  e.hp -= dmg; e.hurtT = 8;
  if (!e.heavy) { if (dir) e.kvx = dir * 140; else if (kind === 'up') e.vy = Math.min(e.vy || 0, -120); }
  e.staggerAcc = (e.staggerAcc || 0) + dmg;
  G.st.ash = Math.min(C.ASH_MAX, G.st.ash + 1); G.emit('ash');
  G.hitStop(e.hp <= 0 ? 6 : 3); G.feedback(e.hp <= 0 ? 'medium' : 'small'); G.sfx.hit();
  const cx = e.x + e.w / 2, cy = e.y + e.h / 2;
  G.burst(cx, cy, 10, ['#fff3c4', '#ffb35c', e.col || '#c7c2d6'], 110, 10, 200, .35, 1.6, 1);
  G.spawnPart({ x: cx, y: cy, ring: 1, r: 2, rmax: 14, life: .2, col: '#fff3c4' });
  if (e.onHit) e.onHit(dmg);
  if (e.hp <= 0 && !e.dead) G.killEnemy(e);
};
G.killEnemy = function (e) {
  if (e.onDie) { e.onDie(); return; }
  e.dead = true; G.sfx.kill();
  const cx = e.x + e.w / 2, cy = e.y + e.h / 2;
  G.burst(cx, cy, 22, [e.col || '#c7c2d6', '#2a2433', '#ffb35c'], 120, 50, 300, .8, 2.2);
  G.ring(cx, cy, '#ffb35c', 22);
  G.dropShards(cx, cy, e.shards || 2);
  G.checkArena();
};
G.dropShards = function (x, y, n) {
  for (let i = 0; i < n; i++) G.dr.push({ x: x - 2, y: y - 2, w: 4, h: 4, vx: (Math.random() - .5) * 140, vy: -120 - Math.random() * 120, v: 1, t: 0 });
};
G.breakCache = function (o) {
  o.hp = (o.hp || 3) - 1; G.sfx.clink(); G.feedback('small'); G.hitStop(3);
  G.burst(o.x + 7, o.y + 7, 8, ['#ffcf6b', '#7a5a3a'], 80, 20, 300, .4);
  G.dropShards(o.x + 7, o.y + 4, 4);
  if (o.hp <= 0) { o.hidden = true; G.st.flags[o.flag] = true; G.dropShards(o.x + 7, o.y + 4, 14); G.sfx.pickup(); }
};

// ---------- enemies
const DEFS = {
  crawler: { w: 14, h: 10, hp: 2, shards: 2, col: '#9aa3c7' },
  bat: { w: 12, h: 10, hp: 2, shards: 3, col: '#7fd6c8', fly: true },
  husk: { w: 12, h: 20, hp: 5, shards: 8, col: '#b8a88a' },
  spitter: { w: 14, h: 12, hp: 3, shards: 5, col: '#9ad66b' },
  boss: { w: 26, h: 34, hp: 34, shards: 0, col: '#d8c7b0', heavy: true }
};
let uid = 0;
G.spawnEnemy = function (t, tx, ty) {
  const d = DEFS[t];
  const e = { id: uid++, t, w: d.w, h: d.h, hp: d.hp, maxHp: d.hp, shards: d.shards, col: d.col, heavy: d.heavy, fly: d.fly,
    x: tx * TS + 8 - d.w / 2, y: (ty + 1) * TS - d.h, vx: 0, vy: 0, kvx: 0, face: -1, state: 'idle', t0: 0, hurtT: 0, invT: 0, dead: false,
    bb: { see: false, dist: 1e9, dx: 0, dy: 0, lastX: 0, lastY: 0, lostT: 0 }, home: null };
  e.home = { x: e.x, y: e.y };
  if (t === 'crawler') { e.state = 'patrol'; e.face = 1; }
  if (t === 'bat') { e.y = ty * TS + 2; e.home = { x: e.x, y: e.y }; e.state = 'sleep'; }
  if (t === 'husk') e.state = 'patrol';
  if (t === 'spitter') e.state = 'idle';
  if (t === 'boss') G.setupBoss(e);
  G.en.push(e);
  return e;
};
// game-ai: perception runs at 10 Hz, staggered by id so enemies don't all think on the same tick
function perceive(e) {
  const P = G.P, b = e.bb;
  const ex = e.x + e.w / 2, ey = e.y + 4, px = P.x + 5, py = P.y + 7;
  b.dx = px - ex; b.dy = py - ey; b.dist = Math.hypot(b.dx, b.dy);
  const alive = !P.dead && !P.hazT;
  b.see = alive && b.dist < 220 && (G.los(ex, ey, px, P.y + 2) || G.los(ex, ey, px, P.y + C.PH - 2));
  if (b.see) { b.lastX = px; b.lastY = py; b.lostT = 0; } else b.lostT += 6;
}
G.perceive = perceive;
const ledgeAhead = (e, dir) => { const fx = dir > 0 ? e.x + e.w + 1 : e.x - 1, ty = Math.floor((e.y + e.h + 2) / TS); const c = G.tileAt(Math.floor(fx / TS), ty); return !(G.solidAt(Math.floor(fx / TS), ty) || c === '='); };
const wallAhead = (e, dir) => { const fx = dir > 0 ? e.x + e.w + 1 : e.x - 1; return G.solidAt(Math.floor(fx / TS), Math.floor((e.y + e.h - 4) / TS)) || G.solidAt(Math.floor(fx / TS), Math.floor((e.y + 2) / TS)); };
function gravity(e) { e.vy = Math.min(e.vy + 1200 * DT, 360); }
function applyKnock(e) { if (e.kvx) { bodyMove(e, e.kvx * DT, 0); e.kvx *= .82; if (Math.abs(e.kvx) < 5) e.kvx = 0; } }

const AI = {
  crawler(e) {
    gravity(e); applyKnock(e);
    if (e.ground && (wallAhead(e, e.face) || ledgeAhead(e, e.face))) e.face *= -1;
    const r = bodyMove(e, e.face * 28 * DT, e.vy * DT); if (r.hy) e.vy = 0;
    if (r.hx) e.face *= -1;
  },
  bat(e) {
    const b = e.bb; e.t0++;
    applyKnock(e);
    if (e.state === 'sleep') { e.vx = 0; e.vy = 0; if (b.see && b.dist < 140) { e.state = 'notice'; e.t0 = 0; } }
    else if (e.state === 'notice') { e.y = e.home.y + Math.sin(e.t0 * .5) * 1; if (e.t0 > 21) { e.state = 'swoop'; e.t0 = 0; G.sfx.telegraph(); } }
    else if (e.state === 'swoop') {
      const tx = b.lastX - e.w / 2, ty = b.lastY - e.h / 2, dx = tx - e.x, dy = ty - e.y, d = Math.hypot(dx, dy) || 1;
      e.vx += (dx / d * 95 - e.vx) * .06; e.vy += (dy / d * 95 - e.vy) * .06 + Math.sin(e.t0 * .2) * 2;
      if (b.dist > 210 || b.lostT > 90) { e.state = 'return'; e.t0 = 0; }   // hysteresis: notice at 140, give up past 210
    } else if (e.state === 'return') {
      const dx = e.home.x - e.x, dy = e.home.y - e.y, d = Math.hypot(dx, dy);
      if (d < 3) { e.state = 'sleep'; e.x = e.home.x; e.y = e.home.y; }
      else { e.vx = dx / d * 60; e.vy = dy / d * 60; }
      if (b.see && b.dist < 140) { e.state = 'swoop'; e.t0 = 0; }
    }
    if (e.state !== 'sleep') { const r = bodyMove(e, e.vx * DT, e.vy * DT, false); if (r.hx) e.vx *= -.5; if (r.hy) e.vy *= -.5; }
    if (e.vx) e.face = Math.sign(e.vx);
  },
  husk(e) {
    const b = e.bb; e.t0++;
    gravity(e); applyKnock(e);
    let vx = 0;
    const toward = Math.sign(b.dx) || e.face;
    switch (e.state) {
      case 'patrol':
        if (e.ground && (wallAhead(e, e.face) || ledgeAhead(e, e.face))) e.face *= -1;
        vx = e.face * 24;
        if (b.see && b.dist < 140 && Math.sign(b.dx) === e.face || (b.see && b.dist < 50)) { e.state = 'alert'; e.t0 = 0; e.face = toward; G.sfx.telegraph(); }
        break;
      case 'alert': if (e.t0 > 24) { e.state = 'chase'; e.t0 = 0; e.stuck = 0; e.lx = e.x; } break;
      case 'chase': {
        e.face = toward;
        if (!(e.ground && ledgeAhead(e, e.face))) vx = e.face * 70;
        if (b.see && Math.abs(b.dx) < 56 && Math.abs(b.dy) < 30) { e.state = 'windup'; e.t0 = 0; G.sfx.telegraph(); }
        if (!b.see && b.lostT > 30) { e.state = 'search'; e.t0 = 0; }
        if (e.t0 % 30 === 0) { if (Math.abs(e.x - e.lx) < 2 && vx) { e.stuck++; if (e.ground && e.stuck === 1) e.vy = -260; else if (e.stuck > 2) { e.state = 'patrol'; e.face *= -1; } } else e.stuck = 0; e.lx = e.x; }   // stuck guard
        break;
      }
      case 'windup': if (e.t0 > 27) { e.state = 'lunge'; e.t0 = 0; } break;
      case 'lunge': vx = e.face * 230; if (e.t0 > 12) { e.state = 'recover'; e.t0 = 0; } break;
      case 'recover': if (e.t0 > 30) { e.state = b.see ? 'chase' : 'search'; e.t0 = 0; } break;
      case 'search': {
        const d = b.lastX - (e.x + e.w / 2);
        if (Math.abs(d) > 8 && e.t0 < 120 && !(e.ground && ledgeAhead(e, Math.sign(d)))) { e.face = Math.sign(d); vx = e.face * 40; }
        if (b.see) { e.state = 'chase'; e.t0 = 0; }
        else if (e.t0 > 150) { e.state = 'patrol'; e.t0 = 0; }
        break;
      }
    }
    const r = bodyMove(e, vx * DT, e.vy * DT); if (r.hy) e.vy = 0;
    if (r.hx && e.state === 'patrol') e.face *= -1;
  },
  spitter(e) {
    const b = e.bb; e.t0++; gravity(e); applyKnock(e);
    const r = bodyMove(e, 0, e.vy * DT); if (r.hy) e.vy = 0;
    if (e.state === 'idle') { if (b.see && b.dist < 190) e.face = Math.sign(b.dx) || e.face; if (b.see && b.dist < 190 && e.t0 > 96) { e.state = 'aim'; e.t0 = 0; G.sfx.telegraph(); } }
    else if (e.state === 'aim' && e.t0 > 36) {
      e.state = 'idle'; e.t0 = 0;
      const sx = e.x + e.w / 2, sy = e.y, T = .8, g = 420;
      const tx = b.lastX, ty = b.lastY;
      G.pr.push({ t: 'glob', x: sx - 3, y: sy - 3, w: 6, h: 6, vx: (tx - sx) / T, vy: (ty - sy) / T - .5 * g * T, g, life: 180, parry: true });
      G.sfx.spit();
    }
  }
};

// ---------- boss: the Ash Warden
G.setupBoss = function (e) {
  e.state = 'wait'; e.face = -1; e.staggerAcc = 0; e.phase = 1; e.last = '';
  e.onHit = () => {
    if (e.state === 'stagger' || e.state === 'dying') return;
    if (e.phase === 1 && e.hp <= e.maxHp / 2) { e.phase = 2; e.state = 'roar'; e.t0 = 0; e.vx = 0; G.sfx.roar(); G.feedback('large'); G.toast('الحارس يشتعل غضبًا!'); return; }
    if (e.staggerAcc >= 8) { e.staggerAcc = 0; e.state = 'stagger'; e.t0 = 0; e.vx = 0; G.sfx.slam(); G.feedback('medium'); }
  };
  e.onDie = () => {
    e.state = 'dying'; e.t0 = 0; e.hp = 0; e.invT = 9999; G.hitStop(20); G.feedback('large'); G.fx.flashCol = '#fff3c4'; G.sfx.roar();
  };
};
AI.boss = function (e) {
  const b = e.bb, P = G.P; e.t0++;
  const sp = e.phase === 2 ? .75 : 1;
  const toward = Math.sign(b.dx) || e.face;
  gravity(e);
  let vx = 0;
  const room = G.room, rx0 = (room.x + 2) * TS, rx1 = (room.x + room.w - 2) * TS;
  switch (e.state) {
    case 'wait':
      if (!G.flag('boss') && !P.dead && P.x > rx0 + 3 * TS) { G.fight = true; e.state = 'intro'; e.t0 = 0; G.sfx.gate(); G.sfx.roar(); G.music.setBoss(true); G.emit('bossintro', 'حارس الرماد'); G.fx.trauma = .8; }
      break;
    case 'intro': if (e.t0 > 100) { e.state = 'idle'; e.t0 = 0; } break;
    case 'roar': if (e.t0 % 10 === 0) G.ring(e.x + e.w / 2, e.y + 10, '#ff6a2a', 40); if (e.t0 > 50) { e.state = 'idle'; e.t0 = 0; } break;
    case 'idle': {
      e.face = toward; vx = toward * 30;
      if (e.t0 > 40 * sp) {
        const opts = Math.abs(b.dx) < 54 ? ['slash', 'slash', 'leap'] : ['charge', 'leap'];
        if (e.phase === 2) opts.push('rain');
        let pick = opts[Math.floor(Math.random() * opts.length)];
        if (pick === e.last && opts.length > 1) pick = opts.find(o => o !== e.last);
        // anti-starvation: a move left unused for 3 picks goes next, so every fight shows the whole moveset
        e.since = e.since || {}; for (const o of new Set(opts)) e.since[o] = (e.since[o] || 0) + 1;
        const starved = [...new Set(opts)].find(o => e.since[o] > 3 && o !== e.last); if (starved) pick = starved;
        e.since[pick] = 0; e.last = pick; e.state = pick + '_wind'; e.t0 = 0; G.sfx.telegraph();
      }
      break;
    }
    case 'charge_wind': e.face = toward; if (e.t0 > 32 * sp) { e.state = 'charge'; e.t0 = 0; } break;
    case 'charge': vx = e.face * 270; if (e.t0 % 3 === 0) G.burst(e.x + e.w / 2, e.y + e.h, 3, ['#8d8a99', '#ff8a3a'], 40, 20, 100, .4); break;
    case 'leap_wind': e.face = toward; if (e.t0 > 22 * sp) { e.state = 'leap'; e.t0 = 0; e.vy = -400; const T = 2 * 400 / 1200; e.lvx = Math.max(-280, Math.min(280, (b.lastX - (e.x + e.w / 2)) / T)); } break;
    case 'leap': vx = e.lvx; break;
    case 'slash_wind': e.face = toward; if (e.t0 > 22 * sp) { e.state = 'slash'; e.t0 = 0; G.sfx.swing(); } break;
    case 'slash': vx = e.face * 60; if (e.t0 > 8) { e.state = 'recover'; e.t0 = 0; } break;
    case 'rain_wind':
      if (e.t0 === 1) { e.marks = []; const px = P.x + 5; e.marks.push(px); for (let i = 0; i < 4; i++) e.marks.push(rx0 + Math.random() * (rx1 - rx0)); }
      if (e.t0 > 50) { e.state = 'rain'; e.t0 = 0; G.sfx.slam(); G.feedback('medium'); }
      break;
    case 'rain': if (e.t0 > 14) { e.state = 'recover'; e.t0 = 0; e.marks = null; } break;
    case 'recover': if (e.t0 > 30 * sp) { e.state = 'idle'; e.t0 = 0; } break;
    case 'stagger': if (e.t0 > 100) { e.state = 'idle'; e.t0 = 0; } break;
    case 'dying':
      if (e.t0 % 6 === 0) { G.burst(e.x + Math.random() * e.w, e.y + Math.random() * e.h, 10, ['#ff6a2a', '#fff3c4', '#3a3348'], 120, 30, 100, .8, 2, 1); G.fx.trauma = Math.min(1, G.fx.trauma + .1); }
      if (e.t0 === 150) {
        e.dead = true; G.fight = false; G.st.flags.boss = true; G.music.setBoss(false);
        G.feedback('large'); G.sfx.gate(); G.sfx.kill();
        G.ring(e.x + e.w / 2, e.y + e.h / 2, '#fff3c4', 80, .8); G.burst(e.x + e.w / 2, e.y + e.h / 2, 80, ['#ff6a2a', '#fff3c4', '#ffb35c'], 220, 40, 80, 1.5, 2.5, 1);
        G.dropShards(e.x + e.w / 2, e.y + 10, 40); G.toast('سقط حارس الرماد'); G.emit('bossdown');
      }
      break;
  }
  const r = bodyMove(e, vx * DT, e.vy * DT, false);
  if (r.hy) {
    if (e.vy > 200 && e.state === 'leap') {
      e.state = 'recover'; e.t0 = 0; G.sfx.slam(); G.feedback('medium');
      for (const d of [-1, 1]) G.pr.push({ t: 'wave', x: e.x + e.w / 2 - 5, y: e.y + e.h - 12, w: 10, h: 12, vx: d * 165, vy: 0, g: 0, life: 110 });
      G.burst(e.x + e.w / 2, e.y + e.h, 20, ['#8d8a99', '#ff8a3a'], 120, 40, 300, .6, 2);
    }
    e.vy = 0;
  }
  if (r.hx && e.state === 'charge') { e.state = 'recover'; e.t0 = -20; G.sfx.slam(); G.feedback('medium'); G.burst(e.face > 0 ? e.x + e.w : e.x, e.y + e.h / 2, 16, ['#8d8a99', '#4a3f55'], 120, 20, 300, .6, 2); }
};
G.bossHitboxes = e => {
  const out = [];
  if (e.state === 'slash') out.push(e.face > 0 ? { x: e.x + e.w - 4, y: e.y - 6, w: 44, h: e.h + 6 } : { x: e.x - 40, y: e.y - 6, w: 44, h: e.h + 6 });
  if (e.state === 'rain' && e.marks) { const top = G.room.y * TS, bot = (G.room.y + G.room.h) * TS; for (const m of e.marks) out.push({ x: m - 8, y: top, w: 16, h: bot - top }); }
  return out;
};

G.enemiesStep = function () {
  const P = G.P, pb = { x: P.x, y: P.y, w: C.PW, h: C.PH };
  let threat = 0;
  for (const e of G.en) {
    if (e.dead) continue;
    if ((G.tick + e.id) % 6 === 0) perceive(e);
    if (e.hurtT > 0) e.hurtT--;
    if (e.invT > 0 && e.invT < 9999) e.invT--;
    AI[e.t](e);
    if (e.bb.see && e.bb.dist < 160 && e.state !== 'sleep' && e.state !== 'wait') threat++;
    const harmless = e.state === 'dying' || e.state === 'stagger' || e.state === 'wait' || e.state === 'intro';
    if (!harmless && overlap(pb, { x: e.x + 2, y: e.y + 2, w: e.w - 4, h: e.h - 2 })) G.hurtPlayer(e.x + e.w / 2);
    if (e.t === 'boss') for (const h of G.bossHitboxes(e)) if (overlap(pb, h)) G.hurtPlayer(e.x + e.w / 2);
  }
  G.music.setCombat(Math.min(1, threat / 2));
  for (const p of G.pr) {
    if (p.dead) continue;
    p.vy += p.g * DT; p.x += p.vx * DT; p.y += p.vy * DT;
    if (--p.life <= 0) p.dead = true;
    if (p.t === 'wave') { if (G.tick % 2 === 0) G.burst(p.x + 5, p.y + 12, 2, ['#ff8a3a', '#ffcf6b'], 40, 60, 200, .4, 1.5, 1); if (G.boxSolid(p.x, p.y, p.w, p.h - 2)) p.dead = true; }
    else if (G.boxSolid(p.x, p.y, p.w, p.h)) { p.dead = true; G.burst(p.x + 3, p.y + 3, 8, ['#c7ff6b', '#6bb34a'], 60, 20, 200, .4); }
    if (!p.dead && overlap(pb, p)) { if (G.hurtPlayer(p.x + p.w / 2)) p.dead = true; }
  }
  G.pr = G.pr.filter(p => !p.dead);
  // drops: shards bounce, then magnet toward the player
  for (const d of G.dr) {
    d.t++;
    const dx = P.x + 5 - (d.x + 2), dy = P.y + 7 - (d.y + 2), dist = Math.hypot(dx, dy);
    if (d.t > 20 && dist < 48 && !P.dead) { d.vx += dx / dist * 900 * DT; d.vy += dy / dist * 900 * DT; d.x += d.vx * DT; d.y += d.vy * DT; d.vx *= .92; d.vy *= .92; }
    else { d.vy = Math.min(d.vy + 900 * DT, 300); const r = bodyMove(d, d.vx * DT, d.vy * DT); if (r.hy) { d.vy *= -.4; d.vx *= .7; } if (r.hx) d.vx *= -.5; }
    if (dist < 9 && d.t > 10 && !P.dead) { d.got = true; G.st.shards += d.v; G.sfx.shard(); G.spawnPart({ x: d.x + 2, y: d.y + 2, ring: 1, r: 1, rmax: 6, life: .2, col: '#ffcf6b' }); G.emit('shards'); }
    if (d.t > 1800) d.got = true;
  }
  G.dr = G.dr.filter(d => !d.got);
};

// ---------- props and interaction
G.interact = function (o) {
  const P = G.P;
  if (o.t === 'bench') {
    P.sit = true; P.vx = 0; P.x = o.x + o.w / 2 - 5;
    P.hp = G.st.maxHp; G.st.bench = G.room.id; G.st.room = G.room.id;
    G.sfx.bench(); G.ring(o.x + o.w / 2, o.y + 4, '#ffcf6b', 40, .6); G.burst(o.x + o.w / 2, o.y, 20, ['#ffcf6b', '#fff3c4'], 70, 40, 0, .9, 1.5, 1);
    G.respawnRoomEnemies(); G.persist(); G.emit('hp'); G.toast('استرحت عند الفانوس — حُفظت رحلتك');
  } else if (o.t === 'merchant') { G.emit('shop'); }
  else if (o.t === 'shrine' && !G.flag(o.ability)) {
    G.st.abilities[o.ability] = true; G.sfx.ability(); G.feedback('large'); G.fx.flashCol = '#ffcf6b';
    G.ring(o.x + o.w / 2, o.y + 8, '#ffcf6b', 70, .8); G.burst(o.x + o.w / 2, o.y + 8, 50, ['#ffcf6b', '#fff3c4', '#ff8a3a'], 160, 40, 0, 1.2, 2, 1);
    G.persist(); G.emit('ability', o.ability);
  } else if (o.t === 'lever' && !G.flag(o.flag)) {
    G.st.flags[o.flag] = true; G.sfx.gate(); G.feedback('medium'); G.toast('سمعت بوابة بعيدة تنفتح'); G.persist();
  } else if (o.t === 'great') { G.emit('ending'); }
};
G.propsStep = function () {
  const P = G.P, pb = { x: P.x, y: P.y, w: C.PW, h: C.PH };
  for (const o of G.props) {
    if (o.t === 'shrine') o.hidden = !!(o.arena && !G.flag(o.arena));
    if (o.t === 'vessel' && !o.hidden && overlap(pb, o)) {
      o.hidden = true; G.st.flags[o.flag] = true; G.st.maxHp++; P.hp = G.st.maxHp;
      G.sfx.pickup(); G.feedback('medium'); G.ring(o.x + 6, o.y + 6, '#ff8a3a', 34, .5); G.burst(o.x + 6, o.y + 6, 30, ['#ff8a3a', '#fff3c4'], 120, 20, 0, .9, 2, 1);
      G.toast('وعاء جمر: +1 لأقصى صحة'); G.emit('hp'); G.persist();
    }
  }
};
G.checkArena = function () {
  const r = G.room; if (!r || !r.arena || G.flag(r.arena.flag)) return;
  if (G.en.some(e => !e.dead && e.arena)) return;
  G.st.flags[r.arena.flag] = true; G.fight = false; G.sfx.gate(); G.feedback('medium'); G.toast('هدأ الضريح… شيء ما ظهر');
  G.ring(r.arena.reward.x * TS + 8, r.arena.reward.y * TS + 8, '#ffcf6b', 60, .7);
};
const PROP_SIZE = { bench: [24, 10], merchant: [14, 22], shrine: [16, 26], lever: [8, 14], great: [24, 44], cache: [14, 12], vessel: [12, 12], sign: [10, 14] };
G.makeProps = function (r) {
  const list = [];
  const add = (en, arenaFlag) => {
    const sz = PROP_SIZE[en.t]; if (!sz) return;
    const o = { ...en, w: sz[0], h: sz[1], x: en.x * TS + 8 - sz[0] / 2, y: (en.y + 1) * TS - sz[1], arena: arenaFlag, interact: ['bench', 'merchant', 'shrine', 'lever', 'great'].includes(en.t) };
    if (en.t === 'vessel') { o.y -= 2; }
    if (en.flag && (en.t === 'cache' || en.t === 'vessel') && G.flag(en.flag)) o.hidden = true;
    list.push(o);
  };
  r.ents.forEach(en => add(en));
  if (r.arena) add(r.arena.reward, r.arena.flag);
  return list;
};
G.respawnRoomEnemies = function () {
  const r = G.room; G.en = []; G.pr = [];
  for (const en of r.ents) {
    if (!DEFS[en.t]) continue;
    if (en.t === 'boss' && G.flag('boss')) continue;
    G.spawnEnemy(en.t, en.x, en.y);
  }
  if (r.arena && !G.flag(r.arena.flag)) for (const f of r.arena.foes) { const e = G.spawnEnemy(f.t, f.x, f.y); e.arena = true; e.state = 'chase'; }
};
G.AI = AI; G.DEFS = DEFS;
})();
