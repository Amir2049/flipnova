extends RefCounted
# HIS ROPES ON THE WAY. The king is held up by ten ropes: seven are tied down along the way, three hang in his hall. That is what the way is for, from the first second to the last: CUT HIS ROPES.
#   cut      any one blow, or flying straight through it as fast as a swing throws him (FAST). Running is not enough
#   what     it goes up, whoever of his hung on it falls down (fells), and it takes the hero along: flung to `to`, a place where he can stand. He may catch a ring on the way, or turn back
#   why      every one takes OFF of what his three ropes in the hall hold. Nobody has to: who misses one gets there too
# Render-free; numbers and measurements: docs/2026-12-28-ropes.md
const T := preload("res://sim/tune.gd")
const FAST := 10.5; const OFF := 0.03; const WIDE := 0.55; const TALL := 26.0; const HEAR := 0.35      # m/s sideways; share of the king's ropes; half its breadth to a blade; how high; and to a body
## x, the floor it is tied to, where it flings him, how high over the higher of the two ends, whose puppets fall [x from, x to]
const WAY := [[-603.0, -36.0, Vector2(-586.0, -36.0), 6.0, []], [-505.6, -37.0, Vector2(-493.2, -37.0), 5.0, []], [-400.6, -38.6, Vector2(-385.0, -38.6), 6.0, [-402.0, -382.0]], [-117.0, -60.0, Vector2(-95.0, -60.0), 6.5, []], [-6.0, -60.0, Vector2(8.2, -60.0), 5.5, [-43.0, 6.0]], [112.0, 13.0, Vector2(130.0, 4.0), 3.2, []], [174.0, 4.0, Vector2(194.0, 0.0), 5.0, [164.0, 188.0]]]
## 16.0: the landing in the storm: a safe place first, then the guard, then the rope, then the lane (sim/props.gd)
const LANDING := [-385.5, -38.6, Vector2(-382.0, -38.6), 5.0, [-393.5, -387.5]]
class Stay:
	var x := 0.0; var y0 := 0.0; var to := Vector2.ZERO; var high := 5.0; var fells := []; var i := 0; var cut := false; var t := 9.0; var won := false; var at := 0.0      # t: s since it was cut, at: how high
	func rect() -> Rect2: return Rect2(x - WIDE, y0 + 0.2, WIDE * 2, TALL)
var w; var list: Array = []
func build() -> void:
	for k in WAY.size(): var q: Array = LANDING if k == 2 and w.props and w.has("kick") else WAY[k]; var s := Stay.new(); s.x = q[0]; s.y0 = q[1]; s.to = q[2]; s.high = q[3]; s.fells = q[4]; s.i = list.size(); list.append(s)
func n() -> int: return list.filter(func(s): return s.cut or s.won).size()      # won: cut once already, and tied again only to try it once more (the bell)
func mask_of() -> int:
	var m := 0; for s in list: m |= int(s.cut or s.won) << s.i
	return m
func mask(m: int) -> void: for s in list: s.cut = m & (1 << s.i) != 0; s.won = false; s.t = 9.0
## how much of their strength his ropes in the hall still have
func holds() -> float: return 1.0 - OFF * n()
## the next one that is whole. A little behind him still counts: he can turn round for it
func next(x: float) -> Stay:
	for s in list: if not s.cut and s.x > x - 5.0: return s
	return null
## the puppets of this place fell with it: they do not stand there again
func fallen(x0: float, x1: float) -> bool: return list.any(func(s): return s.cut and not s.fells.is_empty() and x0 < s.fells[1] and x1 > s.fells[0])
func targets() -> Array: return list.filter(func(s): return not s.cut and w.me != null and absf(s.x - w.me.p.x) < 9.0).map(func(s): return {"r": s.rect(), "what": s, "foe": true, "part": "stay", "v": Vector2.ZERO})
func tick(dt: float, pl) -> void:
	for s in list:
		s.t += dt; if s.cut or pl.dead or pl.lift_t > 0 or absf(pl.v.x) < FAST or pl.ground or pl.p.y < s.y0 or pl.p.y > s.y0 + TALL or pl.air.passes(): continue
		if (pl.prev.x - s.x) * (pl.p.x - s.x) <= 0.0 or absf(pl.p.x - s.x) < HEAR: cut(s, pl.p.y, "through")
## fling: his own blow or his own flight takes him along. What somebody on his thread or his own puppet cuts does not: his hands are full
func cut(s: Stay, y: float, why: String, fling := true) -> void:
	if s.cut: return
	s.cut = true; s.t = 0.0; s.at = clampf(y, s.y0 + 0.6, s.y0 + TALL); if not s.fells.is_empty(): w.puppets.fell(s.fells[0], s.fells[1])
	w.emit("stay", {"p": Vector2(s.x, s.at), "i": s.i, "n": n(), "why": why, "to": s.to}); if w.me and fling: w.me.throw_to(s.to, s.high)
