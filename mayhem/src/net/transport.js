// The wire between two browsers, three ways, best first:
//  1. PeerJS (MIT) finds the other one by the room's code through its free public server, then WebRTC goes directly;
//  2. when a network forbids that, WebRTC goes through a TURN relay (Open Relay, metered.ca; PeerJS's own are gone);
//  3. when that fails as well, the messages go over a plain secure web socket (relay.js). Slower, but gets through nearly anywhere.
// Two lanes: 'ctl' arrives whole and in order (the room, start), 'in' may overtake (the buttons).
import { Peer } from 'peerjs';
import { Relay } from './relay.js';
const PRE = 'claybrawl26-', ABC = 'ACDEFGHJKMNPRTUVWXY34679', q = new URLSearchParams(globalThis.location?.search || ''), DROP = +(q.get('drop') || 0);     // no letters that look alike: B 8, S 5, Z 2, O 0 Q, I 1 L (drop: for the test)
export const newCode = () => [...crypto.getRandomValues(new Uint8Array(5))].map((b) => ABC[b % ABC.length]).join('');
export const cleanCode = (s) => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);

/** the relay's published shared secret (metered.ca/tools/openrelay, "Static Auth"): a name that expires, signed with it */
async function ice() {
  if (q.get('route') === 'block') return { iceServers: [], iceTransportPolicy: 'relay' };        // for the test: a network where WebRTC cannot work
  const iceServers = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }];
  try {
    const E = new TextEncoder(), username = Math.floor(Date.now() / 1000 + 6 * 3600) + ':clay', K = await crypto.subtle.importKey('raw', E.encode('openrelayprojectsecret'), { name: 'HMAC', hash: 'SHA-1' }, false, ['sign']);
    const credential = btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.sign('HMAC', K, E.encode(username))))), h = 'staticauth.openrelay.metered.ca';
    iceServers.push({ urls: [`turn:${h}:80`, `turn:${h}:443`, `turn:${h}:443?transport=tcp`], username, credential });
  } catch { /* an old browser: direct or web socket */ }
  return { iceServers };
}

class Wire {
  constructor() { this.onOpen = this.onMsg = this.onClose = this.onError = () => {}; this.lanes = {}; this.open = false; this.dead = false; }
  _lane(c) {
    const k = c.label === 'in' ? 'in' : 'ctl', mine = () => this.lanes[k] === c && !this.dead; this.lanes[k] = c;
    c.on('data', (d) => { if (mine() && this.kind === 'peer') { this.heard = true; this.onMsg(k, d); } });
    c.on('open', () => { if (mine() && !this.open && this.kind === 'peer' && this.lanes.ctl?.open && this.lanes.in?.open) { this.open = true; this.openAt = Date.now(); this.onOpen(); } });
    const gone = () => { if (!mine() || this.kind !== 'peer') return; if (this.open && this.heard) this._gone(); else { this.open = false; this.lanes = {}; this.onPeerFail?.(); } };   // never opened: only this attempt is over
    c.on('close', gone); c.on('error', gone); c.on('iceStateChanged', (s) => { if (s === 'failed' || s === 'closed') gone(); });
  }
  _gone() { if (this.dead) return; this.dead = true; this.onClose(this.open); this._end(); }
  _end() { this.peer?.destroy(); this.relay?.close(); clearInterval(this.timer); clearInterval(this.again); }
  send(k, d) {
    if (this.dead) return; if (this.kind !== 'relay') { const c = this.lanes[k]; if (c?.open) try { c.send(d); } catch { /* closing */ } return; }
    if (k !== 'in') { if (d.k === 'ping' || d.k === 'pong') { this._say(k, d); return; } this.box.set(++this.outN, d); this._say(k, d, this.outN); return; }      // a socket can drop a message: what matters is numbered and repeated until confirmed
    this.last = d; if (this.wait) return; const go = () => { this.wait = 0; if (this.last && !this.dead) { this._say('in', this.last); this.last = null; } }, dt = 40 - (Date.now() - (this.sentAt || 0));     // every packet holds all that is unconfirmed: the newest of 40 ms is enough
    if (dt <= 0) go(); else this.wait = setTimeout(go, dt);
  }
  _say(k, d, n) { if (k === 'in') this.sentAt = Date.now(); if (Math.random() < DROP) return; this.relay?.text(JSON.stringify({ k, s: this.session, d, n })); }
  /** a message of this session: in order, each once */
  _hear(m) {
    if (m.k === 'in') this.onMsg('in', m.d); else if (m.k === 'ack') { for (const n of this.box.keys()) if (n <= m.n) this.box.delete(n); }
    else if (m.k === 'ctl') { if (!m.n) { this.onMsg('ctl', m.d); return; } const mine = m.n === this.inN + 1; if (mine) this.inN++; this._say('ack', undefined, this.inN); if (mine) this.onMsg('ctl', m.d); }
  }
  /** the web socket, renewed when it drops (a phone that went to another app) */
  _relay(code, me, onMsg) {
    const T = 'claybrawl26/' + code + '/', make = () => { if (this.dead) return; this.relay = new Relay('wss://public.cloud.shiftr.io', 'public', 'public', T + me, T + (me === 'h' ? 'g' : 'h'), { onReady: () => this.onRelay?.(), onDown: () => setTimeout(make, 800), onText: (t) => { let m; try { m = JSON.parse(t); } catch { return; } if (m && !this.dead) onMsg(m); } }); }; make();
  }
  _overRelay(session) { this.box = new Map(); this.outN = this.inN = 0; clearInterval(this.again); this.again = setInterval(() => { for (const [n, d] of this.box) this._say('ctl', d, n); }, 700); this.kind = 'relay'; this.session = session; this.lanes = {}; this.open = true; this.openAt = Date.now(); this.onOpen(); }
  close() { this.dead = true; setTimeout(() => this._end(), 50); this.bc?.close(); }
}
export function hostWire(code) {
  const w = new Wire(); w.kind = 'peer'; let told = false; const ready = () => { if (!told && !w.dead) { told = true; w.onReady?.(); } };
  w.onRelay = ready;
  w._relay(code, 'h', (m) => {
    if (m.k === 'hello' && typeof m.s === 'string') { if (m.s !== w.session && w.open && !(w.kind === 'peer' && (!w.heard || Date.now() - w.openAt < 6000))) return; w.session ??= m.s; w.relay.text(JSON.stringify({ k: 'ok', s: m.s })); if (m.s !== w.session || w.kind !== 'relay') w._overRelay(m.s); }
    else if (w.kind === 'relay' && m.s === w.session) w._hear(m);
  });
  ice().then((config) => {
    if (w.dead) return; const p = (w.peer = new Peer(PRE + code, { config })), back = () => { if (!w.dead && !w.open && p.disconnected && !p.destroyed) p.reconnect(); };
    p.on('open', ready); p.on('connection', (c) => { if (w.open) { c.on('open', () => c.close()); return; } w._lane(c); });       // the room holds two
    p.on('error', (e) => { if (!w.open && (e.type === 'unavailable-id' ? !told : e.type !== 'peer-unavailable' && !w.relay?.up)) w.onError(e.type); });
    w.timer = setInterval(back, 2000); globalThis.document?.addEventListener('visibilitychange', back);
  });
  return w;
}
export function joinWire(code) {
  const w = new Wire(), session = newCode() + newCode(); w.kind = 'peer'; let tries = 0, hello = false, missing = 0, awake = 0, last = Date.now(), dialled = 0, knocked = 0; const late = () => awake;       // (time counts only while this page is running: a phone may be busy for seconds with loading)
  const knock = () => { if (w.open || w.dead) return; w.kind = 'relay'; w.lanes = {}; if (!hello) knocked = awake; hello = true; w.session = session; w._say('hello'); };           // from here on only the web socket
  w._relay(code, 'g', (m) => { if (m.s !== session || !hello) return; if (m.k === 'ok') { if (!w.open) w._overRelay(session); } else if (w.open) w._hear(m); });
  ice().then((config) => {
    if (w.dead) return; const p = (w.peer = new Peer({ config })), dial = () => { if (w.open || w.dead || hello || p.destroyed) return; tries++; dialled = awake; w.lanes = {}; w._lane(p.connect(PRE + code, { label: 'ctl', reliable: true, serialization: 'json' })); w._lane(p.connect(PRE + code, { label: 'in', reliable: false, serialization: 'json' })); };
    p.on('open', dial); w.onPeerFail = () => { if (!missing) knock(); };
    p.on('error', (e) => { if (w.open || w.dead || hello) return; if (e.type === 'peer-unavailable') { if (missing !== tries) { missing = tries; setTimeout(() => { if (tries < 2) dial(); else knock(); }, 2500); } } else knock(); });
  });
  w.timer = setInterval(() => { const now = Date.now(); awake += Math.min(600, now - last); last = now; if (w.open || w.dead) return; if (hello) knock(); else if (awake - dialled > 7000) knock(); if (late() > 28000 || (missing && hello && w.relay?.up && awake - knocked > 10000)) w.onError(missing ? 'peer-unavailable' : 'timeout'); }, 500);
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
