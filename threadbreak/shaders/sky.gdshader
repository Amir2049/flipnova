shader_type sky;
uniform vec3 low : source_color = vec3(0.42, 0.24, 0.12); uniform vec3 mid : source_color = vec3(0.10, 0.17, 0.22); uniform vec3 high : source_color = vec3(0.015, 0.03, 0.05);
void sky() { float y = EYEDIR.y; vec3 c = mix(mid, high, smoothstep(0.05, 0.6, y)); c = mix(c, low, smoothstep(0.28, -0.05, y) * (0.35 + 0.65 * smoothstep(0.2, 1.0, -EYEDIR.z))); COLOR = c; }
