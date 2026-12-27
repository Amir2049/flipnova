shader_type spatial;
// PAINT+, the back wall of the world: a painted sky whose clouds move, a low sun with broad shafts, and two sheets of the farthest town in mist. What stands before it is real (view/plus.gd). place: 0 the town, 1 backstage, 2 the hall
render_mode unshaded, fog_disabled, shadows_disabled, cull_disabled;
uniform vec2 eye = vec2(0.0); uniform float place0 = 1.0; uniform float place1 = 0.0; uniform float place2 = 0.0;
uniform vec3 high : source_color; uniform vec3 mid : source_color; uniform vec3 low : source_color; uniform vec3 near : source_color; uniform vec3 far : source_color; uniform vec3 disc : source_color; uniform vec3 lamp : source_color;
uniform sampler2D grain : repeat_enable, filter_linear_mipmap;
varying vec2 p;
void vertex() { p = VERTEX.xy; }
float h1(float n) { return fract(sin(n * 127.1 + 3.7) * 43758.5); }
float town(float x, float i) {
	float w = 7.5 - i; float k = floor(x / w); float u = fract(x / w) - 0.5; float a = h1(k + i * 31.0); float h = 9.0 + 11.0 * a * a; float r = h1(k * 1.7 + i * 7.0);
	if (r < 0.35) { h += max(0.0, 3.4 * (1.0 - abs(u) * 2.0)); } else if (r < 0.52) { h += 3.4 * sqrt(max(0.0, 1.0 - 4.0 * u * u)) + 3.0 * step(abs(u), 0.03); }
	float c = h1(k * 3.1 + i); if (c > 0.45 && abs(u - (c - 0.5) * 0.6) * w < 0.55) { h += 5.0 + 8.0 * r; } return h; }
float stage(float x, float i) { float w = 40.0 - i * 6.0; float u = abs(fract(x / w) - 0.5) * 2.0; return u > 0.86 ? 90.0 : 8.0 + 3.0 * i + 2.5 * abs(sin(x * 0.12 + i)); }
void fragment() {
	float v = clamp(p.y / 90.0 + 0.5, 0.0, 1.0); vec2 far_ = p + eye * vec2(0.03, 0.02); float t = TIME * 0.010;
	vec3 g = texture(grain, far_ * vec2(0.0021, 0.0062) + vec2(t * 0.24, 0.1)).rgb; vec3 g2 = texture(grain, far_ * vec2(0.0072, 0.0200) + vec2(t * 0.6, 0.4)).rgb; vec3 b = texture(grain, vec2(p.x * 0.018 + p.y * 0.010, p.y * 0.055 - p.x * 0.012)).rgb;      // slow clouds, quicker rags of them, and the marks of a wide brush that stay on the canvas
	float w_ = v + (g.r - 0.5) * 0.10 + (b.b - 0.5) * 0.060; vec3 c = w_ < 0.52 ? mix(low, mid, smoothstep(0.24, 0.52, w_)) : mix(mid, high, smoothstep(0.52, 0.92, w_));
	vec2 s = vec2(place2 > 0.5 ? 4.0 : 24.0, place2 > 0.5 ? 14.0 : 9.0); float R = place2 > 0.5 ? 13.0 : 10.0; vec2 to = p - s; float r = length(to);
	float dens = g.g * 0.72 + g2.r * 0.28; float up = texture(grain, (far_ + vec2(3.5, 5.0)) * vec2(0.0021, 0.0062) + vec2(t * 0.24, 0.1)).g * 0.72 + g2.r * 0.28;      // the same cloud a step towards the sun: where it is thinner, this side is lit
	float cl = smoothstep(0.49, 0.60, dens + (b.g - 0.5) * 0.10) * smoothstep(0.30, 0.55, v) * (place0 > 0.5 ? 1.0 : 0.35); float lit = smoothstep(-0.05, 0.07, dens - up); c = mix(c, mix(mix(high, mid, 0.45), mix(disc, vec3(1.0), 0.35), 0.35 + 0.65 * lit), cl * 0.60);
	float an = atan(to.y, to.x); float ray = smoothstep(0.30, 0.95, 0.5 + 0.5 * sin(an * 11.0 + 0.7 + 0.25 * sin(TIME * 0.11))) * smoothstep(R, R + 12.0, r) * exp(-r * 0.028);
	c = mix(c, disc, clamp(0.52 * exp(-max(0.0, r - R) * 0.065) + 0.22 * ray, 0.0, 0.75)); c = mix(c, disc * 1.04, 0.85 * smoothstep(R + 1.2, R - 1.2, r + (b.g - 0.5) * 1.6));
	for (int k = 0; k < 2; k++) {
		float i = float(k); vec2 q = vec2(p.x + eye.x * (0.10 + 0.10 * i) + i * 57.0, p.y + (place0 > 0.5 ? 33.0 : 42.0) - i * 7.0 + eye.y * 0.05 * i); float h = place0 > 0.5 ? town(q.x, i) : stage(q.x, i); if (q.y > h + 1.0) { continue; }
		float br = texture(grain, q * 0.05).r; vec3 l = mix(far, near, 0.10 + 0.42 * i) * (0.93 + 0.14 * br); l = mix(l, mix(low, far, 0.3), 0.70 * smoothstep(h * 0.95, 0.0, q.y)); l = mix(l, disc, 0.42 * exp(-r * 0.05));
		if (place0 > 0.5) { vec2 w = q / vec2(1.3, 1.9); vec2 id = floor(w); vec2 f = fract(w); float on = step(0.80, h1(id.x * 1.3 + id.y * 17.0 + i)) * step(0.3, f.x) * step(f.x, 0.72) * step(0.3, f.y) * step(f.y, 0.74) * step(q.y, min(h - 1.5, 19.0)); l = mix(l, lamp, on * 0.5); }
		c = mix(c, l, smoothstep(0.15, -0.15, q.y - h + (br - 0.5) * 0.5)); }
	ALBEDO = c;
}
