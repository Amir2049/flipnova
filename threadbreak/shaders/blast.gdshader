shader_type spatial;
// BURN HIS FLEET, everything that bursts: painted, one quad each. INSTANCE_CUSTOM: x how old (0 to 1), y its number, z what: 0 fire, 1 smoke, 2 the flash, 3 the ring, 4 a glint; w heat, or which colour
// Dark for a moment, white for a moment, then bubbles hottest in the middle that burn from the middle out, and grey violet smoke that stays twice as long and never glows
render_mode unshaded, fog_disabled, shadows_disabled, cull_disabled, depth_draw_never;
uniform float calm = 0.0; uniform float real_ = 0.0;      // calm: FLASHES OFF
#include "res://shaders/paint.gdshaderinc"
varying flat vec4 q;
float h1(float n) { return fract(sin(n * 91.7) * 45758.5); }
void vertex() { q = INSTANCE_CUSTOM; float s = length(MODEL_MATRIX[0].xyz); vec2 v = VERTEX.xy; float a = q.z < 1.5 ? h1(q.y) * 6.283 : q.z < 2.5 ? h1(q.y) * 1.5 : 0.0; v = mat2(vec2(cos(a), sin(a)), vec2(-sin(a), cos(a))) * v;
	vec4 c = VIEW_MATRIX * vec4(MODEL_MATRIX[3].xyz, 1.0); c.xy += v * s; POSITION = PROJECTION_MATRIX * c; }
void fragment() {
	vec2 p = (UV - 0.5) * 2.0; float age = q.x; float a = 0.0; vec3 c = vec3(0.0); vec3 st = texture(strokes, p * 0.24 + h1(q.y) * 7.0).rgb; float n = st.r;
	if (q.z < 1.5) {      // bubbles
		float grow = 1.0 - pow(1.0 - min(age * 1.15 + 0.10, 1.0), 4.0); float v = -1.0; float lit_ = 0.0; float heat = 0.0;
		for (int i = 0; i < 7; i++) { float k = float(i); float an = 2.4 * k + h1(q.y + k) * 1.3; float far_ = i == 0 ? 0.0 : (0.26 + 0.24 * h1(q.y * 1.7 + k)) * grow; float r = (i == 0 ? 0.46 : 0.20 + 0.17 * h1(q.y * 2.3 + k)) * (0.30 + 0.70 * grow); vec2 d = p - vec2(cos(an), sin(an)) * far_; float w = 1.0 - length(d) / r; if (w > v) { lit_ = dot(d / r, vec2(-0.5, 0.75)); } v = max(v, w); heat = max(heat, w * (1.15 - far_ * 0.9)); }
		v += (n - 0.5) * 0.30; heat += (st.g - 0.5) * 0.35;
		if (q.z < 0.5) {
			float t = heat * 1.25 + 0.42 + q.w * 0.25 - age * 1.55; c = mix(vec3(0.20, 0.05, 0.26), vec3(0.86, 0.07, 0.20), smoothstep(-0.25, 0.00, t)); c = mix(c, vec3(1.75, 0.42, 0.07), smoothstep(0.12, 0.26, t)); c = mix(c, vec3(2.1, 1.10, 0.24), smoothstep(0.42, 0.56, t)); c = mix(c, vec3(2.3, 2.0, 1.35), smoothstep(0.74, 0.88, t));
			float hole = smoothstep(0.30, 1.0, age) * 1.25; a = smoothstep(0.0, 0.07, v) * smoothstep(hole - 0.10, hole + 0.04, (1.0 - clamp(v, 0.0, 1.0)) * 0.55 + n * 0.75 + 0.06); }
		else { float l = smoothstep(-0.55, 0.75, lit_ + (n - 0.5) * 0.7); c = mix(night * 1.1 + vec3(0.05, 0.02, 0.08), mix(shade, haze, 0.55) * 0.62, l); c += vec3(0.95, 0.28, 0.10) * exp(-age * 9.0) * (1.0 - l) * 0.9 * step(q.w, 0.5); if (q.w > 0.5) { c = mix(c, mix(shade, haze, 0.35), 0.45); } if (real_ > 0.5) { c = mix(vec3(0.42, 0.48, 0.58), vec3(0.93, 0.95, 1.0), clamp(l * 0.8 + v * 0.35, 0.0, 1.0)); } float hole = smoothstep(0.35, 1.0, age) * 1.3; a = smoothstep(0.0, 0.10, v) * smoothstep(hole - 0.22, hole + 0.08, v * 0.45 + n * 0.8) * 0.90; if (real_ > 0.5) { a = smoothstep(0.0, 0.55, v + (n - 0.5) * 0.35) * (1.0 - age) * (1.0 - age) * 0.62; } } }
	else if (q.z < 2.5) {      // one dark moment, one white one: a star with ragged rays
		float an = atan(p.y, p.x); float ray = 0.42 + 0.30 * pow(abs(sin(an * 3.0 + q.y)), 3.0) + 0.28 * pow(abs(sin(an * 5.0 + q.y * 3.0)), 6.0) + (n - 0.5) * 0.12; float r = length(p) / ray; bool dark = age < 0.34 && real_ < 0.5; c = dark ? vec3(0.030, 0.022, 0.060) : mix(vec3(2.4, 2.2, 1.7), vec3(2.2, 1.2, 0.35), smoothstep(0.35, 0.95, r)); a = smoothstep(1.0, 0.90, r) * (1.0 - calm * 0.8) * (dark ? 0.85 : 1.0); }
	else if (q.z < 3.5) {      // the ring: torn, red orange
		float r = 0.30 + 0.66 * (1.0 - pow(1.0 - age, 3.0)); float w = 0.042 * (1.0 - age) + 0.006; float d = abs(length(p) - r); c = mix(vec3(1.5, 0.42, 0.16), vec3(0.9, 0.12, 0.28), age); a = smoothstep(w, w * 0.4, d) * smoothstep(0.30 + age * 0.6, 0.42 + age * 0.6, n + 0.10 * sin(atan(p.y, p.x) * 5.0 + q.y)) * (1.0 - age * 0.5); }
	else { vec2 k = abs(p); float s = 1.0 - (pow(k.x, 0.5) + pow(k.y, 0.5)); float g = exp(-length(p) * 4.0) * 0.6; a = clamp(smoothstep(0.0, 0.08, s) + g, 0.0, 1.0) * sin(clamp(age, 0.0, 1.0) * 3.14159); c = q.w < 0.5 ? vec3(2.0, 1.3, 0.4) : q.w < 1.5 ? vec3(2.0, 0.20, 0.30) : vec3(0.4, 1.9, 2.1);
		if (real_ > 0.5) { float f = sin(clamp(age, 0.0, 1.0) * 3.14159); float line = exp(-abs(p.y) * 60.0) * pow(max(0.0, 1.0 - abs(p.x)), 2.0); float core = exp(-dot(p, p) * 90.0); a = clamp(line * 0.9 + core * 1.4 + exp(-length(p) * 7.0) * 0.22, 0.0, 1.0) * f; c = mix(c, vec3(2.4), clamp(core * 1.5 + line * 0.5, 0.0, 1.0)); } }
	if (a < 0.01) { discard; }
	ALBEDO = c; ALPHA = a; }
