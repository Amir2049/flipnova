// Glue for running Ballistica's ODE as WebAssembly (no C++ runtime in wasi-libc): operator new /
// delete on malloc, the pure-virtual trap, and nothing else. All physics lives in ODE itself.
#include <stdlib.h>
#include <stddef.h>
void* operator new(size_t n) { return malloc(n ? n : 1); }
void* operator new[](size_t n) { return malloc(n ? n : 1); }
void operator delete(void* p) noexcept { free(p); }
void operator delete[](void* p) noexcept { free(p); }
void operator delete(void* p, size_t) noexcept { free(p); }
void operator delete[](void* p, size_t) noexcept { free(p); }
extern "C" void __cxa_pure_virtual() { abort(); }
extern "C" void* ode_malloc(size_t n) { return malloc(n); }
extern "C" void ode_free(void* p) { free(p); }

// ---- Ballistica's JointFixedEF (MIT, base/dynamics/joint_fixed_ef.*), reachable from JavaScript
#include "ballistica/base/dynamics/joint_fixed_ef.h"
using JFEF = ballistica::base::JointFixedEF;
extern "C" {
void* bsFixedEFCreate(dWorldID w, dBodyID b1, dBodyID b2, float step, float ls, float ld, float as, float ad) {
  return ballistica::base::JointFixedEFCreate(w, b1, b2, step, ls, ld, as, ad);
}
void* bsFixedEFCreateAnchored(dWorldID w, dBodyID b1, dBodyID b2, float step, float ls, float ld, float as,
                                      float ad, const float* a1, const float* a2, int reposition) {
  return ballistica::base::JointFixedEFCreateAnchored(w, b1, b2, step, ls, ld, as, ad, a1, a2, reposition != 0);
}
void bsFixedEFSet(void* vj, float ls, float ld, float as, float ad) {
  JFEF* j = static_cast<JFEF*>(vj);
  j->linearStiffness = ls; j->linearDamping = ld; j->angularStiffness = as; j->angularDamping = ad;
}
void bsFixedEFEnable(void* vj, int linear, int angular) {
  JFEF* j = static_cast<JFEF*>(vj); j->linearEnabled = linear; j->angularEnabled = angular; }
float* bsFixedEFQrel(void* vj) {
  JFEF* j = static_cast<JFEF*>(vj); return j->qrel; }
float* bsFixedEFAnchor1(void* vj) {
  JFEF* j = static_cast<JFEF*>(vj); return j->anchor1; }
float* bsFixedEFAnchor2(void* vj) {
  JFEF* j = static_cast<JFEF*>(vj); return j->anchor2; }
void bsFixedEFFreezeAngle(void* vj) {
  JFEF* j = static_cast<JFEF*>(vj); ballistica::base::JointFixedEFFreezeAngle(j); }
void bsCalcERPCFM(float k, float d, float step, float* erp, float* cfm) { ballistica::base::CalcERPCFM(k, d, step, erp, cfm); }
}
