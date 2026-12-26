shader_type spatial;
// Light that hangs in the air: shafts, halos, haze. kind 0 = round, 1 = shaft (fades down and to the sides), 2 = haze band
render_mode unshaded, blend_add, depth_draw_never, cull_disabled, fog_disabled, shadows_disabled;
uniform vec4 color : source_color = vec4(1.0, 0.6, 0.25, 1.0); uniform float power = 1.0; uniform int kind = 0; uniform float seed = 0.0;
uniform sampler2D grain : repeat_enable, filter_linear_mipmap;
void fragment() {
	vec2 u = UV; float a;
	if (kind == 0) { float d = length(u - 0.5) * 2.0; a = pow(max(0.0, 1.0 - d), 2.2); }
	else if (kind == 1) { a = smoothstep(0.0, 0.5, u.x) * smoothstep(1.0, 0.5, u.x) * pow(1.0 - u.y, 1.3) * (0.6 + 0.5 * texture(grain, vec2(u.x * 0.7 + seed, u.y * 0.12 + TIME * 0.012)).r); }
	else { a = smoothstep(0.0, 0.45, u.y) * smoothstep(1.0, 0.55, u.y) * smoothstep(0.0, 0.1, u.x) * smoothstep(1.0, 0.9, u.x) * pow(texture(grain, vec2(u.x * 1.6 + TIME * 0.006 + seed, u.y * 0.5)).r * 1.3, 2.0); }
	ALBEDO = color.rgb * power * a * color.a; ALPHA = 1.0;
}
