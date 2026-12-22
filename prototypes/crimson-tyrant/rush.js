// CRIMSON TYRANT — throwaway prototype. Loaded after FLIPPO's own scripts; the original duel is not edited,
// only wrapped. Question it answers: do players start another fight on their own when every fight plays differently?
(function (FF) {
  'use strict';
  const UI = FF.UI, B = FF.BossFight.prototype, DEF = FF.BOSSES.tyrant, save = FF.save;
  const $ = (id) => document.getElementById(id);
  const POWERS = {
    blade: { ic: '🗡️', n: 'قلبة السيف', d: 'كل قلبة بتجرح الملك' },
    blast: { ic: '💥', n: 'الموجة', d: 'كل 4 ثواني، قلبتك بتكسّر أقرب هجمة' },
    echo: { ic: '🌀', n: 'الصدى', d: 'كل ختم بيضرب مرتين' },
    revenge: { ic: '⚡', n: 'الانتقام', d: 'الهجمة المضادة ×3، وكل تالت واحدة بترجّع قلب' },
    shield: { ic: '🛡️', n: 'درع النجوم', d: 'كل 4 أختام = درع بيصدّ ضربة' },
    glass: { ic: '💀', n: 'كل حاجة أو لا حاجة', d: 'ضررك ×2، بس معاك قلبين بس' }
  };
  const R = (FF.Rush = { POWERS, run: null, level: 0, offer: null, auto: null });
  const base = { hp: DEF.hp, phases: DEF.phases.map((p) => Object.assign({}, p)) };

  // ---------------------------------------------------------------- playtest log (this device only, nothing is sent)
  const KEY = 'crimson-proto.log';
  let log = [];
  try { log = JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { log = []; }
  if (!Array.isArray(log) || !log.length) log = [{ fights: [] }];
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(log)); } catch (e) { /* private mode */ } };
  const me = () => log[log.length - 1];
  R.log = () => log;

  // ---------------------------------------------------------------- the powers, wrapped around the duel
  const has = (f, id) => !!f.rush && f.rush.powers.includes(id);
  const icons = (f) => {
    const el = $('rushPow'); if (!f || !f.rush) { el.innerHTML = ''; return; }
    const s = f.rush.powers.map((id) => '<i class="' + (id === 'blast' && f.t < f.rush.blastAt || id === 'shield' && !f.rush.shield ? 'off' : '') + '">' + POWERS[id].ic + '</i>').join('');
    if (el._s !== s) { el._s = s; el.innerHTML = s; }
  };
  const wrap = (name, fn) => { const old = B[name]; B[name] = function (...a) { return this.rush ? fn.call(this, old, ...a) : old.apply(this, a); }; };

  wrap('damage', function (old, dmg, counter) { return old.call(this, has(this, 'glass') ? dmg * 2 : dmg, counter); });
  wrap('onFlip', function (old, side) {
    old.call(this, side);
    const S = this.rush, g = this.g, t = this.t;
    if (this.mode === 'fight' && has(this, 'blast') && t >= S.blastAt) {
      const cam = g.p.x - FF.PLAYER_X; let best = null, bx = 1e9;
      for (const h of this.hz) {
        if (h.dead) continue;
        const r = this.rectAt(h, Math.max(t, h.tl), cam); if (!r) continue;
        const d = r[0] + r[2] - g.p.x; if (d > -4 && d < bx) { bx = d; best = [h, r]; }
      }
      if (best) {
        best[0].dead = true; S.blastAt = t + 5; // 5 fight seconds = 4 real seconds (the duel runs at 1.25x)
        const r = best[1], y = r[1] + r[3] / 2;
        g.burst(Math.min(r[0] + 6, g.p.x + 120), y, ['#ffd23f', '#ffffff', '#ff5a2a'], 26, 150, 2);
        g.sfx('impact'); this.whip(7, 0, 0.02); g.popup('SHATTER!', '#ffd23f', 30);
        this.damage(has(this, 'echo') ? 4 : 2); // breaking his attack hurts him; the Echo doubles it
      }
    }
    if (this.mode === 'fight' && has(this, 'blade') && t >= S.bladeAt) { S.bladeAt = t + 0.4; this.damage(1); }
  });
  wrap('hurt', function (old, h) {
    const S = this.rush, g = this.g;
    if (S.shield) {
      S.shield = 0; this.invulnT = this.t + 1.4; h.dead = true;
      this.fx('perfectRipple', 0.6); g.sfx('perfect'); g.popup('BLOCKED', '#7fe8ff', 30);
      g.burst(g.p.x + 6, g.p.y + 6, ['#7fe8ff', '#ffffff'], 24, 130, 2);
      return false;
    }
    const r0 = this.retries, out = old.call(this, h);
    if (this.retries > r0) { S.fall = 1; S.pend = 1; } // fell to a checkpoint: rise again with a new power
    return out;
  });
  wrap('tick', function (old, dt) {
    const S = this.rush, n0 = this.stats.orbs, seen = this.bolts.slice(), out = old.call(this, dt), t = this.t;
    for (const b of this.bolts) if (!seen.includes(b) && !b.echo) {
      if (b.counter && has(this, 'revenge')) {
        b.dmg *= 3; S.cnt++;
        if (S.cnt % 3 === 0 && this.hearts < this.heartsMax) { this.hearts++; this.g.sfx('unlock'); this.g.popup('+1 HEART', '#ff9ab0', 30); }
      }
      if (!b.counter && has(this, 'echo')) S.queue.push({ at: t + 0.45, dmg: b.dmg, big: b.big });
    }
    S.queue = S.queue.filter((q) => {
      if (t < q.at) return true;
      if (this.mode === 'fight') { this.bolts.push({ t0: t, dmg: q.dmg, sx: FF.PLAYER_X + 6, sy: this.g.p.y + 6, big: q.big, echo: 1 }); this.g.sfx('sealFire'); }
      return false;
    });
    if (has(this, 'shield') && !S.shield) { S.seals += this.stats.orbs - n0; if (S.seals >= 4) { S.seals = 0; S.shield = 1; this.g.sfx('unlock'); this.g.popup('SHIELD', '#7fe8ff', 30); } }
    if (this.phase > S.phase) { S.phase = this.phase; S.pend = 1; }
    if (S.pend && this.mode === 'fight' && !this.g.dead && S.powers.length < 6) { S.pend = 0; const f = S.fall; S.fall = 0; pick(f ? 'fall' : 'phase', this); }
    return out;
  });

  // ---------------------------------------------------------------- choosing
  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  function offers(own, last) { // powers you did not carry last time come first, so the next fight is a new one
    const free = Object.keys(POWERS).filter((id) => !own.includes(id));
    return shuffle(free.filter((id) => !last.includes(id))).concat(shuffle(free.filter((id) => last.includes(id)))).slice(0, 3);
  }
  function gain(f, id) {
    f.rush.powers.push(id);
    if (id === 'glass') { f.heartsMax = 2; f.hearts = Math.min(f.hearts, 2); }
    if (id === 'shield') f.rush.shield = 1; // (it arrives charged)
  }
  let openAt = 0;
  function panel(html) { const p = $('rush'); p.innerHTML = html; p.classList.remove('hidden'); $('pauseBtn').classList.add('hidden'); openAt = performance.now(); }
  const close = () => { $('rush').classList.add('hidden'); };
  const cards = (ids) => '<div class="rCards">' + ids.map((id) => '<button data-p="' + id + '"><b>' + POWERS[id].ic + '</b><strong>' + POWERS[id].n + '</strong><span>' + POWERS[id].d + '</span></button>').join('') + '</div>';
  function pick(why, f) {
    const ids = offers(f.rush.powers, []); if (!ids.length) return;
    f.g.paused = true; $('rushHint').classList.add('hidden');
    R.offer = { ids, take: (id) => {
      gain(f, id); f.clearField(); f.invulnT = Math.max(f.invulnT, f.t + 1.5); f.nextAtk = f.t + 1.2;
      close(); f.g.paused = false; $('pauseBtn').classList.remove('hidden'); f.g.sfx('unlock'); icons(f);
    } };
    panel('<h2>' + (why === 'fall' ? 'قوم تاني. خد قوة' : 'الملك اتجرح. خد قوة') + '</h2>' + cards(ids));
    if (R.auto) R.auto();
  }

  // ---------------------------------------------------------------- a fight
  FF.BOSS_DEFEAT_LEN = 1.9;
  function fight(first) {
    const L = R.level, k = Math.pow(0.93, L);
    DEF.hp = Math.round(base.hp * (1 + 0.2 * L)); // every win: an angrier king
    DEF.phases = base.phases.map((p) => Object.assign({}, p, { tele: Math.max(0.68, p.tele * k), rest: p.rest * k }));
    save.settings.lang = 'ar'; save.bossWin = 1; save.tutDone = 1; // (bossWin: skips FLIPPO's skin reward)
    close(); $('pauseBtn').classList.remove('hidden');
    const old = FF.bossWeek; FF.bossWeek = () => Object.assign({}, old(), { id: 'tyrant', seed: 1 + Math.floor(Math.random() * 1e9) });
    const wipe = FF.wipe; FF.wipe = null; // (start at once, no screen wipe)
    UI.startGame('boss'); FF.wipe = wipe; FF.bossWeek = old;
    save.bossIntro = 1;
    const g = UI.game, f = g.boss;
    f.rush = { powers: [], pend: 0, fall: 0, phase: 0, blastAt: 0, bladeAt: 0, shield: 0, seals: 0, cnt: 0, queue: [] };
    if (first) gain(f, first);
    R.run = f; R.t0 = Date.now(); icons(f);
    g.opts.callbacks.onEnd = done; if (g.cb) g.cb.onEnd = done;
    $('rushHint').classList.toggle('hidden', me().fights.length > 0);
    setTimeout(() => $('rushHint').classList.add('hidden'), 11000);
    me().fights.push({ at: Date.now(), s: 0, pct: 0, win: 0, lv: L + 1, p: f.rush.powers.slice() }); keep(); // logged at the start: walking away mid-fight counts too
  }
  R.fight = fight;
  function note(f, win) {
    const e = me().fights[me().fights.length - 1]; if (!e) return;
    e.s = Math.round((Date.now() - R.t0) / 1000); e.win = win ? 1 : 0; e.pct = Math.round((1 - f.hp / f.hpMax) * 100); e.p = f.rush.powers.slice(); keep();
  }
  function done(res) {
    const f = R.run, win = !!(res.boss && res.boss.win), left = Math.max(1, Math.ceil((f.hp / f.hpMax) * 100));
    note(f, win); $('rushHint').classList.add('hidden');
    if (win) R.level++;
    const best = Math.max(0, ...me().fights.slice(0, -1).filter((e) => e.lv === (win ? R.level : R.level + 1)).map((e) => e.pct));
    const ids = offers([], f.rush.powers);
    R.offer = { ids, take: (id) => fight(id) };
    panel('<h2>' + (win ? 'الملك وقع! 👑' : 'كان فاضله <em>' + left + '%</em>') + '</h2><p>' +
      (win ? 'بس قام تاني، وأغضب. المستوى ' + (R.level + 1) : 100 - left > best && best ? 'أقرب مرة ليك لحد دلوقتي!' : 'اختار قوة وارجعله') + '</p>' + cards(ids) +
      '<button class="rQuit" data-r="title">كفاية كده</button>');
    if (R.auto) R.auto();
  }

  // ---------------------------------------------------------------- title + numbers
  function title() {
    if (UI.game) UI.game.paused = true;
    UI.game = null; UI.show ? UI.show(null) : document.querySelectorAll('.screen').forEach((s) => s.classList.add('hidden'));
    icons(null); $('rushHint').classList.add('hidden');
    R.offer = null;
    panel('<h1>الطاغية القرمزي</h1><p>الملك مستنيك</p><button class="rGo" data-r="go">قاتل</button><div class="rFoot"><button data-r="new">لاعب جديد</button><button data-r="nums">الأرقام</button></div>');
  }
  R.title = title;
  function nums() {
    const rows = log.map((p, i) => {
      const n = p.fights.length; if (!n) return '';
      const s = p.fights.reduce((a, e) => a + e.s, 0);
      return '<tr><td>' + (i + 1) + '</td><td><b>' + n + '</b></td><td>' + Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0') + '</td><td>' + Math.max(...p.fights.map((e) => e.pct)) + '%</td><td>' + p.fights.filter((e) => e.win).length + '</td></tr>';
    }).join('');
    panel('<h2>الأرقام</h2><div class="rTab"><table><tr><th>اللاعب</th><th>مواجهات</th><th>وقت اللعب</th><th>أحسن ضرر</th><th>فوز</th></tr>' + rows + '</table></div><button class="rQuit" data-r="title">رجوع</button>');
  }
  $('rush').addEventListener('pointerdown', (e) => e.stopPropagation());
  $('rush').addEventListener('click', (e) => {
    e.stopPropagation();
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.p) {
      if (performance.now() - openAt < 450 || !R.offer) return; // a panicked flip must not pick a card
      const o = R.offer; R.offer = null; o.take(b.dataset.p); return;
    }
    FF.audio.init();
    const r = b.dataset.r;
    if (r === 'go') fight(null);
    else if (r === 'title') title();
    else if (r === 'nums') nums();
    else if (r === 'new') { if (me().fights.length) { log.push({ fights: [] }); keep(); } R.level = 0; save.bossIntro = 0; b.textContent = 'تمام، لاعب ' + log.length; }
  });

  // FLIPPO's own menus stay out of the way
  const pause0 = UI.pause; UI.pause = function () { if ($('rush').classList.contains('hidden')) pause0.call(UI); };
  document.querySelectorAll('#pause [data-act=settings]').forEach((e) => e.remove());
  document.addEventListener('click', (e) => {
    const b = e.target.closest('#pause [data-act=home], #pause [data-act=restart]'); if (!b) return;
    e.stopImmediatePropagation(); e.preventDefault();
    if (R.run) note(R.run, false);
    if (b.dataset.act === 'home') title(); else fight(null);
  }, true);
  window.addEventListener('pagehide', () => { if (UI.game && R.run && !UI.game.ended) note(R.run, false); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && UI.game && R.run && !UI.game.ended) note(R.run, false); });
  window.addEventListener('keydown', (e) => { if (!$('rush').classList.contains('hidden') && e.key !== 'Tab' && e.key !== 'Enter' && e.key !== ' ') e.stopImmediatePropagation(); else if (!$('rush').classList.contains('hidden')) e.stopPropagation(); }, true);
  setInterval(() => { if (UI.game && UI.game.boss) icons(UI.game.boss); }, 200);
  save.settings.lang = 'ar';
  title();
})(window.FF);
