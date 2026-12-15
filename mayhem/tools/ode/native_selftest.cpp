#include <cstdio>
extern "C" int ode_selftest(float* out);
int main() { float o[512]; int n = ode_selftest(o); for (int i = 0; i < n; i++) printf("%.9g\n", o[i]); }
