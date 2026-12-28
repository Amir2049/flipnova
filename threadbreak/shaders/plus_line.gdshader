shader_type spatial;
// PAINT, the line round him and round the small puppets: as wide on the screen near and far, ink by day all round; in a dark place the side of the lamp takes its colour and is thinner. Small pictures get a thin one: on a weak phone it was wider than his arm and took his blue. One closed line: which way it goes is kept in the tangent (Plus.closed), so it does not break where two cloths meet.
render_mode unshaded, cull_front, shadows_disabled, fog_disabled;
#include "res://shaders/paint.gdshaderinc"
uniform float px = 2.6; uniform vec3 ink : source_color = vec3(0.02);
varying float side; varying float dim;
void vertex() {
	vec3 n = dot(TANGENT, TANGENT) > 0.25 ? normalize(TANGENT) : normalize(NORMAL); vec3 wn = normalize((MODEL_MATRIX * vec4(n, 0.0)).xyz); float far_ = -(MODELVIEW_MATRIX * vec4(VERTEX, 1.0)).z; float big = length(MODEL_MATRIX[0].xyz);
	side = dot(wn, normalize(pl_toward * vec3(1.0, 1.0, 0.25))); float hand_ = 0.80 + 0.34 * sin(VERTEX.x * 9.0 + VERTEX.y * 7.0); dim = clamp(max(pl_air.z, pl_air.y * 0.8), 0.0, 1.0); float lit = smoothstep(-0.10, 0.20, side) * dim; float wide = max(0.9, px * min(1.0, VIEWPORT_SIZE.y / 720.0)) * mix(1.0, 0.92, lit);
	if (!IN_SHADOW_PASS) VERTEX += n * wide * hand_ * 2.0 * far_ / (PROJECTION_MATRIX[1][1] * VIEWPORT_SIZE.y) / big; }
void fragment() { ALBEDO = mix(ink, sunny * 1.15 + 0.10, smoothstep(-0.10, 0.20, side) * dim); }
