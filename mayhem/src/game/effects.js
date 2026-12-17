// Composable gameplay effects: one small rule set every system speaks.
// An effect has an id, tags (what it IS: 'slow', 'mud', 'airborne-control', ...), a duration and
// multiplicative modifiers on named channels ('move', 'jump', 'knock', ...). Systems ask the set
// "what is my move multiplier?" or "do I have tag X?" instead of knowing about each other.
//
// Re-applying the same id refreshes it (never stacks). Re-applying it within `adaptWindow` of
// the last time it ENDED (repeat-effect resistance, see docs/GAMEPLAY_VISION.md) gives a shorter
// duration, down to a floor; the resistance decays with time. Opt-in per effect (`adapt: true`):
// area effects you stand in (mud) refresh every frame and must not adapt.

export const ADAPT = { window: 6, step: 0.25, floor: 0.4 };

export class EffectSet {
  constructor() { this.list = new Map(); this.memory = new Map(); }   // memory: id -> { ended, n }

  /** add or refresh. Returns the duration actually granted. */
  add(id, { dur = 1, tags = [], mods = {}, adapt = false, src = null, now = 0 } = {}) {
    let d = dur;
    if (adapt) {
      const m = this.memory.get(id);
      const recent = m && (this.list.has(id) || now - m.ended < ADAPT.window);
      const n = recent ? m.n + 1 : 0;
      d = dur * Math.max(ADAPT.floor, 1 - ADAPT.step * n);
      this.memory.set(id, { ended: now + d, n });
    }
    const cur = this.list.get(id);
    if (cur) { cur.t = Math.max(cur.t, d); cur.mods = mods; cur.src = src; return d; }
    this.list.set(id, { id, t: d, dur: d, tags: new Set(tags), mods, src });
    return d;
  }
  remove(id) { this.list.delete(id); }
  clear() { this.list.clear(); this.memory.clear(); }
  tick(dt) { for (const [id, e] of this.list) { e.t -= dt; if (e.t <= 0) this.list.delete(id); } }
  has(tagOrId) { if (this.list.has(tagOrId)) return true; for (const e of this.list.values()) if (e.tags.has(tagOrId)) return true; return false; }
  /** product of every active effect's modifier on a channel (1 when none) */
  mod(channel) { let m = 1; for (const e of this.list.values()) if (e.mods[channel] !== undefined) m *= e.mods[channel]; return m; }
  /** the strongest active flag on a channel (e.g. noRun) */
  flag(channel) { for (const e of this.list.values()) if (e.mods[channel]) return true; return false; }
  snapshot() { return [...this.list.values()].map((e) => ({ id: e.id, t: +e.t.toFixed(2), tags: [...e.tags] })); }
}
