shader_type spatial;
// Old industrial surfaces: panels with seams, worn edges, dry rough metal, and wet patches on what faces up. World space: one material for everything.
render_mode cull_back;
uniform vec3 tint : source_color = vec3(0.16, 0.19, 0.22);
uniform vec3 rust : source_color = vec3(0.24, 0.12, 0.06);
uniform float panel = 2.0;
uniform float wet = 1.0;
uniform sampler2D grain : repeat_enable, filter_linear_mipmap;
varying vec3 wp; varying vec3 wn;
void vertex() { wp = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; wn = normalize((MODEL_MATRIX * vec4(NORMAL, 0.0)).xyz); }
void fragment() {
	vec3 a = abs(wn); vec2 uv = a.y > 0.6 ? wp.xz : (a.x > 0.6 ? wp.zy : wp.xy);
	float n1 = texture(grain, uv * 0.07).r, n2 = texture(grain, uv * 0.31 + 0.37).r, n3 = texture(grain, uv * 1.7).r;
	vec2 g = abs(fract(uv / panel) - 0.5) * panel; float seam = smoothstep(0.045, 0.0, panel * 0.5 - max(g.x, g.y));
	vec2 id = floor(uv / panel); float per = fract(sin(dot(id, vec2(12.98, 78.23))) * 437.5);
	vec3 c = tint * (0.72 + 0.4 * per) * (0.75 + 0.5 * n2);
	float r = smoothstep(0.56, 0.72, n1 * 0.7 + n2 * 0.45); c = mix(c, rust * (0.6 + 0.8 * n3), r * 0.75);
	c *= 1.0 - 0.6 * seam; float rough = clamp(0.55 + 0.25 * n3 + 0.15 * r, 0.45, 0.85); float metal = mix(0.45, 0.05, r);
	if (wn.y > 0.6) { float p = smoothstep(0.50, 0.58, texture(grain, uv * 0.045 + 0.13).r * 0.8 + n2 * 0.22) * wet; rough = mix(rough, 0.10 + 0.08 * n3, p); c *= 1.0 - 0.45 * p; metal = mix(metal, 0.3, p); }
	ALBEDO = c; ROUGHNESS = rough; METALLIC = metal; SPECULAR = 0.5;
}
