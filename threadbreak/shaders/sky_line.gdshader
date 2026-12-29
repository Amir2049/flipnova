shader_type spatial;
// Thread that is made of light: between two stars that he lit, behind a comet, along a bow it will fly. UV.x along it, UV.y across; COLOR = its colour. kind 0: a drawn thread, 1: a tail that burns out, 2: dots, 3: lightning
render_mode unshaded, blend_add, cull_disabled, fog_disabled, shadows_disabled, depth_draw_never;
uniform sampler2D grain : repeat_enable, filter_linear_mipmap; uniform int kind = 0; uniform float clock = 0.0; uniform float power = 1.0; uniform float head = 1.0;
void fragment() {
	float d = abs(UV.y - 0.5) * 2.0; float a;
	if (kind == 0) { a = smoothstep(0.20, 0.08, d) + 0.40 * pow(max(0.0, 1.0 - d), 2.5); a *= 0.70 + 0.30 * step(0.35, fract(UV.x * 1.3)); a += pow(max(0.0, 1.0 - d), 2.0) * smoothstep(0.12, 0.0, abs(fract(UV.x * 0.05 - clock * 0.5) - 0.5)) * 1.4; }
	else if (kind == 1) { float n = texture(grain, vec2(UV.x * 0.6 - clock * 0.9, UV.y * 0.35)).g; a = pow(max(0.0, 1.0 - d * (1.0 + 1.6 * (1.0 - UV.x))), 1.3) * pow(UV.x, 1.4) * (0.35 + 1.3 * n) + smoothstep(0.22, 0.0, d) * pow(UV.x, 0.7); }
	else if (kind == 2) { a = smoothstep(0.42, 0.20, length(vec2((fract(UV.x * 0.62 - clock * 0.9) - 0.5) * 1.6, d))) * 0.9; }
	else { float w = (texture(grain, vec2(UV.x * 0.9, clock * 3.1)).b - 0.5) * 1.5 + (texture(grain, vec2(UV.x * 3.7, clock * 5.3)).g - 0.5) * 0.7; float e = abs((UV.y - 0.5) * 2.0 - w); a = smoothstep(0.10, 0.02, e) * 2.2 + 0.30 * exp(-e * 5.0); }
	ALBEDO = COLOR.rgb * a * power * COLOR.a * step(UV.x, head * 1000.0); ALPHA = 1.0; }
