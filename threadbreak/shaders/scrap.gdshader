shader_type spatial;
// Pieces of metal that fly, bounce and lie about. They glow amber, not red: red is kept for what hurts. COLOR.a = how hot (1 = just torn off).
uniform float metal = 0.35;
void fragment() { float t = COLOR.a; ALBEDO = COLOR.rgb * (1.0 - 0.6 * t); ROUGHNESS = 0.55; METALLIC = metal; EMISSION = vec3(1.05, 0.36, 0.08) * smoothstep(0.02, 0.6, t) + vec3(0.5, 0.45, 0.10) * smoothstep(0.55, 1.0, t); }
