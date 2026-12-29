shader_type spatial;
// Drawn with a brush on paper: the giant and his blade. white = how much paper is left in it, black where the light does not reach, the edge dry. crack = red lines in his mask, gone = he tears. The strokes are laid anew eight times a second, like a drawing that moves.
render_mode unshaded, fog_disabled, cull_disabled;
#include "res://shaders/paint.gdshaderinc"
uniform float clock = 0.0; uniform float white = 0.0; uniform float crack = 0.0; uniform float gone = 0.0; uniform float hot = 0.0; uniform float flat_ = 0.0; uniform float way = 0.0; uniform vec3 toward = vec3(-0.45, 0.62, 0.64); uniform float dense = 1.0; uniform float fade = 0.0;
varying vec3 lp; varying vec3 wn; varying vec3 wp;
float h1(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 45758.5); }
void vertex() { lp = VERTEX; wn = (MODEL_MATRIX * vec4(NORMAL, 0.0)).xyz; wp = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; }
float cells(vec2 p) { vec2 i = floor(p); vec2 f = fract(p); float a = 9.0; float b = 9.0; for (int y = -1; y <= 1; y++) { for (int x = -1; x <= 1; x++) { vec2 g = vec2(float(x), float(y)); vec2 o = vec2(h1(i + g), h1(i + g + 17.0)); float d = length(g + o - f); if (d < a) { b = a; a = d; } else if (d < b) { b = d; } } } return b - a; }
void fragment() {
	vec3 n = normalize(wn); if (!FRONT_FACING) { n = -n; } float beat = floor(clock * 8.0); vec2 o = vec2(h1(vec2(beat, 1.0)), h1(vec2(beat, 2.0))) * 0.04; vec3 paper = vec3(0.985, 0.97, 0.94); vec3 black = vec3(0.030, 0.026, 0.055); vec3 c; vec3 V = normalize(CAMERA_POSITION_WORLD - wp);
	if (flat_ > 0.5) {      // the blade: x across -1..1, y along in metres
		float x = UV.x * 2.0 - 1.0; float y = UV.y - way; vec3 st = texture(strokes, vec2(x * 0.9, y * 0.012) + o * 0.3).rgb; vec3 s2 = texture(strokes, vec2(x * 2.6, y * 0.030)).rgb; float edge = smoothstep(0.80, 0.90, abs(x) + (st.r - 0.5) * 0.10); float dry = smoothstep(0.56, 0.74, s2.r) * smoothstep(0.2, 0.7, abs(x)); float notch = smoothstep(0.10, 0.05, abs(fract(y * 0.125) - 0.5)) * smoothstep(0.42, 0.62, abs(x)) * (0.5 + st.g); float mid = smoothstep(0.035, 0.018, abs(x + 0.012 * sin(y * 0.4))) * step(0.25, st.g);
		c = mix(paper * 0.93, paper, st.r); c = mix(c, black, clamp(edge + dry * 0.55 + notch * 0.8 + mid * 0.7, 0.0, 1.0)); if (n.y < 0.4) { c = mix(black, paper * 0.6, smoothstep(0.62, 0.8, s2.g)); }
	} else {
		vec3 st = texture(strokes, lp.xy * dense * 0.55 + lp.z * 0.3 + o).rgb; vec3 s2 = texture(strokes, vec2(lp.z, lp.y) * dense * 1.3 + o).rgb; float l = dot(n, normalize(toward)) + (st.r - 0.5) * 0.9; float rim = pow(1.0 - abs(dot(n, V)), 2.0);
		if (white > 0.5) { c = mix(paper * vec3(0.80, 0.80, 0.86), paper, smoothstep(-0.2, 0.25, l)); c = mix(c, black, smoothstep(0.42, 0.60, rim + (s2.r - 0.5) * 0.25)); }
		else { c = mix(black, paper * 0.95, smoothstep(0.62, 0.86, l * 0.75 + (s2.g - 0.5) * 0.7) * 0.92); c = mix(c, black, smoothstep(0.75, 0.9, rim)); }
	}
	if (crack > 0.0) { float e = cells(lp.zy * 13.0 + 3.0); float e2 = cells(lp.zy * 31.0); float near = smoothstep(crack * 0.42, 0.0, length(lp.zy - vec2(0.03, 1.52))); float k = smoothstep(0.10, 0.03, e) * near + smoothstep(0.09, 0.03, e2) * near * step(0.5, crack); c = mix(c, vec3(1.0, 0.13, 0.18), clamp(k, 0.0, 1.0)); }
	if (gone > 0.0) { float q = texture(strokes, lp.xy * dense * 0.8 + lp.z * 0.7).r * 0.6 + h1(floor(lp.xy * dense * 9.0)) * 0.4; if (q < gone) { discard; } c = mix(c, vec3(1.0, 0.16, 0.20), smoothstep(gone + 0.09, gone, q)); }
	if (fade > 0.0) { c = mix(c, vec3(0.97, 0.96, 0.94), smoothstep(fade * 0.35, fade, -wp.z) * 0.85); }
	ALBEDO = mix(c, vec3(1.0, 0.20, 0.22), hot); }
