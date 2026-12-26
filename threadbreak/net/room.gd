extends RefCounted
# A ROOM FOR TWO. Everybody runs his own body; what goes over the line is where he is (20 times a second, the newest wins) and a few things that must arrive (numbered, repeated until confirmed).
# Several servers are dialled at once and both sides knock on all of them: the first that carries an answer is used, the others wait in reserve.
const Line := preload("res://net/line.gd")
const VER := 1; const ABC := "ACDEFGHJKMNPRTUVWXY34679"      # no letters that look alike
const ROADS := [["wss://public.cloud.shiftr.io", "public", "public"], ["wss://mqtt.eclipseprojects.io/mqtt", "", ""], ["wss://broker.emqx.io:8084/mqtt", "", ""], ["wss://broker.hivemq.com:8884/mqtt", "", ""]]
const QUIET := 3.0; const GONE := 25.0
var host := false; var code := ""; var state := "off"; var why := ""      # off, dialling, waiting, ready, lost, over
var lines := []; var road := -1; var me := 0; var you := 0; var clock := 0.0; var heard := 0.0; var knock := 0.0
var inbox := []; var states: Array[PackedByteArray] = []; var out := {}; var out_n := 0; var in_n := 0; var again := 0.0; var seq := 0; var got_seq := -1
var rtt := 0.0; var off := 0.0; var samples := []; var ping := 0.0; var urls := []
static func new_code() -> String:
	var s := ""; for i in 4: s += ABC[randi() % ABC.length()]
	return s
func open(as_host: bool, c: String, only := "") -> void:
	randomize(); host = as_host; code = c; state = "dialling"; why = ""; me = randi() | 1; clock = 0; var a := "threadbreak%d/%s/" % [VER, c]
	urls = ROADS if only == "" else []; if only != "": for u in only.split(","): urls.append([u, "", ""])
	for r in urls: var l := Line.new(); l.start(r[0], r[1], r[2], a + ("h" if host else "g"), a + ("g" if host else "h")); lines.append(l)
func close() -> void:
	if state in ["ready", "lost"]: for i in 2: _send("B", PackedByteArray())
	state = "over"; for l in lines: l.close()
func host_now() -> float: return clock + (0.0 if host else off)
func ready() -> bool: return state == "ready"

func _send(type: String, body: PackedByteArray) -> void:
	var b := PackedByteArray([type.unicode_at(0), 0, 0, 0, 0]); b.encode_u32(1, me if not host else you); b.append_array(body)
	for i in lines.size(): if road < 0 or i == road or clock - heard > 1.5: lines[i].send(b)
## what must arrive
func say(d: Dictionary) -> void: out_n += 1; out[out_n] = JSON.stringify(d).to_utf8_buffer(); _say(out_n)
func _say(n: int) -> void: var b := PackedByteArray([0, 0]); b.encode_u16(0, n); b.append_array(out[n]); _send("R", b)
## where he is: the newest wins
func put(b: PackedByteArray) -> void: seq += 1; var c := PackedByteArray([0, 0, 0, 0]); c.encode_u32(0, seq); c.append_array(b); _send("S", c)

func tick(dt: float) -> void:
	if state in ["off", "over"]: return
	clock += dt; for i in lines.size():
		lines[i].tick(dt)
		for b in lines[i].box: _hear(b, i)
		lines[i].box.clear()
	if state == "dialling" and lines.any(func(l): return l.up): state = "waiting"
	if state == "dialling" and clock > 20: _end("NO CONNECTION")
	if state == "waiting" and not host:
		knock -= dt; if knock <= 0: knock = 0.6; _send("H", PackedByteArray([VER]))
		if clock > 30: _end("NOBODY IN THIS ROOM")
	if state in ["ready", "lost"]:
		var q := clock - heard; state = "lost" if q > QUIET else "ready"; if q > GONE: _end("YOUR FRIEND IS GONE"); return
		ping -= dt; if ping <= 0: ping = 0.35 if samples.size() < 6 else 1.0; var b := PackedByteArray(); b.resize(8); b.encode_double(0, clock); _send("P", b)
		again -= dt; if again <= 0: again = 0.35; for n in out: _say(n)
func _end(t: String) -> void: why = t; state = "over"; for l in lines: l.close()
func _hear(b: PackedByteArray, i: int) -> void:
	if b.size() < 5: return
	var type := char(b[0]); var s := b.decode_u32(1); var c := b.slice(5)
	if host and type == "H":
		if you == 0 or s == you or clock - heard > 6.0:
			if s != you: you = s; in_n = 0; out.clear(); out_n = 0; got_seq = -1; samples.clear(); inbox.append({"k": "met", "back": state == "lost" or state == "ready"})
			heard = clock; if state == "waiting" or state == "dialling" or state == "lost": state = "ready"
			road = i if road < 0 else road; _send("W", PackedByteArray([VER]))
		else: var no := PackedByteArray([78, 0, 0, 0, 0]); no.encode_u32(1, s); lines[i].send(no)
		return
	if s != (you if host else me): return
	if type == "N": if state == "waiting": _end("THIS ROOM IS FULL")
	if state == "waiting" and not host and type == "W": state = "ready"; road = i; inbox.append({"k": "met", "back": false})
	if state not in ["ready", "lost"]: return
	heard = clock; road = i
	match type:
		"B": _end("YOUR FRIEND LEFT")
		"P": c.resize(16); c.encode_double(8, clock); _send("Q", c)
		"Q": if c.size() >= 16: _time(c.decode_double(0), c.decode_double(8))
		"S": if c.size() > 4: var n := c.decode_u32(0); if n > got_seq: got_seq = n; states.append(c.slice(4))
		"A": if c.size() >= 2: var n := c.decode_u16(0); for k in out.keys(): if k <= n: out.erase(k)
		"R":
			if c.size() < 3: return
			var n := c.decode_u16(0); var mine := n == in_n + 1; if mine: in_n = n
			var a := PackedByteArray([0, 0]); a.encode_u16(0, in_n); _send("A", a)
			if mine: var d = JSON.parse_string(c.slice(2).get_string_from_utf8()); if d is Dictionary and d.has("k"): inbox.append(d)
func _time(t0: float, there: float) -> void:      # the answer that was quickest tells the time best
	var r := clock - t0; samples.append([r, there + r * 0.5 - clock]); if samples.size() > 12: samples.pop_front()
	var best: Array = samples[0]; for q in samples: if q[0] < best[0]: best = q
	off = best[1]; rtt = lerpf(rtt, r, 0.3) if rtt > 0 else r
