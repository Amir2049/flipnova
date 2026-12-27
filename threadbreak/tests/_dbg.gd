extends "res://tests/king.gd"
func _init() -> void:
	make(); b.tell("slam", b.limbs[1]); run(b.n("tell_slam") * 0.6); run(0.85, {"x": 1.0}); var l = b.limbs[1]; print(b.st, " ", b.t, " again ", b.again, " p ", p.p, " l ", l.p)
	p.p = l.p + Vector2(0, l.half.y + T.HY + 0.05); p.v = Vector2.ZERO; p.safe = 0; run(0.15); print(p.ground, p.id, p.hit_t); seen = []; run(0.4, {"hit_p": true}); print(l.hp, b.limbs[0].hp, seen.map(func(e): return [e.type, e.get("id", e.get("why", ""))]), p._all().map(func(t): return [t.what, t.r]))
	quit()
