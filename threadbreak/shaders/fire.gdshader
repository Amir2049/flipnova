shader_type spatial;
// FIRE by gradient mapping: noise that climbs, cut into tongues, and its strength looked up in a row of colours: dark red edge, red, orange, a yellow heart. Hard edges: it is a danger by its shape, not by its shine.
render_mode unshaded, blend_mix, depth_draw_never, shadows_disabled, cull_disabled, fog_disabled;
uniform sampler2D grain : repeat_enable, filter_linear_mipmap; varying float sx;
void vertex() { sx = MODEL_MATRIX[3].x; }
void fragment() {
	float y = 1.0 - UV.y; float x = UV.x; float n = texture(grain, vec2(x * 0.30 + sx * 0.173, y * 0.26 - TIME * 0.62)).g * 0.65 + texture(grain, vec2(x * 0.5 - sx * 0.31, y * 0.42 - TIME * 1.05)).b * 0.45;
	float side = smoothstep(0.0, 0.30, x) * smoothstep(1.0, 0.70, x); float t = n * 1.35 + 0.22 - y * 1.30 - (1.0 - side) * 0.55;
	vec3 c = mix(vec3(0.30, 0.02, 0.02), vec3(0.95, 0.09, 0.05), smoothstep(0.10, 0.17, t)); c = mix(c, vec3(1.0, 0.36, 0.07), smoothstep(0.34, 0.42, t)); c = mix(c, vec3(1.15, 0.80, 0.30), smoothstep(0.60, 0.68, t));
	ALBEDO = c; ALPHA = smoothstep(0.04, 0.09, t);
}
