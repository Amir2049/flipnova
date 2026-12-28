shader_type spatial;
// The king's ropes on the way: gold hemp that is lit from inside a little, so that it is found in every light. A slow gleam runs up it: there it goes, he hangs up there.
render_mode unshaded, shadows_disabled, fog_disabled, cull_disabled;
#include "res://shaders/paint.gdshaderinc"
uniform float at = 0.0; uniform float flat_ = 0.0; uniform vec3 tint : source_color = vec3(1.0, 0.72, 0.24);
varying vec3 wp; varying vec3 wn;
void vertex() { wp = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; wn = normalize((MODEL_MATRIX * vec4(NORMAL, 0.0)).xyz); }
void fragment() {
	vec3 st = texture(strokes, wp.xy * vec2(0.22, 0.13)).rgb; float l = 0.5 + 0.5 * dot(wn, normalize(vec3(-0.45, 0.35, 0.82))); vec3 dark = vec3(0.30, 0.10, 0.05); vec3 c = mix(dark, tint, smoothstep(0.38, 0.72, l + (st.r - 0.5) * 0.18)); c = mix(c, vec3(1.0, 0.93, 0.66), smoothstep(0.80, 0.97, l + (st.r - 0.5) * 0.10) * 0.9);
	if (flat_ > 0.5) { c = tint * (0.88 + 0.26 * st.r); } else { float g = fract(wp.y * 0.075 - at * 0.42); c += vec3(0.55, 0.42, 0.18) * smoothstep(0.10, 0.0, abs(g - 0.5)); }
	ALBEDO = c; }
