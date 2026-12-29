shader_type sky;
// a clear day as it was photographed (upper half, models/photo/sky.webp), and in it the red slit that SEVER has cut: the nearer to him, the wider
uniform sampler2D pic : filter_linear, repeat_enable; uniform float yaw = 0.0; uniform float power = 1.0; uniform vec3 low : source_color = vec3(0.74, 0.81, 0.89); uniform float slit = 0.0; uniform vec3 at = vec3(0.35, 0.30, -0.9); uniform float dark = 0.0; uniform float white = 0.0;
void sky() {
	vec3 d = EYEDIR; vec2 uv = vec2(atan(d.x, -d.z) / 6.28318 + 0.5 + yaw, acos(clamp(d.y, -1.0, 1.0)) / 3.14159 * 32.0 / 17.0); vec3 c = textureLod(pic, vec2(uv.x, min(uv.y, 0.935)), 0.0).rgb; c = pow(c, vec3(1.6)) * 4.2 * power; float g_ = dot(c, vec3(0.33)); c = mix(vec3(g_), c, 1.0 - 0.5 * dark) * (1.0 - 0.45 * dark); c = max(c, vec3(0.0));
	c = mix(c, low, smoothstep(0.10, -0.03, d.y));
	if (slit > 0.0) { vec3 a = normalize(at); vec3 r = normalize(cross(a, vec3(0.18, 1.0, 0.0))); vec3 u = cross(r, a); vec2 p = vec2(dot(d, r), dot(d, u)); float on = step(0.0, dot(d, a)); float h = 0.05 + 0.26 * slit; float t = clamp(abs(p.y) / h, 0.0, 1.0); float w = 0.0016 + 0.010 * slit * (1.0 - t * t); float x = abs(p.x + 0.010 * sin(p.y * 31.0)); float in_ = step(abs(p.y), h);
		float red = on * slit * clamp(0.9 * exp(-x * 26.0) + 0.16 * exp(-x * 6.0), 0.0, 1.0) * exp(-max(0.0, abs(p.y) - h * 0.8) * 7.0); c = mix(c, vec3(0.95, 0.02, 0.05), red * 0.92);
		c += on * (vec3(1.0, 0.75, 0.65) * 5.0 * smoothstep(w, w * 0.3, x) * in_ + vec3(1.0, 0.06, 0.08) * (0.7 * exp(-x * 26.0)) * exp(-max(0.0, abs(p.y) - h * 0.8) * 9.0) * slit); }
	COLOR = mix(c, vec3(1.6), white);
}
