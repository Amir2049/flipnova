shader_type spatial;
// PAINT, the back wall of the world. In the town: a sky laid on with a broad brush, clouds that move and are lit from the sun's side, two sheets of far town in mist. In the hall: the painted cloth of a theatre, a golden sun with rays that always stands behind the king's head. place: 0 the town, 1 backstage, 2 the hall
render_mode unshaded, fog_disabled, shadows_disabled, cull_disabled;
#include "res://shaders/paint.gdshaderinc"
uniform vec2 eye = vec2(0.0); uniform float place0 = 1.0; uniform float place1 = 0.0; uniform float place2 = 0.0; uniform float open_ = 0.0; uniform float house = 0.0;
uniform vec3 high : source_color; uniform vec3 mid : source_color; uniform vec3 low_ : source_color; uniform vec3 near : source_color; uniform vec3 far : source_color; uniform vec3 disc : source_color; uniform vec3 lamp : source_color;
varying vec2 p;
void vertex() { p = VERTEX.xy; }
float h1(float n) { return fract(sin(n * 127.1 + 3.7) * 43758.5); }
float town(float x, float i) {
	float w = 7.5 - i; float k = floor(x / w); float u = fract(x / w) - 0.5; float a = h1(k + i * 31.0); float h = 9.0 + 11.0 * a * a; float r = h1(k * 1.7 + i * 7.0);
	if (r < 0.35) { h += max(0.0, 3.4 * (1.0 - abs(u) * 2.0)); } else if (r < 0.52) { h += 3.4 * sqrt(max(0.0, 1.0 - 4.0 * u * u)) + 3.0 * step(abs(u), 0.03); }
	float c = h1(k * 3.1 + i); if (c > 0.45 && abs(u - (c - 0.5) * 0.6) * w < 0.55) { h += 5.0 + 8.0 * r; } return h; }
// 13.0: the far end of the house itself. Dark folds, and floors of small boxes with a warm lamp in each
vec3 inside(vec2 p_, float br, vec3 st, float v) {
	vec3 c = mix(low_, mid, smoothstep(0.02, 0.46, v + br * 0.10)); c = mix(c, high, smoothstep(0.42, 0.86, v + br * 0.10)); vec2 q = p_ + eye * vec2(0.10, 0.06); float fold = 0.5 + 0.5 * sin(q.x * 0.42 + 0.8 * sin(q.y * 0.045 + q.x * 0.02)); c *= 0.88 + 0.16 * fold;
	vec2 g = q / vec2(9.0, 13.0); vec2 id = floor(g); vec2 f = (fract(g) - vec2(0.5, 0.42)) * vec2(9.0, 13.0); float arch = f.y > 1.0 ? length(vec2(f.x, f.y - 1.0)) - 2.7 : max(abs(f.x) - 2.7, -f.y - 2.6); float in_ = smoothstep(0.35, -0.35, arch + br * 0.8); float k = h1(id.x * 1.3 + id.y * 17.0);
	c = mix(c, near * 0.80, in_ * 0.62); c = mix(c, lamp, in_ * 0.34 * step(0.35, k) * exp(-length(f - vec2(0.0, 0.6)) * 0.42)); c = mix(c, mix(far, lamp, 0.30), 0.55 * smoothstep(0.55, 0.05, abs(arch - 0.15))); c = mix(c, mix(low_, lamp, 0.15), 0.40 * smoothstep(0.9, 0.5, abs(f.y + 3.5)));
	vec2 b = vec2(fract(q.x / 1.8) - 0.5, (f.y + 3.4) / 1.8); c = mix(c, lamp, 0.65 * smoothstep(0.17, 0.08, length(b))); return c * (0.96 + 0.08 * st.r); }
float stage(float x, float i) { float w = 40.0 - i * 6.0; float u = abs(fract(x / w) - 0.5) * 2.0; return u > 0.86 ? 90.0 : 8.0 + 3.0 * i + 2.5 * abs(sin(x * 0.12 + i)); }
void fragment() {
	float v = clamp(p.y / 90.0 + 0.5, 0.0, 1.0); vec2 far_ = p + eye * vec2(0.03, 0.02); float t = TIME * 0.010;
	vec2 turn = vec2(p.x * 0.985 + p.y * 0.17, p.y * 0.985 - p.x * 0.17); vec3 st = texture(strokes, turn * vec2(0.0135, 0.0190)).rgb; float br = st.r - 0.5; float ridge = st.g - 0.5;      // the marks of the brush stay on the canvas, the clouds go by under them
	vec3 g = texture(grain, far_ * vec2(0.0021, 0.0062) + vec2(t * 0.24, 0.1)).rgb; vec3 g2 = texture(grain, far_ * vec2(0.0072, 0.0200) + vec2(t * 0.6, 0.4)).rgb;
	float w_ = v + (g.r - 0.5) * 0.10 + br * 0.105; vec3 c = w_ < 0.52 ? mix(low_, mid, smoothstep(0.22, 0.52, w_)) : mix(mid, high, smoothstep(0.52, 0.90, w_)); c = mix(c, c.gbr, 0.05 * (st.b - 0.5)); float r = 0.0; float show = 0.0;
	if (house > 0.5 && place2 < 0.5) { ALBEDO = inside(p, br, st, v) * (1.0 + ridge * 0.10); }
	else {
	bool sky_ = place2 < 0.5 || open_ > 0.02 + 0.96 * smoothstep(0.15, 0.85, st.r * 0.55 + st.b * 0.45);      // when he falls the morning is painted over his cloth, stroke by stroke
	if (sky_) {
		vec2 s = place2 > 0.5 ? vec2(4.0, 14.0) : vec2(24.0, 9.0); float R = place2 > 0.5 ? 13.0 : 10.0; vec2 to = p - s; r = length(to); show = place0 > 0.5 || open_ > 0.02 ? 1.0 : 0.30;
		float dens = g.g * 0.72 + g2.r * 0.28; float up = texture(grain, (far_ + vec2(3.5, 5.0)) * vec2(0.0021, 0.0062) + vec2(t * 0.24, 0.1)).g * 0.72 + g2.r * 0.28;      // the same cloud a step towards the sun: where it is thinner, this side is lit
		float cl = smoothstep(0.50, 0.565, dens + br * 0.085) * smoothstep(0.30, 0.52, v) * show * 0.42; float lit = smoothstep(-0.05, 0.06, dens - up + br * 0.03); vec3 under = mix(mix(high, mid, 0.42), low_, 0.35 * exp(-r * 0.03)); c = mix(c, mix(under, mix(disc, vec3(1.0), 0.22), lit), cl * 0.66);
		float an = atan(to.y, to.x); float ray = smoothstep(0.30, 0.95, 0.5 + 0.5 * sin(an * 11.0 + 0.7 + 0.25 * sin(TIME * 0.11) + br * 0.5)) * smoothstep(R, R + 12.0, r) * exp(-r * 0.028);
		c = mix(c, disc, clamp(0.55 * exp(-max(0.0, r - R) * 0.060) + 0.22 * ray, 0.0, 0.78) * mix(0.5, 1.0, show)); c = mix(c, disc * 1.05, 0.90 * smoothstep(R + 0.9, R - 0.9, r + br * 1.8) * mix(0.35, 1.0, show)); }
	else {      // the cloth behind the king: a sun of gold leaf on night blue, its rays painted by hand, his head in the middle of it
		vec2 s = (pl_king.xy + vec2(0.0, 5.0) - CAMERA_POSITION_WORLD.xy) * (CAMERA_POSITION_WORLD.z + 100.0) / (CAMERA_POSITION_WORLD.z + 13.0); vec2 to = p - s; r = length(to); float an = atan(to.y, to.x) + 0.02 * sin(TIME * 0.2); float R = 22.0;
		float n = an * 14.0 / 3.14159; float f = abs(fract(n) - 0.5) * 2.0; float big = step(0.5, fract(n * 0.5)); float long_ = mix(38.0, 62.0, big); float ray = smoothstep(0.12, -0.02, f - (1.0 - smoothstep(R + 2.0, R + long_, r)) * 0.62 + br * 0.16) * step(R + 1.6, r); vec3 leaf = disc * vec3(1.22, 0.92, 0.52) * (0.62 + 0.55 * st.r + 0.35 * ridge); float glow = exp(-max(0.0, r - R) * 0.030);
		c = mix(c, leaf * 0.62, ray * 0.52 * glow); c = mix(c, disc, 0.16 * glow); float in_ = smoothstep(R + 0.6, R - 0.6, r + br * 1.0); c = mix(c, leaf * mix(0.66, 0.94, smoothstep(R, R * 0.2, r)), in_ * 0.97); c = mix(c, near, (smoothstep(0.9, 0.3, abs(r - R * 0.90)) + smoothstep(0.7, 0.2, abs(r - R - 1.4))) * 0.55);
		float fold = 0.5 + 0.5 * sin(p.x * 0.33 + sin(p.y * 0.05) * 1.2 + TIME * 0.25); c *= 0.86 + 0.20 * fold; }
	for (int k = 0; k < 2; k++) {
		float i = float(k); vec2 q = vec2(p.x + eye.x * (0.10 + 0.10 * i) + i * 57.0, p.y + (place0 > 0.5 ? 33.0 : 42.0) - i * 7.0 + eye.y * 0.05 * i); float h = place0 > 0.5 ? town(q.x, i) : stage(q.x, i); if (q.y > h + 1.0 || place2 > 0.5 && i < 0.5) { continue; }
		vec3 l = mix(far, near, 0.10 + 0.42 * i) * (0.90 + 0.22 * st.r); l = mix(l, mix(low_, far, 0.3), 0.70 * smoothstep(h * 0.95, 0.0, q.y)); l = mix(l, disc, 0.42 * exp(-r * 0.05) * show);
		if (place0 > 0.5) { vec2 w = q / vec2(1.3, 1.9); vec2 id = floor(w); vec2 f = fract(w); float on = step(0.80, h1(id.x * 1.3 + id.y * 17.0 + i)) * step(0.3, f.x) * step(f.x, 0.72) * step(0.3, f.y) * step(f.y, 0.74) * step(q.y, min(h - 1.5, 19.0)); l = mix(l, lamp, on * 0.5); }
		c = mix(c, l, smoothstep(0.15, -0.15, q.y - h + br * 0.7)); }
	ALBEDO = c * (1.0 + ridge * 0.10); }
}
