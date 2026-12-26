// node tools/broker.cjs PORT [LAG_MS] [JITTER_MS] [LOSS] : a tiny MQTT-over-websocket server for the online tests, with a slow line in between (nothing outside this machine is asked)
const http = require('http'), crypto = require('crypto'); const [, , port, lag = 0, jit = 0, loss = 0] = process.argv.map((x, i) => (i > 1 ? +x : x)); const subs = new Map(); let id = 0, cut = false;
const srv = http.createServer((q, r) => { if (q.url === '/cut') cut = true; if (q.url === '/heal') cut = false; if (q.url === '/kick') for (const c of subs.keys()) c.s.destroy(); r.end('ok ' + subs.size); });
srv.on('upgrade', (q, s) => {
  s.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Protocol: mqtt\r\nSec-WebSocket-Accept: ' + crypto.createHash('sha1').update(q.headers['sec-websocket-key'] + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64') + '\r\n\r\n');
  const c = { s, id: ++id, last: 0 }; let raw = Buffer.alloc(0), buf = Buffer.alloc(0); s.on('error', () => {}); s.on('close', () => subs.delete(c));
  const send = (b) => { const h = b.length < 126 ? Buffer.from([0x82, b.length]) : Buffer.from([0x82, 126, b.length >> 8, b.length & 255]); if (!s.destroyed) s.write(Buffer.concat([h, b])); };
  c.send = (b) => { if (cut || Math.random() < loss) return; const at = Math.max(c.last, Date.now() + lag + Math.random() * jit); c.last = at; setTimeout(() => send(b), at - Date.now()); };
  const mqtt = (t, b, all) => { if (t >> 4 === 1) send(Buffer.from([0x20, 2, 0, 0])); else if (t >> 4 === 8) { const n = b.readUInt16BE(2); subs.set(c, b.slice(4, 4 + n).toString()); send(Buffer.from([0x90, 3, b[0], b[1], 0])); } else if (t >> 4 === 12) send(Buffer.from([0xd0, 0])); else if (t >> 4 === 3) { const n = b.readUInt16BE(0), topic = b.slice(2, 2 + n).toString(); for (const [k, v] of subs) if (v === topic) k.send(all); } };
  s.on('data', (d) => { raw = Buffer.concat([raw, d]);
    for (;;) { if (raw.length < 6) break; let n = raw[1] & 127, o = 2; if (n === 126) { n = raw.readUInt16BE(2); o = 4; } if (raw.length < o + 4 + n) break; const m = raw.slice(o, o + 4), p = Buffer.from(raw.slice(o + 4, o + 4 + n)); for (let i = 0; i < n; i++) p[i] ^= m[i & 3]; const op = raw[0] & 15; raw = raw.slice(o + 4 + n); if (op === 8) { s.end(Buffer.from([0x88, 0])); return; } if (op > 2) continue; buf = Buffer.concat([buf, p]); }
    for (;;) { let n = 0, k = 1, f = 1, x = 128; while (x & 128) { if (k >= buf.length) return; x = buf[k++]; n += (x & 127) * f; f *= 128; } if (buf.length < k + n) return; const all = buf.slice(0, k + n); mqtt(buf[0], buf.slice(k, k + n), all); buf = buf.slice(k + n); } });
});
srv.listen(port, '127.0.0.1', () => console.log('broker ' + port));
