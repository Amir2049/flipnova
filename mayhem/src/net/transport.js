// The wire between two browsers. PeerJS (MIT) finds the other one through its free public server by the room's code; after
// that the buttons go straight from one to the other (WebRTC), or through its relay when a network does not allow that.
// Two lanes: 'ctl' arrives whole and in order (the room, start), 'in' may overtake (the buttons).
import { Peer } from 'peerjs';
const PRE = 'claybrawl26-', ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const newCode = () => [...crypto.getRandomValues(new Uint8Array(5))].map((b) => ABC[b % ABC.length]).join('');
export const cleanCode = (s) => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);

class Wire {
  constructor() { this.onOpen = this.onMsg = this.onClose = this.onError = () => {}; this.lanes = {}; this.open = false; this.dead = false; }
  _lane(c) {
    const k = c.label === 'in' ? 'in' : 'ctl'; this.lanes[k] = c;
    c.on('data', (d) => { if (!this.dead) this.onMsg(k, d); });
    c.on('open', () => { if (this.lanes.ctl?.open && this.lanes.in?.open && !this.open) { this.open = true; this.onOpen(); } });
    c.on('close', () => this._gone()); c.on('iceStateChanged', (s) => { if (s === 'failed' || s === 'closed') this._gone(); });
  }
  _gone() { if (this.dead) return; this.dead = true; this.onClose(this.open); this.peer?.destroy(); }
  send(k, d) { const c = this.lanes[k]; if (c?.open && !this.dead) try { c.send(d); } catch { /* closing */ } }
  close() { this.dead = true; this.peer?.destroy(); this.bc?.close(); }
}
export function hostWire(code) {
  const w = new Wire(), p = (w.peer = new Peer(PRE + code)); w.kind = 'peer';
  p.on('open', () => w.onReady?.()); p.on('connection', (c) => { if (w.lanes[c.label === 'in' ? 'in' : 'ctl']) { c.on('open', () => c.close()); return; } w._lane(c); });       // the room holds two
  p.on('error', (e) => { if (!w.open && e.type !== 'peer-unavailable') w.onError(e.type); }); p.on('disconnected', () => { if (!w.dead && !w.open) setTimeout(() => { if (!w.dead && !w.open && !p.destroyed) p.reconnect(); }, 1500); });
  return w;
}
export function joinWire(code) {
  const w = new Wire(), p = (w.peer = new Peer()); w.kind = 'peer';
  p.on('open', () => { w._lane(p.connect(PRE + code, { label: 'ctl', reliable: true, serialization: 'json' })); w._lane(p.connect(PRE + code, { label: 'in', reliable: false, serialization: 'json' })); });
  p.on('error', (e) => { if (!w.open) w.onError(e.type); });
  setTimeout(() => { if (!w.open && !w.dead) w.onError('timeout'); }, 20000);
  return w;
}
/** two tabs of one browser (?net=local): for the automatic tests, no server. lag in ms, loss 0..1 */
export function localWire(code, host, { lag = 0, loss = 0 } = {}) {
  const w = new Wire(), bc = (w.bc = new BroadcastChannel('clay-' + code)), me = host ? 'h' : 'g'; w.kind = 'local';
  const up = () => { if (!w.open) { w.open = true; queueMicrotask(() => w.onOpen()); } };
  bc.onmessage = ({ data: m }) => { if (m.from === me || w.dead) return; if (m.k === 'hello') { if (host) bc.postMessage({ from: me, k: 'hello' }); up(); return; } if (m.k === 'bye') { w.dead = true; w.onClose(true); return; } w.onMsg(m.k, m.d); };
  w.send = (k, d) => { if (w.dead || (k === 'in' && Math.random() < loss)) return; const go = () => { try { bc.postMessage({ from: me, k, d }); } catch { /* closed */ } }; lag ? setTimeout(go, k === 'in' ? lag * (0.6 + 0.8 * Math.random()) : lag) : go(); };
  w.close = () => { if (!w.dead) bc.postMessage({ from: me, k: 'bye' }); w.dead = true; bc.close(); };
  setTimeout(() => { w.onReady?.(); if (!host) bc.postMessage({ from: me, k: 'hello' }); }, 0);
  return w;
}
