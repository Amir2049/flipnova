shader_type spatial;
// DUST MOTES: what hangs in the light. They live in a box round the eye and come in again on the other side; the processor does nothing for them.
render_mode unshaded, blend_add, depth_draw_never, shadows_disabled, cull_disabled, fog_disabled;
uniform vec3 eye = vec3(0.0); uniform vec3 color : source_color = vec3(1.0, 0.78, 0.52); uniform vec2 wind = vec2(0.0);
varying float k;
void vertex() {
	vec3 b = vec3(46.0, 24.0, 12.0); vec4 q = INSTANCE_CUSTOM; vec3 p = q.xyz * b + vec3(TIME * (0.25 + 0.3 * q.w) + wind.x, sin(TIME * 0.4 + q.w * 40.0) * 0.5 - TIME * 0.12 + wind.y, 0.0);
	vec3 o = eye - vec3(b.x * 0.5, b.y * 0.5, 0.0); p.xy = o.xy + mod(p.xy - o.xy, b.xy); p.z = q.z * b.z - 10.5;
	k = (0.35 + 0.65 * pow(0.5 + 0.5 * sin(TIME * (0.5 + q.w) + q.x * 60.0), 2.0)); VERTEX = p + VERTEX * (0.05 + 0.07 * q.w);
}
void fragment() { float d = length(UV - 0.5) * 2.0; ALBEDO = color * 0.55 * k * pow(max(0.0, 1.0 - d), 1.6); }
