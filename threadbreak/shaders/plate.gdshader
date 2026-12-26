shader_type spatial;
// The far picture: the hall, built and lit in Blender (tools/blender/hall.py), kept as two lights: cold = the moon through the windows, warm = furnace and molten iron. Here the two are mixed live, so that the hall can flare, burn and go cold. What glows in it flows and breathes.
render_mode unshaded, fog_disabled, shadows_disabled, cull_disabled;
uniform sampler2D cold : source_color, filter_linear_mipmap, repeat_enable; uniform sampler2D warm : source_color, filter_linear_mipmap, repeat_enable; uniform sampler2D grain : repeat_enable, filter_linear_mipmap;
uniform vec3 cold_k = vec3(1.0); uniform vec3 warm_k = vec3(1.0); uniform float gain = 1.0; uniform float flare = 0.0; uniform float shift = 0.0; uniform vec2 tile = vec2(1.0, 0.0); uniform vec3 foot = vec3(0.012, 0.018, 0.026); uniform float foot_h = 0.0; uniform float edge = 0.0;      // edge: the sides of the picture crumble away, so that the one behind it takes over
void fragment() {
	if (edge > 0.0) { float e = min(UV.x, 1.0 - UV.x) / edge; if (e < 1.0 && texture(grain, UV * vec2(5.0, 2.3)).r * 0.8 + 0.2 * fract(52.98 * fract(dot(floor(FRAGCOORD.xy), vec2(0.0671, 0.00584)))) > e) { discard; } }
	vec2 u = UV; if (tile.y > 0.5) { float t = u.x * tile.x + shift; u.x = 1.0 - abs(fract(t * 0.5) * 2.0 - 1.0); }
	vec3 w = texture(warm, u).rgb; float l = max(w.r, w.g); float hot = smoothstep(0.55, 0.95, l);
	float run = texture(grain, vec2(u.x * 9.0, u.y * 2.2 - TIME * 0.16)).g; float beat = 0.94 + 0.06 * sin(TIME * 2.1) + 0.05 * (texture(grain, vec2(TIME * 0.11, 0.3)).r - 0.5);
	vec2 s = u + hot * vec2(0.0); w = texture(warm, s).rgb * (beat + flare) * mix(1.0, 0.86 + 0.30 * run, hot);
	vec3 c = texture(cold, u).rgb * cold_k + w * warm_k; c *= gain; c = mix(c, foot, smoothstep(1.0 - foot_h, 1.0, u.y) * step(0.001, foot_h)); ALBEDO = c;
}
