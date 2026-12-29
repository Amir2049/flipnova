shader_type spatial;
// BURN HIS FLEET, the fire that runs behind him over THE BURNING ONE: tongues with a hot edge on its right side, behind them only smoke. x of the quad: 0 left, 1 where it burns him
render_mode unshaded, fog_disabled, shadows_disabled, cull_disabled, depth_draw_never;
#include "res://shaders/paint.gdshaderinc"
uniform float clock = 0.0; uniform float layer = 0.0; uniform float near_ = 0.0;
void fragment() {
	vec2 p = vec2(UV.x * 46.0, (1.0 - UV.y) * 60.0); float t = clock * (1.0 - 0.3 * layer); vec2 u = vec2(p.x * 0.017 - t * 0.10, p.y * 0.010 - t * 0.42 + layer * 0.37); vec3 a = texture(grain, u).rgb; vec3 b = texture(strokes, vec2(p.x * 0.05 + a.r * 0.35 - t * 0.12, p.y * 0.030 - t * 0.70)).rgb;
	float tongue = (a.g - 0.5) * 15.0 + (b.r - 0.5) * 7.0 + 2.2 * sin(p.y * 0.42 - t * 7.0) * a.b; float e = 41.0 + tongue - p.x - 1.5 * layer;      // metres behind its edge
	float k = smoothstep(-0.2, 0.5, e); float heat = 1.15 - e / (9.0 + 5.0 * a.b) + (b.g - 0.5) * 0.7 - 0.012 * p.y; vec3 c = mix(night * 0.8 + vec3(0.06, 0.01, 0.08), vec3(0.62, 0.05, 0.22), smoothstep(-0.5, 0.05, heat)); c = mix(c, vec3(1.55, 0.36, 0.08), smoothstep(0.20, 0.40, heat)); c = mix(c, vec3(1.95, 0.95, 0.22), smoothstep(0.58, 0.74, heat)); c = mix(c, vec3(2.1, 1.75, 1.05), smoothstep(0.98, 1.10, heat));
	if (k < 0.01) { discard; }
	ALBEDO = c * (1.0 - 0.45 * layer); ALPHA = k * (1.0 - 0.15 * layer); }
