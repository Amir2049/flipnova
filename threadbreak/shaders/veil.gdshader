shader_type spatial;
// Darkness that lies over the front of a floor: nothing at the edge he runs on, black further down.
render_mode unshaded, blend_mix, depth_draw_never, shadows_disabled, fog_disabled;
uniform vec3 ink : source_color = vec3(0.016, 0.028, 0.045); uniform float tall = 10.0;
void fragment() { float d = UV.y * tall; ALBEDO = ink; ALPHA = 0.86 * smoothstep(0.0, 3.4, d) + 0.30 * smoothstep(0.0, 0.5, d) * (1.0 - smoothstep(0.0, 3.4, d)); }
