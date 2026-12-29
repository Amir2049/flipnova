shader_type spatial;
// A line of his in the depth. Not added to the light like in the side view: here it must stand on white paper too. A white core, red round it, a dark edge. kind 0: told (dashed), 1: it is there, 2: a whole field (a fallen tower), 3: his thread
render_mode unshaded, blend_mix, cull_disabled, fog_disabled, shadows_disabled, depth_draw_never, depth_test_disabled;
uniform float clock = 0.0; uniform int kind = 0;
void fragment() {
	float d = abs(UV.y - 0.5) * 2.0; vec3 c = COLOR.rgb; float a;
	if (kind == 0) { float on = step(0.30, fract(UV.x * 0.55 - clock * 1.6)); a = smoothstep(1.0, 0.80, d) * mix(0.30, 1.0, on); c = mix(c, vec3(1.0, 0.93, 0.92), smoothstep(0.42, 0.26, d) * on); c = mix(c, vec3(0.16, 0.0, 0.06), smoothstep(0.66, 0.80, d)); }
	else if (kind == 1) { a = smoothstep(1.0, 0.72, d); c = mix(c, vec3(1.0, 0.96, 0.94), smoothstep(0.62, 0.40, d)); }
	else if (kind == 2) { float s = step(0.5, fract((UV.x + UV.y * 5.4) * 0.28 - clock * 0.9)); a = mix(0.05, 0.20, s) + 0.85 * smoothstep(0.91, 0.94, d); }
	else { a = smoothstep(1.0, 0.8, d); c = mix(c, vec3(0.94, 1.0, 1.0), smoothstep(0.45, 0.25, d)); }
	ALBEDO = c; ALPHA = clamp(a * COLOR.a, 0.0, 1.0); }
