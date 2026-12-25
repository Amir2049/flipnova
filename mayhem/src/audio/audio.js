// WebAudio SFX engine (no music by design). Manifest-driven: public/audio/manifest.json.
// Variants + pitch jitter, per-event voice limits, stereo pan / distance level from the camera,
// looping sounds bound to entities, master bus compressor, and an event log for MIZAN.
export class Audio {
  constructor() {
    this.ctx = null; this.buffers = new Map(); this.manifest = {}; this.log = []; this.time = () => 0; this.clock = () => 0;
    this.voices = new Map(); this.loops = new Map(); this.enabled = true; this.listener = null; this.volume = 0.9;
    this.rand = Math.random;
  }
  async init() {
    try { this.manifest = await (await fetch('audio/manifest.json')).json(); } catch { this.manifest = {}; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.comp = this.ctx.createDynamicsCompressor();
    this.comp.threshold.value = -14; this.comp.ratio.value = 4; this.comp.attack.value = 0.004; this.comp.release.value = 0.15;
    this.master = this.ctx.createGain(); this.master.gain.value = this.volume;
    this.master.connect(this.comp).connect(this.ctx.destination);
    const files = (late) => new Set(Object.values(this.manifest).filter((e) => !!e.late === late).flatMap((e) => e.files || [])), load = (L) => Promise.all([...L].map(async (f) => {
      try { const r = await fetch(f); const b = await this.ctx.decodeAudioData(await r.arrayBuffer()); this.buffers.set(f, b); } catch (e) { console.warn('audio load failed', f); }
    }));
    await load(files(false)); this.late = load(files(true));      // the voices come after the first picture: nobody screams on the title
  }
  resume() { if (this.ctx?.state === 'suspended') this.ctx.resume(); }
  setVolume(v) { this.volume = v; if (this.master) this.master.gain.value = v; }
  /** pan and distance level from the camera's target; `range` (m to silence) and `minGain` (floor) are per event */
  _spatial(pos, e = {}) {
    if (!pos || !this.listener) return { pan: 0, gain: 1 };
    const cam = this.listener;
    const dx = pos.x - cam.target.x, dz = pos.z - cam.target.z;
    const pan = Math.max(-0.8, Math.min(0.8, dx / 9));
    const d = Math.hypot(dx, dz, (pos.y ?? 0) - cam.target.y);
    return { pan, gain: Math.max(e.minGain ?? 0.35, 1 - d / (e.range ?? 28)) };
  }
  play(event, o = {}) {
    if (o.chance !== undefined && this.rand() > o.chance) return null;
    if (o.who && this.manifest[event + '_' + o.who]) event += '_' + o.who;      // his own voice (game/voice.js)
    const entry = { t: +this.time().toFixed(3), rt: +this.clock().toFixed(4), event, vol: o.vol ?? 1 };
    this.log.push(entry);
    if (this.log.length > 5000) this.log.shift();
    const e = this.manifest[event];
    if (!e || !this.ctx || !this.enabled) return null;
    const max = e.maxVoices ?? 4;
    // a voice counts until its sound has played out on the game's audio clock (the clock renderLog follows),
    // not until onended: the browser can't fire that while the sim runs ahead of real time (MIZAN, slow renders)
    const now = this.clock(), live = (this.voices.get(event) || []).filter((v) => v.alive && (v.loop || now < v.until));
    const sp = this._spatial(o.pos, e), gain = (e.volume ?? 0.8) * (o.vol ?? 1) * sp.gain;
    if (live.length >= max) {
      // default: the oldest voice makes room. 'quietest': the quietest one does, and only for a louder sound;
      // otherwise the new one is dropped (constant sounds like footsteps keep the near ones, never pile up)
      let k = 0;
      if (e.steal === 'quietest') {
        for (let i = 1; i < live.length; i++) if (live[i].gain.gain.value < live[k].gain.gain.value) k = i;
        if (live[k].gain.gain.value >= gain) return null;
      }
      const old = live.splice(k, 1)[0];
      try { old.src.stop(); } catch {} this._ended(old); old.alive = false;
    }
    const avail = (e.files || []).filter((f) => this.buffers.has(f));
    if (!avail.length) return null;
    const file = avail[Math.floor(this.rand() * avail.length)];
    const buf = this.buffers.get(file);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const pv = e.pitchVar ?? 0.06;
    src.playbackRate.value = (o.pitch ?? 1) * (this.slow < 1 && !/^(ui_|say_|amb|countdown)/.test(event) ? this.slow : 1) * (1 + (this.rand() * 2 - 1) * pv);
    const g = this.ctx.createGain();
    g.gain.value = gain;
    const p = this.ctx.createStereoPanner(); p.pan.value = sp.pan;
    src.connect(g).connect(p).connect(this.master);
    // full playback description, so MIZAN can re-render exactly what was heard (recordings with real audio)
    Object.assign(entry, { file, rate: +src.playbackRate.value.toFixed(4), gain: +g.gain.value.toFixed(4), pan: +sp.pan.toFixed(3), loop: !!(o.loopFor || e.loop) });
    const v = { src, alive: true, gain: g, entry, loop: !!(o.loopFor || e.loop), until: now + buf.duration / src.playbackRate.value };
    src.onended = () => { v.alive = false; };
    if (o.loopFor || e.loop) { src.loop = true; if (o.loopFor) this.loops.set(o.loopFor, v); }
    src.start();
    this.voices.set(event, [...live, v]);
    return v;
  }
  /** stop one sound that is playing, quickly but without a click */
  cut(v, s = 0.06) { if (!v?.alive || !this.ctx) return; try { const t = this.ctx.currentTime, G = v.gain.gain; G.setValueAtTime(G.value, t); G.linearRampToValueAtTime(0.0001, t + s); v.src.stop(t + s + 0.01); } catch { /* it has ended by itself */ } this._ended(v); v.alive = false; }
  _ended(v) { if (v?.entry && v.entry.end === undefined) v.entry.end = +this.clock().toFixed(4); }
  stopLoop(owner) { const v = this.loops.get(owner); if (v) { try { v.src.stop(); } catch {} this._ended(v); this.loops.delete(owner); } }
  stopAll() {
    for (const v of this.loops.values()) { try { v.src.stop(); } catch {} this._ended(v); }
    this.loops.clear();
    for (const l of this.voices.values()) for (const v of l) { try { v.src.stop(); } catch {} if (v.alive) this._ended(v); }
  }
  /** Re-render a slice of the event log offline (same buffers, rates, gains, pans, bus compressor) -> 16-bit WAV bytes. */
  async renderLog(t0, t1, sampleRate = 44100) {
    const len = Math.ceil((t1 - t0) * sampleRate);
    const oc = new OfflineAudioContext(2, len, sampleRate);
    const comp = oc.createDynamicsCompressor();
    comp.threshold.value = -14; comp.ratio.value = 4; comp.attack.value = 0.004; comp.release.value = 0.15;
    const master = oc.createGain(); master.gain.value = this.volume;
    master.connect(comp).connect(oc.destination);
    let n = 0;
    for (const e of this.log) {
      if (!e.file || e.rt > t1) continue;
      const buf = this.buffers.get(e.file); if (!buf) continue;
      const end = e.end ?? (e.loop ? t1 : e.rt + buf.duration / e.rate);
      if (end < t0) continue;
      const src = oc.createBufferSource(); src.buffer = buf; src.playbackRate.value = e.rate; src.loop = e.loop;
      const g = oc.createGain(); g.gain.value = e.gain;
      const p = oc.createStereoPanner(); p.pan.value = e.pan;
      src.connect(g).connect(p).connect(master);
      const startAt = Math.max(0, e.rt - t0), offset = Math.max(0, t0 - e.rt) * e.rate;
      src.start(startAt, e.loop ? offset % buf.duration : offset);
      if (end < t1) src.stop(end - t0);
      n++;
    }
    const out = await oc.startRendering();
    const L = out.getChannelData(0), R = out.getChannelData(1);
    const wav = new DataView(new ArrayBuffer(44 + len * 4));
    const w = (o, s) => [...s].forEach((c, i) => wav.setUint8(o + i, c.charCodeAt(0)));
    w(0, 'RIFF'); wav.setUint32(4, 36 + len * 4, true); w(8, 'WAVE'); w(12, 'fmt '); wav.setUint32(16, 16, true);
    wav.setUint16(20, 1, true); wav.setUint16(22, 2, true); wav.setUint32(24, sampleRate, true); wav.setUint32(28, sampleRate * 4, true);
    wav.setUint16(32, 4, true); wav.setUint16(34, 16, true); w(36, 'data'); wav.setUint32(40, len * 4, true);
    for (let i = 0; i < len; i++) {
      wav.setInt16(44 + i * 4, Math.max(-1, Math.min(1, L[i])) * 32767, true);
      wav.setInt16(46 + i * 4, Math.max(-1, Math.min(1, R[i])) * 32767, true);
    }
    return { bytes: new Uint8Array(wav.buffer), voices: n };
  }
}
