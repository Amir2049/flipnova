shader_type spatial;
// THE THIRD SIDE: rift_cloth.gdshader for towers that are whole. Nothing is thrown away and no inside is seen, so the card can skip what stands behind (discard forbids it that)
render_mode cull_back, ambient_light_disabled, specular_disabled;
#define RIFT
#define WHOLE
#include "res://shaders/sky_cloth.gdshaderinc"
