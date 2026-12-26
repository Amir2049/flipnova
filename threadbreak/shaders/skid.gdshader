shader_type spatial;
// SKID MARK: rubber and soot that slipping wheels leave on the floor. INSTANCE_CUSTOM.r = when it was made; it wears off by itself.
render_mode unshaded, blend_mix, depth_draw_never, shadows_disabled, cull_disabled;
uniform float now = 0.0; uniform float life = 16.0; uniform sampler2D grain : repeat_enable, filter_linear_mipmap;
varying float age; varying vec2 wp;
void vertex() { age = (now - INSTANCE_CUSTOM.r) / life; wp = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xz; }
void fragment() {
	float n = texture(grain, wp * vec2(0.11, 0.9)).g; float tread = 0.92 + 0.08 * smoothstep(0.2, 0.8, abs(fract(wp.x * 3.4 + abs(UV.y - 0.5) * 1.6) - 0.5) * 2.0);
	float a = smoothstep(0.0, 0.22, UV.y) * smoothstep(1.0, 0.78, UV.y) * (0.45 + 0.55 * smoothstep(0.25, 0.60, n)) * tread;
	ALBEDO = vec3(0.012, 0.012, 0.014); ALPHA = COLOR.a * a * smoothstep(1.0, 0.55, age);
}
