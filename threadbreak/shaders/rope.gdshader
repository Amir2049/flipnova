shader_type spatial;
// A rope as thick as an arm: three strands laid round each other. It frays where he cuts it, and what is left of it can be seen
render_mode cull_back;
uniform vec3 tint : source_color = vec3(0.62, 0.47, 0.29); uniform vec3 deep : source_color = vec3(0.16, 0.10, 0.06); uniform vec3 hot : source_color = vec3(1.0, 0.72, 0.30);
uniform float len = 20.0; uniform float left = 1.0; uniform float glow = 0.0; uniform float at = 2.4; uniform float cut = 0.0; uniform float hum = 0.0; uniform float thick = 0.2;      // metres; how much is left; the call to hit it; where it frays; 1 = torn: the end is a brush
varying float m; varying float wound;
void vertex() {
	m = UV.y * len; float d = abs(m - at); wound = smoothstep(1.6, 0.1, d) * (1.0 - left); float a = UV.x * 6.2832; float thin = 1.0 - 0.55 * wound; float hair = wound * 0.7 * pow(abs(sin(a * 4.0 + m * 9.0)), 6.0);
	float brush = cut * smoothstep(1.1, 0.0, m); VERTEX.x += hum * (1.0 - cut) * sin(m * 1.1 - TIME * 46.0) * smoothstep(0.0, 1.6, m) * exp(-0.10 * m) / thick;      // hit, it sings like a string
	VERTEX.xz *= thin + hair + brush * (0.4 + 1.6 * pow(abs(sin(a * 4.0)), 5.0));
}
void fragment() {
	float s = fract(UV.x * 3.0 + m * 1.35); float ridge = sin(s * 3.1416); float fibre = 0.5 + 0.5 * sin((UV.x * 60.0 + m * 26.0) + sin(m * 7.0) * 1.5);
	vec3 c = mix(deep, tint, pow(ridge, 0.6) * (0.72 + 0.28 * fibre)); float band = smoothstep(4.9, 4.7, m) * smoothstep(0.1, 0.3, m);
	ALBEDO = mix(c, c * vec3(1.15, 0.9, 0.75), wound); ROUGHNESS = 0.85; EMISSION = hot * band * (0.32 * glow * (0.35 + 0.65 * ridge) + wound * 0.35 * ridge);
}
