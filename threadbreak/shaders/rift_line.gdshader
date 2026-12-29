shader_type spatial;
// a line through everything. kind 0: CUT HERE, the dashed line of a pattern, a pair of ticks runs along it. 1: it is cut, white and then gone. 2: his thread, whole
render_mode unshaded, blend_add, cull_disabled, fog_disabled, shadows_disabled, depth_draw_never, depth_test_disabled;
uniform float clock = 0.0; uniform int kind = 0;
void fragment() {
	float d = abs(UV.y - 0.5) * 2.0; float a = 0.0; vec3 c = COLOR.rgb;
	if (kind == 0) { float w = 0.34; a = smoothstep(w, w - 0.16, d) * step(0.32, fract(UV.x * 0.85 - clock * 1.6)) + 0.26 * pow(max(0.0, 1.0 - d), 2.0); }
	else if (kind == 1) { a = pow(max(0.0, 1.0 - d), 1.6) * 0.9; c = mix(c, vec3(1.0, 0.94, 0.92), smoothstep(0.50, 0.12, d)); a += smoothstep(0.30, 0.10, d) * 1.4; }
	else { a = smoothstep(0.42, 0.18, d) * (0.72 + 0.28 * step(0.4, fract(UV.x * 1.6 + UV.y * 0.8))) + 0.35 * pow(max(0.0, 1.0 - d), 2.0); }
	ALBEDO = c * a * COLOR.a; ALPHA = 1.0; }
