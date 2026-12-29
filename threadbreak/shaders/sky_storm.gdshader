shader_type spatial;
// The storm that eats the sky: black cloth torn to threads, boiling, with violet fire in it. UV.x = 1 is its front
render_mode unshaded, cull_disabled, fog_disabled, shadows_disabled, depth_draw_never;
#include "res://shaders/paint.gdshaderinc"
uniform float clock = 0.0; uniform float flash = 0.0; uniform float near_ = 0.0; uniform float layer = 0.0; varying vec2 q; 
void vertex() { q = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xy; }
void fragment() {
	float x = (UV.x - 1.0) * 62.0; float y = q.y; float t = clock + layer * 7.0; vec2 s = vec2(x * 0.020 - t * 0.055, y * 0.026 + 0.02 * sin(t * 0.7)); vec3 a = texture(grain, s).rgb; vec3 b = texture(grain, s * 2.7 + a.rg * 0.30 + vec2(-t * 0.07, t * 0.02)).rgb; vec3 st = texture(strokes, vec2(x * 0.045 - t * 0.06, y * 0.055) + a.r * 0.4).rgb;
	float n = a.r * 0.55 + b.g * 0.45; float front = 4.5 * (n - 0.5) * 2.2 + 1.8 * sin(y * 0.55 + t * 2.6 + layer * 2.0) + 1.1 * sin(y * 1.45 - t * 4.1); float e = -x + front - 5.5 + layer * 5.0;      // metres behind its edge
	float strand = smoothstep(0.60, 0.80, texture(grain, vec2(x * 0.012 - t * 0.10, y * 0.15 + layer)).b + 0.05) * smoothstep(-6.0, 1.0, e); float body = smoothstep(-0.6, 1.1, e + (st.r - 0.5) * 2.4); float k = max(body, strand * 0.85);
	vec3 c = mix(vec3(0.012, 0.006, 0.035), vec3(0.085, 0.030, 0.20), smoothstep(0.42, 0.72, n + (st.g - 0.5) * 0.3)); float rim = smoothstep(3.6, 0.0, abs(e - 0.7)); c += vec3(0.55, 0.10, 0.85) * rim * (0.35 + 0.65 * st.r) * (0.7 + near_); c += vec3(1.0, 0.20, 0.55) * smoothstep(1.0, 0.0, abs(e - 0.1)) * (0.5 + 0.9 * near_);
	float vein = smoothstep(0.030, 0.0, abs(b.b - 0.5 + 0.10 * sin(t * 1.3))) * smoothstep(0.52, 0.70, a.g); c += vec3(0.75, 0.45, 1.6) * vein * (0.35 + 2.4 * flash) * smoothstep(1.0, 5.0, e); c += vec3(0.30, 0.16, 0.55) * flash * smoothstep(0.35, 0.75, n);
	ALBEDO = c; ALPHA = clamp(k, 0.0, 1.0) * smoothstep(0.0, 0.10, UV.x + 0.02) * mix(1.0, 0.80, layer); }
