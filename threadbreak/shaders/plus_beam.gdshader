shader_type spatial;
// PAINT+: a shaft of evening light. A long quad, brightest at its head, with a few brush hairs and slow dust in it
render_mode unshaded, blend_add, cull_disabled, depth_draw_never, shadows_disabled, fog_disabled;
uniform vec3 tint : source_color = vec3(1.0, 0.85, 0.6); uniform float power = 0.22; uniform sampler2D grain : repeat_enable, filter_linear_mipmap; varying float sd;
void vertex() { sd = INSTANCE_CUSTOM.x; }
void fragment() { float x = abs(UV.x - 0.5) * 2.0; float g = texture(grain, vec2(UV.x * 0.10 + sd * 5.0, UV.y * 0.02 + TIME * 0.006)).b; float g2 = texture(grain, vec2(UV.x * 0.3, UV.y * 0.8 - TIME * 0.02) + sd).g; float a = smoothstep(1.0, 0.25, x + (g - 0.5) * 0.5) * smoothstep(0.0, 0.10, UV.y) * pow(1.0 - UV.y, 1.3) * (0.65 + 0.7 * smoothstep(0.4, 0.65, g)) * (0.8 + 0.5 * g2) * (0.85 + 0.15 * sin(TIME * 0.4 + sd * 20.0)); ALBEDO = tint * a * power; }
