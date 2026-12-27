shader_type spatial;
// CINEMATIC PAINTED ACTION, what lies behind: a painted evening sky, a low sun with a few broad shafts, four sheets of town / clouds / hall in mist. The shapes are those of far_art.gdshader. place: 0 the town, 1 backstage, 2 the hall
render_mode unshaded, fog_disabled, shadows_disabled, cull_disabled;
uniform vec2 eye = vec2(0.0); uniform float place0 = 1.0; uniform float place1 = 0.0; uniform float place2 = 0.0;
uniform vec3 high : source_color; uniform vec3 mid : source_color; uniform vec3 low : source_color; uniform vec3 near : source_color; uniform vec3 far : source_color; uniform vec3 disc : source_color; uniform vec3 lamp : source_color;
uniform sampler2D grain : repeat_enable, filter_linear_mipmap;
varying vec2 p;
void vertex() { p = VERTEX.xy; }
float h1(float n) { return fract(sin(n * 127.1 + 3.7) * 43758.5); }
float town(float x, float i) {
	float w = 11.0 - i * 0.8; float k = floor(x / w); float u = fract(x / w) - 0.5; float a = h1(k + i * 31.0); float h = 6.0 + 15.0 * a * a; float r = h1(k * 1.7 + i * 7.0);
	if (r < 0.30) { h += max(0.0, 3.6 * (1.0 - abs(u) * 2.0)); } else if (r < 0.48) { h += 4.2 * sqrt(max(0.0, 1.0 - 4.0 * u * u)); }
	float c = h1(k * 3.1 + i); if (c > 0.42 && abs(u - (c - 0.5) * 0.6) * w < 0.95) { h += 7.0 + 9.0 * r; } return h; }
float waves(float x, float i) { float s = 0.10 + 0.02 * i; return 7.0 + 4.5 * abs(sin(x * s + i * 2.1)) + 2.4 * sin(x * 0.043 + i); }
float hall(float x, float i) { if (i > 1.5) { return 6.0 + 1.2 * i + 1.4 * step(0.5, fract(x / 5.2)); } float w = 58.0 - i * 9.0; float u = abs(fract(x / w) - 0.5) * 2.0; return u > 0.87 ? 90.0 : 10.0 + 3.0 * i; }
float drape(float x, float i) { return 69.0 - 5.0 * i + 9.0 * pow(abs(sin(x * 0.055 + i * 1.3)), 0.6); }
void fragment() {
	float v = clamp(p.y / 90.0 + 0.5, 0.0, 1.0); vec3 g = textureLod(grain, p * vec2(0.0032, 0.0085) + eye * 0.0003, 2.0).rgb; vec3 g2 = texture(grain, p * vec2(0.006, 0.030) + 0.4).rgb; float w_ = v + (g.r - 0.5) * 0.16 + (g2.b - 0.5) * 0.035;      // broad washes, and the hairs of a wide brush laid across
	vec3 c = w_ < 0.5 ? mix(low, mid, smoothstep(0.24, 0.5, w_)) : mix(mid, high, smoothstep(0.5, 0.86, w_));
	vec2 s = vec2(place2 > 0.5 ? 0.0 : 22.0, place2 > 0.5 ? 16.0 : 10.0); float R = place2 > 0.5 ? 20.0 : 12.0; vec2 to = p - s; float r = length(to);
	float cl = smoothstep(0.50, 0.64, g.g + 0.18 * (g2.g - 0.5)) * smoothstep(0.34, 0.52, v); c = mix(c, mix(c * 0.80, mix(low, disc, 0.4), 0.95 * exp(-r * 0.022)), cl * 0.60);      // clouds: lit where the sun is, grey away from it
	float an = atan(to.y, to.x); float ray = smoothstep(0.35, 0.95, 0.5 + 0.5 * sin(an * 9.0 + 0.7)) * smoothstep(R, R + 14.0, r) * exp(-r * 0.026);
	float glow = exp(-max(0.0, r - R) * 0.060); c = mix(c, disc, clamp(0.55 * glow + 0.16 * ray, 0.0, 0.7)); c = mix(c, disc, 0.80 * smoothstep(R + 1.8, R - 1.8, r + (g2.g - 0.5) * 0.8));
	for (int k = 0; k < 4; k++) {
		float i = float(k); float par = 0.10 + 0.13 * i; vec2 q = vec2(p.x + eye.x * par + i * 57.0, p.y + 40.0 - i * 6.5 + eye.y * 0.05 * i); float t = i / 3.0;
		float h = place0 > 0.5 ? town(q.x, i) : place1 > 0.5 ? waves(q.x, i) : hall(q.x, i); if (q.y > h + 1.4 && (place0 > 0.5 || i < 0.5 || i > 2.5)) { continue; }
		vec2 br = texture(grain, q * 0.045).rg; h += (br.g - 0.5) * 0.9; vec3 l = mix(far, near, t) * (0.90 + 0.22 * br.r); l = mix(l, mix(low, far, 0.45), (0.62 - 0.22 * t) * smoothstep(h * 0.95, 0.0, q.y));      // mist stands at their feet
		l = mix(l, disc, 0.30 * exp(-r * 0.055) * (1.0 - 0.5 * t));      // the sun eats into what is near it
		float m = smoothstep(0.20, -0.20, q.y - h);
		if (place0 < 0.5 && i > 0.5 && i < 2.5) { float dr = drape(q.x, i) + (place1 > 0.5 ? 6.0 : 0.0); float o = smoothstep(-0.20, 0.20, q.y - dr); l *= 1.0 - 0.16 * o * (0.5 + 0.5 * sin(q.x * 0.9 + br.r)); m = max(m, o); }
		if (place0 > 0.5 && i > 0.5) { vec2 w = q / vec2(1.7, 2.5); vec2 id = floor(w); vec2 f = fract(w); float on = step(0.74, h1(id.x * 1.3 + id.y * 17.0 + i)) * step(0.30, f.x) * step(f.x, 0.70) * step(0.27, f.y) * step(f.y, 0.76) * step(q.y, min(h - 2.0, 24.0)); l = mix(l, lamp, on * (0.30 + 0.35 * t)); }
		c = mix(c, l, m); }
	ALBEDO = c;
}
