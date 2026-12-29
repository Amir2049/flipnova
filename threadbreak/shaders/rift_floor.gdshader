shader_type spatial;
// the ground of the two worlds. His: a black mirror with straight cuts in it. Yours: a cloth that is being woven, a ring of light goes out from his feet
render_mode unshaded, cull_disabled, fog_disabled, shadows_disabled;
#include "res://shaders/paint.gdshaderinc"
uniform float clock = 0.0; uniform float border = 0.0; uniform vec2 me = vec2(0.0); uniform float pulse = 0.0; uniform vec4 scar[6]; uniform vec3 hit = vec3(0.0, 0.0, 99.0); varying vec3 wp;
void vertex() { wp = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; }
float h1(vec2 q) { return fract(sin(dot(q, vec2(41.3, 289.1))) * 45758.5); }
float line_(float x, float w) { float f = abs(fract(x) - 0.5) * 2.0; float a = fwidth(x) * 2.0 + 0.0001; return smoothstep(1.0 - w - a, 1.0 - w + a, f) * clamp(w / a, 0.0, 1.0); }
void fragment() {
	vec3 e_ = CAMERA_POSITION_WORLD; float xs = e_.x + (wp.x - e_.x) * e_.z / max(1.0, e_.z - wp.z); float e = xs - border; vec3 st = texture(strokes, wp.xz * 0.05).rgb; float dep = smoothstep(4.0, -60.0, wp.z); vec3 c; float front = step(2.79, wp.z);
	if (e > 0.0) {
		c = vec3(0.965, 0.95, 0.935) * (0.93 + 0.10 * st.r); vec2 u = wp.xz * 0.14; vec2 a = vec2(dot(u, vec2(0.94, 0.34)), dot(u, vec2(-0.55, 0.83))); float l = max(line_(a.x, 0.05 + 0.05 * st.g), line_(a.y, 0.04)); c = mix(c, vec3(0.05, 0.04, 0.08), l * (0.45 + 0.5 * h1(floor(a))) * smoothstep(0.25, 0.5, st.g) * (1.0 - 0.6 * dep)); c = mix(c, vec3(0.55, 0.55, 0.64), smoothstep(0.55, 0.8, texture(strokes, vec2(wp.x * 0.11, wp.z * 0.02 + 0.3)).r) * 0.35); }
	else {
		vec2 g = vec2(wp.x, wp.z * 0.8 - min(wp.y, 0.0)) * 1.15; vec2 id = floor(g); vec2 f = fract(g) - 0.5; float o = step(0.5, fract((id.x + id.y) * 0.5)); float across = mix(f.x, f.y, o); float along = mix(f.y, f.x, o); float th = smoothstep(0.50, 0.30, abs(across)) * (0.55 + 0.45 * cos(along * 3.0));      // over and under: a cloth of thick threads in the sun
		float far_ = smoothstep(0.25, 1.1, max(fwidth(g.x), fwidth(g.y))); th = mix(th, 0.62, far_); float fib = 0.90 + 0.16 * sin((mix(wp.x, wp.z, o) + along * 0.5) * 60.0) * (1.0 - far_); c = mix(mix(vec3(0.05, 0.36, 0.58), vec3(0.10, 0.55, 0.66), o), vec3(0.07, 0.45, 0.62), far_) * (0.50 + 0.62 * th) * fib * (0.88 + 0.24 * st.r); c = mix(c, vec3(0.42, 0.66, 0.84), dep * 0.55);
		float d = length(vec2(wp.x - me.x, (wp.z) * 0.7)); c += vec3(0.25, 0.95, 1.0) * exp(-abs(d - fract(clock * 0.7) * 9.0) * 2.2) * 0.30 * (1.0 - fract(clock * 0.7)); }
	c += (e > 0.0 ? vec3(1.0, 0.16, 0.22) : vec3(0.25, 0.9, 1.0)) * exp(-abs(e) * 0.8) * (0.7 + 0.4 * pulse) + vec3(1.0) * smoothstep(0.22, 0.0, abs(e));
	float dh = length(vec2(wp.x - hit.x, wp.z * 0.7)); c += vec3(1.0, 0.9, 0.85) * exp(-abs(dh - hit.z * 26.0) * 1.2) * max(0.0, 1.0 - hit.z * 1.6) * 0.7;
	for (int i = 0; i < 6; i++) { if (scar[i].w > 0.0) { float q = abs(dot(wp.xy, scar[i].xy) - scar[i].z); c += (vec3(1.0, 0.9, 0.86) * smoothstep(0.08, 0.03, q) + vec3(1.0, 0.12, 0.18) * exp(-q * 3.0) * 0.8) * scar[i].w; } }
	ALBEDO = mix(c, c * 0.45 + 0.02, front * smoothstep(0.0, -0.9, wp.y)); }
