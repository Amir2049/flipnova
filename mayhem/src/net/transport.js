// The wire between two browsers, three ways, best first:
//  1. PeerJS (MIT) finds the other one by the room's code through its free public server, then WebRTC goes directly;
//  2. when a network forbids that, WebRTC goes through a TURN relay (Open Relay, metered.ca; PeerJS's own are gone);
//  3. when that fails as well, the messages go over a plain secure web socket (relay.js). Slower, but gets through nearly anywhere.
// Whoever opens a room is the middle (hostHub): one address, one Wire for each friend, open for the whole evening, so somebody
// whose line was cut can dial again and somebody late can still come. Friends never talk to each other directly.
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
  /** hub: at the host, the shared door this friend came through */
  constructor(hub = null) { this.hub = hub; this.onOpen = this.onMsg = this.onClose = this.onError = () => {}; this.lanes = {}; this.open = false; this.dead = false; }
  _lane(c) {
    const k = c.label === 'in' ? 'in' : 'ctl', mine = () => this.lanes[k] === c && !this.dead; this.lanes[k] = c;
    c.on('data', (d) => { if (mine() && this.kind === 'peer') { this.heard = true; this.onMsg(k, d); } });
    c.on('open', () => { if (mine() && !this.open && this.kind === 'peer' && this.lanes.ctl?.open && this.lanes.in?.open) { this.open = true; this.openAt = Date.now(); this.onOpen(); } });
    const gone = () => { if (!mine() || this.kind !== 'peer') return; if (this.open && this.heard) this._gone(); else { this.open = false; this.lanes = {}; this.onPeerFail?.(); } };   // never opened: only this attempt is over
    c.on('close', gone); c.on('error', gone); c.on('iceStateChanged', (s) => { if (s === 'failed' || s === 'closed') gone(); });
  }
  _gone() { if (this.dead) return; this.dead = true; this.onClose(this.open); this._end(); }
  _end() {
    clearInterval(this.timer); clearInterval(this.again); clearTimeout(this.wait); if (!this.hub) { this.peer?.destroy(); this.relay?.close(); return; }
    for (const c of Object.values(this.lanes)) try { c.close(); } catch { /* closed */ } if (this.hub.kids.get(this.session) === this) this.hub.kids.delete(this.session);
  }
  send(k, d) {
    if (this.dead) return; if (this.kind !== 'relay') { const c = this.lanes[k]; if (c?.open) try { c.send(d); } catch { /* closing */ } return; }
    if (k !== 'in') { if (d.k === 'ping' || d.k === 'pong') { this._say(k, d); return; } this.box.set(++this.outN, d); this._say(k, d, this.outN); return; }      // a socket can drop a message: what matters is numbered and repeated until confirmed
    this.last = d; if (this.wait) return; const go = () => { this.wait = 0; if (this.last && !this.dead) { this._say('in', this.last); this.last = null; } }, dt = 40 - (Date.now() - (this.sentAt || 0));     // every packet holds all that is unconfirmed: the newest of 40 ms is enough
    if (dt <= 0) go(); else this.wait = setTimeout(go, dt);
  }
  _say(k, d, n) { if (k === 'in') this.sentAt = Date.now(); if (Math.random() < DROP) return; (this.hub || this).relay?.text(JSON.stringify({ k, s: this.session, d, n })); }
  /** a message of this session: in order, each once */
  _hear(m) {
    if (m.k === 'in') this.onMsg('in', m.d); else if (m.k === 'ack') { for (const n of this.box.keys()) if (n <= m.n) this.box.delete(n); }
    else if (m.k === 'ctl') { if (!m.n) { this.onMsg('ctl', m.d); return; } const mine = m.n === this.inN + 1; if (mine) this.inN++; this._say('ack', undefined, this.inN); if (mine) this.onMsg('ctl', m.d); }
  }
  _overRelay(session) { this.box = new Map(); this.outN = this.inN = 0; clearInterval(this.again); this.again = setInterval(() => { for (const [n, d] of this.box) this._say('ctl', d, n); }, 700); this.kind = 'relay'; this.session = session; this.lanes = {}; this.open = true; this.openAt = Date.now(); this.onOpen(); }
  close() { this.dead = true; setTimeout(() => this._end(), 50); this.bc?.close(); }
}
/** the web socket, renewed when it drops (a phone that went to another app); o: a hub or a friend's wire */
function relayFor(o, code, me, onMsg) {
  const T = 'claybrawl26/' + code + '/', make = () => { if (o.dead) return; o.relay = new Relay('wss://public.cloud.shiftr.io', 'public', 'public', T + me, T + (me === 'h' ? 'g' : 'h'), { onReady: () => o.onRelay?.(), onDown: () => setTimeout(make, 800), onText: (t) => { let m; try { m = JSON.parse(t); } catch { return; } if (m && !o.dead) onMsg(m); } }); }; make();
}
const CROWD = 8;                        // wires at one door: three friends, and some who are coming back while the old line is still dying
/** an open room: onGuest(wire) for everybody who knocks */
export function hostHub(code) {
  const H = { kids: new Map(), dead: false, onReady() {}, onGuest() {}, onError() {} }; let told = false; const ready = () => { if (!told && !H.dead) { told = true; H.onReady(); } };
  const kid = (s) => { let w = H.kids.get(s); if (!w && H.kids.size < CROWD) { w = new Wire(H); w.kind = 'peer'; w.session = s; w.onPeerFail = () => { w._end(); }; H.kids.set(s, w); H.onGuest(w); } return w; };
  H.onRelay = ready; H.close = () => { H.dead = true; for (const w of [...H.kids.values()]) { w.dead = true; w._end(); } setTimeout(() => { H.peer?.destroy(); H.relay?.close(); }, 50); clearInterval(H.timer); globalThis.document?.removeEventListener('visibilitychange', H.back); };
  relayFor(H, code, 'h', (m) => {
    if (typeof m.s !== 'string' || m.s.length > 60) return;
    if (m.k === 'hello') { const w = kid(m.s); if (!w || (w.kind === 'peer' && w.open && w.heard && Date.now() - w.openAt > 6000)) return; H.relay.text(JSON.stringify({ k: 'ok', s: m.s })); if (w.kind !== 'relay') w._overRelay(m.s); }
    else { const w = H.kids.get(m.s); if (w?.kind === 'relay') w._hear(m); }
  });
  ice().then((config) => {
    if (H.dead) return; const p = (H.peer = new Peer(PRE + code, { config })); H.back = () => { if (!H.dead && p.disconnected && !p.destroyed) p.reconnect(); };
    p.on('open', ready); p.on('connection', (c) => { const s = c.metadata?.s, w = kid(typeof s === 'string' ? s.slice(0, 60) : c.peer); if (!w || w.open) { c.on('open', () => c.close()); return; } w._lane(c); });
    p.on('error', (e) => { if (!told && e.type !== 'peer-unavailable' && (e.type === 'unavailable-id' || !H.relay?.up)) H.onError(e.type); });
    H.timer = setInterval(H.back, 2000); globalThis.document?.addEventListener('visibilitychange', H.back);      // the address stays known, or nobody could come back
  });
  return H;
}
export function joinWire(code) {
  const w = new Wire(), session = newCode() + newCode(); w.kind = 'peer'; let tries = 0, hello = false, missing = 0, awake = 0, last = Date.now(), dialled = 0, knocked = 0; const late = () => awake;       // (time counts only while this page is running: a phone may be busy for seconds with loading)
  const knock = () => { if (w.open || w.dead) return; w.kind = 'relay'; w.lanes = {}; if (!hello) knocked = awake; hello = true; w.session = session; w._say('hello'); };           // from here on only the web socket
  relayFor(w, code, 'g', (m) => { if (m.s !== session || !hello) return; if (m.k === 'ok') { if (!w.open) w._overRelay(session); } else if (w.open) w._hear(m); });
  ice().then((config) => {
    if (w.dead) return; const p = (w.peer = new Peer({ config })), dial = () => { if (w.open || w.dead || hello || p.destroyed) return; tries++; dialled = awake; w.lanes = {}; w._lane(p.connect(PRE + code, { label: 'ctl', reliable: true, serialization: 'json', metadata: { s: session } })); w._lane(p.connect(PRE + code, { label: 'in', reliable: false, serialization: 'json', metadata: { s: session } })); };
    p.on('open', dial); w.onPeerFail = () => { if (!missing) knock(); };
    p.on('error', (e) => { if (w.open || w.dead || hello) return; if (e.type === 'peer-unavailable') { if (missing !== tries) { missing = tries; setTimeout(() => { if (tries < 2) dial(); else knock(); }, 2500); } } else knock(); });
  });
  w.timer = setInterval(() => { const now = Date.now(); awake += Math.min(600, now - last); last = now; if (w.open || w.dead) return; if (hello) knock(); else if (awake - dialled > 7000) knock(); if (late() > 28000 || (missing && hello && w.relay?.up && awake - knocked > 10000)) w.onError(missing ? 'peer-unavailable' : 'timeout'); }, 500);
  return w;
}
/** tabs of one browser (?net=local): for the automatic tests, no server. lag in ms, loss 0..1 */
function localWire(bc, session, from, { lag = 0, loss = 0 }) {
  const w = new Wire(); w.kind = 'local'; w.session = session; const post = (m) => { try { bc.postMessage({ from, s: session, ...m }); } catch { /* closed */ } };
  w.up = () => { if (!w.open) { w.open = true; queueMicrotask(() => w.onOpen()); } }; w.take = (m) => { if (w.dead || w.cut) return; if (m.k === 'bye') { w.dead = true; w.onClose(true); } else w.onMsg(m.k, m.d); };
  w.send = (k, d) => { if (w.dead || w.cut || (k === 'in' && Math.random() < loss)) return; d = structuredClone(d); const go = () => post({ k, d }); lag ? setTimeout(go, k === 'in' ? lag * (0.6 + 0.8 * Math.random()) : lag) : go(); };
  w.close = () => { if (!w.dead && !w.cut) post({ k: 'bye' }); w.dead = true; w.shut?.(); }; return w;
}
export function localHub(code, bad = {}) {
  const bc = new BroadcastChannel('clay-' + code), H = { kids: new Map(), dead: false, onReady() {}, onGuest() {}, onError() {}, close() { H.dead = true; for (const w of H.kids.values()) w.close(); bc.close(); } };
  bc.onmessage = ({ data: m }) => { if (m.from === 'h' || H.dead) return; let w = H.kids.get(m.s); if (m.k === 'hello') { if (!w) { w = localWire(bc, m.s, 'h', bad); w.shut = () => H.kids.delete(m.s); H.kids.set(m.s, w); H.onGuest(w); } bc.postMessage({ from: 'h', s: m.s, k: 'hello' }); w.up(); } else w?.take(m); };
  setTimeout(() => H.onReady(), 0); return H;
}
export function localJoin(code, bad = {}) {
  const bc = new BroadcastChannel('clay-' + code), s = newCode() + newCode(), w = localWire(bc, s, 'g', bad); w.shut = () => { clearInterval(w.timer); bc.close(); };
  bc.onmessage = ({ data: m }) => { if (m.from !== 'h' || m.s !== s) return; if (m.k === 'hello') w.up(); else w.take(m); }; const hello = () => { if (!w.open && !w.dead) bc.postMessage({ from: 'g', s, k: 'hello' }); }; setTimeout(hello, 0); w.timer = setInterval(hello, 700);
  return w;
}
