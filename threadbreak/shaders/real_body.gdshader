shader_type spatial;
render_mode cull_disabled;
// cloth, leather and metal on a body (12.0): the same photographs as the walls, laid on by UV; everything the older cloth took is still accepted
uniform sampler2DArray ground_a : source_color, filter_linear_mipmap_anisotropic, repeat_enable; uniform sampler2DArray ground_d : filter_linear_mipmap, repeat_enable; uniform sampler2D grain : filter_linear_mipmap, repeat_enable;
uniform float slice = 6.0; uniform vec3 tint : source_color = vec3(1.0); uniform float metal_ = 0.0; uniform float size = 7.0; uniform vec3 hot = vec3(0.0); uniform float wet = 0.55; uniform float fade_ = 1.0;
varying vec3 op;
void vertex() { op = VERTEX; }
void fragment() {
	vec2 uv = UV * size; vec3 a = texture(ground_a, vec3(uv, slice)).rgb; vec4 d = texture(ground_d, vec3(uv, slice)); float l = dot(a, vec3(0.33)) / (slice > 6.5 ? 0.13 : slice > 5.5 ? 0.035 : 0.12); float g = texture(grain, UV * 1.7).r;
	vec3 c = tint * mix(1.0, clamp(l, 0.3, 1.8), 0.55) * (0.65 + 0.6 * g); vec2 nn = (d.rg * 2.0 - 1.0) * 0.8; vec3 n = NORMAL; vec3 t = normalize(cross(n, vec3(0.31, 0.9, 0.2))); vec3 b = cross(n, t); if (!FRONT_FACING) { n = -n; } NORMAL = normalize(n + t * nn.x + b * nn.y);
	ALBEDO = c; ROUGHNESS = clamp(d.b * mix(1.0, 0.62, wet) * mix(1.0, 0.6, metal_), 0.08, 1.0); METALLIC = metal_ * 0.9; SPECULAR = 0.5; RIM = 0.25; RIM_TINT = 0.4; EMISSION = hot * (0.25 + c);
}
