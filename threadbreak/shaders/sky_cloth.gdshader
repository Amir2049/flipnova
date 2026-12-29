shader_type spatial;
// THE STOLEN SKY, everything solid in it (tools/blender/sky.py): cloth that somebody sewed. Its colour stands in the corner, UV = metres of cloth, UV2.x = what it is (0 cloth, 1 to 1.4 the patchwork of the whale and its belly, 2 it glows by itself, 4 polished), 1 - UV2.y = how far it swings
render_mode cull_disabled, ambient_light_disabled, specular_disabled;
#include "res://shaders/sky_cloth.gdshaderinc"
