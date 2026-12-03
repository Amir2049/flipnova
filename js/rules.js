// =====================================================================================
//  b67 — WORLD RULES for Endless / Daily (from the New Worlds lab)
//  A stage in js/stages.js can set mod to one of these; the rule runs only while that stage lasts:
//    chase      GLITCH CHASE  a glitch wall chases you; coins push it back (gems push hard). Caught = out.
//    avalanche  AVALANCHE     snow chases you; every flip you land plants an ice pillar that holds it a moment.
//    fireflies  FIREFLIES     spikes glow while lit and only then hurt; each flip darkens the swarm for a moment,
//                             longer when your flips keep a steady rhythm (SYNC).
//    gears      WIND-UP       flips cost a gear; coins wind you back up (every 2 coins +1, gems +3, Perfect +1).
//    dark       DEEP DARK     the road is dark around you; every flip sends a pulse that lifts the dark.
//    rescue     RESCUE RUN    lost friends (locked skins) wait on the road; carry them to HOME at the stage end
//                             and they unlock for good.
//  Everything that changes survival is a function of the run (time, position, taps), so replays stay exact.
//  b68 GAME FEEL (drawing only, proven by tools/feel-same-test.js): gears pop out when spent / in when won, a tap with
//  no gears shakes the row red; ice pillars shoot out and crack before they break; the swarm blinks before it lights
//  up again; losing to a wall looks like that wall; friends HOME bursts.
// =====================================================================================
(function () {
  'use strict';
  const FF = window.FF, Game = FF.Game, COL = FF.COLORS, W = FF.W, H = FF.H, C = FF.C, F = FF.F, PW = FF.PW, PH = FF.PH, MID = FF.MID;
  const NIGHT = '#05060d', ICE = '#7fe8ff', FLY = '#d8ff5a';
  const RESCUE = ['neon', 'robo', 'cloud', 'candy', 'cat', 'slime', 'alien', 'ninja', 'ghost', 'knight', 'phoenix', 'shadow'];
  const KINDS = { chase: 1, avalanche: 1, fireflies: 1, gears: 1, dark: 1, rescue: 1 };
  const Rules = FF.Rules = { KINDS };

  function active(g) { return (g.mode === 'endless' || g.mode === 'daily') && !g.inRift && !g.boss && KINDS[g.mod] ? g.mod : null; }

  // a rule starts fresh at every stage line
  function enter(g, kind) {
    const r = g.rule = { kind, t: 0 };
    if (kind === 'chase' || kind === 'avalanche') { r.gap = 70; r.hold = 0; r.pil = []; r.lastPil = -99; r.air = false; }
    if (kind === 'fireflies') { r.darkT = 0; r.streak = 0; r.lastInt = 9; r.lastFlip = -9; }
    if (kind === 'gears') { r.flips = 7; r.coins = 0; }
    if (kind === 'dark') { r.pulse = 0; }
    if (kind === 'rescue') { r.train = []; r.hist = []; r.friends = []; r.home = 0; placeFriends(g, r); }
    if (kind !== 'rescue' && kind !== 'dark' && kind !== 'fireflies') g.popup(TIP[kind], COL.perfect, 46);
  }
  const TIP = { chase: 'COINS PUSH THE GLITCH BACK', avalanche: 'LAND FLIPS TO PLANT ICE', gears: 'FLIPS COST GEARS' };

  // rescue: two coins of this stage turn into lost friends, the stage end is HOME
  function placeFriends(g, r) {
    const L = g.L, st = g.stage, x0 = L.stageStartX(st), x1 = L.stageStartX(st + 1);
    r.home = x1;
    const owned = (FF.save && FF.save.owned) || {};
    const locked = RESCUE.filter((id) => !owned[id]);
    const pool = locked.length ? locked : RESCUE;
    L.ensure(x1 + 10);
    [0.3, 0.65].forEach((f, i) => {
      const want = x0 + (x1 - x0) * f;
      const c = L.near(want - 300, want + 300).filter((o) => o.t === 'coin' && !o.taken && !o.gold).sort((a, b) => Math.abs(a.x - want) - Math.abs(b.x - want))[0];
      if (c) { c.taken = true; r.friends.push({ x: c.x, y: c.y, skin: pool[(st + i) % pool.length], got: false }); }
    });
    g.popup('SAVE THE LOST FRIENDS', '#ff5ad1', 46);
  }

  function die(g, cause) { if (!g.dead && g.invuln <= 0 && !g.opts.god) g.die({ cause, obj: null }); }

  // ---------- engine hooks ----------
  const tick0 = Game.prototype.tick;
  Game.prototype.tick = function (dt) {
    const out = tick0.call(this, dt);
    const kind = active(this);
    if (kind !== (this.rule && this.rule.kind)) { if (kind) enter(this, kind); else this.rule = null; }
    const r = this.rule;
    if (!r || this.dead || this.ended || this.paused) return out;
    r.t += dt;
    const p = this.p;
    if (r.kind === 'chase' || r.kind === 'avalanche') {
      if (r.kind === 'avalanche' && r.air && p.grounded) { // a landed flip plants a pillar
        r.air = false;
        if (p.x - r.lastPil >= 40 && r.pil.length < 4) { r.pil.push(p.x + PW / 2); r.lastPil = p.x; this.sfx('lock'); this.burst(p.x + 6, p.grav > 0 ? F : C, [ICE, '#ffffff'], 6, 40); }
      }
      if (r.hold > 0) r.hold -= dt; else r.gap -= (r.kind === 'chase' ? 2.6 : 3.2) * dt;
      if (r.pil.length && p.x - r.gap >= r.pil[0] - 4) { r.pil.shift(); r.hold = 0.45; this.sfx('crash'); this.shake = Math.max(this.shake, 0.1); this.burst(p.x - r.gap + 6, MID, [ICE, '#ffffff'], 12, 90); this.popup('HOLD!', ICE, 60); }
      if (r.gap <= 0) die(this, r.kind === 'chase' ? 'glitch' : 'buried');
    }
    if (r.kind === 'gears'){ if (r.perf === undefined) r.perf = this.perfects; if (this.perfects > r.perf){ r.perf = this.perfects; r.flips = Math.min(14, r.flips + 1); } } // a Perfect winds one gear back
    if (r.kind === 'fireflies' && r.darkT > 0) r.darkT -= dt;
    if (r.kind === 'dark' && r.pulse > 0) r.pulse = Math.max(0, r.pulse - dt / 0.9);
    if (r.kick > 0) r.kick = Math.max(0, r.kick - dt * 3);
    if (r.kind === 'rescue') {
      r.hist.push([p.x, p.y, p.grav]); if (r.hist.length > 1600) r.hist.shift();
      for (const fr of r.friends) if (!fr.got && Math.abs(p.x + 6 - fr.x) < 10 && Math.abs(p.y + 6 - fr.y) < 12) {
        fr.got = true; r.train.push(fr.skin); this.sfx('gem'); this.burst(fr.x, fr.y, ['#ff5ad1', '#ffffff', COL.coin], 12, 70);
        this.popup(FF.skinById(fr.skin).name + ' JOINED!', '#ff5ad1', 40);
      }
      if (r.home && p.x >= r.home - 2) { bank(this, r); r.home = 0; }
    }
    return out;
  };
  function bank(g, r) {
    if (!r.train.length) return;
    const save = FF.save, fresh = [];
    if (save) { r.train.forEach((id) => { if (!save.owned[id]) { save.owned[id] = 1; fresh.push(id); } }); try { localStorage.setItem('flipfrenzy.v1', JSON.stringify(save)); } catch (e) {} }
    g.sfx('record'); g.flash = 1; g.flashCol = COL.perfect;
    g.burst(g.p.x + 6, g.p.y + 6, ['#ff5ad1', COL.coin, COL.perfect, '#ffffff'], 30, 120, 2); // b68 feel: friends home = a reward pop, not just a flash
    g.popup(fresh.length ? 'NEW SKIN: ' + FF.skinById(fresh[0]).name + '!' : 'FRIENDS SAFE!', COL.perfect, 34);
    r.saved = (r.saved || 0) + r.train.length; g.rescued = (g.rescued || 0) + r.train.length; r.train = []; // (g.rescued outlives the stage line HOME sits on)
  }

  const flip0 = Game.prototype.doFlip;
  Game.prototype.doFlip = function () {
    const r = active(this) && this.rule;
    if (r && r.kind === 'gears' && !this.p.fly && r.flips <= 0 && !this.dead) { this.lockShake = 0.25; r.deny = this.time; this.sfx('lock'); return false; }
    const wasFl = this.lastFlipT;
    const ok = flip0.call(this);
    if (!ok || !r || this.p.fly) return ok;
    if (r.kind === 'gears') r.flips--;
    if (r.kind === 'avalanche') r.air = true;
    if (r.kind === 'dark') r.pulse = 1;
    if (r.kind === 'fireflies') {
      const gap = this.time - (r.lastFlip > -9 ? r.lastFlip : wasFl);
      if (Math.abs(gap - r.lastInt) < 0.12 && gap < 1.4) r.streak = Math.min(4, r.streak + 1); else r.streak = 0;
      r.lastInt = gap; r.lastFlip = this.time; r.darkT = 0.5 + 0.1 * r.streak;
      if (r.streak) this.popup('SYNC x' + (r.streak + 1), FLY, 60);
    }
    return ok;
  };

  const coin0 = Game.prototype.takeCoin;
  Game.prototype.takeCoin = function (o) {
    const out = coin0.call(this, o);
    const r = active(this) && this.rule;
    if (!r) return out;
    if (r.kind === 'chase') { r.gap = Math.min(80, r.gap + (o.gold ? 9 : 3)); r.kick = 1; } // kick: the wall visibly recoils (drawing only)
    if (r.kind === 'avalanche') r.gap = Math.min(80, r.gap + (o.gold ? 6 : 2));
    if (r.kind === 'gears') { r.coins++; const add = o.gold ? 3 : (r.coins % 2 === 0 ? 1 : 0); if (add) r.flips = Math.min(14, r.flips + add); }
    return out;
  };

  // fireflies: a dark spike does not hurt
  const die0 = Game.prototype.die;
  Game.prototype.die = function (res) {
    const r = active(this) && this.rule;
    if (r && r.kind === 'fireflies' && res && /^spike/.test(res.cause || '') && r.darkT > 0) return;
    const was = this.dead, out = die0.call(this, res);
    // b68 feel (presentation only): a loss to the chasing wall looks like that wall swallowed you, not like a spike hit
    if (!was && this.dead && res && (res.cause === 'glitch' || res.cause === 'buried')) {
      const gl = res.cause === 'glitch', p = this.p;
      this.burst(p.x + 6, p.y + 6, gl ? ['#1aff7a', '#ff3cf2', '#27d7ff', '#ffffff'] : ['#ffffff', ICE, '#cfe9ff'], 26, gl ? 140 : 90, 2);
      this.flashCol = gl ? '#1aff7a' : ICE;
    }
    return out;
  };


  // ---------- drawing (called inside the world transform, before the HUD) ----------
  // b68 feel: render-only memory for effects; the rules above never read it
  function vis(r) { return r.vis || (r.vis = { born: {}, pops: [] }); }
  Rules.draw = function (g, ctx, cam) {
    const r = active(g) && g.rule; if (!r) return;
    const t = g.time, p = g.p, px = Math.round(p.x - cam);
    if (r.kind === 'chase') {
      const kk = r.kick || 0, wx = Math.round(px - r.gap - 16 * kk * kk);
      for (let y = C; y < F; y += 3) { const j = (y * 7 + Math.floor(t * 24) * 13) % 11; ctx.fillStyle = ['#1aff7a', '#ff3cf2', '#27d7ff', NIGHT, '#0b1f14'][(y + Math.floor(t * 20)) % 5]; ctx.fillRect(0, y, Math.max(0, wx + j - 5), 3); }
      for (let k = 0; k < 10; k++) { const y = C + ((k * 37 + Math.floor(t * 30) * 11) % (F - C)); ctx.fillStyle = k % 2 ? '#ffffff' : '#1aff7a'; ctx.fillRect(wx + ((k * 13 + Math.floor(t * 40)) % 14), y, 2, 2); }
      if (wx > -4) { ctx.fillStyle = '#ffffff'; ctx.fillRect(Math.max(0, wx - 1), C, 2 + Math.round(4 * kk), F - C); }
      if (kk > 0) { ctx.fillStyle = FF.rgba('#1aff7a', 0.6 * kk); for (let y = C + 4; y < F; y += 10) ctx.fillRect(wx + 3, y, Math.round(10 * kk), 1); }
      if (r.gap < 18) { ctx.fillStyle = FF.rgba('#ff3cf2', 0.1 * (1 - r.gap / 18) * (1 + Math.sin(t * 30))); ctx.fillRect(0, C, W, F - C); }
    }
    if (r.kind === 'avalanche') {
      const wx = Math.round(px - r.gap), v = vis(r), hh = (F - C) / 2;
      for (const x of r.pil) { if (v.born[x] === undefined) v.born[x] = t; // b68 feel: drawing only — the pillar holds the snow exactly as before
        const e = Math.min(1, (t - v.born[x]) / 0.14), ee = 1 - (1 - e) * (1 - e), h = Math.round(hh * ee), near = x - cam - wx < 14;
        const ox = Math.round(x - cam) + (near && !g.settings.reduceFx ? (Math.floor(t * 40) % 2 ? 1 : -1) : 0);
        ctx.fillStyle = FF.rgba(ICE, 0.85); ctx.fillRect(ox - 2, C, 5, h); ctx.fillRect(ox - 2, F - h, 5, h);
        ctx.fillStyle = '#ffffff'; ctx.fillRect(ox - 1, C, 1, h); ctx.fillRect(ox - 1, F - h, 1, h);
        for (let y = C + 6; y < F; y += 12) if (y < C + h || y > F - h) { ctx.fillStyle = '#cfe9ff'; ctx.fillRect(ox - 3, y, 7, 2); }
        if (e < 1) { ctx.fillStyle = FF.rgba('#ffffff', 0.8 * (1 - e)); ctx.fillRect(ox - 4, C, 9, h); ctx.fillRect(ox - 4, F - h, 9, h); }
        if (near) { ctx.fillStyle = '#ffffff'; for (let y = C + 10; y < F - 6; y += 17) { ctx.fillRect(ox - 2, y, 2, 1); ctx.fillRect(ox, y + 2, 2, 1); ctx.fillRect(ox + 1, y + 4, 1, 1); } } // cracks: it is about to give
      }
      for (let y = C; y < F; y += 2) { const b = Math.sin(y * 0.21 + t * 9) * 4 + Math.sin(y * 0.07 - t * 5) * 3; ctx.fillStyle = (y / 2) % 3 ? '#ffffff' : '#cfe9ff'; ctx.fillRect(0, y, Math.max(0, wx + b), 2); }
      for (let k = 0; k < 14; k++) { const y = C + ((k * 41 + Math.floor(t * 50) * 7) % (F - C)); ctx.fillStyle = k % 3 ? '#ffffff' : ICE; ctx.fillRect(wx + 2 + ((k * 17 + Math.floor(t * 60)) % 16), y, 2, 2); }
    }
    if (r.kind === 'fireflies') {
      const lit = r.darkT <= 0, v = vis(r), warn = !lit && r.darkT < 0.2;
      if (v.lit && !lit) v.goneT = t; v.lit = lit;
      if (v.goneT !== undefined && t - v.goneT < 0.3) { const e = (t - v.goneT) / 0.3, R = 8 + e * 70; // b68 feel: the flip blows the swarm dark
        for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2 + v.goneT; ctx.fillStyle = FF.rgba(k % 2 ? FLY : '#ffffff', 0.8 * (1 - e)); ctx.fillRect(Math.round(px + 6 + Math.cos(a) * R), Math.round(p.y + 6 + Math.sin(a) * R * 0.6), 2, 2); } }
      for (const o of g.L.near(cam - 20, cam + W + 20)) {
        if (o.t !== 'spike') continue;
        const ox = Math.round(o.x - cam), up = o.y >= MID, y0 = up ? o.y - 7 : o.y;
        if (lit) {
          ctx.fillStyle = 'rgba(216,255,90,0.30)'; ctx.fillRect(ox - 1, y0 - (up ? 4 : 0), o.w + 2, 11);
          for (let k = 0; k < 3; k++) { const fx = ox + ((k * 9 + Math.sin(t * 3 + k + o.x) * 4) % Math.max(4, o.w)), fy = (up ? o.y - 10 : o.y + 10) + Math.sin(t * 5 + k * 2) * 3; ctx.fillStyle = Math.floor(t * 8 + k) % 3 ? '#fff6a0' : '#ffffff'; ctx.fillRect(Math.round(fx), Math.round(fy), 2, 2); }
        } else { ctx.fillStyle = 'rgba(5,6,13,0.72)'; ctx.fillRect(ox - 1, y0, o.w + 2, 8);
          if (warn && (g.settings.reduceFx || Math.floor(t * 30) % 2)) { ctx.fillStyle = 'rgba(216,255,90,0.22)'; ctx.fillRect(ox - 1, y0 - (up ? 4 : 0), o.w + 2, 11); } } // b68: about to light up again
      }
      const k = lit ? 1 : 1 - r.darkT / (0.5 + 0.1 * r.streak);
      ctx.fillStyle = '#20233a'; ctx.fillRect(W - 52, F + 8, 44, 4); ctx.fillStyle = lit ? FLY : '#5a6380'; ctx.fillRect(W - 52, F + 8, Math.round(44 * k), 4);
      FF.font.draw(ctx, lit ? 'LIT' : 'DARK', W - 56, F + 6, { align: 'right', color: lit ? FLY : '#9aa3c7', outline: NIGHT });
    }
    if (r.kind === 'dark') {
      // the road really is dark: the light ahead shrinks to about a third of the normal reach, and a flip throws it out again
      const cv = g.ruleDarkCv || (g.ruleDarkCv = FF.makeCanvas(W, H)), d = cv.getContext('2d'), full = g.darkReach(), reach = full * (0.35 + 0.65 * r.pulse * r.pulse), cx = px + 6, cy = p.y + 6;
      d.globalCompositeOperation = 'source-over'; d.clearRect(0, 0, W, H); d.fillStyle = 'rgba(2,3,10,0.92)'; d.fillRect(0, 0, W, H); d.globalCompositeOperation = 'destination-out';
      let gr = d.createLinearGradient(cx - 20, 0, cx + reach, 0); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.15, 'rgba(0,0,0,0.9)'); gr.addColorStop(0.75, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      d.fillStyle = gr; d.fillRect(cx - 20, C - 4, reach + 20, F - C + 8);
      gr = d.createRadialGradient(cx, cy, 4, cx, cy, 30); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); d.fillStyle = gr; d.fillRect(cx - 30, cy - 30, 60, 60);
      ctx.drawImage(cv, 0, 0);
      if (r.pulse > 0) { const R = 20 + (1 - r.pulse) * 260; ctx.strokeStyle = FF.rgba(COL.blueLight, 0.5 * r.pulse); ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(px + 6, p.y + 6, R, 0, Math.PI * 2); ctx.stroke(); }
    }
    if (r.kind === 'gears') {
      const v = vis(r); if (v.shown === undefined) v.shown = r.flips;
      for (let k = Math.min(r.flips, v.shown); k < Math.max(r.flips, v.shown); k++) v.pops.push({ k, t0: t, out: r.flips < v.shown });
      v.shown = r.flips; v.pops = v.pops.filter((q) => t - q.t0 < 0.4);
      const dn = r.deny !== undefined && t - r.deny < 0.3 ? 1 - (t - r.deny) / 0.3 : 0, dx = dn ? Math.round(Math.sin(t * 70) * 3 * dn) : 0;
      for (let k = 0; k < 14; k++) { const on = k < r.flips, gx = W - 128 + k * 9 + dx, gy = F + 10, pin = v.pops.find((q) => q.k === k && !q.out), sc = pin ? 1 + 0.7 * Math.max(0, 1 - (t - pin.t0) / 0.2) : 1, hs = Math.round(3 * sc);
        ctx.fillStyle = dn && !on ? FF.rgba(COL.hazard, 0.5 + 0.5 * dn) : on ? (pin && t - pin.t0 < 0.08 ? '#ffffff' : COL.coin) : '#3a3f5c'; ctx.fillRect(gx - hs, gy - hs, hs * 2, hs * 2); ctx.fillStyle = NIGHT; ctx.fillRect(gx - 1, gy - 1, 2, 2); }
      for (const q of v.pops) if (q.out) { const e = (t - q.t0) / 0.4, gx = W - 128 + q.k * 9, gy = F + 10 - Math.round(18 * e) + Math.round(30 * e * e); ctx.fillStyle = FF.rgba(COL.coin, 1 - e); ctx.fillRect(gx - 2 + Math.round(6 * e), gy - 2, 4, 4); } // the spent gear flies off
      if (dn) { ctx.strokeStyle = FF.rgba(COL.hazard, dn); ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(px + 6, p.y + 6, 8 + 8 * (1 - dn), 0, Math.PI * 2); ctx.stroke(); } // the denied tap, on Flippo
      if (r.flips <= 2 && Math.floor(t * 6) % 2) FF.font.draw(ctx, r.flips ? 'LOW!' : 'NO GEARS!', W - 134, F + 6, { align: 'right', color: COL.hazard, outline: NIGHT });
    }
    if (r.kind === 'rescue') {
      for (const fr of r.friends) if (!fr.got) { const ox = Math.round(fr.x - cam) - 6, oy = Math.round(fr.y) - 6, up = fr.y < MID;
        FF.drawFlippo(ctx, ox, oy, { skin: fr.skin, face: Math.floor(t * 2) % 3 ? 'run' : 'blink', foot: -1, flipY: up, t });
        const by = (up ? oy + 16 : oy - 12) + Math.round(Math.sin(t * 7 + fr.x) * 1.5); ctx.fillStyle = Math.floor(t * 4 + fr.x) % 4 ? '#ffffff' : '#ffd0e8'; ctx.fillRect(ox - 2, by, 18, 9); FF.font.draw(ctx, 'HELP', ox + 7, by + 2, { align: 'center', color: '#ff3355' }); }
      r.train.forEach((id, j) => { const tx = p.x - (j + 1) * 11; let h = null; for (let i = r.hist.length - 1; i >= 0; i--) if (r.hist[i][0] <= tx) { h = r.hist[i]; break; } if (!h) return;
        const hop = Math.abs(Math.sin(t * 10 + j)) * 2; ctx.save(); ctx.translate(Math.round(h[0] - cam), Math.round(h[1] + 2 + (h[2] > 0 ? -hop : hop))); ctx.scale(0.75, 0.75); FF.drawFlippo(ctx, 0, 0, { skin: id, face: 'run', foot: 1 & Math.floor(t * 14 + j), flipY: h[2] < 0, t }); ctx.restore(); });
      if (r.home) { const hx = Math.round(r.home - cam); if (hx > -30 && hx < W + 30) { const glow = 0.25 + 0.15 * Math.sin(t * 6); ctx.fillStyle = FF.rgba(COL.perfect, glow); ctx.fillRect(hx - 8, C, 22, F - C);
          for (let y = C; y < F; y += 4) { ctx.fillStyle = Math.floor(y / 4 + t * 10) % 2 ? COL.perfect : '#ffffff'; ctx.fillRect(hx - 8, y, 2, 2); ctx.fillRect(hx + 12, y, 2, 2); }
          FF.font.draw(ctx, 'HOME', hx + 3, MID - 26, { align: 'center', color: COL.perfect, outline: NIGHT }); }
        const d = Math.max(0, Math.round((r.home - p.x) / 10)); FF.font.draw(ctx, (r.train.length ? 'FRIENDS ' + r.train.length + '  ' : '') + 'HOME IN ' + d + 'M', W - 6, F + 6, { align: 'right', color: COL.perfect, outline: NIGHT }); }
    }
  };
})();
