shader_type spatial;
// The beast's mane in the last part of the fight: fire that stands on his spine and is pulled back when he runs. UV2.x = along the spine (0 brow, 1 back), UV.y = height
render_mode unshaded, blend_mix, depth_draw_never, shadows_disabled, cull_disabled, fog_disabled;
uniform sampler2D grain : repeat_enable, filter_linear_mipmap; uniform float up = 1.0; uniform float lean = 0.0; uniform float mad = 0.0;
void vertex() { VERTEX.x -= lean * UV.y * UV.y * 1.6; VERTEX.y -= lean * UV.y * 0.35; }
void fragment() {
	float x = UV2.x, y = UV.y; float n = texture(grain, vec2(UV.x * 0.55 + y * 0.10, y * 0.34 - TIME * 0.85)).g * 0.62 + texture(grain, vec2(UV.x * 0.95, y * 0.55 - TIME * 1.35)).b * 0.48;
	float shape = smoothstep(0.0, 0.14, x) * smoothstep(1.0, 0.55, x); float t = n * 1.25 + 0.16 - y * 1.25 - (1.0 - shape) * 0.8 - (1.0 - up) * 0.9;
	vec3 c = mix(vec3(0.42, 0.05, 0.01), vec3(1.0, 0.24, 0.03), smoothstep(0.08, 0.18, t)); c = mix(c, vec3(1.25, 0.55, 0.10), smoothstep(0.28, 0.42, t)); c = mix(c, vec3(1.6, 1.15, 0.55), smoothstep(0.55, 0.72, t)); c = mix(c, c * vec3(1.0, 0.45, 0.35), mad * 0.6);
	ALBEDO = c; ALPHA = smoothstep(0.03, 0.12, t) * smoothstep(0.0, 0.05, y + 0.02);
}
