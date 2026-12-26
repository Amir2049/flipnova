shader_type spatial;
// Water that lies where something leaks: a broken edge, dark, and a faint picture of the warm light behind. Nothing is mirrored for real: a wet floor must never show a second danger.
render_mode unshaded, blend_mix, depth_draw_never, shadows_disabled;
uniform vec3 deep : source_color = vec3(0.13, 0.17, 0.20); uniform vec3 warm : source_color = vec3(1.0, 0.62, 0.32); uniform float power = 0.55; uniform float seed = 0.0; uniform sampler2D grain : repeat_enable, filter_linear_mipmap;
void fragment() {
	vec2 u = UV - 0.5; float n = texture(grain, UV * 0.42 + seed).r; float d = length(u * vec2(1.0, 1.15)) * 2.0 + (n - 0.5) * 0.9; float a = smoothstep(0.92, 0.80, d);
	vec2 w = UV * vec2(2.4, 0.5) + vec2(seed, TIME * 0.010); float r = texture(grain, w).r; float line = smoothstep(0.46, 0.66, r) * (1.0 - UV.y * 0.7); float rim = smoothstep(0.92, 0.84, d) * smoothstep(0.70, 0.84, d);
	ALBEDO = deep + warm * power * line + vec3(0.30, 0.42, 0.48) * (rim * 0.35 + 0.14 * r); ALPHA = a * 0.62;
}
