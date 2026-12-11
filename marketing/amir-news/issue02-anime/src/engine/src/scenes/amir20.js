// amir20.js: AMIR NEWS issue 02, "Operation: The Next Idea" (32 s, 20 cinematic shots, roof-to-roof chase).
(() => {
  const SW = { cols: ['#d8283a', '#f0c878', '#14163a'] };
  const hh = (t, a) => [Math.sin(t * 1.3) * a + Math.sin(t * 3.1) * a * .35, Math.cos(t * 1.7) * a * .6 + Math.sin(t * 2.3) * a * .25];   // handheld drift
  const flatBG = (c0, c1, c2, x = W * .5, y = H * .42) => {
    G.save(); G.setTransform(1, 0, 0, 1, 0, 0);
    const g = G.createRadialGradient(x, y, 40, x, y, 1250); g.addColorStop(0, c0); g.addColorStop(.5, c1); g.addColorStop(1, c2);
    G.fillStyle = g; G.fillRect(0, 0, W, H); G.restore();
  };
  const imp = (lt, at, mode = 'invert', o = {}) => impactFrame(lt >= at && lt < at + 3 / 24 ? 1 : 0, mode, o);
  const cutIn = lt => { if (lt < 3 / 24) flash(1 - lt * 8); };
  const bigText = (txt, x, y, size, fg, rot = 0, s = 1, font = 'Anton') => {
    G.save(); G.setTransform(1, 0, 0, 1, 0, 0); G.translate(x, y); G.rotate(rot); G.scale(s, s);
    G.font = `900 ${size}px "${font}", sans-serif`; G.textAlign = 'center'; G.textBaseline = 'middle'; G.lineJoin = 'round';
    G.lineWidth = size * .16; G.strokeStyle = '#0c0e2a'; G.strokeText(txt, 0, 0); G.fillStyle = fg; G.fillText(txt, 0, 0); G.restore();
  };
  // a character on the rooftop path: runs on roofs, leaps across gaps
  const LEAP = { legL: [80, 105], legR: [-35, 80], armL: [135, 25, 'open'], armR: [-70, 45, 'fist'] };
  function runner(fn, x, u, ta, o = {}) {
    const p = roofPath(x, o.h || 190), base = { t: ta, turn: .8, ...o };
    if (p.air) return fn(x, p.y, u, { ...base, ...LEAP, ground: false, lean: 20, prop: o.prop, armL: o.prop?.hand === 'L' ? [100, 20, 'hold'] : LEAP.armL });
    return fn(x, p.y, u, { ...base, run: x / (3.2 * u), runAmt: 1, lean: (o.lean ?? 12) });
  }
  const FOLDER_L = { hand: 'L', draw: PROPS.folder, rot: -45 };

  // 1 ── AMIR character intro: eyes open in three drawings, name card slams in
  function s01(t, lt, dur) {
    setTOD('night');
    const ta = onTwos(lt), hit = .75, dz = dramaticZoom(lt, hit, .1, 16), [hx, hy] = hh(t, 6);
    flatBG('#3a3f8a', '#14163a', '#05061a');
    if (lt >= hit) { flatBG('#ffd27a', '#d8283a', '#3a0a1a'); focusLines(t, W * .36, H * .42, { col: 'rgba(20,6,14,.85)', r: 420, n: 120, w: 15 }); }
    G.save(); G.translate(W / 2 + dz.dx + hx, H / 2 + dz.dy + hy); G.scale(dz.zoom, dz.zoom); G.translate(-W / 2, -H / 2);
    const blink = ta < .3 ? 0 : ta < .42 ? .3 : ta < .54 ? .7 : 1;
    bust(DESIGNS.amir, 700, 520, 600, { t: ta, turn: .3, face: lt >= hit ? 'determined' : 'neutral', blink, look: [.4, 0], sway: [.03 * Math.sin(t * 1.4), 0] });
    G.restore();
    if (lt >= hit) {
      const k = easeOut(seg(lt, hit, hit + .18)), x = lerp(2400, 1420, k);
      if (k < 1) smearLines(x + 200, 470, x + 700, 470, 200, 'rgba(255,255,255,.9)', 6, 'n1');
      bigText('AMIR', x, 470, 260, '#ffffff', -.05);
      G.save(); G.globalAlpha = seg(lt, hit + .2, hit + .4); G.direction = 'rtl';
      bigText('العميل · مطوّر ألعاب', 1420, 650, 64, '#f0c878', -.05, 1, 'Cairo'); G.restore();
    }
    imp(lt, hit, 'invert', { x: 700, y: 470, t });
    if (lt > dur - 2 / 24) flash(1);
  }
  // 2 ── series title burst
  function s02(t, lt, dur) {
    const hit = .12, sh = lt > hit ? shakeXY(t, 22 * Math.exp(-(lt - hit) * 5)) : [0, 0], k = backOut(seg(lt, 0, hit + .1));
    flatBG('#2a2c6a', '#14163a', '#06071a');
    focusLines(t, W / 2, H * .45, { col: 'rgba(255,255,255,.22)', r: 520, n: 100, w: 12 });
    G.save(); G.translate(W / 2 + sh[0], 300 + sh[1]); G.scale(k, k);
    const crown = polyPath([[-150, 90], [-170, -70], [-85, 10], [0, -110], [85, 10], [170, -70], [150, 90]]);
    drawGroup([{ path: crown, b: '#f0c050', s: '#b8862a', h: '#fff2b0', d: 16, r: 5 }], '#4a2a08', 8);
    for (const [x, y, c] of [[0, 45, '#d8283a'], [-90, 55, '#3a7aff'], [90, 55, '#3a7aff']]) { G.fillStyle = c; G.beginPath(); G.arc(x, y, 16, 0, TAU); G.fill(); }
    G.restore();
    bigText('AMIR NEWS', W / 2 + sh[0], 590 + sh[1], 200, '#ffffff', 0, lerp(1.6, 1, easeOut(seg(lt, .05, .22))));
    G.save(); G.globalAlpha = seg(lt, .3, .5); G.direction = 'rtl'; bigText('العدد ٢ · العملية: الفكرة الجاية', W / 2, 760, 70, '#f0c878', 0, 1, 'Lalezar'); G.restore();
    sparkles(t, W / 2, 300, 260, 8, 'T', .6);
    imp(lt, hit, 'mono', { x: W / 2, y: 400, t });
    if (lt > dur - .3) slashWipe(seg(lt, dur - .3, dur) * .5, SW);
  }
  // 3 ── crane down over the night city; the Shadow drops onto a roof with the file
  function s03(t, lt, dur) {
    setTOD('night');
    const ta = onTwos(lt), k = ease(seg(lt, 0, 1.2)), [hx, hy] = hh(t, 5);
    const cam = { x: 1950 + hx, y: lerp(-80, 560, k) + hy, zoom: lerp(.95, 1.1, ease(seg(lt, .5, dur))) };
    SET.roofs(cam, t, {});
    const land = .95, jp = jump(ta, land - .6, land, 0);
    const dy = ta < land ? -lerp(9, 0, easeIn(seg(ta, .2, land))) : 0;
    shadow(2050, 840, 120, { t: ta, turn: -.35, face: 'smug', look: [-.3, .1], dy, ground: ta >= land, sq: ta >= land ? jp.sq + .25 * Math.exp(-(ta - land) * 8) * Math.cos((ta - land) * 22) : -.12,
      armR: ta < land ? [150, 20, 'open'] : [25, 40, 'hold'], armL: ta < land ? [120, 30, 'open'] : [10, 20, 'relax'], legL: ta < land ? [20, 40] : undefined,
      prop: { hand: 'R', draw: PROPS.folder, rot: 65 }, sway: [.04 * Math.sin(t * 3), 0] });
    camEnd();
    if (ta >= land && ta < land + .4) { const a = 1 - seg(ta, land, land + .4); G.save(); G.globalAlpha = a; for (let i = 0; i < 7; i++) { const [sx2, sy2] = toScreen(2050 + (i - 3) * 50 * (1 + seg(ta, land, land + .4) * 2), 830, LAST_CAM); G.fillStyle = '#c8cfee'; G.beginPath(); G.ellipse(sx2, sy2, 30, 14, 0, 0, TAU); G.fill(); } G.restore(); }
    imp(lt, land, 'invert', {});
    if (lt < .3) slashWipe(.5 + seg(lt, 0, .3) * .5, SW);
  }
  // 4 ── insert: the TOP SECRET folder spins in close-up
  function s04(t, lt, dur) {
    flatBG('#2a2c5a', '#141633', '#07081a');
    const q = rnd('bok'); for (let i = 0; i < 22; i++) { const x = q() * W, y = q() * H, r = 30 + q() * 90; G.fillStyle = `rgba(${q() < .5 ? '255,210,120' : '120,200,255'},${.08 + q() * .12})`; G.beginPath(); G.arc(x + Math.sin(t + i) * 20, y, r, 0, TAU); G.fill(); }
    const a = lerp(-.5, .12, easeOut(seg(lt, 0, .9))), fl = Math.cos(lerp(Math.PI * 1.6, 0, easeOut(seg(lt, 0, .8)))), s = lerp(1.6, 2.4, ease(seg(lt, 0, dur)));
    G.save(); G.translate(W / 2 - 160 * s, H / 2); G.rotate(a); G.scale(s * Math.max(.12, Math.abs(fl)), s); PROPS.folder(560, '#3a2410'); G.restore();
    const sw = seg(lt, .5, 1.1); if (sw > 0 && sw < 1) { G.save(); G.globalAlpha = .4; G.fillStyle = '#ffffff'; G.translate(lerp(300, 1600, sw), 0); G.rotate(.3); G.fillRect(-40, -400, 80, 1900); G.restore(); }
    cutIn(lt);
  }
  // 5 ── AMIR on his roof, wind, the head turns: he's on it
  function s05(t, lt, dur) {
    setTOD('night');
    const ta = onTwos(lt), [hx, hy] = hh(t, 7), cam = { x: 760 + hx + 40 * ease(seg(lt, 0, dur)), y: 330 + hy, zoom: 1.35 + .1 * ease(seg(lt, 0, dur)) };
    SET.roofs(cam, t, {});
    const turnK = ease(seg(ta, .35, .6));
    amir(700, 900, 150, { t: ta, headTurn: lerp(-.45, .55, turnK), bodyTurn: .2, face: ta > .6 ? 'determined' : 'neutral', look: [lerp(-.6, .7, turnK), 0],
      blink: ta > .45 && ta < .55 ? 1 : autoBlink(ta, 2), sway: [.12 * Math.sin(t * 5) + .1, 0], armL: [8, 12, 'fist'], armR: [6, 12, 'fist'] });
    camEnd();
    speedLines(t, Math.PI, { n: 16, len: 420, w: 3, col: 'rgba(255,255,255,.25)' });
    cutIn(lt);
  }
  // 6 ── extreme close-up on the eyes
  function s06(t, lt, dur) {
    setTOD('night');
    const ta = onTwos(lt), hit = .12, dz = dramaticZoom(lt, hit, .08, 12);
    flatBG('#ffd27a', '#d8283a', '#3a0a1a');
    G.save(); G.translate(W / 2 + dz.dx, H / 2 + dz.dy); G.scale(dz.zoom, dz.zoom); G.translate(-W / 2, -H / 2);
    bust(DESIGNS.amir, 960, 560, 1900, { t: ta, turn: .05, face: 'determined', blink: 1, look: [.25, 0] });
    G.restore();
    G.fillStyle = '#05061a'; G.fillRect(0, 0, W, 150); G.fillRect(0, H - 150, W, 150);
    imp(lt, hit, 'invert', { x: W / 2, y: H / 2, t });
  }
  // 7 ── side-tracking chase across the first gap
  const C7 = lt => 300 + 980 * lt;
  function s07(t, lt, dur) {
    setTOD('night');
    const ta = onTwos(lt), xa = C7(ta), xs = xa + 620 + 80 * ease(seg(ta, 0, dur)), [hx, hy] = hh(t, 6);
    const cam = { x: C7(lt) + 300 + hx, y: 640 + hy, zoom: 1.12 };
    SET.roofs(cam, t, {}); camEnd(); blurBand(0, 760, { blur: 10, n: 24, t }); parallax(cam, 1);
    runner(shadow, xs, 128, ta, { face: 'smug', look: [-1, 0], headTurn: .1, prop: FOLDER_L });
    const a = runner(amir, xa, 134, ta, { face: 'determined', look: [.8, 0], lean: 16 });
    if (a.head) smearLines(a.head[0] - 560, a.head[1] + 300, a.head[0] - 160, a.head[1] + 300, 280, 'rgba(255,255,255,.85)', 6, 's7' + beatN(ta));
    camEnd();
    speedLines(t, 0, { n: 24, len: 600, w: 4, col: 'rgba(255,255,255,.32)' });
    if (lt < .3) slashWipe(.5 + seg(lt, 0, .3) * .5, SW);
  }
  // 8 ── low angle: the Shadow leaps the second gap, slow at the apex, looks back
  function s08(t, lt, dur) {
    setTOD('night');
    const ta = onTwos(lt), r = (x => x < .5 ? .5 * Math.pow(2 * x, .6) : 1 - .5 * Math.pow(2 - 2 * x, .6))(seg(ta, .05, dur)), x = lerp(2420, 3120, r);
    const [hx, hy] = hh(t, 5), cam = { x: 2770 + hx, y: 400 + hy, zoom: 1.1, rot: -.05 };
    SET.roofs(cam, t, {});
    runner(shadow, x, 130, ta, { face: 'smug', headTurn: -.25, look: [-1, .2], prop: FOLDER_L, h: 240 });
    camEnd();
    speedLines(t, -.4, { n: 20, len: 600, w: 4, col: 'rgba(255,255,255,.3)' });
    cutIn(lt);
  }
  // 9 ── AMIR leaps the same gap: apex against the moon, impact
  function s09(t, lt, dur) {
    setTOD('night');
    const ta = onTwos(lt), r = (x => x < .5 ? .5 * Math.pow(2 * x, .55) : 1 - .5 * Math.pow(2 - 2 * x, .55))(seg(ta, 0, dur)), x = lerp(2480, 3080, r);
    const ap = dur * .5, dz = dramaticZoom(lt, ap, .1, 16), p = roofPath(x, 300);
    const cam = { x: 2780 + dz.dx, y: p.y - 470 + dz.dy, zoom: 1.0 * dz.zoom, rot: .04 };
    SET.roofs(cam, t, { moon: [1640, 300] });
    const a = runner(amir, x, 132, ta, { face: 'determined', look: [.7, -.2], h: 300 });
    camEnd();
    if (p.air) speedLines(t, -.2, { n: 34, len: 700, w: 5, col: 'rgba(255,255,255,.38)' });
    imp(lt, ap, 'invert', { x: W / 2, y: H * .45, t });
    cutIn(lt);
  }
  // 10 ── magazine panels: legs / eyes / the file
  function s10(t, lt, dur) {
    setTOD('night');
    const ta = onTwos(lt);
    G.fillStyle = '#ffffff'; G.fillRect(0, 0, W, H);
    const panels = [[[0, 0], [700, 0], [560, H], [0, H]], [[724, 0], [1290, 0], [1150, H], [584, H]], [[1314, 0], [W, 0], [W, H], [1174, H]]];
    panels.forEach((P, i) => {
      const k = easeOut(seg(lt, i * .1, i * .1 + .22)), off = (1 - k) * (i % 2 ? -H : H);
      G.save(); G.translate(0, off); G.beginPath(); P.forEach((p, j) => j ? G.lineTo(...p) : G.moveTo(...p)); G.closePath(); G.clip();
      const c = [['#3a3f8a', '#14163a'], ['#ffd27a', '#d8283a'], ['#9fb0ff', '#1a1c48']][i], cx = (P[0][0] + P[2][0]) / 2;
      const g = G.createLinearGradient(0, 0, 0, H); g.addColorStop(0, c[0]); g.addColorStop(1, c[1]); G.fillStyle = g; G.fillRect(0, 0, W, H);
      speedLines(t + i, i === 1 ? Math.PI / 2 : 0, { n: 24, len: 500, w: 4, col: 'rgba(255,255,255,.45)', seed: 'p' + i });
      if (i === 0) amir(cx + 40, 1500, 330, { t: ta, turn: .85, run: ta * 2.4, runAmt: 1, face: 'determined' });
      if (i === 1) bust(DESIGNS.amir, cx, 560, 760, { t: ta, turn: .1, face: 'determined', blink: 1 });
      if (i === 2) shadow(cx - 40, 1700, 300, { t: ta, turn: .85, run: ta * 2.4, runAmt: 1, face: 'smug', prop: { hand: 'L', draw: PROPS.folder, rot: -40 } });
      G.restore();
    });
    G.strokeStyle = '#0c0e2a'; G.lineWidth = 6;
    panels.forEach(P => { G.beginPath(); P.forEach((p, j) => j ? G.lineTo(...p) : G.moveTo(...p)); G.closePath(); G.stroke(); });
    cutIn(lt);
  }
  // 11 ── the long run past the billboard, and the third gap
  const C11 = lt => 3080 + 900 * lt;
  function s11(t, lt, dur) {
    setTOD('night');
    const ta = onTwos(lt), xa = C11(ta), xs = xa + 700, [hx, hy] = hh(t, 6);
    const cam = { x: C11(lt) + 340 + hx, y: 600 + hy, zoom: 1.0 };
    SET.roofs(cam, t, {}); camEnd(); blurBand(0, 640, { blur: 6, n: 18, t }); parallax(cam, 1);
    runner(shadow, xs, 122, ta, { face: 'surprised', look: [-1, 0], prop: FOLDER_L });
    runner(amir, xa, 126, ta, { face: 'determined', look: [.8, 0], lean: 16 });
    camEnd();
    speedLines(t, 0, { n: 18, len: 520, w: 3, col: 'rgba(255,255,255,.25)' });
    cutIn(lt);
  }
  // 12 ── the last roof: the Shadow skids at the edge, turns, shocked
  function s12(t, lt, dur) {
    setTOD('night');
    const ta = onTwos(lt), skid = easeOut(seg(ta, 0, .35)), x = lerp(6280, 6600, skid), tk = take(ta, .45, 1), [hx, hy] = hh(t, 8);
    const cam = { x: 6450 + hx, y: 400 + hy, zoom: 1.2 };
    SET.roofs(cam, t, {});
    shadow(x, 870, 150, { t: ta, turn: ta < .4 ? .8 : -.5, face: ta < .45 ? 'smug' : 'shocked', sq: tk.sq * .6, dy: tk.dy * .2, lean: ta < .4 ? -20 * skid : 0, look: [-.8, 0],
      armR: [30, 40, 'hold'], prop: { hand: 'R', draw: PROPS.folder, rot: 60 }, sway: [.15 * Math.sin(t * 4), 0] });
    camEnd();
    if (ta < .4) smearLines(W * .2, H * .82, W * .55, H * .82, 60, 'rgba(255,255,255,.8)', 5, 'sk');
    cutIn(lt);
  }
  // 13 ── AMIR's big leap at the camera, he snatches the file: "!!"
  function s13(t, lt, dur) {
    setTOD('night');
    const ta = onTwos(lt), hit = .55, after = ta >= hit, dz = dramaticZoom(lt, hit, .14, 22);
    const cam = { x: 6350 + dz.dx, y: 420 + dz.dy, zoom: 1.1 * dz.zoom };
    SET.roofs(cam, t, { moon: [1300, 220] });
    if (after) { camEnd(); flatBG('#fff1c8', '#f0a040', '#7a1a20'); G.save(); G.setTransform(1, 0, 0, 1, 0, 0); focusLines(t, W * .5, H * .4, { col: 'rgba(255,255,255,.9)', r: 360, n: 120, w: 14 }); G.restore(); parallax(cam, 1); }
    const k = easeOut(seg(ta, 0, hit)), ax = lerp(5900, 6330, k), ay = lerp(700, 870, k) - 260 * Math.sin(Math.PI * k) * (1 - k * .3);
    const tk = take(ta, hit + .05, 1.2);
    shadow(6600, 870 + tk.dy * 20, 150, { t: ta, turn: -.5, face: after ? 'shocked' : 'scared', sq: tk.sq * .5, look: [-.7, -.2],
      armR: after ? [60, 40, 'open'] : [70, 10, 'hold'], prop: after ? undefined : { hand: 'R', draw: PROPS.folder, rot: 30 } });
    const a = amir(ax, after ? 870 : ay, 150, { t: ta, turn: .6, face: after ? 'smug' : 'determined', ground: after, lean: after ? 10 + 8 * spring(ta, hit, 6, 16) : 24,
      armL: after ? [70, 10, 'hold'] : [lerp(40, 95, k), 10, 'open'], armR: [-60, 40, 'fist'], legL: after ? undefined : [70, 100], legR: after ? undefined : [-30, 70],
      prop: after ? { hand: 'L', draw: PROPS.folder, rot: -60 } : undefined });
    if (!after && a.handL) smearLines(a.handL[0] - 420, a.handL[1] + 160, a.handL[0] - 40, a.handL[1], 160, 'rgba(255,255,255,.95)', 6, 's13' + beatN(ta));
    camEnd();
    if (after && lt < hit + .5) bigText('!!', 1500, 260, 220, '#d8283a', .12, backOut(seg(lt, hit, hit + .15)));
    imp(lt, hit, 'mono', { x: W / 2, y: H * .45, t });
    cutIn(lt);
  }
  // 14 ── the Shadow flips off the roof and vanishes; AMIR keeps the file
  function s14(t, lt, dur) {
    setTOD('night');
    const ta = onTwos(lt), [hx, hy] = hh(t, 5), cam = { x: 6300 + hx, y: 430 + hy, zoom: 1.1 };
    SET.roofs(cam, t, {});
    amir(6150, 870, 150, { t: ta, turn: .5, face: ta < .7 ? 'smug' : 'surprised', look: [.8, -.3], armL: [40, 60, 'hold'], prop: { hand: 'L', draw: PROPS.folder, rot: -80 } });
    const k = seg(ta, .25, .95);
    if (k < 1) {
      const sx2 = lerp(6560, 7100, k), sy2 = 870 - 420 * Math.sin(Math.PI * k * .8) + 300 * k * k;
      shadow(sx2, sy2, 140, { t: ta, turn: -.4, face: 'smug', ground: k <= 0, tilt: -360 * k * .15, ...(k > 0 ? { legL: [100, 120], legR: [80, 120], armL: [160, 30, 'open'], armR: [150, 30, 'open'] } : {}), look: [-.6, 0] });
      if (k > 0) smearLines(sx2 - 300, sy2 - 80, sx2 - 40, sy2 - 160, 160, 'rgba(255,255,255,.8)', 5, 'fl');
    }
    camEnd();
    cutIn(lt);
  }
  // 15 ── he opens the folder (knees-up, silence)
  function s15(t, lt, dur) {
    setTOD('night');
    const ta = onTwos(lt), cam = { x: 6170, y: 270, zoom: lerp(1.55, 1.7, ease(seg(lt, 0, dur))) };
    SET.roofs(cam, t, {});
    const open = ease(seg(ta, .5, 1.1));
    amir(6150, 1150, 200, { t: ta, turn: .4, face: 'neutral', look: [.3, .8], tilt: 6, blink: autoBlink(ta, 5), armL: [lerp(40, 60, open), lerp(60, 80, open), 'hold'], armR: [lerp(10, 50, open), lerp(20, 90, open), 'open'],
      prop: { hand: 'L', draw: PROPS.folder, rot: lerp(-80, -100, open) }, sway: [.04 * Math.sin(t * 2), 0] });
    camEnd();
    cutIn(lt);
  }
  // 16 ── insert: the page inside… nothing
  function s16(t, lt, dur) {
    const push = 1 + .08 * ease(seg(lt, 0, dur));
    flatBG('#f7f3ea', '#e8e1d0', '#b8ae98');
    G.save(); G.translate(W / 2, H / 2); G.scale(push, push);
    G.fillStyle = '#fbf8f0'; G.fillRect(-520, -460, 1040, 920); G.strokeStyle = '#c8bfa8'; G.lineWidth = 4; G.strokeRect(-520, -460, 1040, 920);
    G.fillStyle = '#1b1c25'; G.font = '900 64px "Anton", sans-serif'; G.textAlign = 'center'; G.fillText('NEXT GAME', 0, -340);
    G.fillStyle = 'rgba(80,90,140,.2)'; for (let i = 0; i < 10; i++) G.fillRect(-440, -240 + i * 66, 880, 3);
    G.restore();
    cutIn(lt);
  }
  // 17 ── shocked close-up "!?"
  function s17(t, lt, dur) {
    setTOD('night');
    const ta = onTwos(lt), hit = .1, dz = dramaticZoom(lt, hit, .16, 22);
    flatBG('#9fb0ff', '#3a3f8a', '#0c0e2a'); focusLines(t, W * .5, H * .42, { col: 'rgba(6,6,20,.9)', r: 420, n: 130, w: 16 });
    G.save(); G.translate(W / 2 + dz.dx, H / 2 + dz.dy); G.scale(dz.zoom, dz.zoom); G.translate(-W / 2, -H / 2);
    bust(DESIGNS.amir, 960, 500, 560, { t: ta, turn: .1, face: 'shocked', fx: ['sweat'] });
    G.restore();
    bigText('!?', 1560, 300, 220, '#ffffff', .15, backOut(seg(lt, hit, hit + .15)));
    imp(lt, hit, 'invert', { x: 960, y: 450, t });
  }
  // 18 ── the stamp: NOT INVENTED YET
  function s18(t, lt, dur) {
    const hit = .55, push = 1 + .05 * ease(seg(lt, 0, dur)), sh = lt >= hit ? shakeXY(t, 18 * Math.exp(-(lt - hit) * 6)) : [0, 0];
    flatBG('#2a2c5a', '#141633', '#07081a'); focusLines(t, W / 2, H / 2, { col: 'rgba(255,255,255,.18)', r: 620, n: 90, w: 10 });
    G.save(); G.translate(W / 2 + sh[0], H / 2 + sh[1]); G.scale(push, push);
    const line = '#3a2410', fw = 620, fh = 760;
    drawGroup([{ path: polyPath([[-fw - 10, -fh / 2 + 20], [-14, -fh / 2], [-14, fh / 2], [-fw - 10, fh / 2 + 20]]), b: '#e8bd6a', s: '#b88a3c', h: '#fff0c8', d: 26, r: 6 }], line, 7);
    drawGroup([{ path: polyPath([[14, -fh / 2], [fw + 10, -fh / 2 + 20], [fw + 10, fh / 2 + 20], [14, fh / 2]]), b: '#f0c878', s: '#c99a48', h: '#fff0c8', d: 26, r: 6 }], line, 7);
    drawGroup([{ path: polyPath([[60, -fh / 2 + 40], [fw - 40, -fh / 2 + 52], [fw - 40, fh / 2 - 10], [60, fh / 2 - 22]]), b: '#fbf8f0', s: '#dcd6c6', h: '#ffffff', d: 14, r: 4 }], '#6a6050', 4);
    G.fillStyle = '#1b1c25'; G.font = '900 44px "Anton", sans-serif'; G.textAlign = 'center'; G.fillText('NEXT GAME', (60 + fw - 40) / 2, -fh / 2 + 120);
    G.fillStyle = 'rgba(80,90,140,.18)'; for (let i = 0; i < 9; i++) G.fillRect(100, -fh / 2 + 180 + i * 58, fw - 180, 3);
    G.save(); G.rotate(-.1); G.fillStyle = '#d8283a'; G.fillRect(-fw + 60, -40, fw - 140, 70); G.fillStyle = '#fff6e8'; G.font = '900 46px "Anton", sans-serif'; G.textBaseline = 'middle'; G.fillText('TOP SECRET', -fw / 2 - 10, -4); G.restore();
    if (lt >= hit - .1) {
      const k = easeOut(seg(lt, hit - .1, hit)), s = lerp(2.4, 1, k);
      G.save(); G.translate(fw / 2 + 10, 60); G.rotate(-.2); G.scale(s, s); G.globalAlpha = seg(lt, hit - .1, hit - .04);
      G.strokeStyle = '#d8283a'; G.lineWidth = 12; G.strokeRect(-300, -120, 600, 240); G.lineWidth = 4; G.strokeRect(-282, -102, 564, 204);
      G.fillStyle = '#d8283a'; G.font = '900 92px "Anton", sans-serif'; G.textAlign = 'center'; G.textBaseline = 'middle'; G.fillText('NOT INVENTED', 0, -34); G.font = '900 74px "Anton", sans-serif'; G.fillText('YET', 0, 58); G.restore();
    }
    G.restore();
    imp(lt, hit, 'red', { x: W / 2 + 300, y: H / 2 + 60, t });
    cutIn(lt);
  }
  // 19 ── alone on the roof under the moon, he smiles
  function s19(t, lt, dur) {
    setTOD('night');
    const ta = onTwos(lt), z = lerp(1.15, .95, ease(seg(lt, 0, dur))), cam = { x: 6200, y: lerp(380, 430, ease(seg(lt, 0, dur))), zoom: z };
    SET.roofs(cam, t, { moon: [1180, 200] });
    const f = faceAt(ta, [[0, 'neutral'], [1.5, 'smile']]);
    amir(6150, 870, 140, { t: ta, turn: .5, face: f.face, sq: f.sq, blink: f.blink ?? autoBlink(ta, 9), look: [.5, -.55], tilt: -6, armL: [12, 18, 'hold'], prop: { hand: 'L', draw: PROPS.folder, rot: 95 },
      sway: [.1 * Math.sin(t * 2.2) + .06, 0] });
    camEnd();
    petals(t, { n: 14, size: 10, wind: 160, kind: 'leaf', seed: 'w' });
    cutIn(lt);
  }
  // 20 ── to the viewers, star iris, end card
  function s20(t, lt, dur) {
    setTOD('night');
    const ta = onTwos(lt), iris0 = 3.0, endT = 3.5;
    if (lt < endT) {
      const dz = dramaticZoom(lt, .05, .08, 10);
      flatBG('#fff6d8', '#f0c060', '#b8282e'); focusLines(t, W * .5, H * .42, { col: 'rgba(255,255,255,.9)', r: 450, n: 110, w: 14 });
      G.save(); G.translate(W / 2 + dz.dx, H / 2 + dz.dy); G.scale(dz.zoom, dz.zoom); G.translate(-W / 2, -H / 2);
      const f = faceAt(ta, [[0, 'smug'], [.5, 'smile'], [1.9, 'happy']]);
      bust(DESIGNS.amir, 960, 500, 540, { t: ta, turn: .06, face: f.face, sq: f.sq, blink: f.blink ?? autoBlink(ta, 11), talk: (lt > .25 && lt < 1.7) || (lt > 1.9 && lt < 3.0), sway: [.02 * Math.sin(t * 1.3), 0] });
      G.restore();
      sparkles(t, 960, 440, 520, 9, 'I', .72);
      if (lt > iris0) irisWipe(seg(lt, iris0, endT) * .5, 960, 470, { shape: 'star', col: '#0c0e2a' });
    } else {
      const el = lt - endT;
      flatBG('#2a2c6a', '#14163a', '#06071a');
      const k = backOut(seg(el, .05, .4));
      G.save(); G.translate(W / 2, 330); G.scale(k, k);
      drawGroup([{ path: polyPath([[-150, 90], [-170, -70], [-85, 10], [0, -110], [85, 10], [170, -70], [150, 90]]), b: '#f0c050', s: '#b8862a', h: '#fff2b0', d: 16, r: 5 }], '#4a2a08', 8);
      G.restore();
      bigText('AMIR NEWS', W / 2, 600, 190, '#ffffff'); bigText('ISSUE 02', W / 2, 730, 58, '#d8283a');
      G.save(); G.direction = 'rtl'; bigText('العملية: الفكرة الجاية', W / 2, 850, 70, '#f0c878', 0, 1, 'Lalezar'); G.restore();
      sparkles(t, W / 2, 330, 260, 8, 'J', .6);
      if (el < .5) irisWipe(.5 + seg(el, 0, .5) * .5, 960, 470, { shape: 'star', col: '#0c0e2a' });
    }
  }
  window.SHOT_TIMES = [0, 1.8, 3.0, 4.6, 5.8, 7.0, 7.8, 9.4, 10.6, 11.8, 12.8, 14.4, 15.4, 16.8, 18.0, 19.4, 20.4, 21.8, 24.0, 27.4];
  const FNS = [s01, s02, s03, s04, s05, s06, s07, s08, s09, s10, s11, s12, s13, s14, s15, s16, s17, s18, s19, s20];
  shots(SHOT_TIMES.map((t0, i) => [t0, FNS[i]]));

  const CAPS = [
    [3.2, 4.55, 'ملف سري اتسرق…'],
    [4.7, 5.75, 'جوّاه… اللعبة الجاية'],
    [12.9, 14.35, 'بقاله أكتر من ٣ سنين بيعمل ألعاب'],
    [16.0, 16.75, 'ومسكه!'],
    [20.6, 21.75, 'الملف… فاضي!'],
    [24.3, 25.9, 'علشان اللعبة الجاية…'],
    [25.9, 27.3, 'لسه محدش اخترعها'],
    [27.6, 29.2, 'اكتبولي في الكومنتات'],
    [29.2, 30.4, 'أعمل لعبة عن إيه؟'],
  ];
  window.overlayHook = (c, t) => {
    for (const [a, b, txt] of CAPS) if (t >= a && t < b) {
      c.save(); c.direction = 'rtl';
      subtitle(c, txt, { size: 62, font: '900 62px "Cairo", sans-serif', alpha: clamp(Math.min((t - a) / .1, (b - t) / .1)) });
      c.restore();
    }
  };
  const AR = CAPS.map(x => x[2]).join(' ') + ' العدد ٢ · العملية: الفكرة الجاية العميل · مطوّر ألعاب';
  window.EXTRA_FONTS.push(['900 62px "Cairo"', AR], ['400 46px "Lalezar"', AR], ['900 76px "Anton"', 'AMIR NEWS ISSUE 02 TOP SECRET NOT INVENTED YET NEXT GAME 3 YEARS OF GAMES CAFE 24H HOTEL ARCADE BAR !?']);
})();
