shader_type spatial;
// THE DUEL: sky_cloth.gdshader for things that he can cut. cut_ (instance or uniform) = normal x y, how far, how hot: what lies behind that line is not there, its inside shows as a cut surface. scar = lines that glow on what stands in his plane. side: +1 only in his world, -1 only in yours
render_mode cull_disabled, ambient_light_disabled, specular_disabled;
#define RIFT
#include "res://shaders/sky_cloth.gdshaderinc"
