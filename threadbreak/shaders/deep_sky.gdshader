shader_type spatial;
// THE THIRD SIDE, what is at its end. ink 0: one light at the end of a tube of towers, rays run out of it past the eye. ink 1: behind the picture is only paper, with one stroke of a brush round his head. A ball round the eye, drawn by the direction one looks in.
render_mode unshaded, fog_disabled, shadows_disabled, cull_disabled, depth_draw_never;
#include "res://shaders/paint.gdshaderinc"
uniform float clock = 0.0; uniform float ink = 0.0; uniform float roll = 0.0; uniform float flash = 0.0; uniform float heat = 0.0; uniform float torn = 0.0; uniform vec2 head = vec2(0.0, 0.05); uniform float big = 0.42;
varying vec3 d_;
void vertex() { d_ = (MODEL_MATRIX * vec4(VERTEX, 0.0)).xyz; }
void fragment() {
	vec3 d = normalize(d_); float a = atan(d.y, d.x) + roll; float t = acos(clamp(-d.z, -1.0, 1.0)); float l = log(max(t, 0.004)); vec3 c;
	if (ink < 0.5) {
		vec3 st = texture(strokes, vec2(a * 0.9549, l * 0.34 - clock * 0.75)).rgb; vec3 s2 = texture(strokes, vec2(a * 2.228, l * 0.16 - clock * 1.3)).rgb; float q = t + (st.r - 0.5) * 0.16 * smoothstep(0.02, 0.5, t);
		c = mix(vec3(1.0, 0.97, 0.90), vec3(0.98, 0.66, 0.46), smoothstep(0.03, 0.17, q)); c = mix(c, vec3(0.46, 0.15, 0.16), smoothstep(0.15, 0.46, q)); c = mix(c, vec3(0.085, 0.055, 0.085), smoothstep(0.40, 1.05, q)); c = mix(c, vec3(0.016, 0.018, 0.034), smoothstep(1.0, 2.2, q));
		float ray = smoothstep(0.60, 0.88, s2.g) * smoothstep(0.05, 0.22, t) * smoothstep(1.7, 0.5, t); c += vec3(1.0, 0.72, 0.55) * ray * 0.10; c = mix(c, c * vec3(1.35, 0.55, 0.62), heat * smoothstep(0.1, 0.8, t)); c *= 0.95 + 0.10 * s2.r;
	} else {
		float step_ = floor(clock * 5.0) * 0.37; vec2 u = d.xy / max(0.25, -d.z + 0.35); vec3 st = texture(strokes, u * 0.42).rgb; vec3 s2 = texture(strokes, u * vec2(0.22, 1.1) + 0.3).rgb; c = vec3(0.985, 0.972, 0.945) * (0.955 + 0.06 * st.r);
		vec2 q = d.xy / max(0.05, -d.z) - head; float r = length(q); float b = atan(q.y, q.x); float w = big * (0.10 + 0.11 * smoothstep(-3.1, 2.4, b)); vec3 br = texture(strokes, vec2(r * 5.0 / big, b * 0.10 + step_ * 0.01)).rgb; float ring = smoothstep(w, w * 0.72, abs(r - big + (st.r - 0.5) * 0.05 * big)) * smoothstep(0.16, 0.52, br.r + 0.26 - 0.40 * smoothstep(0.6, 3.1, b)) * smoothstep(3.13, 2.9, abs(b)) * step(d.z, 0.0);
		float y = d.y + 0.13 + (s2.r - 0.5) * 0.05; float x = atan(d.x, -d.z);      // far hills, three washes of thin ink
		for (int i = 0; i < 3; i++) { float k = float(i); float hill = 0.10 - 0.10 * k + 0.05 * sin(x * (5.0 + 2.0 * k) + k * 2.0) + 0.028 * sin(x * (13.0 + 3.0 * k) + k); float in_ = smoothstep(0.006, -0.006, y - hill); c = mix(c, vec3(0.62, 0.63, 0.70), in_ * (0.20 + 0.10 * k) * smoothstep(-0.42, 0.0, y - hill)); }
		c = mix(c, vec3(0.035, 0.03, 0.06), ring * 0.93);
		vec2 g = floor(u * 5.0); float h = fract(sin(dot(g, vec2(12.9898, 78.233))) * 43758.5); vec2 f = fract(u * 5.0) - 0.5 - (vec2(h, fract(h * 7.0)) - 0.5) * 0.6; c = mix(c, vec3(0.05, 0.04, 0.08), step(0.80, h) * smoothstep(0.02 + 0.07 * fract(h * 13.0), 0.012, length(f)));
		c = mix(c, vec3(0.86, 0.10, 0.16), torn * smoothstep(0.62, 0.30, br.g + 0.2) * 0.5);
	}
	ALBEDO = mix(c, ink < 0.5 ? vec3(1.0) : vec3(0.03, 0.02, 0.05), flash * 0.85); }
