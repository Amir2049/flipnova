// Score written for this film in Web Audio, rendered offline (sound-soundtrack skill).
// 100 BPM, A minor i–VI–III–VII; layers enter one or two per section; a one-beat break of silence
// before the boss slam; the cut points come from the film's own cue sheet.
// usage: node score.js <out.cues.json> <score.wav>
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
    const master = ac.createGain(); master.gain.value = 0.9; master.connect(ac.destination);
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

    // chords: Am F C G (MIDI), roots for the bass
    const CH = [[57, 60, 64, 69], [53, 57, 60, 65], [55, 60, 64, 67], [55, 59, 62, 67]], RT = [45, 41, 48, 43];
    const chordAt = (beat) => Math.floor(beat / 4) % 4;
    // the pad runs through everything except the break, chord changes every 4 beats and on every section start
    let lastSec = '';
    for (let beat = 0; beat < meta.N / meta.B; beat += 1) {
      const t = T(beat), s = Object.keys(sec).find((k) => beat >= sec[k].a && beat < sec[k].b), ls = beat - sec[s].a;
      if (s === 'hero' && ls < 1) continue; // the break: silence
      const ci = chordAt(beat);
      if (beat % 4 === 0 || s !== lastSec || (s === 'hero' && ls === 1)) { const len = Math.min(4 - (beat % 4), sec[s].b - beat); pad(t, T(len), CH[s === 'hero' ? 0 : ci], s === 'hook' ? 0.035 : s === 'claim' ? 0.04 : 0.05, s === 'esc' || s === 'hero' ? 2600 : 1100); }
      lastSec = s;
      const root = RT[s === 'hero' ? 0 : ci];
      if (s === 'portal') { if (ls % 2 === 0) kick(t, 0.9); bass(t, root, 0.9, 0.22); if (ls >= 2) hat(t + BEAT / 2, 0.08); }
      if (s === 'howto') { if (ls % 2 === 0) kick(t, 0.7); hat(t + BEAT / 2, 0.07); bass(t, root, 0.45, 0.2); }
      if (s === 'orbit') { kick(t, 0.85); bass(t, root, 0.28); bass(t + BEAT / 2, root + 12, 0.25, 0.18); hat(t + BEAT / 2); }
      if (s === 'rush') { kick(t, 1); kick(t + BEAT / 2, 0.7); bass(t, 33, 0.25, 0.32); bass(t + BEAT / 2, 33, 0.25, 0.28); hat(t + BEAT / 4, 0.09); hat(t + BEAT / 2); hat(t + BEAT * 0.75, 0.09); clap(t, 0.38); noise(t, 0.6, 'highpass', 5000, 0.5, 0.12, 0.4); }
      if (s === 'mech') { kick(t, 0.8); bass(t, root, 0.5); if (ls % 2 === 1) hat(t + BEAT / 2); }
      if (s === 'worlds') { kick(t, 0.85); bass(t, root, 0.28); bass(t + BEAT / 2, root + 12, 0.25, 0.18); hat(t + BEAT / 2); hat(t + BEAT * 0.75, 0.06); if (ls % 2 === 1) clap(t, 0.25); }
      if (s === 'esc') { kick(t, 1); bass(t, root, 0.2); bass(t + BEAT / 2, root, 0.2); hat(t + BEAT / 4, 0.08); hat(t + BEAT / 2); hat(t + BEAT * 0.75, 0.08); clap(t, 0.32); }
      if (s === 'hero' && ls >= 1) { if ((ls - 1) % 2 === 0) kick(t, 1); if ((ls - 1) % 2 === 1) clap(t, 0.4); bass(t, 33, 0.55, 0.35); hat(t + BEAT / 2, 0.1); }
      if (s === 'claim') { if (ls % 2 === 0) kick(t, 0.55); bass(t, root, 0.5, 0.2); }
      if (s === 'end') { if (ls < 4 && ls % 2 === 0) kick(t, 0.6); }
    }
    // hook: low drone, a whoosh into the flip, an impact on it
    pad(0, T(sec.hook.b) - 0.1, [33, 45], 0.06, 300);
    whoosh(0, 0.5, 0.3); kick(T(1), 1); boom(T(1), 0.3); whoosh(T(3) - 0.5, 0.5, 0.3); kick(T(3), 1); boom(T(3), 0.4); kick(T(4), 0.7);
    // risers into sections; the biggest into the break
    whoosh(T(sec.worlds.a) - 0.35, 0.4, 0.25); riser(T(sec.portal.a) - T(1.5), T(1.5), 0.2); boom(T(sec.portal.a), 0.7); whoosh(T(sec.orbit.a) - 0.35, 0.4, 0.25); boom(T(sec.rush.a), 0.6); noise(T(sec.claim.a), 0.7, 'highpass', 3000, 0.6, 0.35, 0.5, 9000); riser(T(sec.esc.b) - T(2), T(2), 0.25);
    boom(T(sec.hero.a + 1), 1);                    // the slam, after one beat of silence
    whoosh(T(sec.claim.a) - 0.3, 0.35, 0.2);
    boom(T(sec.end.a + 3), 0.8); whoosh(T(sec.end.a), 0.5, 0.2);  // parade enters, logo lands on beat 3
    pad(T(sec.end.a), T(sec.end.b - sec.end.a) - 0.6, [45, 57, 60, 64, 69], 0.055, 1800);
    [69, 72, 76, 81].forEach((m, i) => bell(T(sec.end.a + 3.5) + i * 0.15, m, 0.07)); // CTA chime
    [0, 1, 2].forEach((i) => bell(T(sec.claim.a) + [1, 22, 40][i] / 30, [76, 79, 81][i], 0.06));

    const buf = await ac.startRendering();
    // to 16-bit WAV
    const L = buf.getChannelData(0), R = buf.getChannelData(1), n = L.length, ab = new ArrayBuffer(44 + n * 4), dv = new DataView(ab);
    const ws = (o, s) => { for (let i = 0; i < s.length; i++) dv.setUint8(o + i, s.charCodeAt(i)); };
    ws(0, 'RIFF'); dv.setUint32(4, 36 + n * 4, true); ws(8, 'WAVE'); ws(12, 'fmt '); dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, 2, true); dv.setUint32(24, SR, true); dv.setUint32(28, SR * 4, true); dv.setUint16(32, 4, true); dv.setUint16(34, 16, true); ws(36, 'data'); dv.setUint32(40, n * 4, true);
    for (let i = 0; i < n; i++) { dv.setInt16(44 + i * 4, Math.max(-1, Math.min(1, L[i])) * 32767, true); dv.setInt16(46 + i * 4, Math.max(-1, Math.min(1, R[i])) * 32767, true); }
    let s = ''; const u8 = new Uint8Array(ab); for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s);
  }, meta);
  fs.writeFileSync(outWav, Buffer.from(b64, 'base64')); console.log('score', outWav); await b.close();
})();
