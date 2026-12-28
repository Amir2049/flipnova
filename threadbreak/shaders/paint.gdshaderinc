// What all painted things of PAINT share: the light of the place (written by view/light.gd, one set for everything), the strokes of the brush, and what stands between the sun and the thing.
#define shade pl_shade
#define bounce pl_bounce
#define haze pl_haze
#define low pl_low
#define sunny pl_sunny
#define night pl_night
global uniform vec3 pl_shade; global uniform vec3 pl_bounce; global uniform vec3 pl_haze; global uniform vec3 pl_low; global uniform vec3 pl_sunny; global uniform vec3 pl_night; global uniform vec3 pl_toward;
global uniform vec4 pl_air;       // x = clouds that pass over the roofs, y = tall windows whose light lies on the floor, z = how dark it is outside the lamps, w = time
global uniform vec4 pl_king; global uniform vec4 pl_me;      // the two lamps of the theatre: where, how wide, how strong
uniform sampler2D strokes : repeat_enable, filter_linear_mipmap; uniform sampler2D grain : repeat_enable, filter_linear_mipmap;
// how much of the sun (in the hall: of the lamps) comes here. Everything along the light falls on one point of a sheet, so floor, wall and man have the same edge of a shadow
float cook(vec3 wp, float brush) {
	vec2 q = wp.xy - pl_toward.xy * (wp.z / pl_toward.z); float k = 1.0; float r = (brush - 0.5);
	if (pl_air.x > 0.01) { k *= mix(1.0, 0.30 + 0.70 * smoothstep(0.43, 0.55, texture(grain, q * vec2(0.0062, 0.0098) + vec2(pl_air.w * 0.0045, 0.0)).r + r * 0.07), pl_air.x); }
	if (pl_air.y > 0.01) { vec2 w = q / vec2(13.0, 19.0) + r * 0.012; vec2 f = fract(w) - 0.5; float top = 0.36 - max(0.0, f.y - 0.18) * max(0.0, f.y - 0.18) * 3.4; float in_ = smoothstep(top + 0.012, top - 0.012, abs(f.x)) * smoothstep(0.462, 0.445, abs(f.y)); vec2 b = abs(fract(vec2(f.x * 4.17 + 0.5, f.y * 5.5 + 0.5)) - 0.5); in_ *= smoothstep(0.045, 0.085, b.x) * smoothstep(0.035, 0.065, b.y); k *= mix(1.0, 0.14 + 0.86 * in_, pl_air.y); }
	if (pl_air.z > 0.01) { vec2 L = pl_toward.xy; vec2 a = q - pl_king.xy; vec2 m = q - pl_me.xy; float s = pl_king.w * smoothstep(1.05, 0.93, length(a) / pl_king.z + r * 0.05) + pl_me.w * smoothstep(1.08, 0.90, length(m) / pl_me.z + r * 0.06); k *= mix(1.0, min(0.20 + s, 1.25), pl_air.z); }
	return k; }
