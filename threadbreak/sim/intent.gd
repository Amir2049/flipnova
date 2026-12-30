extends RefCounted
# WHAT HE MEANS (16.0). One place decides what HIT does now, to whom, and what it is called. The sign over the thing, the word on the button and the blow all read `now`: they cannot say three different things any more.
#   now   {id: the blow, d: which way, who: whom or what (null = the air), at: where that is, say: the word, "" = nothing special}
# Whoever was meant a moment ago is meant a little longer (KEEP): two that are equally near do not take turns. The stick the other way, or somebody who is gone, ends that at once.
# Render-free, read by sim/player.gd _hit. Plan and numbers: docs/2026-12-31-kick-and-lane.md
const T := preload("res://sim/tune.gd"); const K := preload("res://sim/attacks.gd")
const KEEP := 0.8; const KEEP_FLOOR := 0.15; const HELD := 0.35; const EDGE := 0.7      # m he is favoured by (in the flight; on the floor who is nearer is who is meant: with 0.8 there LADY POINT won 8 of 15 fights she used to lose); s without being meant until he is forgotten; m further than the arm that the step into a blow makes up for
const ONE := ["lash", "twin", "cross", "hammer", "air", "heel", "axe", "drive", "trip", "rise", "bounce", "swingkick", "flykick", "snip", "hook", "counter", "upper", "dive"]      # a blow for one: his rope is cut only by who means it
var pl; var w
var now := {"id": "", "d": Vector2.RIGHT, "who": null, "at": Vector2.ZERO, "say": ""}; var last = null; var last_t := 9.0; var n := 0
func clear() -> void: now = {"id": "", "d": Vector2.RIGHT, "who": null, "at": Vector2.ZERO, "say": ""}; last = null; last_t = 9.0
## every step: what would HIT do? On the floor nothing is fast, there every third step is enough
func look(st: Vector2, dt: float) -> void:
	if not _there(last): last = null
	last_t += dt; if last_t > HELD: last = null
	n += 1; if pl.ground and pl.hit_buf <= 0.0 and n % 3: if not _there(now.who): now.who = null; now.say = ""
	if pl.ground and pl.hit_buf <= 0.0 and n % 3: return
	now = pl.choose(st); if now.who != null: last = now.who; last_t = 0.0
func _there(z) -> bool:
	if z == null: return false
	if "cut" in z: return not z.cut
	return z.up() if z.has_method("up") else z.st not in ["gone", "come"] if "st" in z else true
func kept(z) -> float: return (KEEP_FLOOR if pl.ground else KEEP) if z != null and z is Object and z == last else 0.0
static func is_stay(z) -> bool: return z != null and z is Object and "fells" in z
static func is_prop(z) -> bool: return z != null and z is Object and "loan" in z
static func is_pup(z) -> bool: return z != null and z is Object and "knots" in z
## the word for it
func word(id: String, who) -> String:
	if is_stay(who): return "CUT"
	if is_prop(who): return {"fan": "WIND", "bell": "AGAIN"}.get(who.kind, "KICK")
	match id:
		"swingkick": return "TAKE HIM ALONG" if is_pup(who) and pl.wv.rope.takes(who) else ""
		"flykick", "hook": return "KICK HIM"
	return pl.air.word(id, who)
## what is in this blow's way that it was not meant for: his rope behind the guard, the guard before the rope
func spares(id: String, t: Dictionary) -> bool:
	if not id in ONE or not pl.meant_ or not w.has("kick"): return false
	if id == "upper" and is_pup(pl.who) and is_pup(t.get("what")): return t.what != pl.who      # one goes up, whoever stands beside him only looks
	var stay: bool = t.get("part", "") == "stay"; if is_stay(pl.who): return not (stay and t.what == pl.who)
	return stay or id in ["flykick", "dive"] and t.get("part", "") == "rope"      # a foot goes for the body, not for the string over it
