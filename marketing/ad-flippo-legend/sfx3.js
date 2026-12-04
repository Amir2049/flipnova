// Music-free sound design for this film (no instruments, no drums, no melody): Web Audio, rendered offline.
// Layers: a low rumble + wind bed that swells into each section, whooshes into every cut, layered impacts
// (sub drop + crack + debris + reverb tail) on every hit in the cue sheet, noise risers into the big moments,
// one beat of total silence before the boss slam, footsteps for the parade at the end.
// usage: node sfx3.js <out.cues.json> <design.wav>
const { chromium } = require('playwright'); const fs = require('fs');
const [cuesFile, outWav] = process.argv.slice(2);
const meta = JSON.parse(fs.readFileSync(cuesFile, 'utf8'));
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  const b64 = await p.evaluate(async (meta) => {
    const SR = 48000, BEAT = 0.6, LEN = meta.N / meta.FPS + 1.5;
    const ac = new OfflineAudioContext(2, Math.ceil(SR * LEN), SR);
    let sd = 7; const rnd = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
    const sec = {}; for (const k in meta.S) sec[k] = { a: meta.S[k].a / meta.B, b: meta.S[k].b / meta.B }; // in beats
    const T = (beat) => beat * BEAT;
    const master = ac.createGain(); master.gain.value = 0.6; const comp = ac.createDynamicsCompressor(); comp.threshold.value = -10; comp.knee.value = 6; comp.ratio.value = 3; comp.attack.value = 0.003; comp.release.value = 0.2; master.connect(comp); comp.connect(ac.destination);
    // reverb from a seeded noise impulse
    const ir = ac.createBuffer(2, SR * 2.2, SR); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = (rnd() * 2 - 1) * Math.pow(1 - i / d.length, 3.2); }
    const rev = ac.createConvolver(); rev.buffer = ir; const revG = ac.createGain(); revG.gain.value = 0.32; rev.connect(revG); revG.connect(master);
    const noiseBuf = ac.createBuffer(1, SR * 2, SR); { const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = rnd() * 2 - 1; }
    const out = (node, wet) => { node.connect(master); if (wet) { const s = ac.createGain(); s.gain.value = wet; node.connect(s); s.connect(rev); } };
    const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);

    function kick(t, v = 1) { const o = ac.createOscillator(), gn = ac.createGain(); o.frequency.setValueAtTime(155, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.12); gn.gain.setValueAtTime(0.0001, t); gn.gain.exponentialRampToValueAtTime(0.9 * v, t + 0.004); gn.gain.exponentialRampToValueAtTime(0.0001, t + 0.42); o.connect(gn); out(gn); o.start(t); o.stop(t + 0.45); }
    function noise(t, dur, type, f, q, v, wet, f2) { const s = ac.createBufferSource(); s.buffer = noiseBuf; const bq = ac.createBiquadFilter(); bq.type = type; bq.frequency.setValueAtTime(f, t); if (f2) bq.frequency.exponentialRampToValueAtTime(f2, t + dur); bq.Q.value = q; const gn = ac.createGain(); gn.gain.setValueAtTime(0.0001, t); gn.gain.exponentialRampToValueAtTime(v, t + Math.min(0.01, dur / 3)); gn.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(bq); bq.connect(gn); out(gn, wet); s.start(t, rnd()); s.stop(t + dur + 0.05); }
    const hat = (t, v = 0.12) => noise(t, 0.05, 'highpass', 8000, 0.7, v, 0.05);
    const clap = (t, v = 0.35) => { noise(t, 0.18, 'bandpass', 1600, 1.2, v, 0.35); noise(t + 0.012, 0.14, 'bandpass', 1400, 1.0, v * 0.6, 0.3); };
    function riser(t, dur, v = 0.22) { noise(t, dur, 'bandpass', 300, 2.5, v, 0.4, 7000); const o = ac.createOscillator(), gn = ac.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(880, t + dur); gn.gain.setValueAtTime(0.0001, t); gn.gain.exponentialRampToValueAtTime(0.05, t + dur * 0.95); gn.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.02); const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2500; o.connect(lp); lp.connect(gn); out(gn, 0.3); o.start(t); o.stop(t + dur + 0.05); }
    function boom(t, v = 1) { const o = ac.createOscillator(), gn = ac.createGain(); o.frequency.setValueAtTime(90, t); o.frequency.exponentialRampToValueAtTime(28, t + 1.4); gn.gain.setValueAtTime(0.0001, t); gn.gain.exponentialRampToValueAtTime(0.95 * v, t + 0.01); gn.gain.exponentialRampToValueAtTime(0.0001, t + 2.2); o.connect(gn); out(gn, 0.2); o.start(t); o.stop(t + 2.3); noise(t, 0.9, 'lowpass', 2500, 0.5, 0.45 * v, 0.6, 200); }
    function whoosh(t, dur = 0.45, v = 0.25) { noise(t, dur, 'bandpass', 500, 1.5, v, 0.3, 4500); }
    function pad(t, dur, notes, v = 0.05, cutoff = 1200) {
      const gn = ac.createGain(); gn.gain.setValueAtTime(0.0001, t); gn.gain.linearRampToValueAtTime(v, t + 0.25); gn.gain.setValueAtTime(v, t + dur - 0.2); gn.gain.linearRampToValueAtTime(0.0001, t + dur + 0.3);
      const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = cutoff; lp.Q.value = 0.6; lp.connect(gn); out(gn, 0.5);
      notes.forEach((m) => [-7, 7].forEach((det) => { const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = hz(m); o.detune.value = det; o.connect(lp); o.start(t); o.stop(t + dur + 0.4); }));
    }
    function bass(t, m, dur, v = 0.28) { const o = ac.createOscillator(), gn = ac.createGain(), lp = ac.createBiquadFilter(); o.type = 'triangle'; o.frequency.value = hz(m); lp.type = 'lowpass'; lp.frequency.value = 400; gn.gain.setValueAtTime(0.0001, t); gn.gain.exponentialRampToValueAtTime(v, t + 0.01); gn.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(lp); lp.connect(gn); out(gn); o.start(t); o.stop(t + dur + 0.05); }
    function bell(t, m, v = 0.08) { [1, 2.01, 3.98].forEach((r, i) => { const o = ac.createOscillator(), gn = ac.createGain(); o.type = 'sine'; o.frequency.value = hz(m) * r; gn.gain.setValueAtTime(0.0001, t); gn.gain.exponentialRampToValueAtTime(v / (i + 1), t + 0.005); gn.gain.exponentialRampToValueAtTime(0.0001, t + 1.2); o.connect(gn); out(gn, 0.5); o.start(t); o.stop(t + 1.3); }); }


    // ---- extra design voices (all noise / pitch-swept impacts, nothing tonal that plays notes)
    // looped noise (the shared buffer is only 2 s long), so long beds don't run out
    function bed(t, dur, type, f0, f1, q, v, wet) { const s = ac.createBufferSource(); s.buffer = noiseBuf; s.loop = true; const bq = ac.createBiquadFilter(); bq.type = type; bq.Q.value = q; bq.frequency.setValueAtTime(f0, t); bq.frequency.linearRampToValueAtTime(f1, t + dur * 0.5); bq.frequency.linearRampToValueAtTime(f0, t + dur);
      const gn = ac.createGain(), r = Math.min(0.6, dur / 3); gn.gain.setValueAtTime(0.0001, t); gn.gain.linearRampToValueAtTime(v, t + r); gn.gain.setValueAtTime(v, t + dur - r); gn.gain.linearRampToValueAtTime(0.0001, t + dur); s.connect(bq); bq.connect(gn); out(gn, wet); s.start(t, rnd()); s.stop(t + dur + 0.05); }
    function rumble(t, dur, v, f = 90) { if (dur > 1.8) bed(t, dur, 'lowpass', f, f * 1.4, 0.7, v, 0.2); else noise(t, dur, 'lowpass', f, 0.7, v, 0.2); }
    function wind(t, dur, v, f0 = 300, f1 = 900) { const s = ac.createBufferSource(); s.buffer = noiseBuf; s.loop = true; const bq = ac.createBiquadFilter(); bq.type = 'bandpass'; bq.Q.value = 0.9; bq.frequency.setValueAtTime(f0, t); bq.frequency.linearRampToValueAtTime(f1, t + dur * 0.5); bq.frequency.linearRampToValueAtTime(f0, t + dur);
      const gn = ac.createGain(); gn.gain.setValueAtTime(0.0001, t); gn.gain.linearRampToValueAtTime(v, t + Math.min(0.8, dur / 3)); gn.gain.setValueAtTime(v, t + dur - Math.min(0.8, dur / 3)); gn.gain.linearRampToValueAtTime(0.0001, t + dur); s.connect(bq); bq.connect(gn); out(gn, 0.3); s.start(t, rnd()); s.stop(t + dur + 0.05); }
    function nriser(t, dur, v = 0.3) { noise(t, dur, 'bandpass', 250, 2.2, v, 0.5, 8000); noise(t, dur, 'highpass', 2000, 0.7, v * 0.4, 0.4, 9000); }
    function crack(t, v = 0.6) { noise(t, 0.09, 'highpass', 2500, 0.8, v, 0.5); noise(t, 0.25, 'bandpass', 900, 1.2, v * 0.6, 0.6, 300); }
    function debris(t, v = 0.25) { for (let i = 0; i < 9; i++) { const dt = 0.04 + rnd() * 0.5; noise(t + dt, 0.03 + rnd() * 0.05, 'bandpass', 1500 + rnd() * 4000, 3, v * (1 - dt), 0.4); } }
    function impact(t, v = 1) { boom(t, v); crack(t, 0.55 * v); debris(t + 0.02, 0.18 * v); kickThud(t, v); }
    function kickThud(t, v) { const o = ac.createOscillator(), gn = ac.createGain(); o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(35, t + 0.18); gn.gain.setValueAtTime(0.0001, t); gn.gain.exponentialRampToValueAtTime(0.8 * v, t + 0.004); gn.gain.exponentialRampToValueAtTime(0.0001, t + 0.35); o.connect(gn); out(gn, 0.25); o.start(t); o.stop(t + 0.4); }
    function step(t, v = 0.08) { noise(t, 0.035, 'bandpass', 700 + rnd() * 900, 2, v, 0.1); }
    function sparkle(t, v = 0.06) { for (let i = 0; i < 6; i++) noise(t + rnd() * 0.6, 0.02, 'highpass', 6000 + rnd() * 5000, 1, v, 0.6); }
    const S0 = (k) => T(sec[k].a), S1 = (k) => T(sec[k].b);
    const silenceA = T(sec.hero.a), silenceB = T(sec.hero.a + 1);

    // v2 (softer): fewer, rounder sounds. No cracks or debris, no hit on every cue: a quiet airy bed, soft air
    // whooshes on the cuts, a warm low thump only on the few moments that matter.
    function thump(t, v = 0.5) { const o = ac.createOscillator(), gn = ac.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(75, t); o.frequency.exponentialRampToValueAtTime(38, t + 0.5); gn.gain.setValueAtTime(0.0001, t); gn.gain.exponentialRampToValueAtTime(v, t + 0.015); gn.gain.exponentialRampToValueAtTime(0.0001, t + 0.9); o.connect(gn); out(gn, 0.15); o.start(t); o.stop(t + 1); }
    function air(t, dur = 0.5, v = 0.08) { noise(t, dur, 'bandpass', 400, 0.8, v, 0.35, 2200); }
    const lvl = { hook: 0.05, portal: 0.05, mech: 0.06, orbit: 0.05, worlds: 0.05, esc: 0.06, hero: 0.07, rush: 0.07, claim: 0.04, end: 0.05 };
    for (const k in sec) { if (!lvl[k]) continue; const a = k === 'hero' ? silenceB : S0(k), d = S1(k) - a; bed(a, d + 0.4, 'bandpass', 250, 600, 0.6, lvl[k], 0.4); bed(a, d + 0.4, 'lowpass', 70, 90, 0.5, lvl[k] * 1.2, 0); }
    // hook: air rushing up, a soft landing on the ceiling, air rushing down, a soft landing on the floor
    air(0, 0.6, 0.1); thump(T(1), 0.45); air(T(2) + 0.1, 0.5, 0.1); thump(T(3), 0.5);
    // cuts: a light air whoosh into each one
    ['portal', 'mech', 'orbit', 'worlds', 'esc', 'rush', 'claim', 'end'].forEach((k) => air(S0(k) - 0.35, 0.45, 0.07));
    // the few big moments: logo assembled, the boss slam after one beat of silence, the end logo
    thump(S0('portal') + 2, 0.45); nriser(silenceA - T(2), T(2), 0.06); thump(silenceB, 0.7); thump(S0('end') + 1.8, 0.55);
    // the parade: soft little footsteps, a light sparkle when they celebrate
    for (let f = 0; f < 66; f += 3) step(S0('end') + f / 30 + rnd() * 0.02, 0.03);
    sparkle(S0('end') + 97 / 30, 0.03);
    const buf = await ac.startRendering();
    // to 16-bit WAV
    const L = buf.getChannelData(0), R = buf.getChannelData(1), n = L.length, ab = new ArrayBuffer(44 + n * 4), dv = new DataView(ab);
    const ws = (o, s) => { for (let i = 0; i < s.length; i++) dv.setUint8(o + i, s.charCodeAt(i)); };
    ws(0, 'RIFF'); dv.setUint32(4, 36 + n * 4, true); ws(8, 'WAVE'); ws(12, 'fmt '); dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, 2, true); dv.setUint32(24, SR, true); dv.setUint32(28, SR * 4, true); dv.setUint16(32, 4, true); dv.setUint16(34, 16, true); ws(36, 'data'); dv.setUint32(40, n * 4, true);
    for (let i = 0; i < n; i++) { dv.setInt16(44 + i * 4, Math.max(-1, Math.min(1, L[i])) * 32767, true); dv.setInt16(46 + i * 4, Math.max(-1, Math.min(1, R[i])) * 32767, true); }
    let s = ''; const u8 = new Uint8Array(ab); for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s);
  }, meta);
  fs.writeFileSync(outWav, Buffer.from(b64, 'base64')); console.log('design', outWav); await b.close();
})();
