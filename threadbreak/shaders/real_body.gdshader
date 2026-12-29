shader_type spatial;
render_mode cull_disabled;
// cloth, leather and metal on a body (12.0): the same photographs as the walls, laid on by UV; everything the older cloth took is still accepted
uniform sampler2DArray ground_a : source_color, filter_linear_mipmap_anisotropic, repeat_enable; uniform sampler2DArray ground_d : filter_linear_mipmap, repeat_enable; uniform sampler2D grain : filter_linear_mipmap, repeat_enable;
uniform float slice = 6.0; uniform vec3 tint : source_color = vec3(1.0); uniform float metal_ = 0.0; uniform float size = 7.0; uniform vec3 hot = vec3(0.0); uniform float wet = 0.55; uniform float fade_ = 1.0; uniform float yarn = 0.0; uniform vec3 light_ : source_color = vec3(0.25, 0.92, 1.0); uniform float charge = 0.0;      // yarn: he is wound of thread; light runs through some of it
varying vec3 op;
void vertex() { op = VERTEX; }
void fragment() {
	vec2 uv = UV * size; vec3 a = texture(ground_a, vec3(uv, slice)).rgb; vec4 d = texture(ground_d, vec3(uv, slice)); float l = dot(a, vec3(0.33)) / (slice > 6.5 ? 0.13 : slice > 5.5 ? 0.035 : 0.12); float g = texture(grain, UV * 1.7).r;
	vec3 c = tint * mix(1.0, clamp(l, 0.3, 1.8), 0.55) * (0.65 + 0.6 * g); vec2 nn = (d.rg * 2.0 - 1.0) * 0.8; vec3 n = NORMAL; vec3 t = normalize(cross(n, vec3(0.31, 0.9, 0.2))); vec3 b = cross(n, t); if (!FRONT_FACING) { n = -n; } NORMAL = normalize(n + t * nn.x + b * nn.y);
	ALBEDO = c; ROUGHNESS = clamp(d.b * mix(1.0, 0.62, wet) * mix(1.0, 0.6, metal_), 0.08, 1.0); METALLIC = metal_ * 0.9; SPECULAR = 0.5; RIM = 0.25; RIM_TINT = 0.4; EMISSION = hot * (0.25 + c);
	if (yarn > 0.5) {
		float turn = floor(UV.y * 6.0); float slant = mod(turn, 2.0) * 0.5 - 0.25 + 0.12 * sin(turn * 2.7); float s = UV.y * 62.0 + UV.x * 62.0 * slant + (g - 0.5) * 1.5; float id = floor(s); float f = fract(s) * 2.0 - 1.0; float r = fract(sin(id * 12.9898) * 43758.5453); float aa = clamp(1.0 - fwidth(s) * 0.8, 0.0, 1.0);
		float lit = step(0.70, r); float run = 0.5 + 0.5 * sin(TIME * (1.6 + r * 2.0) - UV.y * 9.0 - r * 30.0); vec3 k = tint * (0.55 + 0.75 * r) * mix(1.0, 0.35 + 0.65 * (1.0 - f * f), aa); ALBEDO = mix(k, light_ * 0.6, lit * 0.5); NORMAL = normalize(NORMAL + b * f * 0.75 * aa); ROUGHNESS = 0.55; METALLIC = 0.0;
		EMISSION += light_ * (lit * (0.35 + 1.5 * run * run) * mix(0.5, 1.0 - f * f, aa) + 0.05) * (1.0 + 1.4 * charge); RIM = 0.6; RIM_TINT = 0.1;
	}
}
