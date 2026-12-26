shader_type spatial;
// Old industrial metal. One material family per set of numbers: paint over steel, bare steel, rust, brass. COLOR.r = this is an edge that people and machines rub against (made by kit.gd), COLOR.g = dirt that gathers, COLOR.a = how open to the light this place is (1 = all of it; baked by tools/blender/forge.py).
// grain: r = large clouds, g = small spots, b = long thin scratches (along u)
render_mode cull_back;
uniform vec3 tint : source_color = vec3(0.14, 0.23, 0.29);      // the paint
uniform vec3 bare : source_color = vec3(0.42, 0.47, 0.50);      // what is under it
uniform vec3 rust : source_color = vec3(0.24, 0.12, 0.06);
uniform float panel = 2.0;        // size of a plate, 0 = no plates
uniform float rusty = 0.4;
uniform float worn = 0.6;
uniform float rough = 0.56;
uniform float chip = 1.0;         // how much paint has fallen off in flakes
uniform float metal = 0.0;
uniform float track = 0.0;        // a floor on which wheels run
uniform bool local = false;       // for things that move: the pattern sticks to them
uniform vec3 hot : source_color = vec3(0.0);      // added light: a blow, heat
uniform float relief = 1.0;       // how deep chips, scratches and rust are
uniform float near = 1.0;         // 0 = far away: no bolts, no bumps
// WET FLOOR: it mirrors the far picture. The ray is worked out (a plane, one step), so it costs two looks into a texture and works on every phone
uniform float wet = 0.0; uniform vec3 far_at = vec3(0.0, 0.0, -38.0); uniform vec2 far_size = vec2(118.0, 52.9); uniform sampler2D far_cold : source_color, filter_linear_mipmap; uniform sampler2D far_warm : source_color, filter_linear_mipmap; uniform vec3 far_ck = vec3(0.0); uniform vec3 far_wk = vec3(0.0);
uniform sampler2D grain : repeat_enable, filter_linear_mipmap;
varying vec3 wp; varying vec3 wn;
void vertex() {
	if (local) { wp = VERTEX; wn = NORMAL; }
	else { wp = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; wn = normalize((MODEL_MATRIX * vec4(NORMAL, 0.0)).xyz); }
}
void fragment() {
	vec3 n = normalize(wn); vec3 a = abs(n); vec2 uv; vec3 T, B;
	if (a.y > 0.6) { uv = wp.xz; T = vec3(1.0, 0.0, 0.0); B = vec3(0.0, 0.0, 1.0); }
	else if (a.x > 0.6) { uv = wp.zy; T = vec3(0.0, 0.0, 1.0); B = vec3(0.0, 1.0, 0.0); }
	else { uv = wp.xy; T = vec3(1.0, 0.0, 0.0); B = vec3(0.0, 1.0, 0.0); }
	vec3 t1 = texture(grain, uv * 0.043).rgb, t2 = near < 0.5 ? t1.gbr : texture(grain, uv * 0.27 + 0.37).rgb; vec2 bump = vec2(0.0);
	float seam = 0.0, bolt = 0.0, per = 0.5, close = near * clamp(1.6 - fwidth(uv.x + uv.y) * 14.0, 0.0, 1.0);
	if (panel > 0.0) {
		vec2 c = uv / panel; vec2 id = floor(c); per = fract(sin(dot(id, vec2(12.98, 78.23))) * 437.5); vec2 q = fract(c); vec2 e = min(q, 1.0 - q) * panel; vec2 s = sign(q - 0.5);
		float d = min(e.x, e.y); seam = smoothstep(0.05, 0.018, d); bump += (e.x < e.y ? vec2(s.x, 0.0) : vec2(0.0, s.y)) * smoothstep(0.11, 0.03, d) * 0.55;
		vec2 k = e - 0.17; float r = length(k); bolt = smoothstep(0.062, 0.045, r) * close; bump += -s * k / 0.062 * bolt * 0.8;
	}
	float edge = clamp(COLOR.r * 1.15 - 0.35 + 0.55 * t2.g, 0.0, 1.0) * worn; float chips = smoothstep(0.66, 0.74, t2.g * 0.62 + t1.r * 0.42) * worn * chip;
	float scratch = 0.0; if (n.y > 0.6 && track > 0.01) { float w = track * (smoothstep(0.55, 0.25, abs(abs(wp.z + 0.2) - 1.2)) * 0.9 + 0.12); scratch = smoothstep(0.60, 0.80, texture(grain, vec2(wp.x * 0.016, wp.z * 0.62)).b) * w; }
	float steel = clamp(edge + chips * 0.8 + scratch * 0.7 + bolt * 0.35, 0.0, 1.0);
	float ru = smoothstep(0.60 - rusty * 0.28, 0.80 - rusty * 0.12, t1.r * 0.62 + t2.r * 0.30 + seam * 0.16 + COLOR.g * 0.25) * step(0.01, rusty) * (1.0 - steel * 0.7);
	vec3 c = tint * (0.86 + 0.26 * per) * (0.84 + 0.32 * t2.r); c = mix(c, bare * (0.75 + 0.4 * t2.b), steel); c = mix(c, rust * (0.7 + 0.7 * t2.g), ru * 0.85);
	c *= (1.0 - 0.55 * seam) * (1.0 - 0.45 * COLOR.g);
	float open = COLOR.a; c *= mix(0.30, 1.0, open); AO = open; AO_LIGHT_AFFECT = 0.35; ALBEDO = c; ROUGHNESS = clamp(mix(mix(rough, 0.40, steel), 0.86, ru) + 0.12 * (t2.r - 0.5), 0.2, 0.95); METALLIC = mix(mix(metal, 0.75, steel), 0.0, ru); SPECULAR = 0.42;
	if (near > 0.5) {      // RELIEF (a normal map out of the height): paint is thick, chips and scratches lie deeper, rust swells
		float h = (-0.011 * clamp(edge * 0.3 + chips + scratch * 0.6, 0.0, 1.0) + 0.007 * ru * (0.4 + t2.g) + 0.004 * t2.r) * close * relief; vec3 px = dFdx(wp), py = dFdy(wp); vec3 r1 = cross(py, n), r2 = cross(n, px); float det = dot(px, r1);
		vec3 g = sign(det) * (dFdx(h) * r1 + dFdy(h) * r2); n = normalize(abs(det) * n - g + n * 1e-7);
	}
	vec3 m = normalize(n + (T * bump.x + B * bump.y) * close); NORMAL = normalize((local ? MODEL_NORMAL_MATRIX * m : m)); NORMAL = normalize((VIEW_MATRIX * vec4(NORMAL, 0.0)).xyz);
	EMISSION = hot;
	if (wet > 0.01 && n.y > 0.6) {
		vec3 V = normalize(wp - CAMERA_POSITION_WORLD); float film = smoothstep(0.30, 0.62, t1.r * 0.8 + 0.25 * t2.r) * (1.0 - 0.7 * seam); vec3 r = reflect(V, normalize(vec3((t2.r - 0.5) * 0.10, 1.0, (t2.g - 0.5) * 0.05))); float t = (far_at.z - wp.z) / min(r.z, -0.01); vec3 h = wp + r * t; vec2 q = vec2((h.x - far_at.x) / far_size.x + 0.5, 0.5 - (h.y - far_at.y) / far_size.y);
		float lod = mix(6.0, 3.2, film); vec3 m2 = textureLod(far_cold, q, lod).rgb * far_ck + textureLod(far_warm, q, lod).rgb * far_wk; float fr = 0.10 + 0.90 * pow(1.0 - clamp(-V.y, 0.0, 1.0), 3.0); EMISSION += m2 * fr * wet * mix(0.35, 1.0, film); ALBEDO *= mix(1.0, 0.62, film * wet); ROUGHNESS = mix(ROUGHNESS, 0.22, film * wet);
	}
}
