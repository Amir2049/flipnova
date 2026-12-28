shader_type spatial;
// PAINT+, every solid thing (view/plus.gd). Sixteen things a face can be made of, one shader and one material: the kit of tools/blender/world.py says which in UV.x, everything else gets it as `role`.
// What tells them apart: the pattern (courses, slates, grain, threads), how light runs out on them, what they mirror (a painted evening, not the picture), how their edges wear. No texture but the noise of the game.
render_mode cull_disabled, ambient_light_disabled, specular_disabled;
uniform vec3 pal[16] : source_color; uniform float role = -1.0; uniform vec3 base : source_color = vec3(0.5); uniform float tinted = 0.0;
#include "res://shaders/paint.gdshaderinc"
uniform float actor = 0.0; uniform float ribbon = 0.0; uniform bool local = false; uniform vec3 hot : source_color = vec3(0.0); uniform float blink = 0.0; uniform float panel = 0.0; uniform float hurt = 0.0; uniform float fine = 1.0;
varying vec3 wp; varying vec3 wn; varying vec3 lp; varying vec3 ln; varying flat float seed; varying float sun; varying float hand;
//                     stone brick slate wood iron teal gold porc velv cloth lit glass rope copp plank ink
const float MIRROR[16] = float[](.00, .00, .06, .03, .26, .16, .85, .30, .00, .00, .22, .55, .00, .30, .05, .34);
const float WEAR[16] =   float[](.30, .25, .20, .35, .80, .90, .55, .10, .00, .00, .00, .00, .00, .45, .40, .30);
const float STROKE[16] = float[](.13, .13, .14, .18, .11, .12, .06, .04, .05, .07, .00, .06, .12, .16, .14, .05);
void vertex() { lp = VERTEX; ln = NORMAL; wp = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; wn = (MODEL_MATRIX * vec4(NORMAL, 0.0)).xyz; seed = INSTANCE_CUSTOM.x; }
vec3 evening(vec3 r) {      // what a polished thing sees: warm low down, cool above, dark ground, one broad sun
	vec3 e = mix(sunny * 0.92, haze * 0.78, smoothstep(0.02, 0.75, r.y)); e = mix(e, night, smoothstep(0.03, -0.28, r.y)); return e; }
void fragment() {
	vec3 n = normalize(wn); vec3 m = normalize(ln); if (!FRONT_FACING) { n = -n; m = -m; NORMAL = -NORMAL; }
	bool kit = role < -0.5; int k = kit ? int(UV.x * 16.0) : int(role); bool floor_ = k > 15; if (floor_) { k = wp.x > 121.0 ? 14 : 0; }
	bool own_ = kit || local || actor > 0.5; vec3 q = own_ ? lp + seed * 17.0 : wp; vec3 h = own_ ? m : n; vec2 uv = abs(h.y) > 0.62 ? q.xz : abs(h.x) > 0.62 ? q.zy : q.xy;
	vec4 vc = COLOR; if (vc.r + vc.g > 1.9) { vc = vec4(0.0, 0.0, 0.0, 1.0); }      // what was built without colours
	float d = actor > 0.5 ? 0.0 : clamp((-5.0 - wp.z) / 52.0, 0.0, 1.0); d = d > 0.0 ? 0.05 + 0.90 * pow(d, 0.74) : 0.0; float near = 1.0 - d;
	vec3 g = texture(grain, uv * 0.055 * fine).rgb; bool up_ = k == 3 && own_ && abs(m.y) < 0.62 || k == 8 || k == 2; vec3 st = texture(strokes, (up_ ? uv.yx : uv) * (actor > 0.5 ? 0.17 : k == 3 || k == 14 ? 0.105 : 0.088) * vec2(1.0, k == 3 || k == 14 ? 1.7 : 1.0) * fine + seed).rgb; vec3 g2 = vec3(st.g, st.b, st.r); hand = st.r;      // the strokes: how light each one is, its ridge, its own number
	vec3 c = pal[k]; if (tinted > 0.5) { c = base; } float t = kit ? UV.y : 0.5;
	c *= 1.0 + (t - 0.5) * (k == 10 ? 0.0 : 0.22) + (seed - 0.5) * 0.16 * float(kit); c = mix(c, c.gbr, 0.05 * (t - 0.5));
	// ---- what it is made of
	float line = 0.0; float px = fwidth(uv.y) + fwidth(uv.x);
	if (k == 1) { vec2 b = uv / vec2(0.92, 0.36); b.x += 0.5 * mod(floor(b.y), 2.0); vec2 f = abs(fract(b) - 0.5); float v = fract(sin(dot(floor(b), vec2(12.9, 78.2))) * 437.5); float fade = smoothstep(0.30, 0.08, px); c *= 1.0 + (v - 0.5) * 0.34 * fade; line = max(smoothstep(0.38, 0.47, f.y), smoothstep(0.44, 0.49, f.x)) * fade; c = mix(c, pal[0] * 0.80, line * 0.55 * smoothstep(0.32, 0.6, g.r)); }
	else if (k == 0) { vec2 b = uv / vec2(1.9, 0.95); b.x += 0.5 * mod(floor(b.y), 2.0); vec2 f = abs(fract(b) - 0.5); line = max(smoothstep(0.45, 0.49, f.y), smoothstep(0.475, 0.495, f.x)) * smoothstep(0.35, 0.1, px); float v = fract(sin(dot(floor(b), vec2(23.9, 61.2))) * 517.3); c *= 1.0 - (floor_ ? 0.46 : 0.20) * line; if (floor_) { c *= 0.90 + 0.16 * v; c = mix(c, pal[13] * 0.8, smoothstep(0.60, 0.76, g.r) * 0.45 * step(0.5, n.y)); c = mix(c, c * 0.66, smoothstep(0.56, 0.72, g.g) * 0.6); } }
	else if (k == 2) { vec2 b = uv / vec2(0.62, 0.46); b.x += 0.5 * mod(floor(b.y), 2.0); vec2 f = fract(b); float v = fract(sin(dot(floor(b), vec2(39.3, 11.1))) * 971.3); float fade = smoothstep(0.34, 0.1, px); c *= 1.0 + ((v - 0.5) * 0.36 - 0.26 * smoothstep(0.22, 0.0, f.y) + 0.10 * f.y) * fade; }
	else if (k == 14) { vec2 b = uv / vec2(5.2, 0.62); b.x += 0.37 * floor(b.y); vec2 f = abs(fract(b) - 0.5); float v = fract(sin(dot(floor(b), vec2(7.9, 51.7))) * 311.7); float fade = smoothstep(0.30, 0.08, px); c *= 1.0 + (v - 0.5) * 0.26 * fade; line = max(smoothstep(0.42, 0.49, f.y), smoothstep(0.488, 0.497, f.x)) * fade; c *= 1.0 - 0.36 * line; }
	else if (k == 8) { c *= 0.86 + 0.20 * g.b; }
	else if (k == 9 && tinted < 0.5) { c = mix(c, pal[8], step(0.5, fract(uv.x / 0.54))); }
	else if (k == 12) { c *= 0.78 + 0.34 * step(0.5, fract((uv.x + uv.y) * 5.0)); }
	if (panel > 0.0 && d < 0.1 && k != 14 && k != 0) { vec2 e = abs(fract(uv / panel) - 0.5); c *= 1.0 - 0.30 * smoothstep(0.5 - 0.055 / panel, 0.5 - 0.015 / panel, max(e.x, e.y)); }
	if (ribbon > 0.5) { c *= 0.88 + 0.18 * step(0.0, sin(UV.x * 16.0)); c = mix(c, pal[6], step(0.93, UV.x) + step(0.84, UV.x) * step(UV.x, 0.87)); }
	// ---- the hand of the painter: broad warm and cool patches, the hairs of the brush over them
	float amt = (actor > 0.5 ? 0.60 : 1.0) * (0.45 + 0.55 * near) * (1.0 - 0.75 * float(k == 10 || tinted > 0.5)); c *= mix(vec3(1.0), mix(vec3(0.80, 0.92, 1.12), vec3(1.16, 1.03, 0.86), smoothstep(0.25, 0.75, g.r * 0.55 + st.b * 0.45)), amt * 0.80); c *= 1.0 + (st.r - 0.5) * 2.6 * STROKE[k] * amt; c *= 1.0 + (st.g - 0.5) * 0.24 * amt * (1.0 - 0.6 * float(k == 7 || k == 6));
	// ---- wear on the edges, rain and soot in the corners
	float chip = (tinted > 0.5 ? 0.0 : vc.r) * smoothstep(0.40, 0.58, g.b + 0.10) * near; c = mix(c, min(c * 1.75 + 0.10, vec3(1.0)), chip * WEAR[k] * 0.75); float soot = vc.g * smoothstep(0.25, 0.7, g2.r + 0.2); c = mix(c, c * mix(shade, vec3(1.0), 0.35) * 0.72, soot * 0.65);
	if (k == 4 || k == 13) { c = mix(c, pal[k == 4 ? 3 : 6], smoothstep(0.55, 0.80, g.g) * (kit ? 0.40 : 0.22) * near); }      // rust, bright copper
	if (hurt > 0.0) {      // what the fight does to him: porcelain cracks, velvet tears, gold goes dull
		float on = smoothstep(0.80 - 0.85 * hurt, 0.86 - 0.72 * hurt, texture(grain, uv * 0.035 + 0.4).r + 0.06); vec2 z = k == 8 ? uv * vec2(1.5, 0.55) + g.rg * 0.5 : uv * 1.05 + g.rg * 0.25; vec2 a0 = floor(z); float f1 = 9.0; float f2 = 9.0; float id = 0.0;
		for (int i = -1; i < 2; i++) { for (int j = -1; j < 2; j++) { vec2 q0 = a0 + vec2(float(i), float(j)); vec2 r0 = fract(sin(vec2(dot(q0, vec2(127.1, 311.7)), dot(q0, vec2(269.5, 183.3)))) * 437.58); float e = length(q0 + r0 - z); if (e < f1) { f2 = f1; f1 = e; id = r0.x; } else if (e < f2) { f2 = e; } } }
		float edge = f2 - f1; float gone = step(id, 0.34 * hurt) * on;
		if (k == 7) { c = mix(c, night * 0.7, smoothstep(0.045 + 0.02 * hurt, 0.012, edge) * on); c = mix(c, pal[3] * (0.62 + 0.3 * g2.g), gone * smoothstep(0.05, 0.08, edge)); }      // a net of cracks, whole shards missing: wood under it
		else if (k == 8) { float rip = smoothstep(0.02 + 0.10 * hurt, 0.02 + 0.07 * hurt, edge) * on * step(0.45, fract(id * 7.0)); c = mix(c, mix(night, pal[3], 0.25), rip); c = mix(c, pal[12], smoothstep(0.03, 0.0, abs(edge - 0.03 - 0.10 * hurt)) * on * step(0.45, fract(id * 7.0)) * step(0.4, fract((uv.x + uv.y) * 6.0))); }      // seams that burst, threads hanging at them
		else if (k == 6) { c = mix(c, pal[3] * 0.62, smoothstep(0.42, 0.66, g.g) * on * 0.55); } }
	sun = cook(wp, st.r); sun = mix(sun, 1.0, float(k == 10));
	// ---- light: the sun paints in light(), here is what is never lit by it: sky from above, warm floor from below, corners closed
	float open = smoothstep(0.10, 0.85, vc.a); NORMAL = normalize(NORMAL + (vec3(st.b, st.r, 0.5) - 0.5) * vec3(0.62, 0.50, 0.0) * near * (1.0 - 0.60 * float(k == 7 || k == 6 || actor > 0.5)));      // the edge of every shadow is a brush stroke
	vec3 sky = mix(bounce, shade, smoothstep(-0.55, 0.45, n.y)) * mix(0.50, 1.06, open); vec3 dark = c * sky;
	float nv = clamp(dot(NORMAL, VIEW), 0.0, 1.0); vec3 R = reflect(-normalize(CAMERA_POSITION_WORLD - wp), normalize(n + (vec3(g2.g, g.g, g.b) - 0.5) * (k == 6 ? 0.30 : 0.12))); float fr = pow(1.0 - nv, 3.0); float mir = MIRROR[k] * mix(0.55 + 0.45 * fr, 1.0, float(k == 6)) * mix(0.35, 1.0, open) * (1.0 - 0.8 * d);
	vec3 e = evening(R); float s = dot(R, normalize(vec3(0.46, 0.50, 0.74))); float glint = smoothstep(0.86, 0.93, s) * mix(0.0, 1.0, smoothstep(0.0, 0.10, MIRROR[k])) * open;
	vec3 lit = vec3(0.0); if (k == 6) { dark = c * mix(vec3(0.34, 0.30, 0.34), e * 1.55, 0.80) * mix(0.55, 1.0, open); lit = sunny * glint * 0.60 * sun; } else { dark = mix(dark, e * (k == 11 || k == 15 ? 0.85 : 1.0), mir); lit = sunny * glint * (k == 7 ? 0.26 : k == 11 ? 0.55 : 0.25) * sun; }
	if (k == 8 || k == 9 || (tinted > 0.5 && actor > 0.5)) { dark += c * (0.55 + 0.7 * c) * pow(1.0 - nv, 1.6) * (k == 8 ? 0.95 : 0.40) * open; }      // velvet is dark where you look into it and glows at its rim
	if (floor_ && n.y > 0.6) {      // boards that were waxed once: the low sun lies on them in one long streak
		vec3 r2 = reflect(normalize(wp - CAMERA_POSITION_WORLD), vec3(0.0, 1.0, 0.0)); vec2 at = wp.xy + r2.xy * ((-100.0 - wp.z) / min(r2.z, -0.05)) - CAMERA_POSITION_WORLD.xy; dark += sunny * sun * exp(-abs(at.x - 14.0) * 0.045) * (0.03 + 0.17 * smoothstep(0.42, 0.66, g2.g)) * (k == 14 ? 1.0 : 0.55); c = min(c * 1.10, vec3(1.0)); }
	if (floor_ && n.y < 0.6) { c *= 0.62; dark *= 0.62; }
	if (k == 10) { float on = step(0.30, fract(t * 7.3 + seed * 3.1)); dark = mix(pal[11] * 0.55, pal[10] * (0.92 + 0.30 * g.r), on); c = dark; }      // some lamps are out
	if (actor > 0.5) { float side = smoothstep(-0.2, 0.7, dot(n, normalize(vec3(0.55, 0.62, -0.40)))); lit += sunny * pow(1.0 - nv, 2.4) * side * 0.55 * open; }
	// ---- air: far things go over into the colour of the evening, low ones into the mist of the street
	float mist = kit || wp.z < -5.0 ? d * smoothstep(4.0, -22.0, wp.y - CAMERA_POSITION_WORLD.y) : 0.0; vec3 air = mix(haze, low, clamp(mist * 1.1 + 0.35 * exp(-length((wp.xy - CAMERA_POSITION_WORLD.xy) - vec2(9.0, 4.0)) * 0.06), 0.0, 1.0)); float a = clamp(d * 0.92 + mist * 0.40, 0.0, 0.97);
	EMISSION = mix(dark + lit, air, a) + hot * 0.8 + vec3(0.6, 0.15, 0.1) * blink + c * float(k == 7 && actor > 0.5) * 0.34 * clamp(max(pl_air.z, pl_air.y), 0.0, 1.0) * open + c * float(tinted > 0.5) * (0.12 + (actor > 0.5 ? 0.85 * clamp(max(pl_air.z, max(pl_air.y, 0.0) * 1.0), 0.0, 1.0) : 0.0)); ALBEDO = k == 10 ? vec3(0.0) : c * max(vec3(0.92) - shade * 0.80, vec3(0.0)) * (k == 7 ? 0.80 : floor_ ? 0.84 : 0.94) * (1.0 - a) * (k == 6 ? 0.75 : 1.0) * mix(0.62, 1.0, open); ROUGHNESS = 1.0; METALLIC = 0.0;
}
void light() {
	float l = dot(NORMAL, LIGHT); float b = hand - 0.5;
	if (LIGHT_IS_DIRECTIONAL) {      // where light turns into shade the colour is fullest, and every edge is the edge of a stroke
		float on = smoothstep(0.30, 0.62, ATTENUATION + b * 0.34) * sun; float half_ = smoothstep(-0.06, 0.16, l + b * 0.10); float full = smoothstep(0.10, 0.40, l + b * 0.16);
		DIFFUSE_LIGHT += LIGHT_COLOR / PI * (vec3(0.52, 0.20, 0.12) * half_ + vec3(0.40, 0.72, 0.80) * full + 0.16 * max(l, 0.0)) * on; }
	else { DIFFUSE_LIGHT += LIGHT_COLOR * 0.30 * smoothstep(0.0, 0.5, l + b * 0.2) * ATTENUATION; }
}
