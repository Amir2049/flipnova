shader_type spatial;
// PAINT, the sheet (from the one of CINEMATIC) over the solid world and under thread, blade and signs. Soft ink on the edges of what is near, a little mist behind him, a calm frame, and for moments only: lines of speed, the drawn star of a hard blow. Reads depth five times, never the picture itself.
render_mode unshaded, blend_mix, depth_test_disabled, depth_draw_never, fog_disabled, shadows_disabled, cull_disabled;
uniform vec3 ink : source_color = vec3(0.05); uniform vec3 mist : source_color = vec3(0.8); uniform float wide = 1.5; uniform vec2 me = vec2(0.5); uniform float me_far = 30.0; uniform vec2 run = vec2(1.0, 0.0); uniform float speed = 0.0; uniform float dab = 1.0; uniform vec2 blow = vec2(0.5); uniform float hit = 0.0; uniform float seed = 0.0; uniform float at = 0.0;
uniform float plate = 0.0; uniform float calm = 1.0; uniform vec3 red : source_color = vec3(0.7, 0.12, 0.10); uniform vec3 gold : source_color = vec3(0.96, 0.72, 0.28); uniform vec3 cream : source_color = vec3(1.0, 0.94, 0.80); uniform sampler2D strokes : repeat_enable, filter_linear_mipmap;      // for the greatest moments the picture becomes a bill of the king's show: gold behind, red the king, ink what is near
uniform sampler2D depth_ : hint_depth_texture, filter_nearest, repeat_disable; uniform sampler2D grain : repeat_enable, filter_linear_mipmap;
float far_(vec2 uv, vec2 ip) { return 1.0 / (ip.x * (texture(depth_, uv).r * 2.0 - 1.0) + ip.y); }
float h1(float n) { return fract(sin(n * 91.7 + seed) * 4375.85); }
void vertex() { POSITION = vec4(VERTEX.xy * 2.0, 0.5, 1.0); }
void fragment() {
	vec2 ip = vec2(INV_PROJECTION_MATRIX[2][3], INV_PROJECTION_MATRIX[3][3]); vec2 px = wide * VIEWPORT_SIZE.y / 720.0 / VIEWPORT_SIZE; float d = far_(SCREEN_UV, ip);
	float n = far_(SCREEN_UV + vec2(0.0, px.y), ip), s = far_(SCREEN_UV - vec2(0.0, px.y), ip), e = far_(SCREEN_UV + vec2(px.x, 0.0), ip), w = far_(SCREEN_UV - vec2(px.x, 0.0), ip);
	float out_ = max(max(d - n, d - s), max(d - e, d - w)); float bend = max(abs(n + s - 2.0 * d), abs(e + w - 2.0 * d)); float first = min(min(n, s), min(e, w));
	float line = smoothstep(0.30, 0.60, min(out_, bend)) * (1.0 - smoothstep(me_far + 3.0, me_far + 14.0, first)) * (0.35 + 0.65 * texture(grain, SCREEN_UV * 4.0).g);
	vec2 asp = vec2(VIEWPORT_SIZE.x / VIEWPORT_SIZE.y, 1.0); vec2 o = (SCREEN_UV - me) * asp; float r = length(o); vec2 f = SCREEN_UV - 0.5;
	vec3 c = mist; float a = dab * 0.20 * smoothstep(0.17, 0.03, r) * smoothstep(1.2, 4.0, d - me_far);      // the air behind him is a little lighter: he stands off from anything
	float v = 0.30 * smoothstep(0.42, 0.86, length(f * vec2(1.0, 1.05))); c = mix(c, ink, v / max(a + v, 0.001)); a = max(a, v);
	c = mix(c, ink, line); a = max(a, line * 0.62);
	c = mix(ink, c, step(0.001, a)); a *= calm;      // weak devices show the sheet only in moments: then what is always on it must not come and go with them
	if (speed > 0.0) { vec2 q = vec2(dot(o, run), dot(o, vec2(-run.y, run.x))); float k = floor(q.y * 46.0); float x = q.x * 1.6 + at * (1.4 + h1(k)) + h1(k + 5.0) * 7.0; float l = step(0.80, h1(k + floor(x) * 13.0)) * smoothstep(0.0, 0.25, fract(x)) * smoothstep(1.0, 0.45, fract(x)) * smoothstep(0.5, 0.15, abs(fract(q.y * 46.0) - 0.5));
		l *= smoothstep(0.20, 0.55, r) * speed * 0.42; c = mix(c, vec3(1.0, 0.95, 0.84), l / max(a + l, 0.001)); a = max(a, l); }
	if (hit > 0.0) { vec2 q = (SCREEN_UV - blow) * asp; float b = length(q); float k = atan(q.y, q.x) * 26.0 / 6.2832 + 13.0; float i = mod(floor(k), 26.0); float half_ = abs(fract(k) - 0.5); float in_ = 0.085 + 0.07 * h1(i); float end = in_ + (0.10 + 0.20 * h1(i + 40.0)) * hit;      // wedges that point at the blow, ink and light by turns, never over the blow itself
		float z = step(in_, b) * step(b, end) * step(half_, 0.40 * (b - in_) / max(end - in_, 0.01) * (0.4 + 0.6 * h1(i + 9.0))) * step(0.25, h1(i + 70.0)); vec3 col = mod(i, 2.0) < 0.5 ? ink : vec3(1.0, 0.92, 0.74); c = mix(c, col, z); a = max(a, z * 0.80 * smoothstep(0.0, 0.35, hit)); }
	if (plate > 0.0) {
		vec3 st = texture(strokes, vec2(SCREEN_UV.x * asp.x, SCREEN_UV.y) * vec2(0.55, 0.80) + seed).rgb; vec2 q = (SCREEN_UV - blow) * asp; float b = length(q); float ray = abs(fract(atan(q.y, q.x) * 18.0 / 6.2832 + 9.0) - 0.5) * 2.0;
		vec3 p = mix(gold * (0.72 + 0.5 * st.r), cream, smoothstep(0.42, 0.52, ray + (st.r - 0.5) * 0.35) * smoothstep(0.02, 0.10, b)); p = mix(p, red * (0.75 + 0.55 * st.r), step(d, me_far + 19.0)); p = mix(p, ink, step(d, me_far + 4.5)); p = mix(p, cream, smoothstep(0.30, 0.60, min(out_, bend)) * step(first, me_far + 18.0)); p = mix(p, cream, smoothstep(0.085, 0.05, b + (st.r - 0.5) * 0.04));
		float on = (1.0 - step(abs(d - me_far), 1.1) * step(r, 0.085)) * smoothstep(0.0, 0.16, plate * 1.18 - (1.0 - st.r) * 0.75 - b * 0.12); c = mix(c, p, on); a = max(a, on * 0.97); }
	ALBEDO = c; ALPHA = clamp(a, 0.0, 1.0);
}
