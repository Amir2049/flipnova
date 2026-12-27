shader_type spatial;
// CINEMATIC PAINTED ACTION: the stroke a blow leaves, a dry brush along the way of the blade. UV.x runs along it, UV.y from inside to the edge.
render_mode unshaded, blend_mix, depth_draw_never, shadows_disabled, cull_disabled, fog_disabled;
uniform vec3 tint : source_color = vec3(1.0); uniform vec3 ink : source_color = vec3(0.08); uniform float head = 1.0; uniform float tail = 0.0; uniform float fade = 1.0; uniform float seed = 0.0; uniform sampler2D grain : repeat_enable, filter_linear_mipmap;
void fragment() {
	float x = UV.x; float y = UV.y; float in_ = smoothstep(tail, tail + 0.30, x) * step(x, head); float hair = texture(grain, vec2(x * 0.22 + seed, y * 2.6 + seed)).b; float dry = smoothstep(0.46, 0.60, hair + 0.42 * y * x - 0.05 - 0.22 * (1.0 - fade));
	float body = smoothstep(0.0, 0.45, y) * smoothstep(1.0, 0.93, y) * dry; vec3 c = mix(ink, tint, smoothstep(0.30, 0.55, y)); c = mix(c, vec3(1.0, 0.98, 0.92), smoothstep(0.80, 0.90, y) * x); ALBEDO = c; ALPHA = body * in_ * fade * 0.72;
}
