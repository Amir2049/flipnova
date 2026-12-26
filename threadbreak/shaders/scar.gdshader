shader_type spatial;
// IMPACT DECAL: where something heavy struck: a dent, cracks that run out of it, and metal that glows and cools (black-body colours). The engine's own decals do not exist in this renderer, so this is a thin plate that lies on the surface.
render_mode unshaded, blend_mix, depth_draw_never, shadows_disabled, cull_disabled;
uniform float seed = 0.0; uniform float heat = 1.0; uniform float show = 1.0; uniform float grow = 1.0; uniform sampler2D grain : repeat_enable, filter_linear_mipmap;
float h1(float x) { return fract(sin(x * 127.1 + seed * 311.7) * 43758.5); }
void fragment() {
	vec2 u = (UV - 0.5) * 2.0; float r = length(u); float n = texture(grain, UV * 0.55 + seed).r; float m = texture(grain, UV * 1.3 + seed).g;
	float a = atan(u.y, u.x) / TAU + 0.5 + (m - 0.5) * 0.10 * smoothstep(0.1, 0.6, r); float crack = 0.0;
	for (int i = 0; i < 9; i++) { float k = float(i); float at = (k + h1(k) * 0.8) / 9.0; float d = abs(fract(a - at + 0.5) - 0.5) * TAU * r; float l = (0.45 + 0.55 * h1(k + 20.0)) * grow; crack = max(crack, smoothstep(0.030 * (1.0 - r / l) + 0.004, 0.0, d) * step(r, l)); }
	float web = smoothstep(0.022, 0.006, abs(r - 0.34 - (n - 0.5) * 0.35)) * step(0.45, m) * step(0.34, grow); crack = max(crack, web * 0.8);
	float dent = smoothstep(0.42 * grow, 0.05, r + (n - 0.5) * 0.25); float rim = smoothstep(0.05, 0.0, abs(r + (n - 0.5) * 0.25 - 0.30 * grow));
	float t = heat * (dent * 0.9 + crack * 0.8 * smoothstep(0.9, 0.1, r)); vec3 hot = vec3(1.6, 0.22, 0.03) * smoothstep(0.05, 0.6, t) + vec3(0.6, 0.55, 0.12) * smoothstep(0.55, 1.0, t);
	ALBEDO = vec3(0.010, 0.012, 0.015) + vec3(0.16, 0.18, 0.19) * rim * (1.0 - crack) + hot; ALPHA = clamp(max(max(crack, dent * 0.62), rim * 0.4), 0.0, 1.0) * show;
}
