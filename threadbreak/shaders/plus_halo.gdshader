shader_type spatial;
// PAINT, the light behind him: a dab of the broad brush in the colour of the air, laid on what is behind him before he is painted over it. It takes the detail and the darkness out of the wall there, so he is read first in every place. By day the milk of the haze, in the theatre the dust in his own lamp.
render_mode unshaded, blend_mix, depth_draw_never, shadows_disabled, fog_disabled, cull_disabled;
#include "res://shaders/paint.gdshaderinc"
uniform float amount = 1.0;
void fragment() {
	vec2 q = UV * 2.0 - 1.0; vec3 st = texture(strokes, UV * vec2(0.42, 0.30) + 0.13).rgb; float r = length(q) + (st.r - 0.5) * 0.20; float dark = clamp(max(pl_air.z, pl_air.y * 0.7), 0.0, 1.0);
	vec3 day = mix(haze, vec3(1.0, 0.97, 0.90), 0.42); vec3 lamp = mix(sunny * 0.50, haze * 3.0, 0.55); ALBEDO = mix(day, lamp, dark) * (0.94 + 0.12 * st.g);
	ALPHA = smoothstep(1.0, 0.18, r) * mix(0.55, 0.62, dark) * amount; }
