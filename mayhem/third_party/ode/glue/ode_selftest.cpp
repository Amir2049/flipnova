// Same-scene check: built both natively and into ode.wasm; the two must give the same numbers.
// A sphere and a box fall on a plane (contacts with soft erp/cfm) while a second sphere hangs on
// Ballistica's JointFixedEF springs, stepped with dWorldQuickStep at Ballistica's 8 ms.
#include "ode/ode.h"
#include "ballistica/base/dynamics/joint_fixed_ef.h"
static dWorldID W; static dJointGroupID CG;
static void nearCb(void*, dGeomID a, dGeomID b) {
  dContact c[4];
  int n = dCollide(a, b, 4, &c[0].geom, sizeof(dContact));
  float erp, cfm; ballistica::base::CalcERPCFM(5000.f, 10.f, 0.008f, &erp, &cfm);
  for (int i = 0; i < n; i++) {
    c[i].surface.mode = dContactSoftERP | dContactSoftCFM | dContactApprox1;
    c[i].surface.mu = 1.0f; c[i].surface.soft_erp = erp; c[i].surface.soft_cfm = cfm;
    dJointAttach(dJointCreateContact(W, CG, &c[i]), dGeomGetBody(a), dGeomGetBody(b));
  }
}
extern "C" int ode_selftest(float* out) {
  W = dWorldCreate(); dWorldSetGravity(W, 0, -20, 0);
  dSpaceID S = dSimpleSpaceCreate(0); CG = dJointGroupCreate(0);
  dCreatePlane(S, 0, 1, 0, 0);
  dMass m;
  dBodyID s = dBodyCreate(W); dMassSetSphere(&m, 5.f, 0.3f); dBodySetMass(s, &m); dBodySetPosition(s, 0, 2, 0);
  dGeomSetBody(dCreateSphere(S, 0.3f), s); dBodySetLinearVel(s, 1.5f, 0, 0.3f);
  dBodyID bx = dBodyCreate(W); dMassSetBox(&m, 5.f, 0.4f, 0.3f, 0.5f); dBodySetMass(bx, &m); dBodySetPosition(bx, 0.6f, 3, 0.1f);
  dGeomSetBody(dCreateBox(S, 0.4f, 0.3f, 0.5f), bx); dBodySetAngularVel(bx, 1, 2, 0.5f);
  dBodyID h = dBodyCreate(W); dMassSetSphere(&m, 5.f, 0.2f); dBodySetMass(h, &m); dBodySetPosition(h, 0, 2.5f, 0);
  ballistica::base::JointFixedEFCreate(W, s, h, 0.008f, 500.f, 1.f, 13.f, 0.8f);
  int k = 0;
  for (int step = 0; step < 300; step++) {
    dSpaceCollide(S, 0, nearCb);
    dWorldQuickStep(W, 0.008f);
    dJointGroupEmpty(CG);
    if (step % 30 == 29) { dBodyID bs[3] = {s, bx, h}; for (dBodyID b : bs) { const dReal* p = dBodyGetPosition(b); out[k++] = p[0]; out[k++] = p[1]; out[k++] = p[2]; const dReal* q = dBodyGetQuaternion(b); out[k++] = q[0]; } }
  }
  return k;
}
