shader_type spatial;
// PAINT, the line round him and round the small puppets: as wide on the screen near and far, ink on the side away from the light, the colour of the light where it falls on him. One closed line: which way it goes is kept in the tangent (Plus.closed), so it does not break where two cloths meet.
render_mode unshaded, cull_front, shadows_disabled, fog_disabled;
#include "res://shaders/paint.gdshaderinc"
uniform float px = 2.6; uniform vec3 ink : source_color = vec3(0.02);
varying float side;
void vertex() {
	vec3 n = dot(TANGENT, TANGENT) > 0.25 ? normalize(TANGENT) : normalize(NORMAL); vec3 wn = normalize((MODEL_MATRIX * vec4(n, 0.0)).xyz); float far_ = -(MODELVIEW_MATRIX * vec4(VERTEX, 1.0)).z; float big = length(MODEL_MATRIX[0].xyz);
	side = dot(wn, normalize(pl_toward * vec3(1.0, 1.0, 0.25))); float hand_ = 0.80 + 0.34 * sin(VERTEX.x * 9.0 + VERTEX.y * 7.0); if (!IN_SHADOW_PASS) VERTEX += n * px * hand_ * 2.0 * far_ / (PROJECTION_MATRIX[1][1] * VIEWPORT_SIZE.y) / big; }
void fragment() { ALBEDO = mix(ink, sunny * 1.15 + 0.10, smoothstep(0.18, 0.42, side)); }
