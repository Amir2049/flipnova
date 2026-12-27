shader_type spatial;
// Lies over the solid world and under thread, blade and signs: reads how far things are and draws what a hand would. Paper: the shadow of what lies in front, a cut edge. Comic: an ink line. Painted: a soft dark edge.
render_mode unshaded, blend_mix, depth_test_disabled, depth_draw_never, fog_disabled, shadows_disabled, cull_disabled;
uniform int look = 1; uniform vec3 ink : source_color = vec3(0.05); uniform float wide = 1.6; uniform sampler2D depth_ : hint_depth_texture, filter_nearest, repeat_disable; uniform sampler2D grain : repeat_enable, filter_linear_mipmap;
float far_(vec2 uv, mat4 ip) { vec4 v = ip * vec4(vec3(uv, texture(depth_, uv).r) * 2.0 - 1.0, 1.0); return -v.z / v.w; }
void vertex() { POSITION = vec4(VERTEX.xy * 2.0, 0.5, 1.0); }
void fragment() {
	vec2 px = wide * VIEWPORT_SIZE.y / 720.0 / VIEWPORT_SIZE; float d = far_(SCREEN_UV, INV_PROJECTION_MATRIX); float a = 0.0; vec3 c = ink;
	float n = far_(SCREEN_UV + vec2(0.0, px.y), INV_PROJECTION_MATRIX), s = far_(SCREEN_UV - vec2(0.0, px.y), INV_PROJECTION_MATRIX), e = far_(SCREEN_UV + vec2(px.x, 0.0), INV_PROJECTION_MATRIX), w = far_(SCREEN_UV - vec2(px.x, 0.0), INV_PROJECTION_MATRIX);
	float out_ = max(max(d - n, d - s), max(d - e, d - w)); float bend = max(abs(n + s - 2.0 * d), abs(e + w - 2.0 * d));
	float line = smoothstep(0.28, 0.45, min(out_, bend)); float close = 1.0 - smoothstep(48.0, 66.0, min(min(n, s), min(e, w)));
	if (look == 1) { for (int i = 1; i <= 6; i++) { float k = float(i); vec2 o = vec2(-0.75, -1.0) * k * 2.3 * VIEWPORT_SIZE.y / 720.0 / VIEWPORT_SIZE; float q = far_(SCREEN_UV + o, INV_PROJECTION_MATRIX); a += step(0.7, d - q) * step(q, 70.0) * (0.085 - 0.006 * k); }
		float in_ = max(max(n - d, s - d), max(e - d, w - d)); float cut = smoothstep(0.7, 1.0, in_) * step(d, 60.0); c = mix(c, vec3(1.0, 0.97, 0.90), cut); a = max(a, cut * 0.62); }
	if (look == 3) { a = line * mix(0.35, 1.0, close); }
	if (look == 4) { a = line * 0.42 * close * (0.5 + 0.9 * texture(grain, SCREEN_UV * 5.0).g); }
	ALBEDO = c; ALPHA = clamp(a, 0.0, 1.0);
}
