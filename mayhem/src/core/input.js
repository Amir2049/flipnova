// Input devices: two keyboard layouts, any number of gamepads, and a touch pad.
// Each device produces { mx, mz, jump, punch, grab, bomb, start, any } every frame.
// controller buttons per action (standard mapping: 0 ✕, 1 ○, 2 □, 3 △, 4 L1, 5 R1, 6 L2, 7 R2), editable in SETTINGS
export const PAD_NAMES = ['✕', '○', '□', '△', 'L1', 'R1', 'L2', 'R2'];
export const PAD_DEFAULT = { jump: 0, bomb: 1, punch: 2, grab: 3, run: 5, taunt: 4 };
export const CONTROLS = (() => { let v = {}; try { v = JSON.parse(localStorage.getItem('mayhem.controls') || '{}'); } catch { /* private mode */ } return { runMode: 'always', ...v, pad: { ...PAD_DEFAULT, ...(v.pad || {}) } }; })();
export function saveControls() { try { localStorage.setItem('mayhem.controls', JSON.stringify(CONTROLS)); } catch { /* private mode */ } }
// run: 'always' = you run unless you push the stick gently; 'hold' = walk, run only while the RUN button is held
const walkOf = (run) => CONTROLS.runMode === 'hold' && !run;

export const KB_LAYOUTS = {
  kbA: { label: 'Keyboard A', up: ['KeyW'], down: ['KeyS'], left: ['KeyA'], right: ['KeyD'], jump: ['Space'], punch: ['KeyF'], grab: ['KeyG'], bomb: ['KeyR'], start: ['Escape'], run: ['ShiftLeft'], taunt: ['KeyT'],
    help: 'WASD move · SPACE jump · F punch · G grab/throw · R bomb · T taunt' },
  kbB: { label: 'Keyboard B', up: ['ArrowUp'], down: ['ArrowDown'], left: ['ArrowLeft'], right: ['ArrowRight'], jump: ['Numpad0', 'Slash', 'KeyK'], punch: ['Numpad1', 'Period', 'KeyJ'], grab: ['Numpad2', 'Comma', 'KeyL'], bomb: ['Numpad3', 'Semicolon', 'KeyI'], taunt: ['KeyO', 'Numpad5'], start: ['Enter', 'NumpadEnter'], run: ['ShiftRight', 'KeyU'],
    help: 'ARROWS move · K/0 jump · J/1 punch · L/2 grab · I/3 bomb · O taunt' },
};

export class Input {
  constructor() {
    this.keys = new Set();
    this.touch = { mx: 0, mz: 0, jump: false, punch: false, grab: false, bomb: false, taunt: false, start: false, active: false };
    this.virtual = new Map();   // MIZAN / bots can inject device states
    addEventListener('keydown', (e) => { this.keys.add(e.code); if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault(); });
    addEventListener('keyup', (e) => this.keys.delete(e.code));
    addEventListener('blur', () => this.keys.clear());
  }
  devices() {
    const out = ['kbA', 'kbB'];
    for (const gp of navigator.getGamepads?.() || []) if (gp && gp.connected) out.push('gp' + gp.index);
    if (this.touch.active) out.push('touch');
    for (const k of this.virtual.keys()) out.push(k);
    return out;
  }
  read(dev) {
    if (this.virtual.has(dev)) return { ...this.virtual.get(dev) };
    if (dev.startsWith('net')) return { ...(this.net?.[+dev[3]] || { mx: 0, mz: 0 }) };      // online: the buttons of this tick (net/online.js)
    if (dev === 'all') {                                       // one person, whatever they hold: keys, pad or thumbs
      const s = { mx: 0, mz: 0 }; let far = 0; for (const d of this.devices()) { if (this.virtual.has(d) && !d.startsWith('v')) continue; const r = this.read(d), m = Math.hypot(r.mx, r.mz); if (m > far) { far = m; s.mx = r.mx; s.mz = r.mz; s.walk = r.walk; } for (const b of ['jump', 'punch', 'grab', 'bomb', 'taunt', 'start']) s[b] = s[b] || !!r[b]; }
      s.any = s.jump || s.punch || s.grab || s.bomb; return s;
    }
    if (dev.startsWith('kb')) {
      const L = KB_LAYOUTS[dev], k = (a) => a.some((c) => this.keys.has(c));
      const s = { mx: (k(L.left) ? -1 : 0) + (k(L.right) ? 1 : 0), mz: (k(L.up) ? -1 : 0) + (k(L.down) ? 1 : 0), jump: k(L.jump), punch: k(L.punch), grab: k(L.grab), bomb: k(L.bomb), taunt: k(L.taunt), start: k(L.start), walk: walkOf(k(L.run)) };
      const m = Math.hypot(s.mx, s.mz); if (m > 1) { s.mx /= m; s.mz /= m; }
      s.any = s.jump || s.punch || s.grab || s.bomb;
      return s;
    }
    if (dev.startsWith('gp')) {
      const gp = navigator.getGamepads?.()[+dev.slice(2)];
      if (!gp) return { mx: 0, mz: 0 };
      const b = (i) => !!gp.buttons[i]?.pressed;
      let mx = gp.axes[0] || 0, mz = gp.axes[1] || 0;
      if (Math.hypot(mx, mz) < 0.18) { mx = 0; mz = 0; }
      if (b(14)) mx = -1; if (b(15)) mx = 1; if (b(12)) mz = -1; if (b(13)) mz = 1;
      const P = CONTROLS.pad, s = { mx, mz, jump: b(P.jump), bomb: b(P.bomb), punch: b(P.punch), grab: b(P.grab), taunt: b(P.taunt), start: b(9), walk: walkOf(b(P.run)) };
      s.any = s.jump || s.punch || s.grab || s.bomb;
      return s;
    }
    if (dev === 'touch') {   // a touch-screen laptop: keyboard A drives the same player
      const t = this.touch, k = this.read('kbA'), s = { ...t };
      if (!t.mx && !t.mz) { s.mx = k.mx; s.mz = k.mz; }
      for (const b of ['jump', 'punch', 'grab', 'bomb', 'taunt', 'start']) s[b] = t[b] || k[b];
      s.any = s.jump || s.punch;
      return s;
    }
    return { mx: 0, mz: 0 };
  }
}
