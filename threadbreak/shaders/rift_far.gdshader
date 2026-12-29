shader_type spatial;
// THE DUEL, the back wall. A cold night with one huge moon behind the city (drop: one falls past it); or two worlds side by side: his, where blades hang and nothing is whole, and yours, a loom without an end. Lines he cut stand open in it for a while, and what is on one side of them has moved. All of it drawn, no picture.
render_mode unshaded, fog_disabled, shadows_disabled, cull_disabled;
#include "res://shaders/paint.gdshaderinc"
uniform vec2 eye = vec2(0.0); uniform float ez = 27.0; uniform float look = 0.0; uniform float clock = 0.0; uniform float worlds = 0.0; uniform float border = -999.0; uniform float drop = 0.0; uniform float rush = 0.0; uniform float moon_cut = 0.0; uniform float sewn = 0.0; uniform vec2 moon = vec2(26.0, 9.0); uniform float moon_r = 21.0; uniform float flash = 0.0; uniform float free_ = 0.0; uniform float cheap = 0.0; uniform vec4 sc[6]; uniform float pulse = 0.0; uniform float place0 = 0.0; uniform float place1 = 0.0; uniform float place2 = 0.0;
uniform vec3 high : source_color; uniform vec3 mid : source_color; uniform vec3 low_ : source_color; uniform vec3 near : source_color; uniform vec3 far : source_color; uniform vec3 disc : source_color; uniform vec3 lamp : source_color;
varying vec2 p;
void vertex() { p = VERTEX.xy; }
float h2(vec2 q) { return fract(sin(dot(q, vec2(127.1, 311.7))) * 43758.5); }
float puffs(float x, float i) { return 6.0 * abs(sin(x * 0.043 + i * 2.1)) + 3.4 * abs(sin(x * 0.101 + i * 5.3)) + 1.6 * abs(sin(x * 0.237 + i * 1.7)); }
vec3 moon_(vec2 q, vec3 c, vec3 st) {
	vec2 n = normalize(vec2(-0.52, 0.85)); vec2 t = vec2(n.y, -n.x); vec2 m = q - moon; float g = moon_cut * 2.6 * (1.0 - sewn); float s = sign(dot(m, n)); vec2 a = m - (n * 0.45 + t * 1.0) * s * g; float d = length(a) - moon_r; float in_ = smoothstep(0.35, -0.35, d + (st.r - 0.5) * 0.8) * step(0.0, dot(a, n) * s + 0.001 + step(moon_cut, 0.0) * 99.0);
	float cr = 0.0; for (int i = 0; i < 6; i++) { vec2 k = vec2(sin(float(i) * 2.4 + 0.7), cos(float(i) * 1.9)) * (5.0 + 2.2 * float(i)); cr += smoothstep(1.0, 0.75, length(a - k) / (1.6 + 1.2 * fract(float(i) * 0.618))) * 0.10; }
	vec3 mc = disc * (0.92 - cr + (st.g - 0.5) * 0.12) * (0.80 + 0.20 * smoothstep(-moon_r, moon_r, a.y + a.x * 0.4)); float ha = exp(-max(d, 0.0) * 0.055); c += disc * ha * 0.20 + low_ * exp(-max(d, 0.0) * 0.16) * 0.18; c = mix(c, mc, in_);
	float e = abs(dot(m, n)); if (moon_cut > 0.0) { float u = dot(m, t); float on = smoothstep(moon_r + 4.0, moon_r - 2.0, abs(u)); c += vec3(1.0, 0.20, 0.26) * smoothstep(1.3, 0.0, e) * on * moon_cut * (1.0 - sewn) * 0.9; float z = abs(fract(u * 0.22) - 0.5) * 4.0; c = mix(c, vec3(0.35, 0.95, 1.0), smoothstep(0.35, 0.12, abs(z - e * 0.5)) * step(e, 2.4) * step(abs(u), moon_r * sewn) * step(0.001, sewn)); }
	return c; }
vec3 city(vec2 q, vec3 st, vec3 st2) {
	float hor = -20.0 - eye.y * 0.35; float y = q.y - hor + (st.r - 0.5) * 3.0; vec3 c = mix(low_, mid, smoothstep(2.0, 24.0, y)); c = mix(c, high, smoothstep(18.0, 62.0, y)); c *= 0.94 + 0.12 * st2.r;
	vec2 sq = q * 0.42; vec2 id = floor(sq); float s = h2(id); vec2 f = fract(sq) - 0.5 - (vec2(h2(id + 3.0), h2(id + 9.0)) - 0.5) * 0.6; c += disc * smoothstep(0.10, 0.0, length(f)) * step(0.80, s) * smoothstep(20.0, 40.0, y) * (0.5 + 0.5 * sin(clock * 1.5 + s * 40.0)) * 0.8;
	c = moon_(q, c, st);
	for (int i = 0; i < 3; i++) { float k = float(i); float x = q.x + eye.x * (0.16 + 0.10 * k) + clock * (0.5 + 0.35 * k); float e = 20.0 - 7.5 * k + puffs(x, k) * (1.0 - 0.12 * k) - y - 6.0 + (st.r - 0.5) * 2.0; vec3 b = mix(mix(mid, high, 0.45), low_, 0.18 + 0.20 * k); b = mix(b, b * 0.72, smoothstep(0.0, 12.0, e)); b += disc * 0.24 * smoothstep(1.7, 0.2, abs(e - 0.6)) * (1.0 - 0.2 * k); c = mix(c, b, smoothstep(-0.25, 0.45, e) * (0.80 - 0.12 * k)); }
	for (int i = 0; i < 3; i++) {      // rows of far houses, each nearer and darker
		float k = float(i); float w = 4.6 + 1.7 * k; float x = q.x + eye.x * (0.30 + 0.13 * k) + 31.0 * k; float id2 = floor(x / w); float fx = fract(x / w); float r = h2(vec2(id2, k)); float top = 17.0 - 5.0 * k + r * r * 17.0 + step(0.82, r) * 9.0 * smoothstep(0.34, 0.30, abs(fx - 0.5)); top -= step(0.5, fract(r * 7.0)) * 2.2 * step(0.36, abs(fx - 0.5)); float in_ = smoothstep(0.12, -0.12, y - top);
		vec3 b = mix(far, near, k * 0.45); b = mix(b, low_, smoothstep(12.0, 0.0, y) * 0.35); vec2 wv = vec2(fx * w, y) / vec2(0.95, 1.5); vec2 wi = floor(wv); vec2 wf = abs(fract(wv) - 0.5); float on = step(0.74, h2(wi + id2 * 7.0 + k * 31.0)) * step(wf.x, 0.27) * step(wf.y, 0.32) * step(0.10, fx) * step(fx, 0.90) * step(y, top - 1.0); b = mix(b, lamp * 0.85, on * (0.55 + 0.20 * k)); c = mix(c, b, in_); }
	return c; }
// one falls: houses rush up on both sides, below the lights come
vec3 fall(vec2 q, vec3 st, vec3 c0) {
	vec3 c = mix(low_ * 1.05, mix(mid, high, 0.35), smoothstep(-40.0, 26.0, q.y + (st.r - 0.5) * 8.0)); c = moon_(q, c, st);
	for (int i = 0; i < 3; i++) { float k = float(i); float x = q.x + eye.x * (0.2 + 0.1 * k); float w = 13.0 + 5.0 * k; float id = floor(x / w); float fx = fract(x / w); float r = h2(vec2(id, k + 5.0)); float mid_ = smoothstep(18.0 + 9.0 * k, 34.0 + 9.0 * k, abs(q.x - 6.0)); float in_ = step(r, 0.30 + 0.62 * mid_) * smoothstep(0.02, 0.05, min(fx, 1.0 - fx)); float y = q.y - rush * (0.55 + 0.35 * k); vec3 b = mix(far, near, 0.2 + k * 0.4); vec2 wv = vec2(fx * w, y) / vec2(1.6, 2.8); vec2 wf = abs(fract(wv) - 0.5); float on = step(0.66, h2(floor(wv) + id * 3.0 + k * 17.0)) * step(wf.x, 0.30) * step(wf.y, 0.34); b = mix(b, lamp * 0.8, on * 0.6); b = mix(b, low_, 0.30 * smoothstep(10.0, -40.0, q.y)); c = mix(c, b, in_ * (0.70 + 0.12 * k)); }
	float sx = floor(q.x * 1.3); float s = h2(vec2(sx, 2.0)); float v = fract(q.y * 0.010 - rush * 0.016 * (1.0 + s) + s * 9.0); c += disc * step(0.86, s) * smoothstep(0.0, 0.06, v) * smoothstep(0.20, 0.06, v) * smoothstep(0.5, 0.2, abs(fract(q.x * 1.3) - 0.5)) * 0.22; return c; }
vec3 his(vec2 q, vec3 st) {
	float hor = -22.0 - eye.y * 0.4; float y = q.y - hor; vec3 c = mix(vec3(0.34, 0.012, 0.050), vec3(0.030, 0.002, 0.018), smoothstep(-2.0, 34.0, y + (st.r - 0.5) * 9.0)); float sun = length(q - vec2(moon.x, 4.0)); c += vec3(0.42, 0.02, 0.05) * exp(-abs(sun - 17.0) * 0.55) + vec3(0.16, 0.0, 0.02) * exp(-sun * 0.05);
	for (int i = 0; i < 3; i++) { float k = float(i); float w = 11.0 + 6.0 * k; float x = q.x + eye.x * (0.25 + 0.2 * k) + 13.0 * k; float id = floor(x / w); float r = h2(vec2(id, k + 40.0)); float fx = (fract(x / w) - 0.5) * w - sin(clock * 0.5 + r * 20.0) * 0.5; float tip = hor + 14.0 - 3.0 * k + r * 26.0; float u = (q.y - tip) / 26.0; float hw = 0.30 * w * pow(clamp(u, 0.0, 1.0), 0.55) * 0.55; float in_ = step(0.0, u) * smoothstep(hw + 0.1, hw - 0.1, abs(fx)); vec3 b = mix(vec3(0.050, 0.010, 0.050), vec3(0.012, 0.004, 0.022), k * 0.5); b += vec3(0.34, 0.06, 0.12) * smoothstep(0.0, 1.0, fx / max(hw, 0.01)) * 0.5; c = mix(c, b, in_); c += vec3(0.95, 0.35, 0.40) * smoothstep(0.30, 0.0, abs(fx + hw)) * step(0.0, u) * (0.42 - 0.12 * k) * smoothstep(1.0, 0.2, u); }
	return c * (0.9 + 0.2 * st.g); }
vec3 mine_(vec2 q, vec3 st) {
	float hor = -22.0 - eye.y * 0.4; float y = q.y - hor; vec3 c = mix(vec3(0.030, 0.30, 0.46), vec3(0.012, 0.030, 0.17), smoothstep(-2.0, 40.0, y + (st.r - 0.5) * 10.0)); float ex = eye.x * 0.45; float x = (q.x + ex) / (1.0 + max(y, 0.0) * 0.012);
	float w = 1.55; float id = floor(x / w); float fx = abs(fract(x / w) - 0.5) * w; float wave_ = 0.5 + 0.5 * sin(y * 0.22 - clock * 1.6 + id * 0.55) ; c += vec3(0.10, 0.62, 0.74) * smoothstep(0.17, 0.05, fx) * (0.20 + 0.62 * pow(wave_, 3.0)) * (0.45 + 0.55 * smoothstep(48.0, 6.0, y));
	for (int i = 0; i < 4; i++) { float k = float(i); float l = hor + 7.0 + 9.5 * k + 2.2 * sin(q.x * 0.050 + ex * 0.05 + clock * (0.5 + 0.1 * k) + k * 2.0); float d = abs(q.y - l); float over = step(0.5, fract((id + k) * 0.5)); c += vec3(0.16, 0.80, 0.90) * smoothstep(0.50, 0.12, d) * (0.30 + 0.45 * over); c += vec3(1.0, 0.72, 0.28) * smoothstep(0.9, 0.2, length(vec2(fx, d))) * step(0.86, h2(vec2(id, k))) * (0.6 + 0.4 * sin(clock * 2.0 + id)); }
	return c * (0.92 + 0.16 * st.g); }
void fragment() {
	vec3 st = texture(strokes, p * 0.012 + eye * 0.002).rgb; vec3 st2 = texture(strokes, p * 0.031 + 0.4).rgb; vec2 q = p; float slit = 0.0; float hot = 0.0;
	for (int i = 0; i < 6; i++) { if (sc[i].w > 0.0) { float d = dot(p, sc[i].xy) - sc[i].z; float w = sc[i].w; q += vec2(sc[i].y, -sc[i].x) * sign(d) * 1.5 * w; float g = 0.75 * w * (0.7 + 0.5 * st.r); slit = max(slit, smoothstep(g, g * 0.55, abs(d))); hot = max(hot, exp(-abs(d) * 0.35) * w); } }
	vec3 c;
	if (worlds > 0.5) { float bx = (border - eye.x) * (ez + 100.0) / max(1.0, ez); float e = p.x - bx + sin(p.y * 0.35 + clock * 3.0) * 0.7 + (st2.r - 0.5) * 3.0; c = e > 0.0 ? his(q, st) : mine_(q, st); if (border > -900.0) { c += vec3(1.0, 0.95, 0.95) * smoothstep(0.9, 0.0, abs(e)) + (e > 0.0 ? vec3(1.0, 0.16, 0.22) : vec3(0.25, 0.9, 1.0)) * exp(-abs(e) * 0.22) * (0.55 + 0.35 * pulse); } }
	else { c = drop > 0.5 ? fall(q, st, st2) : city(q, st, st2); }
	c += vec3(0.75, 0.05, 0.10) * hot * 0.55; c = mix(c, vec3(1.0, 0.72, 0.70), slit * 0.92); c = mix(c, vec3(0.85, 0.88, 1.0), flash * 0.35);
	ALBEDO = c; }
