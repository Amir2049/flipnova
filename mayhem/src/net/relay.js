// The way round when two networks will not let the browsers talk directly (common on mobile data): the same messages over
// a secure web socket, through a public message server. As much MQTT 3.1.1 as that takes, nothing more. What passes there
// is two nicknames and buttons, under a topic made from the room code. Its rate is kept low on purpose (see Relay.send).
const enc = new TextEncoder(), dec = new TextDecoder(), str = (s) => { const b = enc.encode(s); return [b.length >> 8, b.length & 255, ...b]; };
export const packet = (type, body) => { const a = [type]; let n = body.length; do { let d = n & 127; n >>= 7; if (n) d |= 128; a.push(d); } while (n); const out = new Uint8Array(a.length + body.length); out.set(a); out.set(body, a.length); return out; };
/** cuts a byte stream into packets; frames of the socket need not match them */
export function reader(fn) {
  let buf = new Uint8Array(0);
  return (chunk) => {
    const j = new Uint8Array(buf.length + chunk.length); j.set(buf); j.set(chunk, buf.length); buf = j;
    for (;;) { let n = 0, k = 1, m = 1, d; do { if (k >= buf.length || k > 4) return; d = buf[k++]; n += (d & 127) * m; m *= 128; } while (d & 128); if (buf.length < k + n) return; fn(buf[0], buf.slice(k, k + n)); buf = buf.slice(k + n); }
  };
}
export const connectPacket = (id, user, pass) => packet(0x10, [...str('MQTT'), 4, 0xc2, 0, 30, ...str(id), ...str(user), ...str(pass)]);
export const publishPacket = (topic, text) => { const t = str(topic), p = enc.encode(text), b = new Uint8Array(t.length + p.length); b.set(t); b.set(p, t.length); return packet(0x30, b); };
export const readPublish = (b) => { const n = (b[0] << 8) | b[1]; return [dec.decode(b.slice(2, 2 + n)), dec.decode(b.slice(2 + n))]; };

export class Relay {
  /** says everything on one topic and hears another */
  constructor(url, user, pass, hear, say, { onReady, onText, onDown }) {
    this.say = say; this.up = false; this.dead = false; const down = () => { clearInterval(this.beat); if (!this.dead) { this.dead = true; onDown?.(); } };
    try { this.ws = new WebSocket(url, 'mqtt'); } catch { setTimeout(down, 0); return; } const ws = this.ws; ws.binaryType = 'arraybuffer';
    const read = reader((type, b) => { if (type >> 4 === 2) { if (b[1]) ws.close(); else ws.send(packet(0x82, [0, 1, ...str(hear), 0])); } else if (type >> 4 === 9) { this.up = true; onReady?.(); } else if (type >> 4 === 3) { const [t, m] = readPublish(b); if (t === hear) onText(m); } });
    ws.onopen = () => { ws.send(connectPacket('clay' + [...crypto.getRandomValues(new Uint8Array(8))].map((x) => x.toString(36)).join('').slice(0, 14), user, pass)); this.beat = setInterval(() => ws.readyState === 1 && ws.send(packet(0xc0, [])), 15000); };
    ws.onmessage = (e) => { if (!this.dead) read(new Uint8Array(e.data)); }; ws.onclose = down;
  }
  text(s) { if (this.up && this.ws.readyState === 1) this.ws.send(publishPacket(this.say, s)); }
  close() { this.dead = true; clearInterval(this.beat); this.ws?.close(); }
}
