extends RefCounted
# WHAT THE BEAST IS MADE OF. Where a blow lands says which part it wears; nothing has to be chosen in a menu. Every part may stay on: it can be beaten whole, in pieces and anything between.
#   whole -> hurt (half worn) -> loose (shakes, and a thread can hold on to it) -> off
#   light blows wear a part until it is loose. Off it comes only by something strong: a heavy blow, a slingshot, a parry, iron, a fall, any blow while it lies open, or a thread that pulls
const WHOLE := 0; const HURT := 1; const LOOSE := 2; const OFF := 3
#   hp: what it takes       at: where it sits, seen from the beast's front (x) and the floor (y)       thing: what lies on the floor afterwards (sim/ties.gd), "" = only scrap       what: what it can no longer do (sim/boss.gd asks `off`)
const ALL := {
	"horns": {"hp": 90.0, "at": Vector2(2.6, 3.0), "thing": "tusk", "name": "HORNS", "what": "its horns reach less far"},
	"wheel_f": {"hp": 90.0, "at": Vector2(1.7, 1.0), "thing": "wheel", "name": "FRONT WHEEL", "what": "no more turning in the middle of a charge"},
	"wheel_b": {"hp": 90.0, "at": Vector2(-1.9, 0.9), "thing": "wheel", "name": "REAR WHEEL", "what": "it runs slower"},
	"armour": {"hp": 110.0, "at": Vector2(-0.8, 3.8), "thing": "armour", "name": "ARMOUR", "what": "its engine lies bare, and it thinks faster"},
	"pipes": {"hp": 80.0, "at": Vector2(-2.4, 2.9), "thing": "", "name": "PIPES", "what": "steam that throws you up"},
	"gun": {"hp": 80.0, "at": Vector2(1.5, 3.9), "thing": "", "name": "GUN", "what": "it cannot spit any more"},
}
const HELD := ["armour", "wheel_f", "wheel_b"]      # what a thread can be tied to once it is loose
const GONE_DMG := 18.0; const GONE_STG := 14.0       # what losing one costs it
const PULLED := 0.45; const PULLED_T := 0.22         # a thread this tight for so long takes a loose part off
var b; var w
var q := {}
func reset() -> void:
	q = {}
	for k in ALL: q[k] = {"wear": 0.0, "st": WHOLE}
func st(k: String) -> int: return q[k].st
func off(k: String) -> bool: return q[k].st == OFF
func left(k: String) -> float: return clampf(1.0 - q[k].wear / ALL[k].hp, 0, 1)
func count() -> int: return q.keys().filter(func(k): return q[k].st == OFF).size()
func at(k: String) -> Vector2: return Vector2(b.x + b.face * ALL[k].at.x, b.y + ALL[k].at.y)
## the part that sits where this blow landed
func where(p: Vector2) -> String:
	var x: float = (p.x - b.x) * b.face; var y: float = p.y - b.y
	if y > b.H - 0.35 and absf(x) < b.HW - 0.5: return "gun" if x > 0.6 else "armour"
	if x > 0: return "horns" if y > 2.1 else "wheel_f"
	return "pipes" if y > 2.0 else "wheel_b"
func wear(k: String, d: float, strong: bool) -> void:
	if not w.has("parts") or off(k) or b.hp <= 0: return
	var was: int = q[k].st; q[k].wear = minf(ALL[k].hp, q[k].wear + d); var now := LOOSE if q[k].wear >= ALL[k].hp else HURT if q[k].wear >= ALL[k].hp * 0.5 else WHOLE
	if was == LOOSE:
		if strong: tear(k, "blow")
	elif now != was: q[k].st = now; w.emit("part", {"k": k, "st": now, "p": at(k)})
## the one that is worn most and still there
func worst() -> String:
	var best := ""; for k in q: if not off(k) and (best == "" or q[k].wear / ALL[k].hp > q[best].wear / ALL[best].hp): best = k
	return best
func loose() -> Array: return q.keys().filter(func(k): return q[k].st == LOOSE)
## off it comes. Gives the thing that is left of it, if there is one
func tear(k: String, why: String):
	if not w.has("parts") or off(k) or b.hp <= 0: return null
	q[k].st = OFF; q[k].wear = ALL[k].hp; var p := at(k); var away := signf(p.x - b.x); var v := Vector2(away * 7.0, 11.0); var t = null
	if ALL[k].thing != "": t = w.ties.thing(p.x, maxf(p.y, b.y + 1.0), ALL[k].thing); t.v = v; t.rest = 0.8
	w.emit("part_off", {"k": k, "p": p, "v": v, "why": why}); w.ties.also("part", p) if why != "thread" else w.ties.link("part", p)
	if why != "blow" and w.me: w.me.feat("part")      # taken off by a thread, a last blow or THREADBREAK, not just knocked off
	b.lost(k, p, why); return t
