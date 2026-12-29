shader_type canvas_item;
// the finished picture, cut. cut: it stands moved along a line for a moment (nx, ny, how far, how much). sew: it hangs in two halves until you have sewn it. impact: one picture in two colours, the moment two blades meet
uniform sampler2D scr : hint_screen_texture, filter_linear, repeat_disable; uniform float asp = 1.78; uniform vec4 cut[3]; uniform vec4 gap = vec4(0.0); uniform float sewn = 0.0; uniform float pull = 0.0; uniform float clock = 0.0; uniform float impact = 0.0; uniform vec3 ink = vec3(0.03, 0.0, 0.06); uniform vec3 paper = vec3(1.0, 0.97, 0.95);
float h1(vec2 q) { return fract(sin(dot(q, vec2(41.3, 289.1))) * 45758.5); }
void fragment() {
	vec2 q = (UV - 0.5) * vec2(asp, 1.0); vec3 add = vec3(0.0); float dark = 0.0; vec3 thread = vec3(0.0); float ta = 0.0;
	for (int i = 0; i < 3; i++) { if (cut[i].w != 0.0) { float d = dot(q, cut[i].xy) - cut[i].z; q += vec2(cut[i].y, -cut[i].x) * sign(d) * cut[i].w; add += vec3(1.0, 0.35, 0.38) * smoothstep(0.006, 0.0, abs(d)) * min(1.0, abs(cut[i].w) * 40.0); } }
	if (gap.w > 0.0) {
		vec2 n = gap.xy; vec2 t = vec2(-n.y, n.x); float d = dot(q, n) - gap.z; float u = dot(q, t); float k = (u / 1.62 + 0.5) * 12.0; float done = smoothstep(sewn + 0.6, sewn - 0.6, k); float g = gap.w * mix(1.0, 0.10, done) * (1.0 + 0.5 * pull * (1.0 - done)) * (0.85 + 0.15 * sin(u * 9.0 + clock * 2.0)); float s = sign(d);
		dark = smoothstep(g, g - 0.004, abs(d)); add += vec3(1.0, 0.45, 0.45) * smoothstep(0.008, 0.0, abs(abs(d) - g)) * (1.0 - 0.7 * done); add += vec3(0.7, 0.03, 0.07) * exp(-max(0.0, abs(d) - g) * 26.0) * 0.55 * (1.0 - done);
		q -= n * s * g * 0.9 + t * s * gap.w * 0.35 * (1.0 - sewn / 12.0);
		float f = fract(k) - 0.5; float i = floor(k); float on = step(i, sewn - 0.5) * step(0.0, i) * step(i, 11.5); float x = d / 0.075; float c1 = abs(f * 0.135 * 1.0 - x * 0.040); float c2 = abs(f * 0.135 + x * 0.040); float w = step(abs(x), 1.0); ta = max(smoothstep(0.012, 0.007, c1), smoothstep(0.012, 0.007, c2)) * w * on; thread = vec3(0.45, 0.97, 1.0); float hole = smoothstep(0.016, 0.012, min(length(vec2(abs(f) * 0.135 - 0.040, abs(d) - 0.075)), 9.0)) * step(0.0, i) * step(i, 11.5); thread = mix(thread, vec3(1.0), hole); ta = max(ta, hole * on);
		float ne = step(abs(i - floor(sewn)), 0.5); add += vec3(0.3, 0.9, 1.0) * ne * smoothstep(0.02, 0.0, abs(length(vec2(f * 0.135, d)) - 0.030 - 0.010 * sin(clock * 8.0))) * step(sewn, 11.9); }
	vec3 c = texture(scr, q / vec2(asp, 1.0) + 0.5).rgb; c = mix(c, vec3(0.012, 0.0, 0.016) + vec3(0.16, 0.0, 0.02) * step(0.93, h1(floor(q * 60.0))) * 0.4, dark);
	if (impact > 0.0) { float l = dot(c, vec3(0.30, 0.55, 0.15)); l += (h1(floor(q * vec2(40.0, 260.0))) - 0.5) * 0.10; c = mix(c, mix(ink, paper, smoothstep(0.30, 0.36, l)), impact); }
	COLOR = vec4(mix(c + add, thread, ta), 1.0); }
