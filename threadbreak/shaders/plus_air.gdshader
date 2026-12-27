shader_type spatial;
// PAINT+: smoke, steam, dust. One quad for each puff, moved here and not by the processor: INSTANCE_CUSTOM = (where in its life it is, how big, how quick, what: 0 smoke, 1 steam, 2 dust)
render_mode unshaded, cull_disabled, depth_draw_never, shadows_disabled, fog_disabled;
uniform vec3 smoke : source_color = vec3(0.6); uniform vec3 warm : source_color = vec3(1.0, 0.85, 0.6); uniform vec3 steam : source_color = vec3(1.0); uniform sampler2D grain : repeat_enable, filter_linear_mipmap; uniform float power = 1.0;
varying float u; varying float what; varying float sd;
void vertex() {
	float life = 1.0 / INSTANCE_CUSTOM.z; u = fract(INSTANCE_CUSTOM.x + TIME * INSTANCE_CUSTOM.z); what = INSTANCE_CUSTOM.w; sd = INSTANCE_CUSTOM.x; float s = INSTANCE_CUSTOM.y; vec3 o = vec3(0.0);
	if (what < 1.5) { o = vec3((0.35 + 0.9 * u) * u * life * 0.62 + 0.5 * sin(sd * 40.0 + u * 5.0) * u, (what < 0.5 ? 1.05 : 1.5) * life * u * (1.0 - 0.35 * u), 0.0); s *= 0.35 + 1.5 * u; }
	else { o = vec3(sin(TIME * 0.23 + sd * 50.0) * 2.4 + u * 3.0, cos(TIME * 0.19 + sd * 31.0) * 1.6 - u * 2.0, sin(TIME * 0.13 + sd * 77.0)); }
	float a = sd * 6.28 + u * 1.3; mat2 r = mat2(vec2(cos(a), sin(a)), vec2(-sin(a), cos(a))); vec3 at = (MODEL_MATRIX * vec4(0.0, 0.0, 0.0, 1.0)).xyz + o; vec2 q = r * VERTEX.xy * s; NORMAL = vec3(r * VERTEX.xy, 0.5); POSITION = PROJECTION_MATRIX * VIEW_MATRIX * vec4(at + vec3(q, 0.0), 1.0); UV = VERTEX.xy; }
void fragment() {
	float r = length(UV) * 2.0; float a; vec3 c;
	if (what > 1.5) { a = smoothstep(1.0, 0.1, r) * sin(u * 3.14159) * (0.45 + 0.45 * sin(TIME * 1.3 + sd * 90.0)); c = warm; }
	else { vec3 g = texture(grain, UV * 0.42 + sd * 3.0).rgb; float e = r + (g.g - 0.5) * 1.1; a = smoothstep(0.95, 0.62 - 0.4 * u, e) * smoothstep(0.0, 0.08, u) * pow(1.0 - u, 1.2) * (what < 0.5 ? 0.62 : 0.50); vec3 b = what < 0.5 ? smoke : steam; c = mix(b * 0.86, mix(b, warm, 0.62), smoothstep(-0.15, 0.40, dot(normalize(NORMAL.xy + 0.001), vec2(0.62, 0.70)) * r * 0.5 + (g.r - 0.5) * 0.5)); }      // lit on the side of the sun
	ALBEDO = c; ALPHA = clamp(a * power, 0.0, 1.0);
}
