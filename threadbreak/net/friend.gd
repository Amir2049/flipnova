extends RefCounted
# THE FRIEND'S BODY HERE: packs mine for the line, and shows his a little behind the newest news, sliding between two of them. Late news do not freeze him: he flies on for a moment.
const T := preload("res://sim/tune.gd"); const World := preload("res://sim/world.gd")
var news := []; var delay := 0.12; var jit := 0.0; var hook := World.Anchor.new(); var sent := 0.0; var was := false
static func pack(pl, t: float, foe_anchor: bool) -> PackedByteArray:
	var b := PackedByteArray(); b.resize(29); b.encode_float(0, t); b.encode_float(4, pl.p.x); b.encode_float(8, pl.p.y); b.encode_half(12, pl.v.x); b.encode_half(14, pl.v.y); var dir: Vector2 = pl.zip_d if pl.zip_t > 0 else pl.dash_v.normalized(); b.encode_half(16, dir.angle())
	b[18] = int(pl.face > 0) | int(pl.ground) << 1 | int(pl.dash_t > 0) << 2 | int(pl.zip_t > 0) << 3 | int(pl.dead) << 4 | int(pl.a != null) << 5 | int(pl.stun > 0) << 6 | int(foe_anchor) << 7
	if pl.a: b.encode_float(19, pl.a.p.x); b.encode_float(23, pl.a.p.y)
	b.encode_u16(27, clampi(pl.check, 0, 99)); return b
func hear(b: PackedByteArray, now: float) -> void:
	if b.size() < 29: return
	var q := {"t": b.decode_float(0), "p": Vector2(b.decode_float(4), b.decode_float(8)), "v": Vector2(b.decode_half(12), b.decode_half(14)), "d": b.decode_half(16), "f": b[18], "a": Vector2(b.decode_float(19), b.decode_float(23)), "c": b.decode_u16(27)}
	for k in ["p", "v", "a"]: if not q[k].is_finite(): return
	if not is_finite(q.t) or absf(q.p.x) > 2000 or absf(q.p.y) > 2000: return
	if not news.is_empty() and q.t <= news[-1].t: return
	q.v = q.v.limit_length(60); news.append(q); if news.size() > 40: news.pop_front()
	var late: float = clampf(now - q.t, 0, 0.8); jit = lerpf(jit, absf(late + 0.06 - delay), 0.05); delay = lerpf(delay, clampf(late + 0.06 + jit, 0.08, 0.8), 0.25 if late > delay else 0.03)
## puts the friend's figure where he was `delay` ago. me: my own body, in case he has caught me
func show(pl, now: float, me) -> void:
	if news.is_empty(): return
	var t := now - delay; while news.size() > 2 and news[1].t <= t: news.pop_front()
	var a: Dictionary = news[0]; var b: Dictionary = news[1] if news.size() > 1 else a; var p: Vector2; var v: Vector2; var q := a
	if b.t > a.t and t < b.t and not (b.f & 16) and a.p.distance_to(b.p) < 8:
		var l: float = b.t - a.t; var u := clampf((t - a.t) / l, 0, 1); var u2 := u * u; var u3 := u2 * u; p = a.p * (2 * u3 - 3 * u2 + 1) + a.v * l * (u3 - 2 * u2 + u) + b.p * (3 * u2 - 2 * u3) + b.v * l * (u3 - u2); v = a.v.lerp(b.v, u)
	else: q = b if t >= b.t else a; var dt := clampf(t - q.t, 0, 0.25); v = q.v; p = q.p + (v * dt if not (q.f & 16) else Vector2.ZERO)
	pl.prev = p; pl.p = p; pl.v = v; pl.face = 1.0 if q.f & 1 else -1.0; pl.ground = q.f & 2 != 0; pl.dash_t = 0.1 if q.f & 4 else 0.0; pl.zip_t = 0.1 if q.f & 8 else 0.0; pl.dead = q.f & 16 != 0; pl.stun = 0.1 if q.f & 64 else 0.0; var d := Vector2.from_angle(q.d); pl.zip_d = d; pl.dash_v = d; pl.check = q.c; pl.safe = 0.0
	hook.p = me.p if q.f & 128 else q.a; pl.a = hook if q.f & 32 else null; pl.length = p.distance_to(hook.p)
