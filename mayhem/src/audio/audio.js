// WebAudio SFX engine (no music by design). Manifest-driven: public/audio/manifest.json.
// Variants + pitch jitter, per-event voice limits, stereo pan / distance level from the camera,
// looping sounds bound to entities, master bus compressor, and an event log for MIZAN.
export class Audio {
  constructor() {
    this.ctx = null; this.buffers = new Map(); this.manifest = {}; this.log = []; this.time = () => 0;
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
    const files = new Set(Object.values(this.manifest).flatMap((e) => e.files || []));
    await Promise.all([...files].map(async (f) => {
      try { const r = await fetch(f); const b = await this.ctx.decodeAudioData(await r.arrayBuffer()); this.buffers.set(f, b); } catch (e) { console.warn('audio load failed', f); }
    }));
  }
  resume() { if (this.ctx?.state === 'suspended') this.ctx.resume(); }
  setVolume(v) { this.volume = v; if (this.master) this.master.gain.value = v; }
  _spatial(pos) {
    if (!pos || !this.listener) return { pan: 0, gain: 1 };
    const cam = this.listener;
    const dx = pos.x - cam.target.x, dz = pos.z - cam.target.z;
    const pan = Math.max(-0.8, Math.min(0.8, dx / 9));
    const d = Math.hypot(dx, dz, (pos.y ?? 0) - cam.target.y);
    return { pan, gain: Math.max(0.35, 1 - d / 28) };
  }
  play(event, o = {}) {
    if (o.chance !== undefined && this.rand() > o.chance) return null;
    this.log.push({ t: +this.time().toFixed(3), event, vol: o.vol ?? 1 });
    if (this.log.length > 5000) this.log.shift();
    const e = this.manifest[event];
    if (!e || !this.ctx || !this.enabled) return null;
    const max = e.maxVoices ?? 4;
    const live = (this.voices.get(event) || []).filter((v) => v.alive);
    if (live.length >= max) { try { live[0].src.stop(); } catch {} }
    const avail = (e.files || []).filter((f) => this.buffers.has(f));
    if (!avail.length) return null;
    const buf = this.buffers.get(avail[Math.floor(this.rand() * avail.length)]);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const pv = e.pitchVar ?? 0.06;
    src.playbackRate.value = (o.pitch ?? 1) * (1 + (this.rand() * 2 - 1) * pv);
    const g = this.ctx.createGain();
    const sp = this._spatial(o.pos);
    g.gain.value = (e.volume ?? 0.8) * (o.vol ?? 1) * sp.gain;
    const p = this.ctx.createStereoPanner(); p.pan.value = sp.pan;
    src.connect(g).connect(p).connect(this.master);
    const v = { src, alive: true, gain: g };
    src.onended = () => { v.alive = false; };
    if (o.loopFor || e.loop) { src.loop = true; if (o.loopFor) this.loops.set(o.loopFor, v); }
    src.start();
    this.voices.set(event, [...live, v]);
    return v;
  }
  stopLoop(owner) { const v = this.loops.get(owner); if (v) { try { v.src.stop(); } catch {} this.loops.delete(owner); } }
  stopAll() { for (const v of this.loops.values()) try { v.src.stop(); } catch {} this.loops.clear(); for (const l of this.voices.values()) for (const v of l) try { v.src.stop(); } catch {} }
}
