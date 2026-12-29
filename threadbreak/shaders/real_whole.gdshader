shader_type spatial;
// what stays whole: the card can skip what stands behind it (discard forbids it that)
render_mode cull_back;
#define WHOLE
#include "res://shaders/real.gdshaderinc"
