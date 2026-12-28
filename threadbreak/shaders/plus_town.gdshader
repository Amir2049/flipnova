shader_type spatial;
// PAINT+, what stands far behind (houses, reels, columns): the same things as in plus.gdshader, painted more simply. One look into the noise, no shadow, the sun worked out here: on a phone this is most of the picture.
render_mode unshaded, shadows_disabled, fog_disabled;
uniform vec3 pal[16] : source_color; uniform float crowd = 0.0; uniform float cheer = 0.0;      // the guests in the boxes: they lean, and jump in their seats when something great happens
#include "res://shaders/paint.gdshaderinc"
varying vec2 uv; varying vec3 up; varying vec3 key; varying vec4 air; varying flat float seed; varying flat int k; varying float open; varying vec3 at;
void vertex() {
	if (crowd > 0.5) { float s = INSTANCE_CUSTOM.x; float h = min(VERTEX.y, 2.4); VERTEX.x += h * (0.05 * sin(TIME * (0.7 + s) + s * 40.0) + 0.16 * cheer * sin(TIME * (9.0 + s * 4.0) + s * 20.0)); VERTEX.y += cheer * 0.55 * abs(sin(TIME * (7.0 + s * 3.0) + s * 30.0)) * step(VERTEX.y, 8.0); }
	vec3 wp = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; vec3 n = normalize((MODEL_MATRIX * vec4(NORMAL, 0.0)).xyz); seed = INSTANCE_CUSTOM.x; k = int(UV.x * 16.0); vec3 q = VERTEX + seed * 17.0; vec3 h = abs(NORMAL); uv = h.y > 0.62 ? q.xz : h.x > 0.62 ? q.zy : q.xy; vec4 vc = COLOR; if (vc.r + vc.g > 1.9) { vc = vec4(0.0, 0.0, 0.0, 1.0); }
	open = smoothstep(0.10, 0.85, vc.a); up = mix(bounce, shade, smoothstep(-0.55, 0.45, n.y)) * mix(0.50, 1.06, open); key = sunny * smoothstep(0.02, 0.34, dot(n, pl_toward)) * mix(0.62, 1.0, open) * (vec3(0.92) - shade * 0.80) * 0.94; COLOR = vec4(vc.r, vc.g, UV.y, 1.0);
	at = wp; float d = clamp((-5.0 - wp.z) / 52.0, 0.0, 1.0); d = 0.34 + 0.60 * pow(d, 0.60);      // 5.1: air lies on everything behind him, one quiet value
	 vec2 c = wp.xy - CAMERA_POSITION_WORLD.xy; float mist = d * smoothstep(4.0, -22.0, c.y); air.rgb = mix(haze, low, clamp(mist * 1.1 + 0.35 * exp(-length(c - vec2(9.0, 4.0)) * 0.06), 0.0, 1.0)); air.a = clamp(d * 0.92 + mist * 0.40, 0.0, 0.97);
}
void fragment() {
	vec3 st = texture(strokes, (k == 2 ? uv.yx : uv) * 0.066 + seed).rgb; vec3 g = vec3(st.b, st.g, st.r); vec3 c = pal[k] * (1.0 + (COLOR.b - 0.5) * 0.22 + (seed - 0.5) * 0.16);
	if (k == 1 || k == 2) { vec2 s = k == 1 ? vec2(0.92, 0.36) : vec2(0.62, 0.46); vec2 b = uv / s; float r = floor(b.y); b.x += 0.5 * mod(r, 2.0); vec2 f = fract(b); float v = fract(sin(dot(vec2(floor(b.x), r), vec2(12.9, 78.2))) * 437.5); float fade = smoothstep(0.32, 0.08, fwidth(uv.y) + fwidth(uv.x)); c *= 1.0 + ((v - 0.5) * 0.34 - 0.20 * smoothstep(0.24, 0.02, f.y)) * fade; }
	c *= mix(vec3(0.88, 0.94, 1.04), vec3(1.10, 1.03, 0.93), smoothstep(0.30, 0.70, g.r)) * (1.0 + (st.r - 0.5) * 0.44) * (1.0 + (st.g - 0.5) * 0.16); c = mix(c, min(c * 1.7 + 0.08, vec3(1.0)), COLOR.r * 0.30); c *= 1.0 - 0.30 * COLOR.g * g.g;
	vec3 sun = key * cook(at, st.r); vec3 o = c * (up + sun); if (k == 6) { o = c * (up * 0.6 + sun * 1.3 + sunny * 0.10); } if (k == 11) { o = mix(o, night, 0.35); }
	if (k == 10) { o = step(0.30, fract(COLOR.b * 7.3 + seed * 3.1)) > 0.5 ? pal[10] * (0.92 + 0.30 * g.r) : pal[11] * 0.55; }
	ALBEDO = mix(o, air.rgb, air.a);
}
