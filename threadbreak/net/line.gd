extends RefCounted
# ONE LINE TO A PUBLIC MESSAGE SERVER: as much MQTT 3.1.1 over a secure web socket as a race takes. The same code runs in a browser and in the Android app, and it gets through nearly every network, mobile data included.
# What passes there: a room's code, places and times of two small figures. No names, nothing about the players.
var url := ""; var user := ""; var pass_ := ""; var hear := ""; var say := ""; var up := false; var box: Array[PackedByteArray] = []; var dead := false
var ws: WebSocketPeer; var greeted := false; var buf := PackedByteArray(); var beat := 0.0; var rest := 0.0; var age := 0.0; var bytes := 0
static func text(s: String) -> PackedByteArray: var u := s.to_utf8_buffer(); var b := PackedByteArray([u.size() >> 8, u.size() & 255]); b.append_array(u); return b
static func packet(type: int, body: PackedByteArray) -> PackedByteArray:
	var a := PackedByteArray([type]); var n := body.size()
	while true:
		var d := n & 127; n >>= 7; a.append(d | 128 if n else d)
		if n == 0: break
	a.append_array(body); return a
func start(u: String, name: String, word: String, hear_: String, say_: String) -> void: url = u; user = name; pass_ = word; hear = hear_; say = say_; _dial()
func _dial() -> void:
	ws = WebSocketPeer.new(); ws.supported_protocols = PackedStringArray(["mqtt"]); ws.inbound_buffer_size = 1 << 17; greeted = false; up = false; buf = PackedByteArray(); age = 0.0
	if ws.connect_to_url(url) != OK: ws = null; rest = 2.0
func close() -> void:
	dead = true; up = false
	if ws: ws.close(1000, "bye")
func send(b: PackedByteArray) -> void:
	if not up: return
	var p := text(say); p.append_array(b); bytes += p.size(); ws.put_packet(packet(0x30, p))
func tick(dt: float) -> void:
	if ws == null:
		rest -= dt; if rest <= 0 and not dead: _dial()
		return
	ws.poll(); var st := ws.get_ready_state(); age += dt
	if st == WebSocketPeer.STATE_CLOSED or st == WebSocketPeer.STATE_CONNECTING and age > 9.0: up = false; ws = null; rest = 1.0; return
	if st != WebSocketPeer.STATE_OPEN: return
	if not greeted:
		greeted = true; beat = 12.0; var c := text("MQTT"); c.append_array([4, 0xC2 if user != "" else 2, 0, 30]); var id := "tb"; for i in 12: id += "abcdefghijkmnpqrstuvwxyz23456789"[randi() % 32]
		c.append_array(text(id)); if user != "": c.append_array(text(user)); c.append_array(text(pass_))
		ws.put_packet(packet(0x10, c))
	beat -= dt; if beat < 0: beat = 12.0; ws.put_packet(PackedByteArray([0xC0, 0]))
	while ws.get_available_packet_count() > 0: buf.append_array(ws.get_packet())
	while _cut(): pass
func _cut() -> bool:      # frames of the socket need not match the messages
	var n := 0; var k := 1; var f := 1; var d := 128
	while d & 128:
		if k >= buf.size() or k > 4: return false
		d = buf[k]; k += 1; n += (d & 127) * f; f *= 128
	if buf.size() < k + n: return false
	var type := buf[0] >> 4; var b := buf.slice(k, k + n); buf = buf.slice(k + n)
	if type == 2:
		if b.size() > 1 and b[1] != 0: ws.close(); return false
		var s := PackedByteArray([0, 1]); s.append_array(text(hear)); s.append(0); ws.put_packet(packet(0x82, s))
	elif type == 9: up = true
	elif type == 3 and b.size() > 2: var l := (b[0] << 8) | b[1]; if b.size() >= 2 + l and b.size() < 4096: box.append(b.slice(2 + l))
	return true
