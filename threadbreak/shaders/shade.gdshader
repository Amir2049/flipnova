shader_type spatial;
// The dark under feet and wheels.
render_mode unshaded, blend_mix, depth_draw_never, shadows_disabled, cull_disabled, fog_disabled;
uniform float power = 0.6;
void fragment() { float d = length(UV - 0.5) * 2.0; ALBEDO = vec3(0.005, 0.01, 0.016); ALPHA = power * pow(max(0.0, 1.0 - d), 1.3); }
