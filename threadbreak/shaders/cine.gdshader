shader_type spatial;
// CINEMATIC PAINTED ACTION, the solid things (view/art.gd, view/cine.gd). Painted cloth and stone, one low warm sun, cool shade, a warm rim on the side of the sun. Its own file: the four looks of art.gdshader do not change with it.
render_mode cull_disabled, ambient_light_disabled, specular_disabled;
uniform vec3 base : source_color = vec3(0.5); uniform vec3 top : source_color = vec3(0.7); uniform vec3 shade : source_color = vec3(0.6); uniform vec3 haze : source_color = vec3(0.7); uniform vec3 edge : source_color = vec3(1.0);
uniform float actor = 0.0; uniform float ribbon = 0.0; uniform bool local = false; uniform vec3 hot : source_color = vec3(0.0); uniform float blink = 0.0; uniform float panel = 0.0; uniform float own = 0.0;
uniform sampler2D grain : repeat_enable, filter_linear_mipmap;
varying vec3 wp; varying vec3 wn; varying vec3 lp;
void vertex() { lp = VERTEX; wp = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; wn = (MODEL_MATRIX * vec4(NORMAL, 0.0)).xyz; }
void fragment() {
	vec3 n = normalize(wn); if (!FRONT_FACING) { n = -n; NORMAL = -NORMAL; }
	vec3 q = (local || actor > 0.5) ? lp : wp; vec2 uv = abs(n.y) > 0.6 ? q.xz : abs(n.x) > 0.6 ? q.zy : q.xy;
	float up = actor > 0.5 ? 0.0 : smoothstep(0.55, 0.75, n.y); vec3 c = mix(base, top, up);
	float d = actor > 0.5 ? 0.0 : clamp((-5.6 - wp.z) / 26.0, 0.0, 1.0); d = d > 0.0 ? 0.24 + 0.76 * pow(d, 0.8) : 0.0;      // air: what is far goes over softly into the light behind it
	// two strokes: broad patches of warm and cool, and the hairs of the brush along the thing. Both are weaker with distance, or they crawl
	float near = 1.0 - d * 0.8; float a = texture(grain, uv * 0.085).r; float b = texture(grain, vec2(uv.x * 0.10, uv.y * 0.75) + 0.37).b; if (up > 0.5) { b = texture(grain, vec2(uv.x * 0.10, uv.y * 0.75) + 0.61).g; }
	float patch_ = smoothstep(0.36, 0.64, a); float amt = (actor > 0.5 ? 0.45 : 1.0) * (1.0 - own) * near;
	c *= mix(vec3(1.0), mix(vec3(0.84, 0.90, 1.02), vec3(1.13, 1.05, 0.93), patch_), amt); c *= 1.0 + (smoothstep(0.35, 0.65, b) - 0.5) * 0.17 * amt;
	if (panel > 0.0 && d < 0.1) { vec2 e = abs(fract(uv / panel) - 0.5); c *= 1.0 - 0.30 * smoothstep(0.5 - 0.055 / panel, 0.5 - 0.015 / panel, max(e.x, e.y)) * (1.0 - up); }
	if (actor < 0.5) { c *= mix(0.90, 1.0, smoothstep(-6.0, 1.5, wp.y - CAMERA_POSITION_WORLD.y + 7.0)); }      // the foot of the picture is calmer, never black
	c = mix(c, mix(haze, edge * 0.92, up * 0.55), d * 0.80);      // the tops of far roofs still catch the evening
	if (ribbon > 0.5) { c *= 0.88 + 0.18 * step(0.0, sin(UV.x * 16.0)); }
	float open = smoothstep(0.2, 0.7, COLOR.a); vec3 dark = c * mix(shade, vec3(1.0), 0.55 * d) * mix(0.70, 1.0, open);
	float fr = pow(1.0 - clamp(dot(NORMAL, VIEW), 0.0, 1.0), 2.6); float side = smoothstep(-0.25, 0.75, dot(n, normalize(vec3(0.62, 0.62, -0.35))));
	EMISSION = dark + hot * 0.8 + edge * fr * side * mix(0.30, 0.85, actor) * open * (1.0 - d) + c * own * 0.20 + vec3(0.6, 0.15, 0.1) * blink; ALBEDO = max(c - dark, vec3(0.0)); ROUGHNESS = 1.0; METALLIC = 0.0;
}
void light() {
	float l = dot(NORMAL, LIGHT);
	if (LIGHT_IS_DIRECTIONAL) { DIFFUSE_LIGHT += LIGHT_COLOR / PI * (smoothstep(-0.02, 0.42, l) * 0.86 + 0.14 * max(l, 0.0)) * smoothstep(0.30, 0.70, ATTENUATION); }
	else { DIFFUSE_LIGHT += LIGHT_COLOR * 0.30 * smoothstep(0.0, 0.5, l) * ATTENUATION; }
}
