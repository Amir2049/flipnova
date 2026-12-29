shader_type spatial;
// The sea under the sky: cloth again, long folds that move, the colours of the evening in it, a road of light from the moon, small stars that swim. cloud: high up it is a floor of clouds
render_mode unshaded, cull_disabled, fog_disabled, shadows_disabled;
#include "res://shaders/paint.gdshaderinc"
uniform float clock = 0.0; uniform float cloud = 0.0; uniform vec3 deep : source_color = vec3(0.05, 0.10, 0.42); uniform vec3 shine : source_color = vec3(0.10, 0.75, 0.80); uniform vec3 low_ : source_color; uniform vec3 disc : source_color; uniform float moon_x = 40.0; uniform float wake = 1.0; uniform float chase = 0.0; uniform float cool = 0.0; uniform float edge = -90.0; uniform vec4 stir = vec4(0.0);
varying vec3 wp;
void vertex() { wp = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; float a = smoothstep(60.0, 0.0, -wp.z); VERTEX.y += (0.55 * sin(wp.x * 0.16 + clock * 0.9 + wp.z * 0.10) + 0.35 * sin(wp.x * 0.37 - clock * 1.3 + wp.z * 0.23)) * a * (1.0 + cloud); wp = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; }
void fragment() {
	vec2 q = wp.xz; float dist = -(VIEW_MATRIX * vec4(wp, 1.0)).z; float away = clamp((dist - 24.0) / 95.0, 0.0, 1.0); vec3 st = texture(strokes, q * vec2(0.040, 0.085) + vec2(clock * 0.008, 0.0)).rgb; vec3 g = texture(grain, q * vec2(0.011, 0.030) + vec2(clock * 0.006, clock * 0.004)).rgb; vec3 g2 = texture(grain, q * vec2(0.035, 0.095) - vec2(clock * 0.010, 0.0)).rgb;
	float fold = 0.5 + 0.5 * sin(q.y * 0.55 + (g.r - 0.5) * 9.0 + clock * 0.5 + q.x * 0.04); float crest = smoothstep(0.62, 0.95, fold * 0.7 + g2.g * 0.45 + (st.r - 0.5) * 0.4);
	vec3 c = mix(deep, shine, smoothstep(0.25, 0.85, g.r * 0.6 + fold * 0.4) * 0.55); c = mix(c, mix(shine, vec3(1.0), 0.35), crest * 0.55); c = mix(c, low_, smoothstep(0.15, 1.0, away) * 0.80);
	float road = exp(-pow((q.x - CAMERA_POSITION_WORLD.x - moon_x * (dist / 134.0)) / (4.0 + dist * 0.11), 2.0)); c = mix(c, disc, road * smoothstep(0.40, 0.72, g2.r * 0.6 + st.g * 0.45) * 0.95); 
	vec2 id = floor(q * vec2(0.55, 0.42) + vec2(clock * 0.10, 0.0)); vec2 f = fract(q * vec2(0.55, 0.42) + vec2(clock * 0.10, 0.0)) - 0.5; float h = fract(sin(dot(id, vec2(127.1, 311.7))) * 43758.5); c += mix(vec3(1.0, 0.8, 0.45), vec3(0.6, 0.95, 1.0), fract(h * 9.0)) * step(0.80, h) * smoothstep(0.17, 0.02, length(f * vec2(1.0, 1.0))) * (0.5 + 0.5 * sin(clock * 3.0 + h * 80.0)) * (1.0 - cloud) * (1.0 - away) * 1.1;
	if (stir.w > 0.0) { float r = length((q - stir.xy) * vec2(1.0, 1.6)); c = mix(c, vec3(0.95, 1.0, 1.0), smoothstep(1.6, 0.0, abs(r - stir.z) + (st.r - 0.5) * 2.0) * stir.w * 0.8); }
	vec3 cl = mix(mix(low_, disc, 0.45), haze, smoothstep(0.3, 0.8, g.r * 0.6 + g2.g * 0.4)); cl = mix(cl, vec3(1.0, 0.97, 0.95), crest * 0.5); c = mix(c, cl, cloud);
	c = mix(c, vec3(dot(c, vec3(0.30, 0.55, 0.15))) * vec3(0.86, 0.66, 1.36), cool);
	float sx = (q.x - CAMERA_POSITION_WORLD.x) / max(dist, 1.0) * 134.0; c = mix(c, mix(vec3(0.05, 0.02, 0.13), vec3(0.30, 0.08, 0.42), crest), smoothstep(4.0, -16.0, sx - edge + (g.r - 0.5) * 40.0) * chase * 0.9);      // under the storm it is dark
	float lum = dot(c, vec3(0.25, 0.6, 0.15)); c = mix(mix(vec3(0.02, 0.03, 0.12), vec3(0.42, 0.46, 0.86), lum), c, wake); ALBEDO = c * (1.0 + (st.g - 0.5) * 0.16); ALPHA = smoothstep(1.0, 0.86, away);
}
