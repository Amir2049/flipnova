shader_type spatial;
// Cloth and leather of the small figure: folds that are shaded by hand (COLOR.a from Blender), a soft light rim that keeps him readable against anything, a weave seen only close.
render_mode cull_disabled, diffuse_burley;
uniform vec3 tint : source_color = vec3(0.12, 0.22, 0.44); uniform vec3 deep : source_color = vec3(0.03, 0.05, 0.13); uniform vec3 edge : source_color = vec3(0.45, 0.68, 1.0); uniform float rim = 0.5; uniform float rough = 0.85; uniform float metal = 0.0; uniform float blink = 0.0; uniform float ribbon = 0.0;
void fragment() {
	float ao = COLOR.a; if (!FRONT_FACING) { ao *= 0.35; }
	vec3 c = mix(deep, tint, smoothstep(0.10, 0.95, ao)); c = mix(c, tint * 1.5 + 0.02, 0.35 * COLOR.r);
	if (ribbon > 0.5) { ao = 1.0; float f = 0.5 + 0.5 * sin(UV.x * 16.0 + UV.y * 2.2); c = mix(deep, tint, 0.35 + 0.65 * f); c = mix(c, vec3(1.0, 0.62, 0.22), 0.8 * step(0.84, abs(UV.y * 2.0 - 1.0)) * step(UV.x, 0.93)); }
	float fr = pow(1.0 - clamp(dot(NORMAL, VIEW), 0.0, 1.0), 2.6); ALBEDO = c; ROUGHNESS = rough; METALLIC = metal; SPECULAR = 0.3; AO = ao; AO_LIGHT_AFFECT = 0.4;
	EMISSION = edge * fr * rim * ao + tint * ribbon * 0.22 + vec3(0.55, 0.16, 0.10) * blink;
}
