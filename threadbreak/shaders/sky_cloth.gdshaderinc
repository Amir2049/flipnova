// what sky_cloth.gdshader and doll.gdshader share
#include "res://shaders/paint.gdshaderinc"
uniform float lit = 0.35; uniform float swing = 0.0; uniform float rate = 1.7; uniform float clock = 0.0; uniform float tail = 0.0; uniform vec3 tint : source_color = vec3(1.0); uniform float hot = 0.0; uniform float thorny = 0.0; uniform float veil = 1.0; uniform float lamp_ = 0.0;
const vec3 NIGHT[7] = vec3[](vec3(0.016, 0.022, 0.185), vec3(0.030, 0.075, 0.46), vec3(0.090, 0.028, 0.38), vec3(0.24, 0.030, 0.36), vec3(0.008, 0.20, 0.36), vec3(0.47, 0.035, 0.27), vec3(0.030, 0.045, 0.30));
varying vec3 wp; varying vec3 wn; varying vec3 lp; varying float hand; varying float soft;
#ifdef RIFT
uniform vec4 cutu = vec4(0.0); uniform vec4 scar[6]; uniform float scars = 0.0; uniform float half_ = 0.0; uniform float mist = 0.0; uniform float mend = 0.0; uniform float border = 0.0; uniform float tube = 0.0; uniform float ink = 0.0; varying vec4 cut_;
#endif
#ifdef DOLL
varying float hot_;
void turn(inout vec3 v, inout vec3 n, vec2 at, float a) { mat2 r = mat2(vec2(cos(a), sin(a)), vec2(-sin(a), cos(a))); v.xy = r * (v.xy - at) + at; n.xy = r * n.xy; }
#define HOT hot_
#else
#define HOT hot
#endif
float h1(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 45758.5); }
void vertex() {
#ifdef DOLL
	// one of his crew: x where his step is, y his arm (0 hangs, 2.7 over his head) or how far the thorns are out, z how wide he steps (below 0: his string is cut), w hot (above 1: white, he was hit)
	vec4 q = INSTANCE_CUSTOM; float l = floor((1.0 - UV2.y) * 10.0 + 0.5); float s = sin(q.x); float wide = abs(q.z); float arm = thorny > 0.5 ? 0.0 : q.y; hot_ = q.w;
	if (l == 1.0) { turn(VERTEX, NORMAL, vec2(0.0, 0.35), -arm + s * wide * 0.5); } else if (l == 2.0) { turn(VERTEX, NORMAL, vec2(0.0, 0.35), -arm * 0.35 - s * wide * 0.8); }
	else if (l == 3.0) { turn(VERTEX, NORMAL, vec2(0.0, -0.22), s * wide); } else if (l == 4.0) { turn(VERTEX, NORMAL, vec2(0.0, -0.22), -s * wide); }
	else if (l == 5.0) { turn(VERTEX, NORMAL, vec2(0.0, 0.5), 0.10 * s * wide); } else if (l == 6.0) { VERTEX = mix(vec3(0.0, 0.25, 0.0), VERTEX, mix(0.30, 1.0, q.y)); } else if (l == 7.0 && q.z < 0.0) { VERTEX = vec3(0.0); }
	VERTEX.y += abs(s) * wide * 0.07; lp = VERTEX; wp = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; wn = (MODEL_MATRIX * vec4(NORMAL, 0.0)).xyz;
#else
	float s = 1.0 - UV2.y; float t = clock * rate; VERTEX.y += swing * s * sin(t - s * 0.9); VERTEX.x -= swing * s * 0.25 * cos(t - s * 0.9);
	if (tail > 0.0 && VERTEX.x < 2.0) { float b = pow((2.0 - VERTEX.x) / 16.0, 1.7); VERTEX.y += tail * b * sin(t - b * 1.1) * 2.3; }
	lp = VERTEX; wp = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; wn = (MODEL_MATRIX * vec4(NORMAL, 0.0)).xyz;
#ifdef RIFT
	cut_ = INSTANCE_CUSTOM + cutu;
#endif
#endif
}
// a star sewn with four long stitches and four short ones
float sewn(vec2 q, float r) { q = abs(q) / r; float a = 1.0 - (pow(q.x, 0.55) + pow(q.y, 0.55)); vec2 d = abs(vec2(q.x + q.y, q.x - q.y)) * 0.98; float b = 0.62 - (pow(d.x, 0.55) + pow(d.y, 0.55)); return max(a, b); }
void fragment() {
#ifdef RIFT
#ifndef WHOLE
	float off_ = dot(lp.xy, cut_.xy) - cut_.z; if (off_ < 0.0) { discard; }
	if (half_ != 0.0) { vec3 e_ = CAMERA_POSITION_WORLD; float xs = e_.x + (wp.x - e_.x) * e_.z / max(1.0, e_.z - wp.z); if ((xs - border) * half_ < 0.0) { discard; } }
#endif
#endif
	vec3 n = normalize(wn); if (!FRONT_FACING) { n = -n; NORMAL = -NORMAL; }
	float k = UV2.x; vec2 uv = UV; vec3 st = texture(strokes, uv * 0.115).rgb; vec3 g = texture(grain, uv * 0.06).rgb; hand = st.r; vec3 c = COLOR.rgb * tint; float open = COLOR.a; vec3 glow = vec3(0.0); float gold = 0.0; soft = 1.0;
	float px = fwidth(uv.x) + fwidth(uv.y); float near = smoothstep(0.55, 0.10, px);
	if (k > 0.8 && k < 1.6) {
		float belly = clamp((k - 1.0) / 0.4, 0.0, 1.0); vec2 b = uv / vec2(4.1, 3.0); float row = floor(b.y); b.x += h1(vec2(row, 3.0)) * 0.9; b.x *= 0.8 + 0.5 * h1(vec2(row, 9.0)); vec2 id = vec2(floor(b.x), row); vec2 f = fract(b); float v = h1(id); vec3 p = NIGHT[int(v * 6.99)];
		vec2 e = min(f, 1.0 - f) * vec2(4.1, 3.0); float seam = min(e.x, e.y); float along = e.x < e.y ? uv.y : uv.x;
		vec2 q = (f - 0.5) * vec2(4.1, 3.0); float m = h1(id + 7.0); vec3 print_ = p * 1.9 + 0.02;      // some patches are printed: dots, stripes, checks
		if (m < 0.22) { vec2 z = fract(uv * 1.7) - 0.5; p = mix(p, print_, smoothstep(0.24, 0.18, length(z)) * near); } else if (m < 0.38) { p = mix(p, print_, step(0.5, fract((uv.x + uv.y) * 0.9)) * 0.75); } else if (m < 0.48) { p = mix(p, print_, abs(step(0.5, fract(uv.x * 0.8)) - step(0.5, fract(uv.y * 0.8))) * 0.6); }
		p *= 0.86 + 0.34 * smoothstep(0.0, 1.0, min(seam, 1.0));      // stuffed: every patch is a little cushion
		if (m > 0.62) { float s = sewn(q + vec2(0.0, 0.1), 1.25); float tw = 0.65 + 0.35 * sin(clock * 2.2 + v * 40.0); glow += vec3(1.0, 0.70, 0.22) * smoothstep(0.0, 0.10, s) * (0.35 + 1.1 * lit) * tw; glow += vec3(0.55, 0.30, 0.75) * exp(-length(q) * 1.6) * 0.25 * lit; }
		float line = smoothstep(0.10, 0.04, seam); p *= 1.0 - 0.6 * line; gold = step(seam, 0.24) * step(fract(along * 1.55), 0.24) * near;
		vec3 pale = mix(vec3(1.0, 0.80, 0.70), vec3(1.0, 0.42, 0.50), step(0.5, fract(uv.y * 0.42))); pale *= 0.80 + 0.35 * abs(sin(uv.y * 0.42 * 6.283)); c = mix(p, pale, smoothstep(0.35, 0.65, belly + (st.r - 0.5) * 0.25)); glow *= 1.0 - belly; gold *= 1.0 - belly;
		float run = fract(uv.x / 46.0 - clock * 0.22); glow += p * 2.4 * lit * smoothstep(0.86, 0.98, run) * smoothstep(1.0, 0.98, run) * (1.0 - belly);      // a wave of light goes along it, tail to head
		open = mix(0.42, 1.0, open); }
	else if (k > 1.8 && k < 2.4) { glow = c * (1.15 + HOT); c = vec3(0.0); }
	else if (k > 3.0) { soft = 0.6; }
	else { vec2 w = uv * 2.6; float weave = (sin(w.x * 6.283) * sin(w.y * 6.283)) * smoothstep(0.35, 0.1, px); c *= 1.0 + 0.05 * weave; }
	c = mix(c, vec3(1.0, 0.62, 0.16), gold); float amt = mix(0.45, 1.0, near); c *= 1.0 + (st.r - 0.5) * 0.34 * amt; c *= mix(vec3(1.0), mix(vec3(0.84, 0.92, 1.14), vec3(1.14, 0.99, 0.88), smoothstep(0.25, 0.75, g.r)), 0.8);
	if (k < 0.8) { c = mix(c, c * vec3(0.66, 0.60, 0.90), smoothstep(0.55, 0.95, n.y)); }      // the floor is snow in the evening, not paper in the sun
	NORMAL = normalize(NORMAL + (vec3(st.b, st.r, 0.5) - 0.5) * vec3(0.40, 0.34, 0.0) * amt);
	float nv = clamp(dot(NORMAL, VIEW), 0.0, 1.0); vec3 sky = mix(bounce, shade, smoothstep(-0.6, 0.5, n.y)) * mix(0.45, 1.05, open); vec3 dark = c * sky * 1.25;
	float side = smoothstep(-0.35, 0.8, n.y * 0.7 + n.x * 0.45); dark += low * mix(0.12, 1.0, veil) * pow(1.0 - nv, 2.2) * (0.16 + 0.50 * side) * open * (0.35 + c);      // the evening behind it lies on every edge
	if (k > 3.0) { vec3 R = reflect(-normalize(CAMERA_POSITION_WORLD - wp), n); dark += c * mix(night, sunny, smoothstep(-0.2, 0.8, R.y)) * 0.7 + sunny * smoothstep(0.90, 0.95, dot(R, normalize(vec3(0.46, 0.50, 0.74)))) * 0.5; }
	float d = clamp((-6.0 - wp.z) / 80.0, 0.0, 0.8) * veil;
#ifdef RIFT
	d = max(d, mist * smoothstep(-8.0, -34.0, wp.z)); if (tube > 0.0) { d = pow(clamp((-wp.z - 6.0) / tube, 0.0, 1.0), 0.75); glow *= 1.0 - 0.6 * d; } glow *= 1.0 - 0.55 * d;
#endif
	 EMISSION = mix(dark, haze, d) + glow + c * HOT * 0.6; ALBEDO = c * max(vec3(0.95) - shade * 0.7, vec3(0.0)) * (1.0 - d) * mix(0.55, 1.0, open); ROUGHNESS = 1.0; METALLIC = 0.0;
#ifdef DOLL
	EMISSION = mix(EMISSION, vec3(1.0, 0.95, 0.85), clamp(hot_ - 1.0, 0.0, 1.0));
#endif
	if (lamp_ > 0.0) { float l = dot(n, normalize(vec3(-0.55, 0.45, 0.70))) + (st.r - 0.5) * 0.35; vec3 a = mix(vec3(0.90, 0.50, 0.52), vec3(1.0, 0.82, 0.42), smoothstep(-0.25, 0.05, l)); a = mix(a, vec3(1.0, 0.95, 0.74), smoothstep(0.30, 0.55, l)); EMISSION = a * mix(1.0, 0.25, step(dot(COLOR.rgb, vec3(0.333)), 0.12)) * (0.94 + 0.12 * st.g); ALBEDO = vec3(0.0); }
#ifdef RIFT
	{ float w_ = clamp((c.r - c.g) * 4.0, 0.0, 1.0); EMISSION.g *= 1.0 - 0.35 * w_; EMISSION.b = max(EMISSION.b, EMISSION.r * 0.95 * w_); }      // red under a green light is brown: here it is plum
#ifndef WHOLE
	if (cut_.w > 0.0) { float far_ = 1.0 - d * 0.7; vec3 heat = mix(vec3(1.0, 0.16, 0.20), vec3(0.12, 0.75, 0.95), mend); if (!FRONT_FACING) { EMISSION = mix(vec3(0.05, 0.02, 0.12), heat, clamp(cut_.w, 0.0, 1.0) * far_ * (0.10 + 0.90 * exp(-off_ * 0.42))); ALBEDO = vec3(0.0); } EMISSION += heat * exp(-off_ * 1.1) * cut_.w * 0.9 * far_ + vec3(1.0, 0.85, 0.80) * smoothstep(0.35, 0.0, off_) * cut_.w * far_; }
#endif
	if (ink > 0.5) { float bk = floor(clock * 6.0) * 0.13; vec3 s3 = texture(strokes, uv * 0.05 + bk).rgb; vec3 pp = vec3(0.985, 0.97, 0.94); vec3 bl = vec3(0.04, 0.035, 0.07); float lum = dot(COLOR.rgb, vec3(0.33)); float l_ = n.z * 0.7 + n.x * 0.5 + (s3.r - 0.5) * 0.9; vec3 q_ = mix(bl, pp, smoothstep(-0.05, 0.18, l_)); if (k > 1.8 && k < 2.4 || lum < 0.012) { q_ = bl; } if (k > 3.0) { q_ = mix(bl, vec3(0.75, 0.08, 0.14), 0.0); } EMISSION = mix(q_, pp, clamp(d * 1.15, 0.0, 1.0)); ALBEDO = vec3(0.0); }
	if (scars > 0.0) { for (int i = 0; i < 6; i++) { if (scar[i].w > 0.0) { float q = abs(dot(wp.xy, scar[i].xy) - scar[i].z); EMISSION += (vec3(1.0, 0.9, 0.86) * smoothstep(0.07, 0.03, q) + vec3(1.0, 0.12, 0.18) * exp(-q * 3.5) * 0.8) * scar[i].w; } } }
#endif
}
void light() {
	float l = dot(NORMAL, LIGHT); float b = hand - 0.5;
	if (LIGHT_IS_DIRECTIONAL) { float on = smoothstep(0.30, 0.62, ATTENUATION + b * 0.34); DIFFUSE_LIGHT += LIGHT_COLOR / PI * (vec3(0.50, 0.24, 0.26) * smoothstep(-0.10, 0.18, l + b * 0.12) + vec3(0.44, 0.70, 0.72) * smoothstep(0.12, 0.46, l + b * 0.18) + 0.14 * max(l, 0.0)) * on; }
	else { DIFFUSE_LIGHT += LIGHT_COLOR * 0.30 * smoothstep(0.0, 0.5, l + b * 0.2) * ATTENUATION; } }
