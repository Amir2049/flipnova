extends SceneTree
# godot --headless --path . -s tests/numbers.gd -- STYLE FIGHTS [off,off]   : whole fights counted with sim/tally.gd, added up. For the questions of the audit (docs/GAMEPLAY_AUDIT.md): what is used, in which order it comes apart, what a system changes.
const T := preload("res://sim/tune.gd"); const World := preload("res://sim/world.gd"); const Player := preload("res://sim/player.gd"); const Boss := preload("res://sim/boss.gd"); const Pilot := preload("res://sim/pilot.gd"); const Tally := preload("res://sim/tally.gd")
func add(d: Dictionary, k, v = 1) -> void: d[k] = d.get(k, 0) + v
func _init() -> void:
	var a := OS.get_cmdline_user_args(); var style: String = a[0] if a.size() else "mix"; var n := int(a[1]) if a.size() > 1 else 8; var off: PackedStringArray = a[2].split(",") if a.size() > 2 else PackedStringArray()
	var won := 0; var time := 0.0; var orders := {}; var first := {}; var fin := {}; var chains := {}; var hurt := {}; var rel := [0, 0, 0, 0]; var got := {}; var kinds := 0; var wait := 0.0; var waits := 0; var dmg := {}; var ways := {}; var top_share := 0.0
	for s in n:
		var w := World.new(); w.build(); for q in off: w.off[q] = true
		var p := Player.new(); p.w = w; w.me = p; var b := Boss.new(); b.setup(w, p, 100 + s * 13); p.spawn(w.checks[w.hall()]); var pi := Pilot.new(); pi.w = w; pi.pl = p; pi.b = b; pi.style = style; pi.react = 0.2; pi.rng.seed = 7 + s * 31; var y := Tally.new(); var t := 0.0
		while t < 150 and not p.dead and b.hp > 0:
			t += T.DT; var i := pi.input(T.DT); p.tick(i, T.DT); b.tick(T.DT); w.tick(T.DT); y.tick(T.DT, p, b); var ev: Array = w.events; w.events = []; for e in ev: y.take(e)
		var o := y.sum(); won += int(o.won); time += o.time; kinds += o.kinds; wait = maxf(wait, o.wait); waits += o.waits; var l: Array = o.parts.map(func(q): return q[0]); if l.size(): add(first, l[0]); add(orders, " ".join(PackedStringArray(l)))
		for k in o.finish: add(fin, k, o.finish[k])
		for k in o.chain_ways: if str(k).count(">") >= 2: add(chains, k, o.chain_ways[k])
		for k in o.hurt: add(hurt, k, o.hurt[k])
		for k in 4: rel[k] += o.release[k]
		for k in ["guard", "slip", "steal", "bolt_back", "trip", "fall", "over", "choke", "unbound", "tie", "tie_no", "saved", "spent"]: add(got, k, o[k])
		var m := 0.0; for k in o.blows: add(dmg, k, o.blows[k].share / n); m = maxf(m, o.blows[k].share)
		top_share += m / n
		if s == 0 and (JSON.parse_string(y.json()) == null or y.csv().count("\n") < 20): print("FAIL the numbers cannot be written")
	var dk := dmg.keys(); dk.sort_custom(func(x, z): return dmg[x] > dmg[z]); var dl := []; for k in dk.slice(0, 6): dl.append("%s %d%%" % [k, roundi(dmg[k] * 100)])
	print("%s %s: won %d of %d, %.0f s each, %.1f kinds of blow that landed, the strongest %.0f%% of the damage (%s) | longest without a hit %.1f s, over 3 s %.1f a fight" % [style, "without " + str(off) if off.size() else "", won, n, time / n, kinds / float(n), top_share * 100, ", ".join(PackedStringArray(dl)), wait, waits / float(n)])
	print("   first part off %s, %d different orders in %d fights | last blows %s | releases %s | a fight: %s" % [str(first), orders.size(), n, str(fin), str(rel), ", ".join(PackedStringArray(got.keys().map(func(k): return "%s %.1f" % [k, got[k] / float(n)])))]); print("   hurt %s | chains of three and more: %d, %d different ways, %s" % [str(hurt), chains.values().reduce(func(x, z): return x + z, 0), chains.size(), str(chains.keys().slice(0, 3))]); quit(0)
