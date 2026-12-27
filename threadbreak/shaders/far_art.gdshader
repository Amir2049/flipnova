shader_type spatial;
// What lies behind everything in the drawn looks: a sky, and four sheets that move at their own pace. Worked out, no picture is loaded. place: 0 the town, 1 backstage (waves and clouds of a theatre), 2 the hall
render_mode unshaded, fog_disabled, shadows_disabled, cull_disabled;
uniform int look = 1; uniform vec2 eye = vec2(0.0); uniform float back = 30.0; uniform float place0 = 1.0; uniform float place1 = 0.0; uniform float place2 = 0.0;
uniform vec3 high : source_color; uniform vec3 mid : source_color; uniform vec3 low : source_color; uniform vec3 near : source_color; uniform vec3 far : source_color; uniform vec3 disc : source_color; uniform vec3 lamp : source_color;
uniform sampler2D grain : repeat_enable, filter_linear_mipmap;
varying vec2 p;
void vertex() { p = VERTEX.xy; }
float h1(float n) { return fract(sin(n * 127.1 + 3.7) * 43758.5); }
float town(float x, float i) {      // houses, gables, domes, chimneys
	float w = 11.0 - i * 0.8; float k = floor(x / w); float u = fract(x / w) - 0.5; float a = h1(k + i * 31.0); float h = 6.0 + 15.0 * a * a; float r = h1(k * 1.7 + i * 7.0);
	if (r < 0.30) { h += max(0.0, 3.6 * (1.0 - abs(u) * 2.0)); } else if (r < 0.48) { h += 4.2 * sqrt(max(0.0, 1.0 - 4.0 * u * u)); }
	float c = h1(k * 3.1 + i); float v = abs(u - (c - 0.5) * 0.6) * w; if (c > 0.42) { h = max(h, v < 0.95 ? h + 7.0 + 9.0 * r : 0.0); if (v < 1.35) { h = max(h, 0.0) + (v >= 0.95 ? 0.0 : 0.0); } } return h; }
float waves(float x, float i) { float s = 0.10 + 0.02 * i; return 7.0 + 4.5 * abs(sin(x * s + i * 2.1)) + 2.4 * sin(x * 0.043 + i); }
float hall(float x, float i) { if (i > 1.5) { return 6.0 + 1.2 * i + 1.4 * step(0.5, fract(x / 5.2)); } float w = 58.0 - i * 9.0; float u = abs(fract(x / w) - 0.5) * 2.0; return u > 0.87 ? 90.0 : 10.0 + 3.0 * i; }      // few wide pillars, so that he stands before something quiet
float drape(float x, float i) { return 73.0 - 5.0 * i + 9.0 * pow(abs(sin(x * 0.055 + i * 1.3)), 0.6) - 4.0; }      // cloth that hangs from above
float top(float x, float i) { return place0 > 0.5 ? town(x, i) : place1 > 0.5 ? waves(x, i) : hall(x, i); }
void fragment() {
	float y = p.y; float v = clamp(y / 90.0 + 0.5, 0.0, 1.0); vec3 c = v < 0.5 ? mix(low, mid, smoothstep(0.22, 0.5, v)) : mix(mid, high, smoothstep(0.5, 0.85, v));
	vec3 g = texture(grain, p * 0.013 + eye * 0.0004).rgb;
	if (look == 1 || look == 3) { float b = floor(v * 7.0) / 7.0; c = b < 0.5 ? mix(low, mid, smoothstep(0.2, 0.5, b)) : mix(mid, high, smoothstep(0.5, 0.85, b)); }
	if (look == 4) { c = mix(c, disc, 0.30 * smoothstep(0.50, 0.66, g.r + 0.2 * (g.g - 0.5)) * smoothstep(0.3, 0.55, v)); }
	vec2 s = vec2(place2 > 0.5 ? 0.0 : 22.0, 14.0); float r = length(p - s); float R = place2 > 0.5 ? 30.0 : 17.0;
	if (look == 1) { c = mix(c, c * 0.84, smoothstep(R + 3.4, R - 0.5, length(p - s - vec2(1.4, -1.8)))); c = mix(c, disc, smoothstep(R + 0.12, R - 0.12, r)); }
	else if (look == 3) { float a = atan(p.y - s.y, p.x - s.x); c = mix(c, disc, 0.45 * step(0.5, fract(a * 14.0 / 6.2832)) * step(R, r)); c = mix(c, disc, smoothstep(R + 0.1, R - 0.1, r)); }
	else { c = mix(c, disc, smoothstep(R + (look == 2 ? 0.8 : 5.0), R - (look == 2 ? 0.8 : 4.0), r)); c += disc * 0.35 * exp(-max(0.0, r - R) * 0.05); }
	for (int k = 0; k < 4; k++) {
		float i = float(k); float par = 0.10 + 0.13 * i; vec2 q = vec2(p.x + eye.x * par + i * 57.0, p.y + 40.0 - i * 6.5 + eye.y * 0.05 * i); float t = i / 3.0; vec3 l = mix(far, near, t); float h = top(q.x, i);
		if (look == 4) { h += (texture(grain, q * 0.05).g - 0.5) * 1.6; l *= 0.90 + 0.24 * texture(grain, q * 0.02).r; l = mix(l, low, 0.55 * smoothstep(h * 0.9, 0.0, q.y)); }
		if (look == 1) { float hs = top(q.x - 0.9, i); c *= 1.0 - 0.26 * smoothstep(1.8, -0.4, q.y - hs - 0.2); }
		float m = smoothstep(0.14, -0.14, q.y - h); if (place0 < 0.5 && i > 0.5 && i < 2.5) { float dr = drape(q.x, i) + (place1 > 0.5 ? 6.0 : 0.0); if (look == 1) { c *= 1.0 - 0.22 * smoothstep(-1.8, 0.3, q.y - dr) * step(q.y, dr); } m = max(m, smoothstep(-0.14, 0.14, q.y - dr)); l *= 1.0 - 0.10 * step(0.5, fract(q.x * 0.21)) * step(dr, q.y); } vec3 o = l;
		if (place0 > 0.5 && i > 0.5) { vec2 w = q / vec2(1.7, 2.5); vec2 id = floor(w); vec2 f = fract(w); float on = step(0.66, h1(id.x * 1.3 + id.y * 17.0 + i)) * step(0.28, f.x) * step(f.x, 0.72) * step(0.25, f.y) * step(f.y, 0.78) * step(q.y, h - 2.0) * step(q.y, 24.0); o = mix(o, lamp, on * (0.45 + 0.4 * t)); }
		if (look == 1) { o = mix(o, vec3(1.0), 0.45 * smoothstep(0.42, 0.30, h - q.y) * step(q.y, h + 0.3)); o *= 0.96 + 0.07 * texture(grain, q * 0.35).b; }
		if (look == 3) { o = mix(o, near * 0.18, step(abs(h - q.y - 0.1), 0.26)); }
		c = mix(c, o, m); }
	if (look == 1) { c *= 0.96 + 0.07 * texture(grain, p * 0.3).b; }
	if (look == 2) { float e = length(p / vec2(95.0, 52.0)); c *= 1.0 - 0.45 * smoothstep(0.45, 1.05, e); c *= 0.95 + 0.10 * texture(grain, vec2(p.x * 0.25, p.y * 0.02)).b * (0.6 + 0.4 * texture(grain, vec2(p.x * 0.02, p.y * 0.25)).b); }
	ALBEDO = c;
}
