shader_type spatial;
// PAINT+: what a blow does to the air, two marks of a dry brush. kind 0 = a ring that runs out, 1 = short strokes away from the place (a thread takes hold)
render_mode unshaded, cull_disabled, depth_draw_never, shadows_disabled, fog_disabled;
uniform vec3 tint : source_color = vec3(1.0); uniform vec3 ink : source_color = vec3(0.1); uniform float u = 0.0; uniform float kind = 0.0; uniform float seed = 0.0; uniform sampler2D grain : repeat_enable, filter_linear_mipmap;
void fragment() {
	vec2 q = (UV - 0.5) * 2.0; float r = length(q); float a = atan(q.y, q.x) / 6.28318; float hair = texture(grain, vec2(a * 2.0 + seed, r * 1.9 + seed)).b; float o = 1.0 - pow(1.0 - u, 3.0); float m; vec3 c = tint;
	if (kind < 0.5) { float w = mix(0.26, 0.05, o); float e = (0.96 * o + 0.03 - r) / w; m = smoothstep(0.0, 0.12, e) * smoothstep(1.0, 0.35, e) * smoothstep(0.36, 0.56, hair + 0.22 * (1.0 - u)); c = mix(tint, vec3(1.0, 0.98, 0.92), smoothstep(0.45, 0.15, e)); c = mix(c, ink, smoothstep(0.72, 0.95, e) * 0.6); }
	else { float k = a * 11.0 + seed * 3.0; float id = floor(k); float h = fract(sin(id * 91.7 + seed) * 437.0); float f = abs(fract(k) - 0.5); float in_ = 0.22 + 0.55 * o; float out_ = in_ + (0.16 + 0.22 * h) * (1.0 - 0.5 * u); m = step(in_, r) * step(r, out_) * smoothstep(0.34, 0.16, f * (0.6 + r)) * step(0.18, h); }
	ALBEDO = c; ALPHA = m * pow(1.0 - u, 0.7) * 0.9;
}
