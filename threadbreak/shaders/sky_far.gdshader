shader_type spatial;
// THE STOLEN SKY, the back wall: a night that somebody painted and sewed. From above: indigo with stars, curtains of light, a river of stars, three rows of clouds cut from cloth with a golden hem, a bright evening low down where he flies.
// wake_a, wake_b, wave: how awake it is. Every constellation he gives back sends a ring of colour over the whole of it. theft: the king's threads pull the stars out, one after the other
render_mode unshaded, fog_disabled, shadows_disabled, cull_disabled;
#include "res://shaders/paint.gdshaderinc"
uniform vec2 eye = vec2(0.0); uniform float look = 0.0; uniform float clock = 0.0; uniform float wake_a = 0.5; uniform float wake_b = 0.5; uniform float wave = 999.0; uniform vec2 wave_at = vec2(0.0); uniform float theft = 0.0; uniform float free_ = 0.0; uniform float horizon = -16.0; uniform vec2 moon = vec2(46.0, 20.0); uniform float aurora = 1.0; uniform float cheap = 0.0; uniform float chase = 0.0; uniform float edge = -90.0; uniform float flash = 0.0;
uniform vec3 high : source_color; uniform vec3 mid : source_color; uniform vec3 low_ : source_color; uniform vec3 near : source_color; uniform vec3 far : source_color; uniform vec3 disc : source_color; uniform vec3 lamp : source_color;
varying vec2 p;
void vertex() { p = VERTEX.xy; }
float h2(vec2 q) { return fract(sin(dot(q, vec2(127.1, 311.7))) * 43758.5); }
float glint(vec2 q, float r) { q = abs(q) / r; return max(0.0, 1.0 - (pow(q.x, 0.5) + pow(q.y, 0.5))); }
// the upper edge of a bank of clouds: round heads side by side, big ones and small ones
float bank(float x, float i) { float a = abs(sin(x * 0.045 + i * 2.1)); float b = abs(sin(x * 0.103 + i * 5.3 + 0.6)); float c = abs(sin(x * 0.231 + i * 1.7)); return 7.0 * a + 4.0 * b + 1.8 * c; }
void fragment() {
	float y = p.y - horizon; vec2 far_ = p + eye * vec2(0.03, 0.02); vec2 turn = vec2(p.x * 0.985 + p.y * 0.17, p.y * 0.985 - p.x * 0.17); vec3 st = texture(strokes, turn * vec2(0.0135, 0.0190)).rgb; float br = st.r - 0.5; float ridge = st.g - 0.5;
	vec3 g = texture(grain, far_ * vec2(0.0026, 0.0052) + vec2(clock * 0.0012, 0.1)).rgb;
	float v = clamp(y / 66.0, 0.0, 1.0) + br * 0.10 + (g.r - 0.5) * 0.14; vec3 c = v < 0.30 ? mix(low_, mid, smoothstep(0.02, 0.30, v)) : v < 0.56 ? mix(mid, far, smoothstep(0.30, 0.56, v)) : mix(far, high, smoothstep(0.56, 0.94, v));
	float up = smoothstep(9.0, 34.0, y); vec2 to = p - moon; float r = length(to);
	// a river of stars across it
	float riv = exp(-pow((p.y - 14.0 - p.x * 0.30 + (g.g - 0.5) * 26.0) / 11.0, 2.0)); float dust = smoothstep(0.38, 0.75, g.r * 0.5 + g.b * 0.5 + br * 0.2); c += mix(vec3(0.42, 0.16, 0.60), vec3(0.16, 0.42, 0.72), g.b) * riv * dust * 0.62 * up;
	// curtains of light
	if (aurora > 0.0) { for (int k = 0; k < 2; k++) { float i = float(k); if (cheap > 0.5 && k > 0) { break; }
		float x = p.x * 0.013 + i * 1.7 + eye.x * 0.0006; float t = clock * 0.05; float foot = 13.0 + 9.0 * i + 7.0 * sin(x * 2.3 + t * 2.0 + i) + 4.0 * sin(x * 5.1 - t * 3.0); float h = p.y - horizon - foot + br * 4.0; float ray = 0.45 + 0.75 * texture(grain, vec2(p.x * 0.011 + t * 0.10 + i * 0.4 + sin(x * 3.0) * 0.05, 0.3 + i * 0.2 + t * 0.05)).g * (0.6 + 0.8 * st.r);
		float a = smoothstep(-1.2, 1.6, h) * exp(-max(h, 0.0) * 0.058) * ray; vec3 col = mix(vec3(0.10, 1.05, 0.72), vec3(0.62, 0.16, 1.05), smoothstep(0.0, 24.0, h)); col = mix(col, vec3(1.1, 0.25, 0.62), i * 0.45 * smoothstep(6.0, 30.0, h)); c += col * a * a * 0.95 * aurora * (0.35 + 0.65 * smoothstep(0.0, 0.7, max(wake_a, wake_b))); } }
	// stars
	float calm = 0.0; for (int k = 0; k < 2; k++) { float s = k == 0 ? 7.5 : 2.6; if (cheap > 0.5 && k > 0) { break; } vec2 q = (p + eye * vec2(0.012, 0.010)) / s; vec2 id = floor(q); float a = h2(id + float(k) * 17.0); if (a < (k == 0 ? 0.62 : 0.70)) { continue; } vec2 at = vec2(h2(id + 3.1), h2(id + 5.7)) * 0.6 + 0.2; vec2 d = (fract(q) - at) * s; float tw = 0.60 + 0.40 * sin(clock * (1.0 + 2.5 * h2(id + 9.0)) + a * 90.0);
		float gone = smoothstep(a - 0.62, a - 0.55, theft * 0.45); d.y -= gone * (1.0 - step(1.0, theft)) * 0.0; float size = k == 0 ? 1.5 + 2.2 * h2(id + 1.0) : 0.8; vec3 col = mix(vec3(1.0, 0.86, 0.55), vec3(0.75, 0.90, 1.0), h2(id + 2.0)); calm = glint(d, size) * 1.9 + exp(-length(d) * (k == 0 ? 1.6 : 4.5)) * 0.8; c += col * calm * tw * up * (1.0 - gone) * mix(0.55, 1.3, max(wake_a, wake_b));
		if (k == 0 && theft > 0.0 && theft < 1.0) { float on = smoothstep(a - 0.70, a - 0.62, theft * 0.45) * (1.0 - smoothstep(a - 0.60, a - 0.52, theft * 0.45)); c += vec3(1.0, 0.75, 0.35) * smoothstep(0.30, 0.05, abs(d.x)) * on * 1.3; } }
	// the light round the moon
	float an = atan(to.y, to.x); float rays = smoothstep(0.35, 0.95, 0.5 + 0.5 * sin(an * 13.0 + 0.22 * sin(clock * 0.13) + br * 0.6)); c = mix(c, disc, clamp(0.62 * exp(-r * 0.060) + 0.16 * rays * exp(-r * 0.026), 0.0, 0.85));
	// three banks of clouds, cut from cloth: a lit head, a hem of gold, the next one in front of it in shade
	for (int k = 0; k < 3; k++) { float i = float(k); float x = p.x + eye.x * (0.05 + 0.055 * i) + clock * (0.25 + 0.15 * i) + i * 71.0; float e = bank(x, i) + (9.0 - 7.5 * i) + horizon + eye.y * 0.02 * i + br * 1.7; float h = e - p.y; if (h < -0.8) { continue; }
		vec3 top = mix(mix(disc, low_, 0.35 + 0.2 * i), vec3(1.0), 0.10); vec3 deep = mix(mix(mid, far, 0.20 + 0.28 * i), near, 0.18 * i); float u = h / (9.0 - i) + br * 0.30 + (g.b - 0.5) * 0.35; vec3 l = mix(top, deep, smoothstep(0.0, 0.95, u)); l = mix(l, low_, smoothstep(6.0, 17.0, h) * 0.55); l += disc * 0.28 * exp(-r * 0.045) * exp(-h * 0.3);
		float hem = smoothstep(0.42, 0.20, abs(h - 1.0)) * step(0.35, fract((x + h) * 0.42)); l = mix(l, lamp, hem * 0.75); c = mix(c, l, smoothstep(-0.35, 0.35, h)); }
	c = mix(c, mix(low_, disc, 0.35), 0.60 * exp(-abs(y) * 0.16));
	// awake or not: where the ring has not been yet the night is only ink
	float w = length(p - wave_at) + br * 9.0; float in_ = smoothstep(wave + 2.0, wave - 9.0, w); float wake = mix(wake_a, wake_b, in_); float lum = dot(c, vec3(0.25, 0.60, 0.15)); vec3 ink = mix(vec3(0.020, 0.025, 0.16), vec3(0.34, 0.38, 1.0), clamp(lum * 0.80, 0.0, 1.0)); c = mix(ink, c, wake); float ring = smoothstep(9.0, 0.0, abs(w - wave)) * step(wave, 260.0); c += mix(disc, lamp, 0.6) * ring * 0.38 * (0.7 + 0.6 * st.g);
	// what hunts him stands over the whole left of the sky: black cloth that boils, torn to threads at its edge, with fire in it
	if (chase > 0.0) { vec2 u = vec2(p.x * 0.0058 - clock * 0.016, p.y * 0.0072 + eye.x * 0.0004); vec3 a = texture(grain, u).rgb; vec2 w1 = u + (a.rr - 0.5) * vec2(0.30, -0.22); float a2 = texture(grain, w1 + vec2(-clock * 0.012, 0.31)).r; float a3 = texture(grain, w1 * 2.3 + vec2(-clock * 0.030, 0.0)).r; float n = a2 * 0.65 + a3 * 0.35; float e = edge + (p.y - 4.0) * 0.55 + (n - 0.5) * 70.0 + br * 4.0 + 3.0 * sin(p.y * 0.21 + clock * 1.3) - p.x;
		float k = smoothstep(-0.8, 1.6, e); float th = smoothstep(0.60, 0.72, texture(grain, vec2(p.x * 0.0030 - clock * 0.04, p.y * 0.034 - p.x * 0.010)).r) * smoothstep(-34.0, 0.0, e) * 0.85; float fold = 0.5 + 0.5 * sin(n * 34.0 + clock * 0.6); vec3 s = mix(vec3(0.022, 0.010, 0.075), vec3(0.150, 0.045, 0.360), smoothstep(0.35, 0.62, n)); s = mix(s, vec3(0.36, 0.09, 0.62), smoothstep(0.70, 0.98, fold) * smoothstep(0.40, 0.60, n) * (0.55 + st.r * 0.5));
		s += vec3(0.95, 0.20, 0.70) * smoothstep(4.2, 0.0, abs(e - 1.8)) * (0.45 + 0.6 * st.r); float vein = smoothstep(0.012, 0.0, abs(texture(grain, w1 * 1.3 + vec2(0.0, floor(clock * 7.0) * 0.37)).r - 0.5)); s += vec3(1.0, 0.65, 1.7) * vein * 2.6 * flash * smoothstep(2.0, 14.0, e) + vec3(0.42, 0.22, 0.75) * flash * smoothstep(0.38, 0.62, n); c = mix(c, s, clamp(max(k, th), 0.0, 1.0) * chase); }
	// the king behind it all: a shadow with a crown leans over the sky and winds the stars up on threads
	if (theft > 0.0 && theft < 1.0) { float in_k = smoothstep(0.0, 0.22, theft) * smoothstep(1.0, 0.86, theft); vec2 q = p - vec2(-26.0 + 1.5 * sin(clock * 0.7), horizon + 50.0 - 24.0 * in_k); float head = length(q * vec2(0.86, 1.0) - vec2(0.0, 1.0)) - 12.0; float shoulder = length((q - vec2(0.0, 26.0)) * vec2(0.50, 1.0)) - 24.0; float cx = abs(fract(q.x / 7.2 + 0.5) - 0.5) * 7.2; float crown = max(max(-(q.y + 9.0), 0.0) * 0.0 + abs(q.x) - 12.6, max(-q.y - 6.0 - 13.0 * 0.0, q.y - 17.0 - 7.5 * (1.0 - cx / 3.6)) ); crown = max(crown, 8.0 - q.y); float d = min(head, crown) + br * 1.4; float k = smoothstep(0.4, -0.4, d) * in_k; vec3 dark = mix(vec3(0.030, 0.018, 0.110), vec3(0.10, 0.045, 0.27), st.g); dark += lamp * smoothstep(0.9, 0.2, abs(d + 0.9)) * step(0.35, fract((q.x + q.y) * 0.30)) * 0.9;
		vec2 ey = vec2(abs(q.x) - 4.8, q.y + 0.5); float slit = length(ey * vec2(0.42, 1.0 + 0.6 * step(0.0, ey.y))) - 1.15; dark += vec3(1.0, 0.72, 0.25) * (smoothstep(0.2, -0.2, slit) * 1.6 + 0.45 * exp(-max(slit, 0.0) * 1.3)); float grin = abs(q.y + 6.2 - q.x * q.x * 0.045) - 0.30; dark = mix(dark, vec3(1.0, 0.72, 0.25), smoothstep(0.2, -0.1, max(grin, abs(q.x) - 6.4)) * step(0.22, fract(q.x * 0.62))); c = mix(c, dark, k); }
	c = mix(c, c * vec3(1.18, 1.10, 1.02) + disc * 0.06, free_); ALBEDO = c * (1.0 + ridge * 0.11);
}
