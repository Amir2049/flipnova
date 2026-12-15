// Stand-in for Ballistica's engine header, which ode_collision_space.cpp includes only for platform
// macros. Our WebAssembly build is no Ballistica platform, so all of them are off.
#pragma once
#define BA_PLATFORM_ANDROID 0
#define BA_ODE_ALLOCA_DEBUG 0
