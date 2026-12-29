shader_type spatial;
// Clouds between him and the back wall: cushions of cloth, painted; lit from the side of the moon. INSTANCE_CUSTOM: which one, how dense
render_mode unshaded, cull_disabled, fog_disabled, shadows_disabled, depth_draw_never;
#include "res://shaders/paint.gdshaderinc"
uniform float clock = 0.0; uniform vec3 mid : source_color; uniform vec3 low_ : source_color; uniform vec3 far : source_color; uniform vec3 disc : source_color; uniform float wake = 1.0; uniform float dark = 0.0;
varying vec3 wp; varying flat vec4 who;
void vertex() { who = INSTANCE_CUSTOM; wp = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; }
void fragment() {
	vec2 q = (UV * 2.0 - 1.0) * vec2(1.10, -1.0); vec3 st = texture(strokes, UV * vec2(0.50, 0.34) + who.x).rgb; float h = 0.0; vec3 n = vec3(0.0, 0.0, 1.0); vec3 sum = vec3(0.0); float s = who.x;
	for (int i = 0; i < 7; i++) { float k = float(i); float t = (k - 3.0) / 3.0; float a = fract(sin((k + s * 19.0) * 91.7) * 437.5); float b = fract(sin((k + s * 31.0) * 17.3) * 917.5); vec2 o = vec2(t * 0.72, -0.40 + (0.50 * a + 0.12) * (1.0 - t * t)); float r = (0.24 + 0.13 * b) * (1.05 - 0.40 * t * t); vec2 d = (q - o) / r; float l = 1.0 - dot(d, d); if (l > 0.0) { float z = sqrt(l) * r; h = max(h, z); sum += normalize(vec3(d, sqrt(l))) * (exp(z * 26.0) - 1.0); } } n = normalize(sum + vec3(0.0, 0.0, 0.0001));
	float body = smoothstep(0.02, 0.05, h + (st.r - 0.5) * 0.02); float foot = smoothstep(-0.92, -0.42, q.y + (st.b - 0.5) * 0.25);
	float l = dot(n, normalize(vec3(0.55, 0.72, 0.42))) + (st.r - 0.5) * 0.34; float d = clamp(-wp.z / 78.0, 0.0, 1.0); vec3 dark_ = mix(mid, far, 0.45); vec3 c = mix(dark_, mix(mid, low_, 0.55), smoothstep(-0.25, 0.10, l)); c = mix(c, mix(low_, disc, 0.35), smoothstep(0.30, 0.52, l)); c = mix(c, mix(disc, vec3(1.0), 0.3), smoothstep(0.80, 0.93, l) * 0.9);
	c = mix(c, dark_, smoothstep(-0.25, -0.75, q.y) * 0.55); c = mix(c, low_, d * 0.35); float lum = dot(c, vec3(0.25, 0.6, 0.15)); c = mix(mix(vec3(0.03, 0.035, 0.16), vec3(0.38, 0.40, 0.95), lum), c, wake);
	ALBEDO = c * (1.0 + (st.g - 0.5) * 0.14); ALPHA = body * foot * who.y; }
