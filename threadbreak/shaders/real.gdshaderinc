// THE REAL WORLD (12.0): photographed surfaces (tools/photo_pack.py, docs/PHOTO_SOURCES.md) on whatever stands in the duel and on the way to it.
// UV2.x says what a face is: 10 to 17 a house front, 20 to 27 a surface, 30 a lamp; below 5 the older models of tools/blender/rift.py. UV2.y: how wet it can get. In a house front COLOR is no colour: r how light the wall is, g how many windows are lit, b where the picture begins, a which front (added)
uniform sampler2DArray face_a : source_color, filter_linear_mipmap_anisotropic, repeat_enable; uniform sampler2DArray face_d : filter_linear_mipmap, repeat_enable; uniform sampler2DArray ground_a : source_color, filter_linear_mipmap_anisotropic, repeat_enable; uniform sampler2DArray ground_d : filter_linear_mipmap, repeat_enable;
uniform sampler2D grain : filter_linear_mipmap, repeat_enable; uniform vec3 tint : source_color = vec3(1.0); uniform float wet = 1.0; uniform float lit = 1.0; uniform float hot = 0.0; uniform float clock = 0.0; uniform vec3 far_ : source_color = vec3(0.16, 0.17, 0.24);
uniform vec4 cutu = vec4(0.0); uniform vec4 scar[6]; uniform float scars = 0.0; uniform float half_ = 0.0; uniform float mist = 0.0; uniform float mend = 0.0; uniform float border = 0.0; uniform float tube = 0.0; uniform float ink = 0.0; uniform float shake = 0.0; uniform float crowd = 0.0; const float DAY = 1.0;      // DAY: the sun is up, no window is lit, glass shows the sky, roofs are dry
varying vec4 cut_; varying vec3 wp; varying vec3 lp; varying vec3 ln; varying vec3 wn; varying vec3 ta; varying vec3 tb;
const float FT[8] = float[](22.0, 40.0, 40.0, 28.0, 34.0, 34.0, 22.0, 54.0); const float GT[8] = float[](4.0, 4.0, 2.2, 3.0, 4.0, 3.0, 0.6, 1.2);
void vertex() {
	float sc = length(MODEL_MATRIX[0].xyz); lp = VERTEX * sc; cut_ = INSTANCE_CUSTOM + cutu; cut_.z *= sc; ln = NORMAL; vec3 a = abs(NORMAL); vec3 t; vec3 b;
	if (a.y > max(a.x, a.z)) { t = vec3(1, 0, 0); b = vec3(0, 0, -1); } else if (a.x > a.z) { t = vec3(0, 0, -sign(NORMAL.x)); b = vec3(0, 1, 0); } else { t = vec3(sign(NORMAL.z), 0, 0); b = vec3(0, 1, 0); }
	VERTEX.y += shake * 0.05 * sin(clock * 60.0 + VERTEX.x); wp = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; mat3 m = mat3(MODEL_MATRIX) / sc; wn = m * NORMAL; ta = m * t; tb = m * b;
}
void fragment() {
	float off_ = dot(lp.xy, cut_.xy) - cut_.z; float day = tube > 0.0 ? 0.0 : DAY; float glass = 0.0;
#ifndef WHOLE
	if (off_ < 0.0) { discard; }
	if (half_ != 0.0) { vec3 e_ = CAMERA_POSITION_WORLD; float xs = e_.x + (wp.x - e_.x) * e_.z / max(1.0, e_.z - wp.z); if ((xs - border) * half_ < 0.0) { discard; } }
#endif
	float k = UV2.x; vec3 a = abs(ln); bool up = a.y > max(a.x, a.z); vec2 q = up ? lp.xz : a.x > a.z ? vec2(-lp.z * sign(ln.x), -lp.y) : vec2(lp.x * sign(ln.z), -lp.y);
	vec3 c; vec4 d; vec3 glow = vec3(0.0); float metal = 0.0; float rough; vec3 col = crowd > 0.5 && UV2.x > 19.0 && UV2.x < 29.0 ? vec3(0.72, 0.78, 0.90) : COLOR.rgb; float bump = 1.0; float old = step(k, 5.0);
	if (k > 9.5 && k < 18.0) {
		int i = int(mod(k - 10.0 + floor(COLOR.a * 7.99) + 0.5, 8.0)); vec2 uv = q / FT[i] + vec2(floor(col.b * 6.0 + 0.01) / 6.0, 0.0); c = texture(face_a, vec3(uv, float(i))).rgb; d = texture(face_d, vec3(uv, float(i))); float e = clamp((d.a - 0.25) / 0.75, 0.0, 1.0); float dirt = texture(grain, q * 0.011 + col.b).r;
		glow = mix(c, vec3(1.0, 0.74, 0.40) * dot(c, vec3(0.5)), 0.82) * e * lit * (0.35 + 3.2 * col.g); if (i == 7) { c = vec3(0.05, 0.055, 0.07) + c * 0.2; } c *= (0.65 + 0.7 * col.r) * (0.7 + 0.6 * dirt); rough = d.b;
		if (day > 0.5) { glow *= 0.05; glass = smoothstep(0.02, 0.30, e); float g_ = dot(c, vec3(0.3, 0.6, 0.1)); vec3 own = pow(max(c, vec3(0.0)), vec3(1.05)) * 1.15; float w_ = fract(col.b * 5.3 + 0.07); own = mix(vec3(dot(own, vec3(0.33))), own, 1.35) * (w_ < 0.34 ? vec3(1.0, 0.97, 0.90) : w_ < 0.6 ? vec3(0.62, 0.70, 0.78) : w_ < 0.8 ? vec3(0.98, 0.72, 0.60) : vec3(0.72, 0.80, 0.76)) * (0.78 + 0.35 * fract(col.b * 9.1));      // the walls keep the colours they were photographed in
			c = mix(own, vec3(0.07, 0.11, 0.16), glass); rough = mix(rough, 0.12, glass); } }
	else if (k > 29.0) { c = vec3(0.0); d = vec4(0.5, 0.5, 0.5, 0.25); glow = col * COLOR.a * 6.0 * lit; rough = 0.5; }
	else {
		int i = k > 19.0 ? int(k - 20.0 + 0.5) : k > 3.0 ? 3 : up && ln.y > 0.0 ? 0 : 1; vec2 uv = q / GT[i]; c = texture(ground_a, vec3(uv, float(i))).rgb; c = mix(dot(c, vec3(0.3, 0.6, 0.1)) * vec3(0.96, 1.0, 1.05), c, 0.30); if (i == 1 || i == 2) { c *= vec3(0.95, 0.98, 1.02); } float mean_ = dot(textureLod(ground_a, vec3(uv, float(i)), 9.0).rgb, vec3(0.3, 0.6, 0.1)); c *= pow(clamp(dot(c, vec3(0.3, 0.6, 0.1)) / max(0.01, mean_), 0.3, 2.2), 1.1); d = texture(ground_d, vec3(uv, float(i))); metal = clamp((d.a - 0.25) / 0.75, 0.0, 1.0) * 0.8; rough = d.b; float big = texture(grain, wp.xz * 0.021 + wp.y * 0.017).r; float mid = texture(grain, q * 0.07).g; c *= (0.72 + 0.4 * big + 0.16 * mid);
		if (old > 0.5) { float l_ = dot(col, vec3(0.33)); c *= mix(vec3(0.55), mix(vec3(l_), col, 0.35) * 2.2, 0.75); if (k > 1.8 && k < 2.4) { glow = mix(col, vec3(1.0, 0.8, 0.55) * l_, 0.5) * 2.4 * (1.0 + hot); c = vec3(0.0); } } else { c *= col; }
		if (day > 0.5 && old < 0.5) { c = pow(c, vec3(0.78)) * (crowd > 0.5 ? vec3(0.86, 0.85, 0.82) : vec3(0.80, 0.79, 0.76)); } float w_ = wet * (old > 0.5 ? 1.0 : UV2.y) * (day > 0.5 ? 0.12 : 1.0); if (ln.y > 0.7) { float pool = smoothstep(0.50, 0.60, big * 0.75 + mid * 0.25) * w_; c *= mix(1.0 - 0.25 * w_, 0.42, pool); rough = mix(rough * (1.0 - 0.38 * w_), 0.10, pool); bump = 1.0 - pool; metal *= 1.0 - pool; if (old < 0.5 && k < 20.5) { c *= 0.45 + 0.55 * smoothstep(-9.5, -7.6, lp.z); } }
		else { float run = smoothstep(0.42, 0.85, texture(grain, vec2(q.x * 0.55, q.y * 0.035)).r * 0.7 + mid * 0.3); c *= 1.0 - 0.32 * run; if (old < 0.5 && lp.y > 0.0) { c *= 0.50 + 0.50 * smoothstep(0.0, 0.8, lp.y); } rough *= 1.0 - 0.35 * run * w_; } }
	c *= tint; vec2 nn = (d.rg * 2.0 - 1.0) * bump; vec3 n = normalize(wn + (ta * nn.x + tb * nn.y)); if (!FRONT_FACING) { n = -n; }
	NORMAL = normalize((VIEW_MATRIX * vec4(n, 0.0)).xyz); ALBEDO = c; ROUGHNESS = clamp(rough, 0.04, 1.0); METALLIC = metal; SPECULAR = 0.5;
	if (ink > 0.5) { ALBEDO = vec3(0.80, 0.82, 0.86) * (0.7 + 0.5 * dot(c, vec3(0.6))); ROUGHNESS = 0.7; glow *= 0.0; METALLIC = 0.0; }
	float dd = mist * smoothstep(-8.0, -34.0, wp.z) * 0.0; if (tube > 0.0) { dd = pow(clamp((-wp.z - 6.0) / tube, 0.0, 1.0), 0.75); }
	vec3 em = glow * (1.0 - 0.6 * dd) + c * hot * 0.5; ALBEDO *= 1.0 - dd; em += far_ * dd;
#ifndef WHOLE
	if (cut_.w > 0.0) { vec3 heat = mix(vec3(1.0, 0.10, 0.12), vec3(0.12, 0.75, 0.95), mend); if (!FRONT_FACING) { ALBEDO = vec3(0.10, 0.105, 0.12) * (0.4 + 0.6 * step(0.12, fract(lp.y / 3.4))); ROUGHNESS = 0.9; em = heat * cut_.w * exp(-off_ * 0.42) * 0.9; } em += heat * exp(-off_ * 1.1) * cut_.w * 1.4 + vec3(1.0, 0.85, 0.80) * smoothstep(0.35, 0.0, off_) * cut_.w * 2.0; }
#endif
	if (scars > 0.0) { for (int i = 0; i < 6; i++) { if (scar[i].w > 0.0) { float s_ = abs(dot(wp.xy, scar[i].xy) - scar[i].z); em += (vec3(1.0, 0.9, 0.86) * smoothstep(0.07, 0.03, s_) * 2.0 + vec3(1.0, 0.10, 0.14) * exp(-s_ * 3.5)) * scar[i].w; } } }
	EMISSION = em;
}
