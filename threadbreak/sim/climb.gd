extends RefCounted
# OFF THE GROUND WITHOUT A THREAD (12.1), on the way to the king: walls carry him, JUMP kicks him off them, pincushions throw him up, his scarf holds him in the air. No button is new. Render-free.
#   WALL    pushed towards it he climbs, on a smooth one (Solid.slick) he only slides slowly, but the edge above him he can always take; JUMP = off it and up, from wall to wall without the stick too; stick down = he slides
#   PAD     a pincushion (Solid.pad): whoever lands on it goes up again, JUMP held = higher
#   SCARF   JUMP pressed again in the air and held: he sails
# Only on the way (may()): in the king's hall, against SEVER and in the other chapters nothing is changed. Plan: docs/2026-12-30-climb.md
const T := preload("res://sim/tune.gd")
const N := {"up": 4.8, "slide": 1.6, "down": 8.0, "kick": Vector2(10.5, 16.5), "lock": 0.16, "flew": 0.55, "reach": 0.10, "near": 0.38, "over": Vector2(4.5, 9.6), "fall": 4.6, "glide": 11.5, "open": 95.0, "edge": 1.7, "pad": 29.0, "held": 30.5}
var pl
var side := 0.0; var on_s = null      # which side the wall is on he holds to, 0 = none; the wall
var kick_t := 0.0; var kick_d := 0.0; var flew := 0.0      # just off a wall: so long the stick may not take him back; which way; so long the next wall takes him by itself
var wings := false; var was := 0.0; var clung := 0.0      # the wall a kick has brought him to: it holds him without the stick
func clear() -> void: side = 0.0; on_s = null; kick_t = 0.0; flew = 0.0; wings = false; was = 0.0; clung = 0.0
func may() -> bool: return pl.w.j != null and pl.w.king and pl.p.x < pl.w.ARENA.position.x - 4.0
func _free() -> bool: return not pl.ground and pl.a == null and pl.line == null and pl.dash_t <= 0 and pl.zip_t <= 0 and pl.stun <= 0 and pl.lift_t <= 0 and pl.wv.q == null and not pl.wv.falls()
## the wall beside him, on side d
func beside(d: float, gap: float):
	var x: float = pl.p.x + d * T.HX; var feet: float = pl.p.y - T.HY
	for s in pl.w.solids:
		if not s.on or not s.kind in ["solid", "car"] or s.pad > 0 or s.r.size.y < 1.4: continue
		if s.r.end.y < feet + 0.10 or s.r.position.y > pl.p.y + T.HY: continue
		var far: float = (s.r.position.x - x) if d > 0 else (x - s.r.end.x); if far > -0.05 and far < gap: return s
	return null
## once a step, before the buttons are looked at. Gives back the stick: just after a kick it cannot pull him to the same wall
func tick(st: Vector2, dt: float) -> Vector2:
	kick_t = maxf(0.0, kick_t - dt); flew = maxf(0.0, flew - dt); side = 0.0; on_s = null; if pl.ground: wings = false
	if not _free() or not may(): was = 0.0; clung = 0.0; flew = 0.0 if pl.ground or pl.a else flew; return st
	if kick_t > 0 and st.x * kick_d < 0: st.x = 0.0
	if flew > 0 and absf(st.x) < 0.3: st.x = kick_d      # the kick carries him over without the stick
	var d := signf(st.x) if absf(st.x) > 0.3 else clung
	if d != 0 and pl.flung <= 0 and not (kick_t > 0 and d != kick_d): on_s = beside(d, N.reach); side = d if on_s else 0.0
	if side != 0 and was == 0 and pl.v.y <= N.up: pl.w.emit("grip", {"p": pl.p + Vector2(side * T.HX, 0), "side": side})
	clung = side if side != 0 and (flew > 0 or clung == side) else 0.0; if side != 0: wings = false; flew = 0.0
	was = side if side != 0 and pl.v.y <= N.up else 0.0; return st
## does the wall hold him now? Going up faster than he climbs he only brushes it
func holds() -> bool: return side != 0 and pl.v.y <= N.up + 0.1
func hold(st: Vector2, dt: float) -> void:
	pl.dash_ok = true; pl.jumping = false; pl.face = side; var up: float = N.up if st.x * side > 0.3 and (not on_s.slick or on_s.r.end.y - pl.p.y < N.edge) else -N.slide; if st.y < -0.55: up = -N.down
	pl.v = Vector2(side * 2.0, move_toward(pl.v.y, up, 150.0 * dt)); if on_s.d != Vector2.ZERO: pl.p += on_s.d
	if up > 0 and on_s.r.end.y < pl.p.y + 0.12: pl.v = Vector2(side * N.over.x, N.over.y); side = 0.0; was = 0.0; pl.w.emit("vault", {"p": pl.p})
## JUMP beside a wall, on whichever side it is
func kick() -> bool:
	if not _free() or not may(): return false
	var d := side; if d == 0: for q in [pl.face, -pl.face]: if d == 0 and beside(q, N.near) != null: d = q
	if d == 0: return false
	pl.v = Vector2(-d * N.kick.x, N.kick.y); kick_t = N.lock; kick_d = -d; flew = N.flew; pl.face = -d; pl.jumping = false; side = 0.0; was = 0.0; wings = false; pl.dash_ok = true; pl.w.emit("kick_off", {"p": pl.p + Vector2(d * T.HX, -0.4), "d": -d}); return true
## the scarf: opened by a second press in the air, open as long as JUMP is held
func sail(i: Dictionary, dt: float) -> void:
	if not i.jump or not _free() or side != 0 or pl.hit_t >= 0 or pl.wind >= 0: wings = false
	elif i.jump_p and pl.air_time > 0.0 and pl.coyote <= 0 and may() and kick_t <= 0: wings = true
	if wings and pl.v.y < 0:
		if pl.v.y < -N.fall or absf(pl.v.y + N.fall) < 0.5: pl.v.y = move_toward(pl.v.y, -N.fall, N.open * dt)
		if not opened: opened = true; pl.w.emit("sail", {"p": pl.p})
	elif not wings: opened = false
var opened := false
func open() -> bool: return wings and pl.v.y < 0.5
## he has landed on something that does not let him stand
func touch(s) -> bool:
	if pl.wv.falls(): return false
	if s.pad > 0:
		var high: bool = pl.jbuf > 0 or pl.jump_down; pl.ground = false; pl.coyote = 0.0; pl.jbuf = 0.0; pl.jumping = false; pl.dash_ok = true; pl.v.y = N.held if high else N.pad; wings = false; s.shake = 0.35; pl.w.emit("boing", {"p": Vector2(pl.p.x, s.r.end.y), "s": s, "high": high}); return true
	if s.kind == "pins" and pl.w.j != null and pl.lift_t <= 0:
		pl.w.emit("pins", {"p": Vector2(pl.p.x, s.r.end.y)}); pl._held_back()      # the thread snatches him off the points: no heart, like every other gap on the way
		return true
	return false
