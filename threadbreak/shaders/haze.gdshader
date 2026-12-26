shader_type spatial;
// HEAT HAZE (distortion): the picture behind hot air trembles. Drawn before everything else that can be seen through, so that nothing of the game is hidden.
render_mode unshaded, blend_mix, depth_draw_never, shadows_disabled, cull_disabled, fog_disabled;
uniform sampler2D screen : hint_screen_texture, filter_linear, repeat_disable; uniform sampler2D grain : repeat_enable, filter_linear_mipmap; uniform float power = 1.0; uniform vec2 tile = vec2(0.5, 0.35);
void fragment() {
	vec2 n = vec2(texture(grain, UV * tile + vec2(0.0, TIME * 0.16)).r, texture(grain, UV * tile * 1.4 + vec2(0.4, TIME * 0.23)).r) - 0.5; float edge = smoothstep(0.0, 0.18, UV.x) * smoothstep(1.0, 0.82, UV.x) * smoothstep(0.0, 0.35, UV.y) * smoothstep(1.0, 0.92, UV.y);
	ALBEDO = textureLod(screen, SCREEN_UV + n * vec2(0.016, 0.009) * power * edge, 0.0).rgb; ALPHA = smoothstep(0.0, 0.15, edge * power);
}
