shader_type spatial;
// PAINT, birds folded from paper: they sit and nod, and when he comes (go = seconds since) they fly up and away, each a little later than the one before
render_mode unshaded, shadows_disabled, fog_disabled, cull_disabled;
#include "res://shaders/paint.gdshaderinc"
uniform float go = -1.0; varying float lit;
void vertex() {
	float s = INSTANCE_CUSTOM.r; float t = max(0.0, go - s * 0.5); float up = smoothstep(0.0, 0.25, t); vec3 v = VERTEX; float flap = sin(TIME * (15.0 + s * 5.0) + s * 40.0);
	v.y += abs(v.x) * mix(-0.35, flap * 0.95, up); v.x *= mix(0.55, 1.0 - 0.18 * flap * flap, up); v.y += (1.0 - up) * 0.06 * max(0.0, sin(TIME * (2.0 + s * 3.0) + s * 9.0)) * step(0.0, v.z);
	vec3 wp = (MODEL_MATRIX * vec4(v, 1.0)).xyz; wp += vec3((s * 2.0 - 0.75) * 7.0 * t + sin(t * 3.0 + s * 20.0) * 0.5 * up, 4.6 * t + 1.3 * t * t * 0.3, -2.2 * t * (0.5 + s)); VERTEX = (VIEW_MATRIX * vec4(wp, 1.0)).xyz; POSITION = PROJECTION_MATRIX * vec4(VERTEX, 1.0);
	lit = 0.5 + 0.5 * sign(normalize((MODEL_MATRIX * vec4(NORMAL, 0.0)).xyz).y + 0.2 * flap); }
void fragment() { ALBEDO = mix(shade * 1.3 + bounce * 0.25, sunny * 0.95 + 0.08, lit); }
