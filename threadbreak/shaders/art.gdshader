shader_type spatial;
// One material for every drawn look (view/art.gd): flat colour, one light, no metal. The names of metal.gdshader and cloth.gdshader that the game changes while it runs (hot, blink) keep working.
// look: 1 paper, 2 shadow theatre, 3 comic, 4 painted
render_mode cull_disabled, ambient_light_disabled, specular_disabled;
uniform int look = 1; uniform vec3 base : source_color = vec3(0.5); uniform vec3 top : source_color = vec3(0.7); uniform vec3 shade : source_color = vec3(0.6); uniform vec3 haze : source_color = vec3(0.7); uniform vec3 edge : source_color = vec3(1.0);
uniform float actor = 0.0; uniform float ribbon = 0.0; uniform bool local = false; uniform vec3 hot : source_color = vec3(0.0); uniform float blink = 0.0; uniform float panel = 0.0;
uniform sampler2D grain : repeat_enable, filter_linear_mipmap;
varying vec3 wp; varying vec3 wn; varying vec3 lp;
void vertex() { lp = VERTEX; wp = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; wn = (MODEL_MATRIX * vec4(NORMAL, 0.0)).xyz; }
void fragment() {
	vec3 n = normalize(wn); if (!FRONT_FACING) { n = -n; NORMAL = -NORMAL; }
	vec3 q = (local || actor > 0.5) ? lp : wp; vec2 uv = abs(n.y) > 0.6 ? q.xz : abs(n.x) > 0.6 ? q.zy : q.xy; vec3 t = texture(grain, uv * 0.11).rgb; vec3 t2 = texture(grain, uv * 0.6 + 0.3).rgb;
	float up = actor > 0.5 ? 0.0 : smoothstep(0.55, 0.75, n.y); vec3 c = mix(base, top, up); vec3 sh = shade;
	float d = actor > 0.5 ? 0.0 : clamp((-5.6 - wp.z) / 26.0, 0.0, 1.0); d = d > 0.0 ? (floor(d * 4.0) + 1.0) / 5.0 : 0.0;      // what is far lies in flat sheets, one behind the other
	if (look == 1) { c *= 0.95 + 0.10 * t2.b; c = mix(c, haze, d * 0.80); }
	if (look == 2) { c = mix(c, haze, d * 0.72); }
	if (look == 3) { if (panel > 0.0 && d < 0.1) { vec2 e = abs(fract(uv / panel) - 0.5); float l = step(0.5 - 0.022 / panel, max(e.x, e.y)); c *= 1.0 - 0.45 * l * (1.0 - up); } c = mix(c, haze, d * 0.70); }
	if (look == 4) { float b = smoothstep(0.35, 0.65, t.r * 0.6 + t2.g * 0.4); c = mix(c * vec3(0.80, 0.86, 1.02), c * vec3(1.16, 1.08, 0.94), b); c *= 0.93 + 0.16 * smoothstep(0.4, 0.6, texture(grain, vec2(uv.x * 0.9, uv.y * 0.12)).b); c = mix(c, haze, d * 0.78); }
	if (ribbon > 0.5) { c *= 0.86 + 0.22 * step(0.0, sin(UV.x * 16.0)); }
	float fr = pow(1.0 - clamp(dot(NORMAL, VIEW), 0.0, 1.0), 2.4); vec3 dark = c * sh * mix(0.72, 1.0, smoothstep(0.25, 0.6, COLOR.a));
	if (look == 3) { vec2 h = mat2(vec2(0.707, 0.707), vec2(-0.707, 0.707)) * FRAGCOORD.xy / 6.0; dark = mix(dark, c * mix(sh, vec3(1.0), 0.45), step(length(fract(h) - 0.5), 0.27) * (1.0 - d)); }
	EMISSION = dark + hot * 0.8 + edge * fr * (look == 2 ? 0.75 : look == 4 ? 0.22 : 0.0) * (1.0 - d) + vec3(0.6, 0.15, 0.1) * blink; ALBEDO = max(c - dark, vec3(0.0)); ROUGHNESS = 1.0; METALLIC = 0.0;
}
void light() {
	float l = dot(NORMAL, LIGHT);
	if (LIGHT_IS_DIRECTIONAL) { float w = look == 4 ? 0.34 : 0.03; DIFFUSE_LIGHT += vec3(smoothstep(0.18 - w, 0.18 + w, l) * smoothstep(0.35, 0.65, ATTENUATION)); }
	else { DIFFUSE_LIGHT += LIGHT_COLOR * 0.25 * step(0.05, l * ATTENUATION); }
}
