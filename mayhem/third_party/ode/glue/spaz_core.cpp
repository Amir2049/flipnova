// The spaz (wrestler) physics core, copied from Ballistica (MIT; Ballistica by Eric Froemling and
// contributors, licence in third_party/BALLISTICA_LICENSE.txt):
//   scene_v1/node/spaz_node.cc      SpazNode() body + joint set-up, Stand(), Step() physics,
//                                   PreFilterCollision(), CollideCallback()
//   scene_v1/node/spaz_pose.cc      the neck and pelvis joint settings (ApplyRestPose, Step)
//   scene_v1/node/spaz_physics_tuning.h   kSpazPhysicsTuningBgLimbs (the current tuning)
//   scene_v1/dynamics/dynamics.cc   world settings, contact surface set-up (ProcessCollision_)
//   scene_v1/dynamics/rigid_body.cc SetDimensions (mass = density 5 x mult over a mass shape)
//   tools/bacommon/characterrig.py  rig dimensions (SPAZ_RIG)
// Only the physics is here: drawing, sounds, eyes, hair, wings, flying, hockey, the bg-limbs
// rig and Python messaging are left out. Ballistica runs "bg limbs" now (arms and legs are
// drawn, not simulated), so the simulated body is head, torso, pelvis, roller ball and the
// stand body, as here. Code is kept as close to the original as the missing engine allows;
// every departure is marked "DEPARTURE".
#include <math.h>
#include <stdlib.h>
#include <string.h>
#include "ode/ode.h"
#include "ballistica/base/dynamics/joint_fixed_ef.h"

using ballistica::base::CalcERPCFM;
using ballistica::base::JointFixedEFCreate;
typedef ballistica::base::JointFixedEF FixedEF;

struct Spaz;
namespace {
const float kGameStepSeconds = 0.008f;
const float kPi = 3.14159265358979f;
template <class T> T min_(T a, T b) { return a < b ? a : b; }
template <class T> T max_(T a, T b) { return a > b ? a : b; }

// ---- characterrig.py SPAZ_RIG
const float kSpazRigHeadRadius = 0.23f;
const float kSpazRigPelvisSize[3] = {0.35f, 0.16f, 0.1f};
const float kSpazRigRollerRadius = 0.3f;
const float kSpazRigStandHeadHeight = 2.25f;
const float kSpazRigStandTorsoHeight = 1.8f;
const float kSpazRigStandPelvisHeight = 1.66f;
const float kSpazRigStandRollerHeight = 1.6f;
const float kSpazRigPelvisJointDrop = 0.05f;
const float kSpazRigPelvisJointForward = 0.05f;

// ---- spaz_physics_tuning.h kSpazPhysicsTuningBgLimbs
struct Tuning {
  float head_density = 1.0f, torso_density = 3.65f, pelvis_density = 6.25f, pelvis_mass_height = 0.264f,
        roller_density = 0.125f;
  float roller_joint_stiffness = 1500.0f, roller_joint_damping = 6.0f, jump_push_distance = 0.3f;
  int jump_steps = 7;
  float jump_roller_stiffness_scale = 0.4f, jump_roller_damping_scale = 0.2f;
  float pelvis_linear_stiffness = 400.0f, pelvis_linear_damping = 40.0f, pelvis_angular_stiffness = 1.5f,
        pelvis_angular_damping = 0.06f;
  float neck_linear_stiffness = 500.0f, neck_linear_damping = 1.0f, neck_angular_stiffness = 13.0f,
        neck_angular_damping = 0.8f;
  float neck_knockout_linear_stiffness = 400.0f, neck_knockout_linear_damping = 1.0f,
        neck_knockout_angular_stiffness = 5.0f, neck_knockout_angular_damping = 0.3f;
  float stand_angular_stiffness = 270.0f, stand_angular_damping = 3.5f, stand_balance_scale = 0.6f,
        stand_balance_scale_holding = 0.9f, lean_amount = 0.4f;
  float roller_motor_max_force_low_gear = 15.0f, roller_motor_max_force_high_gear = 15.0f,
        roller_motor_max_force_vertical = 500.0f, walk_speed = 7.68f, run_speed_add = 15.0f,
        gear_up_speed = 7.0f, speed_smoothing_up = 0.985f, speed_smoothing_down = 0.94f,
        uphill_slow = 0.2f, downhill_boost = 0.1f, brake_max_force = 10.0f, brake_idle_scale = 0.4f;
  float core_contact_stiffness = 6000.0f, core_contact_damping = 0.01f,
        roller_floor_contact_stiffness = 7000.0f, roller_floor_contact_damping = 10.0f,
        roller_side_contact_stiffness = 2000.0f, roller_side_contact_damping = 0.005f,
        roller_wall_kick_force = 100.0f, body_friction_scale = 0.1f;
  float down_ball_size = 0.5f, down_ball_bottom_lift = 0.108f, down_ball_contact_stiffness = 1600.0f,
        down_ball_contact_damping = 8.0f;
  bool down_ball_brakes = true;
  int wake_slide_steps = 25;
};
const Tuning kTuning;
constexpr float DownBallOffset() {
  return 0.108f - (0.3f - 0.3f * (0.1f + 0.9f * 0.5f));
}
const float kBgLimbsDownBallOffset = DownBallOffset();

// body ids (spaz_node.h)
enum { kHeadBodyID = 0, kTorsoBodyID = 1, kPelvisBodyID = 2, kRollerBodyID = 3, kStandBodyID = 4 };

// geom user data: what a geom belongs to and its material values (MaterialContext defaults:
// friction 1, stiffness 1, damping 1, bounce 0)
enum : unsigned { kFlagTerrain = 1u, kFlagFooting = 2u, kFlagBumper = 4u };
struct GeomInfo {
  Spaz* spaz = nullptr;  // null: world geometry or a prop
  int prop = -1;         // >= 0: index of a prop (PropNode) body
  int body_id = -1;
  unsigned flags = 0;
  bool off = false;   // a slab of floor that has fallen: nothing touches it (bsStaticEnable; ODE's own hash space ignores its enable flag)
  float friction = 1.0f, stiffness = 1.0f, damping = 1.0f, bounce = 0.0f;
};

void BoxClampToCircle(float* lr, float* ud) {
  float len_squared = (*lr) * (*lr) + (*ud) * (*ud);
  if (len_squared > 1.0f) {
    float len = sqrtf(len_squared);
    float mult = 1.0f / len;
    (*lr) *= mult;
    (*ud) *= mult;
  }
}

void RotationFrom2Axes(dMatrix3 r, dReal x_forward, dReal y_forward, dReal z_forward, dReal x_up,
                       dReal y_up, dReal z_up) {
  dVector3 fwd = {x_forward, y_forward, z_forward};
  dVector3 up = {x_up, y_up, z_up};
  dNormalize3(up);
  dVector3 side;
  dCROSS(side, =, fwd, up);
  dNormalize3(side);
  dVector3 forward2;
  dCROSS(forward2, =, up, side);
  r[0] = forward2[0]; r[4] = forward2[1]; r[8] = forward2[2];
  r[1] = up[0]; r[5] = up[1]; r[9] = up[2];
  r[2] = side[0]; r[6] = side[1]; r[10] = side[2];
  r[3] = r[7] = r[11] = 0;
}

struct Body {
  dBodyID body = nullptr;
  dGeomID geom = nullptr;
  GeomInfo info;
};
}  // namespace

struct World;
struct Spaz {
  World* world = nullptr;
  Body head, torso, pelvis, roller, stand;
  FixedEF *neck_joint_ = nullptr, *pelvis_joint_ = nullptr, *roller_ball_joint_ = nullptr,
          *stand_joint_ = nullptr;
  dJointID a_motor_roller_ = nullptr, a_motor_brakes_ = nullptr;
  float base_pelvis_roller_anchor_offset_ = 0;
  // input
  signed char lr_ = 0, ud_ = 0;
  float run_ = 0;
  bool hold_position_pressed_ = false, jump_pressed_ = false, frozen_ = false, dead_ = false;
  bool holding_something_ = false, have_thrown_ = false, enabled_ = true;
  float throw_start_ = -1e9f;
  // state (spaz_node.h members)
  float ud_smooth_ = 0, lr_smooth_ = 0, ud_norm_ = 0, lr_norm_ = 0, raw_ud_norm_ = 0, raw_lr_norm_ = 0;
  float ud_diff_smooth_ = 0, lr_diff_smooth_ = 0, ud_diff_smoother_ = 0, lr_diff_smoother_ = 0;
  bool running_ = false;
  float run_gas_ = 0, speed_smoothed_ = 0;
  float a_vel_y_smoothed_ = 0, a_vel_y_smoothed_more_ = 0;
  float punch_momentum_angular_ = 0, punch_momentum_angular_d_ = 0, punch_momentum_linear_ = 0,
        punch_momentum_linear_d_ = 0;
  float punch_dir_x_ = 1, punch_dir_z_ = 0;
  float accel_[3] = {0, 0, 0}, prev_vel_[3] = {0, 0, 0};
  float last_stand_body_orient_x_ = 0, last_stand_body_orient_z_ = 0;
  float idle_sway_ = 0.05f, ball_size_ = 1.0f;
  int footing_ = 0, footing_next_ = 0;
  int fly_time_ = 0;
  int knockout_ = 0, wake_slide_ = 0, jump_ = 0, balance_ = 0, dizzy_ = 0;
  int behavior_version_ = 2;
  bool head_back_ = false;
  float roll_amt_ = 0;  // spaz_pose roll_amt(): fed from JS (the leg circle), for the sway
  float turn_mult_ = 1.0f;  // game-feel (not Ballistica): faster run-direction steering and a stiffer stand joint, set from JS
  // holding (SetHoldNode / Throw / DropHeldObject)
  dJointID pickup_joint_ = nullptr;
  Spaz* hold_node_ = nullptr;
  int hold_prop_ = -1;  // or a prop node (crate, barrel) by index
  int hold_body_ = 0;
  bool throwing_ = false, throwing_with_bomb_button_ = false, bomb_pressed_ = false;
  float throw_power_ = 0, throw_lr_ = 0, throw_ud_ = 0, last_pickup_time_ = -1e9f;
  // head whiplash (spaz_node.cc "Update jolt stuff"): _hit_self in spaz.py
  float jolt_head_vel_[3] = {0, 0, 0}, impact_damage_accum_ = 0, impact_out_ = 0;
  float last_head_collide_time_ = -1e9f, last_external_impulse_time_ = -1e9f, last_impact_damage_dispatch_time_ = -1e9f;
  float last_shatter_test_time_ = -1e9f;  // SetFrozen marks it: hard to break while he is still falling over
  bool should_shatter_ = false;
  // flying ("happy thoughts"): JUMP flaps, the stick leans him, everybody is in one plane (z 0 here)
  bool can_fly_ = false, trying_to_fly_ = false;
  float fly_power_ = 0;
  dBodyID BodyByID(int id) {
    switch (id) { case kHeadBodyID: return head.body; case kPelvisBodyID: return pelvis.body;
      case kRollerBodyID: return roller.body; default: return torso.body; }
  }
  dBodyID HeldBody();
  void SetHoldNode(Spaz* a, int body_id, float scene_time_ms);
  void SetHoldProp(int prop, float scene_time_ms);
  void AttachHold(dBodyID b2, const float* hold_handle, const float* hold_handle2, float scene_time_ms);
  void DropHeldObject();
  void Throw(bool with_bomb_button, float scene_time_ms);

  void MakeBody(Body* b, int id, int shape, float d1, float d2, float d3, float m1, float m2, float m3,
                float density_mult, bool collides);
  void Create(float x, float y, float z, float angle);
  void Stand(float x, float y, float z, float angle);
  void Step(float scene_time_ms, long stepnum);
  bool PreFilterCollision(const GeomInfo* ours, const GeomInfo* theirs) const;
  bool CollideCallback(dContact* c, int count, const GeomInfo* ours, const GeomInfo* theirs);
  // off the ground for a while and fast enough: what he hits gets hurt (set_can_cause_impact_damage)
  bool CanDamage() const {
    const dReal* v = dBodyGetLinearVel(torso.body);
    return fly_time_ > 60 && v[0] * v[0] + v[1] * v[1] + v[2] * v[2] > 20.0f;
  }
};

// scene_v1/node/prop_node.cc: a prop's one rigid body (crate = box, here also the barrel)
struct Prop {
  bool used = false;
  dBodyID body = nullptr;
  dGeomID geom = nullptr, geom2 = nullptr;  // geom2: the barrel's second, 45-degree-turned box
  GeomInfo info;
  float max_speed = 20.0f;  // prop_node.h max_speed_
  void Step();
};

struct World {
  dWorldID world = nullptr;
  dSpaceID space = nullptr;
  dJointGroupID contacts = nullptr;
  Spaz* spazzes[16] = {};
  int spaz_count = 0;
  GeomInfo statics[512];
  Prop props[64];
  int static_count = 0;
  long stepnum = 0;
  float time_ms = 0;
  int contact_count = 0;
  // debug: this step's contacts (who, what, where)
  float dbg[64 * 10];
  int dbg_count = 0;
};
static World g_world;

// ---------------------------------------------------------------- RigidBody::SetDimensions
void Spaz::MakeBody(Body* b, int id, int shape, float d1, float d2, float d3, float m1, float m2,
                    float m3, float density_mult, bool collides) {
  b->body = dBodyCreate(world->world);
  b->info.spaz = this;
  b->info.body_id = id;
  if (collides) {
    if (shape == 0) b->geom = dCreateSphere(world->space, d1);
    else b->geom = dCreateBox(world->space, d1, d2, d3);
    dGeomSetBody(b->geom, b->body);
    dGeomSetData(b->geom, &b->info);
  }
  if (m1 == 0.0f) m1 = d1;
  if (m2 == 0.0f) m2 = d2;
  if (m3 == 0.0f) m3 = d3;
  float density = 5.0f * density_mult;
  dMass m;
  if (shape == 0) dMassSetSphere(&m, density, m1);
  else dMassSetBox(&m, density, m1, m2, m3);
  dBodySetMass(b->body, &m);
}

// ---------------------------------------------------------------- SpazNode::SpazNode (bg limbs)
void Spaz::Create(float x, float y, float z, float angle) {
  const Tuning* tuning_ = &kTuning;
  MakeBody(&head, kHeadBodyID, 0, kSpazRigHeadRadius, 0, 0, 0.28f, 0, 0, tuning_->head_density, true);
  // UpdateBodiesForStyle: torso_radius_ 0.15, pelvis kBgLimbsPelvisWidth x rig y/z, mass box from tuning
  MakeBody(&torso, kTorsoBodyID, 0, 0.15f, 0, 0, 0.2f, 0, 0, tuning_->torso_density, true);
  MakeBody(&pelvis, kPelvisBodyID, 1, kSpazRigPelvisSize[0], kSpazRigPelvisSize[1], kSpazRigPelvisSize[2],
           0.25f, tuning_->pelvis_mass_height, 0.16f, tuning_->pelvis_density, true);
  MakeBody(&roller, kRollerBodyID, 0, kSpazRigRollerRadius, 0, 0, 0, 0, 0, tuning_->roller_density, true);
  MakeBody(&stand, kStandBodyID, 0, 0.3f, 0, 0, 0, 0, 0, 1000.0f, false);
  dBodySetGravityMode(stand.body, 0);

  Stand(x, y, z, angle);

  neck_joint_ = JointFixedEFCreate(world->world, head.body, torso.body, kGameStepSeconds, 1000, 1, 20.0f, 0.3f);
  neck_joint_->anchor1[1] += 0.2f;
  neck_joint_->anchor2[1] += 0.2f;
  pelvis_joint_ = JointFixedEFCreate(world->world, pelvis.body, torso.body, kGameStepSeconds, 0, 0, 0, 0);
  pelvis_joint_->anchor1[1] -= kSpazRigPelvisJointDrop;
  pelvis_joint_->anchor2[1] -= kSpazRigPelvisJointDrop;
  pelvis_joint_->anchor2[2] += kSpazRigPelvisJointForward;

  roller_ball_joint_ = JointFixedEFCreate(world->world, torso.body, roller.body, kGameStepSeconds,
                                          tuning_->roller_joint_stiffness, tuning_->roller_joint_damping, 0, 0);
  base_pelvis_roller_anchor_offset_ = roller_ball_joint_->anchor1[1];
  stand_joint_ = JointFixedEFCreate(world->world, torso.body, stand.body, kGameStepSeconds, 100, 1, 200, 10);

  a_motor_roller_ = dJointCreateAMotor(world->world, nullptr);
  dJointAttach(a_motor_roller_, roller.body, nullptr);
  dJointSetAMotorNumAxes(a_motor_roller_, 3);
  dJointSetAMotorAxis(a_motor_roller_, 0, 0, 1, 0, 0);
  dJointSetAMotorAxis(a_motor_roller_, 1, 0, 0, 1, 0);
  dJointSetAMotorAxis(a_motor_roller_, 2, 0, 0, 0, 1);
  dJointSetAMotorParam(a_motor_roller_, dParamFMax, 3.0f);
  dJointSetAMotorParam(a_motor_roller_, dParamFMax2, 3.0f);
  dJointSetAMotorParam(a_motor_roller_, dParamFMax3, 3.0f);
  dJointSetAMotorParam(a_motor_roller_, dParamVel, 0.0f);
  dJointSetAMotorParam(a_motor_roller_, dParamVel2, 0.0f);
  dJointSetAMotorParam(a_motor_roller_, dParamVel3, 1.0f);

  a_motor_brakes_ = dJointCreateAMotor(world->world, nullptr);
  dJointAttach(a_motor_brakes_, torso.body, roller.body);
  dJointSetAMotorMode(a_motor_brakes_, dAMotorUser);
  dJointSetAMotorNumAxes(a_motor_brakes_, 3);
  dJointSetAMotorAxis(a_motor_brakes_, 0, 1, 1, 0, 0);
  dJointSetAMotorAxis(a_motor_brakes_, 1, 1, 0, 1, 0);
  dJointSetAMotorAxis(a_motor_brakes_, 2, 1, 0, 0, 1);
  dJointSetAMotorParam(a_motor_brakes_, dParamFMax, 10.0f);
  dJointSetAMotorParam(a_motor_brakes_, dParamFMax2, 10.0f);
  dJointSetAMotorParam(a_motor_brakes_, dParamFMax3, 10.0f);
  dJointSetAMotorParam(a_motor_brakes_, dParamVel, 0);
  dJointSetAMotorParam(a_motor_brakes_, dParamVel2, 0);
  dJointSetAMotorParam(a_motor_brakes_, dParamVel3, 0);

  // UpdateJoints -> SpazPose::ApplyRestPose (not frozen): pelvis rest tilt and springs
  dQFromAxisAndAngle(pelvis_joint_->qrel, 1, 0.0f, 0.0f, -0.4f);
  pelvis_joint_->linearStiffness = tuning_->pelvis_linear_stiffness;
  pelvis_joint_->linearDamping = tuning_->pelvis_linear_damping;
  pelvis_joint_->angularStiffness = tuning_->pelvis_angular_stiffness;
  pelvis_joint_->angularDamping = tuning_->pelvis_angular_damping;
}

// ---------------------------------------------------------------- SpazNode::Stand
void Spaz::Stand(float x, float y, float z, float angle) {
  y -= 0.7f;
  // DEPARTURE: no held object / constraint parts to drop here (the game handles holding)
  dQuaternion iq;
  dQFromAxisAndAngle(iq, 0, 1, 0, angle * (kPi / 180.0f));
  struct { dBodyID b; float h; } parts[] = {{head.body, kSpazRigStandHeadHeight},
                                           {torso.body, kSpazRigStandTorsoHeight},
                                           {pelvis.body, kSpazRigStandPelvisHeight},
                                           {roller.body, kSpazRigStandRollerHeight},
                                           {stand.body, kSpazRigStandTorsoHeight}};
  for (auto& p : parts) {
    dBodyEnable(p.b);
    dBodySetPosition(p.b, x, y + p.h, z);
    dBodySetLinearVel(p.b, 0, 0, 0);
    dBodySetAngularVel(p.b, 0, 0, 0);
    dBodySetQuaternion(p.b, iq);
    dBodySetForce(p.b, 0, 0, 0);
  }
}

// ---------------------------------------------------------------- SpazNode::Step (physics parts)
void Spaz::Step(float scene_time_ms, long stepnum) {
  const Tuning* tuning_ = &kTuning;
  const dReal* p_torso = dGeomGetPosition(torso.geom);

  // Update our smooth ud/lr vals.
  {
    float smoothing;
    if ((ud_ == -127 || ud_ == 0 || ud_ == 127) && (lr_ == -127 || lr_ == 0 || lr_ == 127)) {
      smoothing = 0.5f;
    } else {
      smoothing = 0.0f;
    }
    ud_smooth_ = smoothing * ud_smooth_ +
                 (1.0f - smoothing) * (hold_position_pressed_ ? 0.0f : ((static_cast<float>(ud_) / 127.0f)));
    lr_smooth_ = smoothing * lr_smooth_ +
                 (1.0f - smoothing) * (hold_position_pressed_ ? 0.0f : ((static_cast<float>(lr_) / 127.0f)));
  }

  // Update our normalized values.
  {
    float prev_ud = ud_norm_;
    float prev_lr = lr_norm_;
    float this_ud_norm = (hold_position_pressed_ ? 0.0f : ((static_cast<float>(ud_) / 127.0f)));
    float this_lr_norm = (hold_position_pressed_ ? 0.0f : ((static_cast<float>(lr_) / 127.0f)));
    BoxClampToCircle(&this_lr_norm, &this_ud_norm);
    raw_lr_norm_ = this_lr_norm;
    raw_ud_norm_ = this_ud_norm;

    running_ = ((run_ > 0.0f) && !hold_position_pressed_ && !holding_something_ &&
                (abs(lr_) > 0 || abs(ud_) > 0) && (!have_thrown_ || (scene_time_ms - throw_start_ > 200)));
    if (running_) {
      float run_target = sqrtf(run_);
      float mag = (lr_smooth_ * lr_smooth_ + ud_smooth_ * ud_smooth_);
      if (mag < 0.3f) run_target *= (mag / 0.3f);
      float smoothing = run_target > run_gas_ ? 0.95f : 0.5f;
      run_gas_ = smoothing * run_gas_ + (1.0f - smoothing) * run_target;
    } else {
      run_gas_ = max_(0.0f, run_gas_ - 0.02f);
    }
    if (holding_something_) run_gas_ = max_(0.0f, run_gas_ - 0.05f);
    if (!footing_) run_gas_ = max_(0.0f, run_gas_ - 0.05f);

    if (run_ > 0.05f) {
      {
        float cur_dir[3] = {ud_norm_, lr_norm_, 0};
        float new_dir[3] = {this_ud_norm, this_lr_norm, 0};
        float dot = cur_dir[0] * new_dir[0] + cur_dir[1] * new_dir[1];
        if (dot < 0.0f) {
          this_ud_norm -= run_gas_ * (ud_norm_ * dot);
          this_lr_norm -= run_gas_ * (lr_norm_ * dot);
          if (this_ud_norm == 0.0f) this_ud_norm = -0.001f;
          if (this_lr_norm == 0.0f) this_lr_norm = -0.001f;
        }
      }
      float orig_len, target_len;
      float this_ud_norm_norm = this_ud_norm;
      float this_lr_norm_norm = this_lr_norm;
      {
        orig_len = sqrtf(this_ud_norm_norm * this_ud_norm_norm + this_lr_norm_norm * this_lr_norm_norm);
        target_len = run_gas_ * 1.0f + (1.0f - run_gas_) * orig_len;
        float mult = orig_len == 0.0f ? 1.0f : target_len / orig_len;
        this_ud_norm_norm *= mult;
        this_lr_norm_norm *= mult;
      }
      const dReal* vel = dBodyGetLinearVel(torso.body);
      float speed = sqrtf(vel[0] * vel[0] + vel[1] * vel[1] + vel[2] * vel[2]);
      float smoothing = 0.975f * (0.9f + 0.1f * run_gas_);
      if (speed < 2.0f) smoothing *= (speed / 2.0f);
      smoothing = 1.0f - (1.0f - smoothing) * turn_mult_;   // game-feel: turn_mult_ > 1 steers the run direction faster
      ud_norm_ = smoothing * ud_norm_ + (1.0f - smoothing) * this_ud_norm_norm;
      lr_norm_ = smoothing * lr_norm_ + (1.0f - smoothing) * this_lr_norm_norm;
      float new_len = sqrtf(ud_norm_ * ud_norm_ + lr_norm_ * lr_norm_);
      float mult = new_len == 0.0f ? 1.0f : target_len / new_len;
      ud_norm_ *= mult;
      lr_norm_ *= mult;
    } else {
      ud_norm_ = this_ud_norm;
      lr_norm_ = this_lr_norm;
    }
    float smoothing_diff = 0.93f;
    ud_diff_smooth_ = smoothing_diff * ud_diff_smooth_ + (1.0f - smoothing_diff) * (ud_norm_ - prev_ud);
    lr_diff_smooth_ = smoothing_diff * lr_diff_smooth_ + (1.0f - smoothing_diff) * (lr_norm_ - prev_lr);
    float smoothering_diff = 0.983f;
    ud_diff_smoother_ = smoothering_diff * ud_diff_smoother_ + (1.0f - smoothering_diff) * (ud_norm_ - prev_ud);
    lr_diff_smoother_ = smoothering_diff * lr_diff_smoother_ + (1.0f - smoothering_diff) * (lr_norm_ - prev_lr);
  }

  // Update smoothed avels and stuff.
  {
    float avel = dBodyGetAngularVel(torso.body)[1];
    float smoothing = 0.7f;
    a_vel_y_smoothed_ = smoothing * a_vel_y_smoothed_ + (1.0f - smoothing) * avel;
    smoothing = 0.92f;
    a_vel_y_smoothed_more_ = smoothing * a_vel_y_smoothed_more_ + (1.0f - smoothing) * avel;
    float abs_a_vel = min_(25.0f, fabsf(avel));
    punch_momentum_angular_d_ += abs_a_vel * 0.0004f;
    punch_momentum_angular_d_ *= 0.965f;
    punch_momentum_angular_ += punch_momentum_angular_d_;
    punch_momentum_angular_ *= 0.92f;
    if (abs_a_vel < 5.0f) punch_momentum_angular_ *= 0.8f + 0.2f * (abs_a_vel / 5.0f);
    const dReal* vel = dBodyGetLinearVel(torso.body);
    float vel_length = sqrtf(vel[0] * vel[0] + vel[1] * vel[1] + vel[2] * vel[2]);
    punch_momentum_linear_d_ += vel_length * 0.004f;
    punch_momentum_linear_d_ *= 0.95f;
    punch_momentum_linear_ += punch_momentum_linear_d_;
    punch_momentum_linear_ *= 0.96f;
    if (vel_length < 5.0f) punch_momentum_linear_ *= 0.9f + 0.1f * (vel_length / 5.0f);
  }

  if (footing_) fly_time_ = 0;
  else fly_time_++;

  // Make sure none of our bodies are spinning/moving too fast.
  {
    float max_mag_squared = 400.0f;
    float max_mag_squared_lin = 300.0f;
    dBodyID bodies[2] = {head.body, torso.body};
    for (dBodyID body : bodies) {
      const dReal* aVel = dBodyGetAngularVel(body);
      float mag_squared = aVel[0] * aVel[0] + aVel[1] * aVel[1] + aVel[2] * aVel[2];
      if (mag_squared > max_mag_squared) {
        float scale = max_mag_squared / mag_squared;
        dBodySetAngularVel(body, aVel[0] * scale, aVel[1] * scale, aVel[2] * scale);
      }
      const dReal* lVel = dBodyGetLinearVel(body);
      mag_squared = lVel[0] * lVel[0] + lVel[1] * lVel[1] + lVel[2] * lVel[2];
      if (mag_squared > max_mag_squared_lin) {
        float scale = max_mag_squared_lin / mag_squared;
        dBodySetLinearVel(body, lVel[0] * scale, lVel[1] * scale, lVel[2] * scale);
      }
    }
  }

  // Update jolt stuff. If our head jolts suddenly we may knock ourself out for a bit.
  {
    const dReal* head_vel = dBodyGetLinearVel(head.body);
    dVector3 diff = {head_vel[0] - jolt_head_vel_[0], head_vel[1] - jolt_head_vel_[1], head_vel[2] - jolt_head_vel_[2]};
    dReal len = sqrtf(diff[0] * diff[0] + diff[1] * diff[1] + diff[2] * diff[2]);
    for (int i = 0; i < 3; i++) jolt_head_vel_[i] = head_vel[i];
    if (len > 3.0f && scene_time_ms - last_pickup_time_ >= 500 && scene_time_ms - last_head_collide_time_ <= 30 &&
        scene_time_ms - last_external_impulse_time_ >= 300 && scene_time_ms - last_impact_damage_dispatch_time_ > 500) {
      impact_damage_accum_ += len - 3.0f;
    } else if (impact_damage_accum_ > 0.0f) {
      impact_out_ += impact_damage_accum_;  // DispatchImpactDamageMessage: the game reads it with bsSpazImpact
      impact_damage_accum_ = 0.0f;
      last_impact_damage_dispatch_time_ = scene_time_ms;
    }
    // "Make it difficult (but not impossible) to shatter within the first second (so we hopefully survive falling over)"
    // DEPARTURE: 1.8 s, not 1: with our tuning a frozen man takes 1.3 s to topple, and broke by himself three times in four
    float shatter_len = scene_time_ms - last_shatter_test_time_ < 1800 ? 8.0f : 2.0f;
    if (frozen_ && len > shatter_len) {
      last_shatter_test_time_ = scene_time_ms;
      should_shatter_ = true;  // DispatchShouldShatterMessage: the game reads it with bsSpazShatter
    }
  }

  // Breathing when not moving.
  float breath = 0.0f;
  if (!dead_ && (hold_position_pressed_ || (!ud_ && !lr_))) breath = sinf(scene_time_ms * 0.005f);

  // SpazPose::Step: neck joint (the only core joint it drives every step)
  {
    if (knockout_) {
      neck_joint_->linearStiffness = tuning_->neck_knockout_linear_stiffness;
      neck_joint_->linearDamping = tuning_->neck_knockout_linear_damping;
      neck_joint_->angularStiffness = tuning_->neck_knockout_angular_stiffness;
      neck_joint_->angularDamping = tuning_->neck_knockout_angular_damping;
    } else {
      neck_joint_->linearStiffness = tuning_->neck_linear_stiffness;
      neck_joint_->linearDamping = tuning_->neck_linear_damping;
      neck_joint_->angularStiffness = tuning_->neck_angular_stiffness;
      neck_joint_->angularDamping = tuning_->neck_angular_damping;
    }
    if (holding_something_) {
      dQFromAxisAndAngle(neck_joint_->qrel, 1, 0, 0, 0.5f);
      head_back_ = true;
    } else if (head_back_) {
      dQSetIdentity(neck_joint_->qrel);
      head_back_ = false;
    }
  }

  if (dead_ && (knockout_ == 0)) knockout_ = 1;
  if (footing_ == 0) dBodyEnable(head.body);

  if (behavior_version_ > 0) {
    if (fabsf(a_vel_y_smoothed_more_) > 10.0f) {
      dizzy_ += 1;
      if (dizzy_ > 120) {
        dizzy_ = 0;
        knockout_ = 40;
      }
    } else {
      dizzy_ = max_(0, dizzy_ - 2);
    }
  }

  if (knockout_ > 0 || frozen_) {
    balance_ = 0;
  } else {
    if (footing_) {
      if (balance_ < 100) balance_ += 20;
      else if (balance_ < 235) balance_ += 20;
      else if (balance_ < 255) balance_++;
    } else {
      if (balance_ > 100) balance_ -= 20;
      else if (balance_ > 10) balance_ -= 5;
      else if (balance_ > 0) balance_--;
    }
  }

  if (knockout_ > 0 && (stepnum % (footing_ ? 5 : 10) == 0) && !dead_) {
    knockout_--;
    if (knockout_ == 0) {
      dBodyEnable(head.body);
      wake_slide_ = tuning_->wake_slide_steps;
    }
  } else if (wake_slide_ > 0) {
    wake_slide_--;
  }

  // if we're wanting to throw something...
  if (throwing_) {
    throwing_ = false;
    DropHeldObject();
  }

  if (footing_) trying_to_fly_ = false;
  // if we're flying, keep us on a 2d plane
  if (can_fly_ && !dead_) {
    dBodyID bodies[4] = {torso.body, pelvis.body, head.body, roller.body};
    for (int i = 0; i < 4; i++) {
      const dReal* p = dBodyGetPosition(bodies[i]);
      dBodySetPosition(bodies[i], p[0], p[1], 0.0f);
      const dReal* v = dBodyGetLinearVel(bodies[i]);
      dBodySetLinearVel(bodies[i], v[0], v[1], 0.0f);
    }
  }
  // if we're flying, spin based on the direction we're holding
  if (can_fly_ && trying_to_fly_ && !footing_ && !frozen_ && !knockout_) {
    const dReal* av = dBodyGetAngularVel(torso.body);
    const dReal *ph = dBodyGetPosition(head.body), *pt = dBodyGetPosition(torso.body);
    float mag_scale = sqrtf(lr_smooth_ * lr_smooth_ + ud_smooth_ * ud_smooth_), mag = 0.0f;
    if (mag_scale > 0.1f) {
      float bx = ph[0] - pt[0], by = ph[1] - pt[1];  // AngleBetween2DVectors(stick, spine)
      float a = atan2f(lr_smooth_ * by - ud_smooth_ * bx, lr_smooth_ * bx + ud_smooth_ * by);
      mag = a < 0 ? mag_scale * 20.0f : -mag_scale * 20.0f;
      if (fabsf(a) < 0.8f) mag *= fabsf(a) / 0.8f;
    }
    mag += av[2] * -2.0f * mag_scale;  // brakes
    dBodyAddTorque(torso.body, 0, 0, mag);
    // also slow down a bit in flight
    float sub = dBodyGetLinearVel(torso.body)[0] * -0.02f;
    dBodyID bodies[4] = {torso.body, head.body, pelvis.body, roller.body};
    for (int i = 0; i < 4; i++) {
      const dReal* v = dBodyGetLinearVel(bodies[i]);
      dBodySetLinearVel(bodies[i], v[0] + sub, v[1], v[2]);
    }
  }
  if (fly_power_ > 0.0001f && !knockout_) {
    const dReal *p_top = dBodyGetPosition(torso.body), *p_bot = dBodyGetPosition(roller.body);
    dBodyEnable(torso.body);
    float mag = 550.0f * 0.005f * fly_power_, up_mag = 150.0f * 0.005f * fly_power_;
    float fx = mag * (p_top[0] - p_bot[0]), fy = mag * (p_top[1] - p_bot[1]), head_scale = 0.5f;
    dBodyAddForce(head.body, head_scale * fx, head_scale * fy, 0);
    dBodyAddForce(head.body, 0, head_scale * up_mag, 0);
    dBodyAddForce(torso.body, fx, fy, 0);
    dBodyAddForce(torso.body, 0, up_mag, 0);
    if (dBodyID held = holding_something_ ? HeldBody() : nullptr) {
      dBodyAddForce(held, fx * 0.2f, fy * 0.2f, 0);
      dBodyAddForce(held, 0, up_mag * 0.2f, 0);
    }
  }
  fly_power_ *= 0.95f;

  // torso
  {
    dBodyID b = stand.body;
    const dReal* p_torso2 = dBodyGetPosition(torso.body);
    const dReal* p_bot = dBodyGetPosition(roller.body);
    const dReal* lv = dBodyGetLinearVel(torso.body);
    dBodySetLinearVel(b, lv[0], lv[1], lv[2]);
    dBodySetAngularVel(b, 0, 0, 0);
    float tilt_lr, tilt_ud;
    dBodySetPosition(b, p_torso2[0], p_bot[1] + 0.2f, p_torso2[2]);
    float rotate_tilt = tuning_->lean_amount;
    {
      const dReal* b_vel_3 = dBodyGetLinearVel(roller.body);
      float v_mag = max_(7.0f, sqrtf(b_vel_3[0] * b_vel_3[0] + b_vel_3[1] * b_vel_3[1] + b_vel_3[2] * b_vel_3[2]));
      float accel_smoothing = 0.7f;
      for (int i = 0; i < 3; i++) {
        float avg_vel = (b_vel_3[i]);
        accel_[i] = accel_smoothing * accel_[i] + (1.0f - accel_smoothing) * (avg_vel - prev_vel_[i]);
        prev_vel_[i] = avg_vel;
      }
      tilt_lr = (0.2f + 0.8f * run_gas_) * min_(0.9f, max_(-0.9f, v_mag * accel_[0] * 0.3f));
      tilt_ud = (0.2f + 0.8f * run_gas_) * min_(0.9f, max_(-0.9f, v_mag * accel_[2] * -0.3f));
      float fast = min_(1.0f, speed_smoothed_ / 5.0f);
      tilt_lr += (1.0f - fast) * (lr_diff_smooth_ * 10.0f);
      tilt_ud += (1.0f - fast) * (ud_diff_smooth_ * 10.0f);
      tilt_lr += fast * (lr_diff_smoother_ * 30.0f);
      tilt_ud += fast * (ud_diff_smoother_ * 30.0f);
      rotate_tilt *= 1.2f;
    }
    if (holding_something_) rotate_tilt *= 0.5f;
    const dReal spin = fabsf(dBodyGetAngularVel(torso.body)[1]);
    if (spin > 10.0f) rotate_tilt = 0.0f;

    float this_punch_dir_x{};
    float this_punch_dir_z{};
    if (lr_ || ud_) {
      float this_ud_norm, this_lr_norm;
      if (hold_position_pressed_) {
        this_ud_norm = (static_cast<float>(ud_) / 127.0f);
        this_lr_norm = (static_cast<float>(lr_) / 127.0f);
        BoxClampToCircle(&this_lr_norm, &this_ud_norm);
      } else {
        this_ud_norm = ud_norm_;
        this_lr_norm = lr_norm_;
      }
      dMatrix3 r;
      RotationFrom2Axes(r, -this_ud_norm, 0, -this_lr_norm, rotate_tilt * tilt_lr, 1, -rotate_tilt * tilt_ud);
      dBodySetRotation(b, r);
      this_punch_dir_x = this_lr_norm;
      this_punch_dir_z = -this_ud_norm;
    } else {
      dMatrix3 r;
      dVector3 p_forward;
      dBodyGetRelPointPos(torso.body, 1, 0, 0, p_forward);
      float orientX = p_forward[0] - p_torso2[0];
      float orientZ = p_forward[2] - p_torso2[2];
      if (fabsf(orientX - last_stand_body_orient_x_) > 0.05f || fabsf(orientZ - last_stand_body_orient_z_) > 0.05f) {
        last_stand_body_orient_x_ = orientX;
        last_stand_body_orient_z_ = orientZ;
      }
      RotationFrom2Axes(r, last_stand_body_orient_x_, 0, last_stand_body_orient_z_, rotate_tilt * tilt_lr, 1,
                        -rotate_tilt * tilt_ud);
      dBodySetRotation(b, r);
      this_punch_dir_z = (p_forward[0] - p_torso2[0]);
      this_punch_dir_x = -(p_forward[2] - p_torso2[2]);
    }
    {
      float blend = 0.5f;
      punch_dir_x_ = (1.0f - blend) * this_punch_dir_x + blend * punch_dir_x_;
      punch_dir_z_ = (1.0f - blend) * this_punch_dir_z + blend * punch_dir_z_;
      float len = sqrtf(punch_dir_x_ * punch_dir_x_ + punch_dir_z_ * punch_dir_z_);
      float mult = len == 0.0f ? 9999 : 1.0f / len;
      punch_dir_x_ *= mult;
      punch_dir_z_ *= mult;
    }
    {
      float angle = sinf(roll_amt_ - 3.141592f) * (run_gas_ * 0.09f + (1.0f - run_gas_) * idle_sway_);
      dQFromAxisAndAngle(stand_joint_->qrel, 0, 1, 1, angle);
    }
    {
      float bal = static_cast<float>(balance_) / 255.0f;
      bal = 1.0f - ((1.0f - bal) * (1.0f - bal) * (1.0f - bal) * (1.0f - bal));
      float mult = bal;
      if (holding_something_) mult *= tuning_->stand_balance_scale_holding;
      else mult *= tuning_->stand_balance_scale;
      {
        stand_joint_->linearStiffness = 0.0f;
        stand_joint_->linearDamping = 0.0f;
        stand_joint_->angularStiffness = tuning_->stand_angular_stiffness * mult * turn_mult_;
        stand_joint_->angularDamping = tuning_->stand_angular_damping * mult * sqrtf(turn_mult_);   // keep the damping ratio
      }
      {
        float m = sqrtf(ud_norm_ * ud_norm_ + lr_norm_ * lr_norm_);
        float blend_max = 1.0f;
        if (m < blend_max) {
          stand_joint_->angularDamping *= 0.3f + 0.7f * (m / blend_max);
          stand_joint_->angularStiffness *= 0.6f + 0.4f * (m / blend_max);
        }
      }
    }
  }

  // Resize our run-ball based on our balance.
  {
    if (knockout_ || frozen_) ball_size_ = min_(tuning_->down_ball_size, ball_size_ + 0.05f);
    else ball_size_ = min_(1.0f, ball_size_ + 0.05f);
    float sz = 0.1f + 0.9f * ball_size_;
    // RigidBody::SetDimensions(0.3 * sz, ..., mass shape 0.3): only the geom changes size
    dGeomSphereSetRadius(roller.geom, 0.3f * sz);
  }

  // Push our roller-ball down for jumps and retract it when we're hurt.
  {
    float offs;
    {
      float offs_down = kBgLimbsDownBallOffset;
      float t = (1.0f - ball_size_) / (1.0f - tuning_->down_ball_size);
      t = t < 0 ? 0 : (t > 1 ? 1 : t);
      offs = t * offs_down;
    }
    float ls_scale = 1.0f;
    float ld_scale = 1.0f;
    if (jump_ > 0 && !frozen_ && !knockout_) {
      offs -= tuning_->jump_push_distance;
      ls_scale = tuning_->jump_roller_stiffness_scale;
      ld_scale = tuning_->jump_roller_damping_scale;
    }
    roller_ball_joint_->linearStiffness = tuning_->roller_joint_stiffness * ls_scale;
    roller_ball_joint_->linearDamping = tuning_->roller_joint_damping * ld_scale;
    offs -= breath * 0.02f;
    roller_ball_joint_->anchor1[1] = base_pelvis_roller_anchor_offset_ + offs;
  }

  // Roll our run-ball.
  {
    float mult;
    if (frozen_ || hold_position_pressed_) mult = 0.0f;
    else mult = min_(1.0f, static_cast<float>(balance_) / 100.0f);
    const dReal* vel = dBodyGetLinearVel(roller.body);
    dVector3 v = {vel[0], vel[1], vel[2]};
    float speed_scale = 1.0f;
    float walk_scale = 1.0f;
    if (footing_) {
      if (v[1] < 0.0f) {
        v[1] *= 2.0f;
        walk_scale = 1.0f - v[1] * tuning_->downhill_boost;
      } else {
        speed_scale = max_(0.0f, 1.0f - v[1] * tuning_->uphill_slow);
        walk_scale = max_(0.0f, 1.0f - v[1] * tuning_->uphill_slow);
        v[1] = 0.0f;
      }
    }
    float speed = sqrtf(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]) * speed_scale;
    float speed_smoothing = (speed > speed_smoothed_) ? tuning_->speed_smoothing_up : tuning_->speed_smoothing_down;
    speed_smoothed_ = speed_smoothing * speed_smoothed_ + (1.0f - speed_smoothing) * speed;
    float gear_high = min_(1.0f, speed_smoothed_ / tuning_->gear_up_speed);
    float gear_low = 1.0f - gear_high;
    float max_force =
        gear_low * tuning_->roller_motor_max_force_low_gear + gear_high * tuning_->roller_motor_max_force_high_gear;
    float max_vel = walk_scale * tuning_->walk_speed + gear_high * run_gas_ * tuning_->run_speed_add;
    dBodyEnable(roller.body);
    dJointSetAMotorParam(a_motor_roller_, dParamFMax, max_force * mult);
    dJointSetAMotorParam(a_motor_roller_, dParamFMax2, tuning_->roller_motor_max_force_vertical * mult);
    dJointSetAMotorParam(a_motor_roller_, dParamFMax3, max_force * mult);
    dJointSetAMotorParam(a_motor_roller_, dParamVel, -max_vel * ud_norm_);
    dJointSetAMotorParam(a_motor_roller_, dParamVel2, 0.0f);
    dJointSetAMotorParam(a_motor_roller_, dParamVel3, -max_vel * lr_norm_);
  }

  // Set brake motor strength.
  bool down_brakes = tuning_->down_ball_brakes && knockout_ > 0;
  if (footing_ || frozen_ || dead_ || down_brakes) {
    float amt;
    if (frozen_ || dead_ || down_brakes) {
      amt = 1.0f;
    } else {
      float f = sqrtf(lr_norm_ * lr_norm_ + ud_norm_ * ud_norm_);
      amt = min_(1.0f, f * 5.0f);
      amt = 1.0f - (amt * amt * amt);
      amt *= (1.0f - run_gas_);
      amt *= tuning_->brake_idle_scale;
    }
    float brake_force = tuning_->brake_max_force * amt;
    dJointSetAMotorParam(a_motor_brakes_, dParamFMax, brake_force);
    dJointSetAMotorParam(a_motor_brakes_, dParamFMax2, brake_force);
    dJointSetAMotorParam(a_motor_brakes_, dParamFMax3, brake_force);
  } else {
    dJointSetAMotorParam(a_motor_brakes_, dParamFMax, 0.0f);
    dJointSetAMotorParam(a_motor_brakes_, dParamFMax2, 0.0f);
    dJointSetAMotorParam(a_motor_brakes_, dParamFMax3, 0.0f);
  }
  dJointSetAMotorParam(a_motor_brakes_, dParamVel, 0.0f);
  dJointSetAMotorParam(a_motor_brakes_, dParamVel2, 0.0f);
  dJointSetAMotorParam(a_motor_brakes_, dParamVel3, 0.0f);

  // If we're in the process of throwing something
  // ( we need to check have_thrown_ because otherwise we'll always think
  //   we're throwing at game-time 0 since throw_start_ inits to that.)
  if (have_thrown_ && scene_time_ms - throw_start_ < 50) {
    dBodyID hb = HeldBody();
    if (hb) {
      {
        dVector3 f;
        float power;
        if (throw_power_ < 0.1f) {
          power = -0.2f - 1 * (0.1f - throw_power_);
        } else {
          power = (throw_power_ - 0.1f) * 1.0f;
        }
        power *= 1.15f;  // change for 120hz
        dBodyVectorToWorld(torso.body, 0, 60, 60, f);
        // If we're pressing a direction, factor that in.
        float lrf = throw_lr_;
        float udf = throw_ud_;
        BoxClampToCircle(&lrf, &udf);
        // Blend based on magnitude of our locked in throw speed.
        float d_len = sqrtf(lrf * lrf + udf * udf);
        if (d_len > 0.0f) {
          float dist = sqrtf(throw_lr_ * throw_lr_ + throw_ud_ * throw_ud_);
          float sc = 1.0f / dist;
          lrf *= sc;
          udf *= sc;
          float f2[3];
          f2[0] = lrf * 50.0f;
          f2[1] = 80.0f;
          f2[2] = -udf * 50.0f;
          if (d_len > 0.1f) {
            f[0] = f2[0]; f[1] = f2[1]; f[2] = f2[2];
          } else {
            float blend = d_len / 0.1f;
            f[0] = blend * f2[0] + (1.0f - blend) * f[0];
            f[1] = blend * f2[1] + (1.0f - blend) * f[1];
            f[2] = blend * f2[2] + (1.0f - blend) * f[2];
          }
        }
        dBodyEnable(torso.body);  // wake it up
        dBodyEnable(hb);          // wake it up
        const dReal* p = dBodyGetPosition(hb);
        float kick_back = -0.25f;
        // Pro trick: if we throw while still holding bomb down, we throw backwards lightly.
        if (bomb_pressed_ && !throwing_with_bomb_button_) {
          float neg = -0.2f;
          dBodyAddForceAtPos(hb, neg * power * f[0], fabsf(neg * power * f[1]), neg * power * f[2], p[0],
                             p[1] - 0.1f, p[2]);
          dBodyAddForceAtPos(torso.body, -neg * power * f[0], fabsf(-neg * power * f[1]), -neg * power * f[2],
                             p[0], p[1] - 0.1f, p[2]);
        } else {
          dBodyAddForceAtPos(hb, power * f[0], fabsf(power * f[1]), power * f[2], p[0], p[1] - 0.1f, p[2]);
          dBodyAddForceAtPos(torso.body, kick_back * power * f[0], kick_back * (fabsf(power * f[1])),
                             kick_back * power * f[2], p[0], p[1] - 0.1f, p[2]);
        }
      }
    }
  } else {
    // If we're no longer holding something and our throw is over, clear any ref we might have.
    if (!holding_something_ && (hold_node_ || hold_prop_ >= 0)) { hold_node_ = nullptr; hold_prop_ = -1; }
  }

  if (jump_ > 0) jump_ -= 1;
}

// ---------------------------------------------------------------- SpazNode::SetHoldNode
dBodyID Spaz::HeldBody() {
  if (hold_prop_ >= 0) return world->props[hold_prop_].body;
  return hold_node_ ? hold_node_->BodyByID(hold_body_) : nullptr;
}
// a spaz: SpazNode::GetRigidBodyPickupLocations obj (0,0,0), character (0,-0.15,0.05)
void Spaz::SetHoldNode(Spaz* a, int body_id, float scene_time_ms) {
  if (holding_something_) DropHeldObject();
  hold_body_ = body_id;
  hold_node_ = a;
  hold_prop_ = -1;
  const float hold_handle[3] = {0, 0, 0};
  const float hold_handle2[3] = {0.0f, -0.15f, 0.05f};
  AttachHold(a->BodyByID(body_id), hold_handle, hold_handle2, scene_time_ms);
  // PickedUpMessage -> spaz.py: node 'picked_up' -> "Let's instantly lose our balance in this case."
  a->balance_ = 0;
}
// a prop: PropNode::GetRigidBodyPickupLocations (not a landmine) obj (0,-0.17,0), character (0,-0.27,0)
void Spaz::SetHoldProp(int prop, float scene_time_ms) {
  if (holding_something_) DropHeldObject();
  hold_body_ = 0;
  hold_node_ = nullptr;
  hold_prop_ = prop;
  const float hold_handle[3] = {0, -0.17f, 0};
  const float hold_handle2[3] = {0, -0.27f, 0};
  AttachHold(world->props[prop].body, hold_handle, hold_handle2, scene_time_ms);
}
void Spaz::AttachHold(dBodyID b2, const float* hold_handle, const float* hold_handle2, float scene_time_ms) {
  holding_something_ = true;
  last_pickup_time_ = scene_time_ms;
  float hold_height = 1.08f;
  float hold_forward = -0.05f;
  dBodyID b1 = torso.body;
  const dReal* p1 = dBodyGetPosition(b1);
  const dReal* p2 = dBodyGetPosition(b2);
  const dReal* q1 = dBodyGetQuaternion(b1);
  const dReal* q2 = dBodyGetQuaternion(b2);
  dReal p1_old[3], p2_old[3], q1_old[4], q2_old[4];
  for (int i = 0; i < 3; i++) { p1_old[i] = p1[i]; p2_old[i] = p2[i]; }
  for (int i = 0; i < 4; i++) { q1_old[i] = q1[i]; q2_old[i] = q2[i]; }
  dBodySetPosition(b1, -hold_handle2[0], -hold_handle2[1], -hold_handle2[2]);
  dBodySetPosition(b2, -hold_handle[0], hold_height - hold_handle[1], hold_forward - hold_handle[2]);
  dQuaternion q;
  dQSetIdentity(q);
  dBodySetQuaternion(b1, q);
  dBodySetQuaternion(b2, q);
  dJointID j = dJointCreateFixed(world->world, nullptr);
  pickup_joint_ = j;
  dJointAttach(j, b1, b2);
  dJointSetFixed(j);
  dJointSetFixedSpringMode(j, 1, 1, true);
  dJointSetFixedAnchor(j, 0, hold_height, hold_forward, false);
  dJointSetFixedParam(j, dParamLinearStiffness, 180);
  dJointSetFixedParam(j, dParamLinearDamping, 10);
  dJointSetFixedParam(j, dParamAngularStiffness, 4.0f);
  dJointSetFixedParam(j, dParamAngularDamping, 0.3f);
  dBodySetPosition(b1, p1_old[0], p1_old[1], p1_old[2]);
  dBodySetPosition(b2, p2_old[0], p2_old[1], p2_old[2]);
  dBodySetQuaternion(b1, q1_old);
  dBodySetQuaternion(b2, q2_old);
  dBodyEnable(b2);
}

// ---------------------------------------------------------------- PropNode::Step (physics part)
void Prop::Step() {
  dBodyID b = body;
  // clamp our max linear and angular velocities
  {
    float max_mag_squared = 400.f;
    float max_mag_squared_lin = max_speed * max_speed;
    const dReal* aVel = dBodyGetAngularVel(b);
    float mag_squared = aVel[0] * aVel[0] + aVel[1] * aVel[1] + aVel[2] * aVel[2];
    if (mag_squared > max_mag_squared) {
      float scale = max_mag_squared / mag_squared;
      dBodySetAngularVel(b, aVel[0] * scale, aVel[1] * scale, aVel[2] * scale);
    }
    const dReal* lVel = dBodyGetLinearVel(b);
    mag_squared = lVel[0] * lVel[0] + lVel[1] * lVel[1] + lVel[2] * lVel[2];
    if (mag_squared > max_mag_squared_lin) {
      float scale = max_mag_squared_lin / mag_squared;
      dBodySetLinearVel(b, lVel[0] * scale, lVel[1] * scale, lVel[2] * scale);
    }
  }
  // apply damping force
  float rotationalDampingX = 0.02f;
  float rotationalDampingY = 0.02f;
  float rotationalDampingZ = 0.02f;
  // don't add forces if we're asleep otherwise we'll explode when we wake up
  if (dBodyIsEnabled(b)) {
    dMass mass;
    dBodyGetMass(b, &mass);
    const dReal* vel = dBodyGetAngularVel(b);
    dReal force[3];
    force[0] = -1 * mass.mass * vel[0] * rotationalDampingX;
    force[1] = -1 * mass.mass * vel[1] * rotationalDampingY;
    force[2] = -1 * mass.mass * vel[2] * rotationalDampingZ;
    dBodyAddTorque(b, force[0], force[1], force[2]);
  }
}

// ---------------------------------------------------------------- SpazNode::DropHeldObject
void Spaz::DropHeldObject() {
  if (holding_something_) {
    if (pickup_joint_) {
      dJointDestroy(pickup_joint_);
      pickup_joint_ = nullptr;
    }
    holding_something_ = false;
    hold_body_ = 0;  // (hold_node_/hold_prop_ stay for the 50 ms throw force; cleared in Step)
  }
}

// ---------------------------------------------------------------- SpazNode::Throw
void Spaz::Throw(bool with_bomb_button, float scene_time_ms) {
  throwing_with_bomb_button_ = with_bomb_button;
  if (holding_something_ && !throwing_) {
    throw_start_ = scene_time_ms;
    have_thrown_ = true;
    float lrf = lr_smooth_;
    float udf = ud_smooth_;
    BoxClampToCircle(&lrf, &udf);
    float scale = fabsf(sqrtf(lrf * lrf + udf * udf));
    throw_power_ = 0.8f * (0.6f + 0.4f * scale);
    // If we *just* picked it up, scale down our throw power slightly
    float since_pick_up = scene_time_ms - last_pickup_time_;
    if (since_pick_up < 500.0f) throw_power_ *= 0.4f + 0.6f * (since_pick_up / 500.0f);
    // Lock in our throw direction.
    throw_lr_ = lr_smooth_;
    throw_ud_ = ud_smooth_;
    // Make ourself a note to drop the item as soon as possible with this power.
    throwing_ = true;
  }
}

// ---------------------------------------------------------------- SpazNode::PreFilterCollision
bool Spaz::PreFilterCollision(const GeomInfo* ours, const GeomInfo* theirs) const {
  if (!enabled_ || (theirs->spaz && !theirs->spaz->enabled_)) return false;  // game-side: parked spaz
  if (theirs->spaz == this) {
    // Head and torso collide with anyone who wants to; the pelvis and roller with no part of us.
    // (Head/torso/pelvis share one Part, which never collides with itself.)
    return false;
  }
  if (theirs->flags & kFlagBumper) {
    if (knockout_ || frozen_ || balance_ < 50 || ours->body_id != kRollerBodyID) return false;
  }
  if (ours->body_id == kRollerBodyID && ball_size_ <= 0.0f) return false;
  return true;
}

// ---------------------------------------------------------------- SpazNode::CollideCallback (core parts)
bool Spaz::CollideCallback(dContact* c, int count, const GeomInfo* ours, const GeomInfo* theirs) {
  const Tuning* tuning_ = &kTuning;
  // when stuff is hitting our head, so we know when to calc damage from head whiplash
  if (ours->body_id == kHeadBodyID && (!theirs->spaz || theirs->spaz->CanDamage())) last_head_collide_time_ = world->time_ms;
  if (ours->body_id != kRollerBodyID) {  // spaz_part_: head, torso, pelvis
    float erp, cfm;
    CalcERPCFM(tuning_->core_contact_stiffness, tuning_->core_contact_damping, kGameStepSeconds, &erp, &cfm);
    for (int i = 0; i < count; i++) {
      c[i].surface.soft_erp = erp;
      c[i].surface.soft_cfm = cfm;
    }
  }
  if (frozen_) for (int i = 0; i < count; i++) c[i].surface.mu = 0.4f;
  if (ours->body_id == kRollerBodyID) {
    unsigned f = theirs->flags;
    bool down_ball = (knockout_ || frozen_);
    if (!(f & kFlagBumper)) {
      for (int i = 0; i < count; i++) {
        float dot = fabsf(c[i].geom.normal[1]);
        if (dot > 1) dot = 1;
        else if (dot < 0) dot = 0;
        if (dot < 0.6f) {
          if ((f & kFlagTerrain) && !down_ball) {
            float kick = tuning_->roller_wall_kick_force;
            dBodyAddForce(roller.body, c[i].geom.normal[0] * kick, c[i].geom.normal[1] * kick,
                          c[i].geom.normal[2] * kick);
          }
          float erp, cfm;
          CalcERPCFM(tuning_->roller_side_contact_stiffness, tuning_->roller_side_contact_damping, kGameStepSeconds,
                     &erp, &cfm);
          c[i].surface.soft_erp = erp;
          c[i].surface.soft_cfm = cfm;
          c[i].surface.mu = 0.0f;
        } else {
          float stiffness = down_ball ? tuning_->down_ball_contact_stiffness : tuning_->roller_floor_contact_stiffness;
          float damping = down_ball ? tuning_->down_ball_contact_damping : tuning_->roller_floor_contact_damping;
          float erp, cfm;
          CalcERPCFM(stiffness, damping, kGameStepSeconds, &erp, &cfm);
          c[i].surface.soft_erp = erp;
          c[i].surface.soft_cfm = cfm;
        }
      }
    }
    if (wake_slide_ > 0) for (int i = 0; i < count; i++) c[i].surface.mu = 0.0f;
  } else {
    for (int i = 0; i < count; i++) c[i].surface.mu *= tuning_->body_friction_scale;
  }
  return true;
}

// ---------------------------------------------------------------- Dynamics::ProcessCollision_ (pairs)
static void NearCallback(void*, dGeomID o1, dGeomID o2) {
  World* w = &g_world;
  // Ballistica tests terrain in its own TerrainCollider, always as (body geom, terrain geom), so
  // contact normals point out of the terrain into the body (the roller's wall kick relies on it).
  if (!dGeomGetBody(o1) && dGeomGetBody(o2)) { dGeomID t = o1; o1 = o2; o2 = t; }
  auto* r1 = static_cast<GeomInfo*>(dGeomGetData(o1));
  auto* r2 = static_cast<GeomInfo*>(dGeomGetData(o2));
  if (!r1 || !r2 || r1->off || r2->off) return;
  dBodyID b1 = dGeomGetBody(o1), b2 = dGeomGetBody(o2);
  if (!b1 && !b2) return;  // landscapes never collide against landscapes
  if (r1->spaz && r1->spaz == r2->spaz) return;  // one node's parts: PreFilter says no for every core pair
  if (r1->spaz && !r1->spaz->PreFilterCollision(r1, r2)) return;
  if (r2->spaz && !r2->spaz->PreFilterCollision(r2, r1)) return;
  const int kMax = 20;  // MAX_CONTACTS
  dContact contact[kMax];
  int numc = dCollide(o1, o2, kMax, &contact[0].geom, sizeof(dContact));
  if (!numc) return;
  // footing messages (spazfactory: roller and spaz parts touching footing material)
  if (r1->spaz && (r2->flags & kFlagFooting)) r1->spaz->footing_next_++;
  if (r2->spaz && (r1->flags & kFlagFooting)) r2->spaz->footing_next_++;
  float friction = 1.2f * sqrtf(r1->friction * r2->friction);
  float bounce = sqrtf(r1->bounce * r2->bounce);
  float stiffness;
  if (r1->stiffness < 0.00000001f || r2->stiffness < 0.00000001f) stiffness = 0.00000001f;
  else stiffness = 8000 * sqrtf(r1->stiffness * r2->stiffness);
  float damping = 80 * r1->damping + r2->damping;
  if ((stiffness < 0.00000001f) && (damping < 0.00000001f)) damping = 0.00000001f;
  float erp = (kGameStepSeconds * stiffness) / ((kGameStepSeconds * stiffness) + damping);
  float cfm = 1.0f / ((kGameStepSeconds * stiffness) + damping);
  for (int i = 0; i < numc; i += 1) {
    contact[i].surface.mode = dContactBounce | dContactSoftCFM | dContactSoftERP | dContactApprox1;
    contact[i].surface.mu2 = 0;
    contact[i].surface.bounce_vel = 0.1f;
    contact[i].surface.mu = friction;
    contact[i].surface.bounce = bounce;
    contact[i].surface.soft_cfm = cfm;
    contact[i].surface.soft_erp = erp;
  }
  if (r1->spaz && !r1->spaz->CollideCallback(contact, numc, r1, r2)) return;
  if (r2->spaz && !r2->spaz->CollideCallback(contact, numc, r2, r1)) return;
  if (b1) dBodyEnable(b1);  // DEPARTURE: geom_wake_on_collide is per-material; wake always
  if (b2) dBodyEnable(b2);
  for (int i = 0; i < numc && w->dbg_count < 64; i++) {
    float* d = &w->dbg[10 * w->dbg_count++];
    auto who = [w](const GeomInfo* r) -> float {
      if (r->spaz) { for (int k = 0; k < w->spaz_count; k++) if (w->spazzes[k] == r->spaz) return (float)(k * 10 + r->body_id); }
      if (r->prop >= 0) return (float)(1000 + r->prop);
      return (float)(-1 - (r - w->statics));
    };
    d[0] = who(r1); d[1] = who(r2);
    d[2] = contact[i].geom.pos[0]; d[3] = contact[i].geom.pos[1]; d[4] = contact[i].geom.pos[2];
    d[5] = contact[i].geom.normal[0]; d[6] = contact[i].geom.normal[1]; d[7] = contact[i].geom.normal[2];
    d[8] = contact[i].geom.depth; d[9] = contact[i].surface.mu;
  }
  for (int i = 0; i < numc; i += 1) {
    dJointID constraint = dJointCreateContact(w->world, w->contacts, contact + i);
    dJointAttach(constraint, b1, b2);
  }
  w->contact_count += numc;
}

// ---------------------------------------------------------------- C API for JavaScript
extern "C" {
void bsWorldReset() {
  World* w = &g_world;
  if (w->world) {
    dJointGroupDestroy(w->contacts);
    dSpaceDestroy(w->space);
    dWorldDestroy(w->world);
    for (int i = 0; i < w->spaz_count; i++) delete w->spazzes[i];
  }
  for (Prop& p : w->props) p = Prop();
  w->spaz_count = 0;
  w->static_count = 0;
  w->stepnum = 0;
  w->time_ms = 0;
  // Dynamics::ResetODE_
  w->world = dWorldCreate();
  dWorldSetGravity(w->world, 0, -20, 0);
  dWorldSetContactSurfaceLayer(w->world, 0.001f);
  dWorldSetAutoDisableFlag(w->world, true);
  dWorldSetAutoDisableSteps(w->world, 5);
  dWorldSetAutoDisableLinearThreshold(w->world, 0.1f);
  dWorldSetAutoDisableAngularThreshold(w->world, 0.1f);
  dWorldSetAutoDisableSteps(w->world, 10);
  dWorldSetAutoDisableTime(w->world, 0);
  dWorldSetQuickStepNumIterations(w->world, 10);
  w->space = dHashSpaceCreate(nullptr);
  w->contacts = dJointGroupCreate(0);
  dRandSetSeed(5432);
}

static GeomInfo* NewStatic(unsigned flags, float friction) {
  World* w = &g_world;
  if (w->static_count >= 512) return nullptr;
  GeomInfo* g = &w->statics[w->static_count++];
  *g = GeomInfo();
  g->flags = flags;
  g->friction = friction;
  return g;
}
int bsAddPlane(float nx, float ny, float nz, float d, unsigned flags, float friction) {
  GeomInfo* g = NewStatic(flags, friction);
  if (!g) return -1;
  dGeomID geom = dCreatePlane(g_world.space, nx, ny, nz, d);
  dGeomSetData(geom, g);
  return g_world.static_count - 1;
}
int bsAddBox(float x, float y, float z, float lx, float ly, float lz, float yaw, unsigned flags, float friction) {
  GeomInfo* g = NewStatic(flags, friction);
  if (!g) return -1;
  dGeomID geom = dCreateBox(g_world.space, lx, ly, lz);
  dGeomSetPosition(geom, x, y, z);
  dMatrix3 r;
  dRFromAxisAndAngle(r, 0, 1, 0, yaw);
  dGeomSetRotation(geom, r);
  dGeomSetData(geom, g);
  return g_world.static_count - 1;
}
int bsAddSphere(float x, float y, float z, float radius, unsigned flags, float friction) {
  GeomInfo* g = NewStatic(flags, friction);
  if (!g) return -1;
  dGeomID geom = dCreateSphere(g_world.space, radius);
  dGeomSetPosition(geom, x, y, z);
  dGeomSetData(geom, g);
  return g_world.static_count - 1;
}
// upright cylinder (ODE's Z-axis cylinder turned to Y)
int bsAddCylinder(float x, float y, float z, float radius, float length, unsigned flags, float friction) {
  GeomInfo* g = NewStatic(flags, friction);
  if (!g) return -1;
  dGeomID geom = dCreateCylinder(g_world.space, radius, length);
  dGeomSetPosition(geom, x, y, z);
  dMatrix3 r;
  dRFromAxisAndAngle(r, 1, 0, 0, kPi * 0.5f);
  dGeomSetRotation(geom, r);
  dGeomSetData(geom, g);
  return g_world.static_count - 1;
}

// triangle mesh terrain: verts (x,y,z floats) and indices (3 ints a triangle) must stay allocated
int bsAddTriMesh(const float* verts, int nverts, const int* idx, int nidx, unsigned flags, float friction) {
  GeomInfo* g = NewStatic(flags, friction);
  if (!g) return -1;
  dTriMeshDataID data = dGeomTriMeshDataCreate();
  dGeomTriMeshDataBuildSingle(data, verts, 3 * sizeof(float), nverts, idx, nidx, 3 * sizeof(int));
  dGeomID geom = dCreateTriMesh(g_world.space, data, nullptr, nullptr, nullptr);
  dGeomSetData(geom, g);
  return g_world.static_count - 1;
}

// a piece of ground that is not there any more (or is back). Bodies asleep on it are woken by the caller
void bsStaticEnable(int i, int on) {
  World* w = &g_world;
  if (i < 0 || i >= w->static_count) return;
  w->statics[i].off = !on;
}
void bsSetGravity(float y) { dWorldSetGravity(g_world.world, 0, y, 0); }
void bsStaticFriction(int i, float friction) { if (i >= 0 && i < g_world.static_count) g_world.statics[i].friction = friction; }

int bsSpazCreate(float x, float y, float z, float angle_deg) {
  World* w = &g_world;
  if (w->spaz_count >= 16) return -1;
  Spaz* s = new Spaz();
  s->world = w;
  s->Create(x, y, z, angle_deg);
  w->spazzes[w->spaz_count] = s;
  return w->spaz_count++;
}
void bsSpazStand(int i, float x, float y, float z, float angle_deg) { g_world.spazzes[i]->Stand(x, y, z, angle_deg); }

// lr, ud in -1..1 (Ballistica's stick: ud up = -z); run 0..1
void bsSpazInput(int i, float lr, float ud, float run, int hold_position) {
  Spaz* s = g_world.spazzes[i];
  int l = (int)(127.0f * lr), u = (int)(127.0f * ud);
  s->lr_ = (signed char)(l < -127 ? -127 : (l > 127 ? 127 : l));
  s->ud_ = (signed char)(u < -127 ? -127 : (u > 127 ? 127 : u));
  s->run_ = run;
  s->hold_position_pressed_ = hold_position != 0;
}
// SetJumpPressed (press): jump_ = jump_steps
void bsSpazJump(int i) {
  Spaz* s = g_world.spazzes[i];
  if (s->frozen_ || s->knockout_) return;
  s->jump_ = kTuning.jump_steps;
}
// "can_fly" and DoFlyPress: a press of JUMP is a flap
void bsSpazSetFly(int i, int on) { Spaz* s = g_world.spazzes[i]; s->can_fly_ = on != 0; if (!on) { s->fly_power_ = 0; s->trying_to_fly_ = false; } }
void bsSpazFly(int i) {
  Spaz* s = g_world.spazzes[i];
  if (!s->can_fly_ || s->knockout_ || s->frozen_) return;
  s->fly_power_ += 25.0f;
  s->trying_to_fly_ = true;
}
void bsSpazSetKnockout(int i, int steps) { g_world.spazzes[i]->knockout_ = steps; }
// game-side holds (items in Rapier); a spaz held through bsSpazHold keeps its own flag
// NodeMessageType::kKnockout: knockout_ = min(40, max(knockout_, amt * 0.07)); one unit lasts 5 steps
// on the ground (10 in the air)
void bsSpazKnockoutMsg(int i, float amt) {
  Spaz* s = g_world.spazzes[i];
  int k = (int)(amt * 0.07f);
  if (k < 0) k = 0;
  if (k < s->knockout_) k = s->knockout_;
  s->knockout_ = k > 40 ? 40 : k;
}
void bsSpazSetHolding(int i, int holding) { Spaz* s = g_world.spazzes[i]; if (!s->pickup_joint_ && !s->throwing_) s->holding_something_ = holding != 0; }
void bsSpazSetThrown(int i) { g_world.spazzes[i]->have_thrown_ = true; g_world.spazzes[i]->throw_start_ = g_world.time_ms; }
void bsSpazSetRollAmt(int i, float roll) { g_world.spazzes[i]->roll_amt_ = roll; }
void bsSpazSetTurnMult(int i, float m) { g_world.spazzes[i]->turn_mult_ = m; }
// SpazNode::SetFrozen -> UpdateJoints -> SpazPose::ApplyRestPose (the pelvis is the only core joint
// in it): frozen locks the joint at its current angle and stiffens it into a statue
void bsSpazSetFrozen(int i, int on) {
  Spaz* s = g_world.spazzes[i];
  bool val = on != 0;
  if (val == s->frozen_) return;
  s->frozen_ = val;
  s->last_shatter_test_time_ = g_world.time_ms;
  s->should_shatter_ = false;
  if (!s->frozen_) dBodyEnable(s->head.body);
  float l_still_scale = 1.0f, l_damp_scale = 1.0f, a_stiff_scale = 1.0f, a_damp_scale = 1.0f;
  if (val) {
    l_still_scale *= 5.0f;
    l_damp_scale *= 0.2f;
    a_stiff_scale *= 1000.0f;
    a_damp_scale *= 0.2f;
  } else {
    dQFromAxisAndAngle(s->pelvis_joint_->qrel, 1, 0.0f, 0.0f, -0.4f);
  }
  s->pelvis_joint_->linearStiffness = kTuning.pelvis_linear_stiffness * l_still_scale;
  s->pelvis_joint_->linearDamping = kTuning.pelvis_linear_damping * l_damp_scale;
  s->pelvis_joint_->angularStiffness = kTuning.pelvis_angular_stiffness * a_stiff_scale;
  s->pelvis_joint_->angularDamping = kTuning.pelvis_angular_damping * a_damp_scale;
  if (val) ballistica::base::JointFixedEFFreezeAngle(s->pelvis_joint_);
}
void bsSpazSetDead(int i, int dead) { g_world.spazzes[i]->dead_ = dead != 0; }

// Scene::Step: nodes step, then Dynamics::Process (collide, QuickStep, empty contacts)
void bsWorldStep() {
  World* w = &g_world;
  for (int i = 0; i < w->spaz_count; i++) if (w->spazzes[i]->enabled_) w->spazzes[i]->Step(w->time_ms, w->stepnum);
  for (Prop& p : w->props) if (p.used) p.Step();
  for (int i = 0; i < w->spaz_count; i++) w->spazzes[i]->footing_next_ = 0;
  w->contact_count = 0;
  w->dbg_count = 0;
  dSpaceCollide(w->space, nullptr, NearCallback);
  dWorldQuickStep(w->world, kGameStepSeconds);
  dJointGroupEmpty(w->contacts);
  // DEPARTURE: footing_ in Ballistica counts footing collisions through connect/disconnect
  // messages; counting this step's touching pairs gives the same number while contact lasts.
  for (int i = 0; i < w->spaz_count; i++) w->spazzes[i]->footing_ = w->spazzes[i]->footing_next_;
  w->stepnum++;
  w->time_ms += kGameStepSeconds * 1000.0f;
}

// out: 5 bodies x (pos 3 + quat 4) = 35, then torso vel 3, roller vel 3, torso avel 3,
// footing, balance, run_gas, knockout, punch_dir x/z, lr_norm, ud_norm, a_vel_y_smoothed,
// punch momentum angular/linear, speed_smoothed, jump, wake_slide, ball_size  (= 63 floats)
int bsSpazRead(int i, float* out) {
  Spaz* s = g_world.spazzes[i];
  int k = 0;
  dBodyID bodies[5] = {s->head.body, s->torso.body, s->pelvis.body, s->roller.body, s->stand.body};
  for (dBodyID b : bodies) {
    const dReal* p = dBodyGetPosition(b);
    const dReal* q = dBodyGetQuaternion(b);
    out[k++] = p[0]; out[k++] = p[1]; out[k++] = p[2];
    out[k++] = q[0]; out[k++] = q[1]; out[k++] = q[2]; out[k++] = q[3];
  }
  const dReal* v = dBodyGetLinearVel(s->torso.body);
  out[k++] = v[0]; out[k++] = v[1]; out[k++] = v[2];
  v = dBodyGetLinearVel(s->roller.body);
  out[k++] = v[0]; out[k++] = v[1]; out[k++] = v[2];
  v = dBodyGetAngularVel(s->torso.body);
  out[k++] = v[0]; out[k++] = v[1]; out[k++] = v[2];
  out[k++] = (float)s->footing_;
  out[k++] = (float)s->balance_;
  out[k++] = s->run_gas_;
  out[k++] = (float)s->knockout_;
  out[k++] = s->punch_dir_x_;
  out[k++] = s->punch_dir_z_;
  out[k++] = s->lr_norm_;
  out[k++] = s->ud_norm_;
  out[k++] = s->a_vel_y_smoothed_;
  out[k++] = s->punch_momentum_angular_;
  out[k++] = s->punch_momentum_linear_;
  out[k++] = s->speed_smoothed_;
  out[k++] = (float)s->jump_;
  out[k++] = (float)s->wake_slide_;
  out[k++] = s->ball_size_;
  return k;
}
// body handles for impulses/positions from JS: 0 head, 1 torso, 2 pelvis, 3 roller, 4 stand
void* bsSpazBody(int i, int which) {
  Spaz* s = g_world.spazzes[i];
  dBodyID bodies[5] = {s->head.body, s->torso.body, s->pelvis.body, s->roller.body, s->stand.body};
  return bodies[which];
}
// add a velocity change to every simulated body of the spaz (knock-back, throws, bouncers)
void bsSpazAddVel(int i, float dx, float dy, float dz) {
  Spaz* s = g_world.spazzes[i];
  dBodyID bodies[4] = {s->head.body, s->torso.body, s->pelvis.body, s->roller.body};
  for (dBodyID b : bodies) {
    const dReal* v = dBodyGetLinearVel(b);
    dBodyEnable(b);
    dBodySetLinearVel(b, v[0] + dx, v[1] + dy, v[2] + dz);
  }
}
// RigidBody::ApplyImpulse (rigid_body.cc), spaz bodies only. rnd: three numbers 0..1 for the point a blast pushes at
// (Ballistica rolls them itself; here the game's own generator does, so that two browsers agree).
static float ApplyImpulse(dBodyID body, const float* p, const float* v, const float* fdir, float mag, float v_mag, float radius,
                          bool calc_only, const float* rnd) {
  float total_mag = 0.0f;
  dMass mass;
  dBodyGetMass(body, &mass);
  if (radius <= 0.0f) {
    dVector3 v_diff = {v[0], v[1], v[2]};
    dVector3 f = {fdir[0], fdir[1], fdir[2]};
    float len = sqrtf(f[0] * f[0] + f[1] * f[1] + f[2] * f[2]);
    if (len > 0.0f) { f[0] /= len; f[1] /= len; f[2] /= len; } else { f[0] = 1.0f; }
    total_mag = mag + sqrtf(v_diff[0] * v_diff[0] + v_diff[1] * v_diff[1] + v_diff[2] * v_diff[2]) * v_mag;
    for (int i = 0; i < 3; i++) f[i] *= total_mag * 1.8f;
    f[1] *= 2.0f;  // exaggerate the force in y
    if (!calc_only) { dBodyEnable(body); dBodyAddForceAtPos(body, f[0], f[1], f[2], p[0], p[1], p[2]); }
  } else {
    const dReal* us = dBodyGetPosition(body);
    float d[3] = {p[0] - us[0], p[1] - us[1], p[2] - us[2]};
    float len = sqrtf(d[0] * d[0] + d[1] * d[1] + d[2] * d[2]);
    if (len == 0.0f) len = 0.0001f;
    if (len < radius) {
      float this_mag = mag * (1.0f - len / radius) * mass.mass;
      total_mag += this_mag;
      float f[3] = {d[0] * -this_mag / len, d[1] * -this_mag / len, d[2] * -this_mag / len};
      f[0] *= 0.5f; f[2] *= 0.5f;
      if (f[1] > 0.0f) f[1] *= 2.0f;
      if (!calc_only) {
        dBodyEnable(body);
        dBodyAddForceAtPos(body, f[0], f[1], f[2], us[0] + 0.6f * (rnd[0] - 0.5f), us[1] + 0.6f * (rnd[1] - 0.5f), us[2] + 0.6f * (rnd[2] - 0.5f));
      }
    }
  }
  return total_mag;
}
// NodeMessageType::kImpulse, as it is in Ballistica. a: pos 3, velocity 3, force dir 3, mag, velocity mag, radius, 9 random
// numbers. Returns the damage (spaz.py multiplies it by 0.22). The game's own blows go through bsSpazTumble; this one is the
// yardstick they are measured against (tests/feel.test.mjs, docs/specs/2026-12-25-bodies-design.md).
float bsSpazImpulse(int i, const float* a, int calc_only) {
  Spaz* s = g_world.spazzes[i];
  const float *p = a, *v = a + 3, *fd = a + 6, *rnd = a + 12;
  float mag = a[9], v_mag = a[10], radius = a[11], dmg = 0.0f;
  if (!calc_only) s->last_external_impulse_time_ = g_world.time_ms;
  if (radius > 0.0f) {
    dmg += 5.0f * ApplyImpulse(s->head.body, p, v, fd, mag, v_mag, radius, calc_only, rnd);
    dmg += ApplyImpulse(s->torso.body, p, v, fd, mag, v_mag, radius, calc_only, rnd + 3);
    dmg += ApplyImpulse(s->pelvis.body, p, v, fd, mag, v_mag, radius, calc_only, rnd + 6);
  } else {
    dBodyID b[3] = {s->head.body, s->torso.body, s->pelvis.body};
    float d[3];
    for (int k = 0; k < 3; k++) {
      const dReal* q = dBodyGetPosition(b[k]);
      d[k] = sqrtf((p[0] - q[0]) * (p[0] - q[0]) + (p[1] - q[1]) * (p[1] - q[1]) + (p[2] - q[2]) * (p[2] - q[2]));
    }
    dmg += 5.0f * ApplyImpulse(d[0] < d[1] && d[0] < d[2] ? b[0] : b[1], p, v, fd, mag, v_mag, radius, calc_only, rnd);
  }
  if (!calc_only) {
    int k = (int)(dmg * 0.02f) - 24;
    if (k < s->knockout_) k = s->knockout_;
    s->knockout_ = k > 26 ? 26 : k;
  }
  return dmg;
}
// A push that turns him over: the same change of speed for the whole body as bsSpazAddVel, but given the way Ballistica gives
// every push, as a force for one step at a point of each body. a: velocity change 3, then a point 3 for head, torso and pelvis,
// measured from the middle of each.
void bsSpazTumble(int i, const float* a) {
  Spaz* s = g_world.spazzes[i];
  s->last_external_impulse_time_ = g_world.time_ms;
  dBodyID bodies[4] = {s->head.body, s->torso.body, s->pelvis.body, s->roller.body};
  for (int k = 0; k < 4; k++) {
    dBodyID b = bodies[k];
    dMass m;
    dBodyGetMass(b, &m);
    dBodyEnable(b);
    float f = m.mass / kGameStepSeconds;
    const dReal* p = dBodyGetPosition(b);
    if (k == 3) dBodyAddForce(b, a[0] * f, a[1] * f, a[2] * f);
    else dBodyAddForceAtPos(b, a[0] * f, a[1] * f, a[2] * f, p[0] + a[3 + k * 3], p[1] + a[4 + k * 3], p[2] + a[5 + k * 3]);
  }
}
// how hard he has hit his own head on something since the last call (0 = not); spaz.py _hit_self(intensity)
float bsSpazImpact(int i) {
  Spaz* s = g_world.spazzes[i];
  float v = s->impact_out_;
  s->impact_out_ = 0.0f;
  return v;
}
// a frozen man has hit something hard enough to break (spaz_node.cc "ShouldShatter")
int bsSpazShatter(int i) {
  Spaz* s = g_world.spazzes[i];
  int v = s->should_shatter_ ? 1 : 0;
  s->should_shatter_ = false;
  return v;
}
// game-side parking (knocked out into the ragdoll, dead): no stepping, no collisions
void bsSpazSetEnabled(int i, int on) {
  Spaz* s = g_world.spazzes[i];
  s->enabled_ = on != 0;
  dBodyID bodies[5] = {s->head.body, s->torso.body, s->pelvis.body, s->roller.body, s->stand.body};
  for (dBodyID b : bodies) {
    if (on) dBodyEnable(b); else dBodyDisable(b);
  }
  if (on) { s->knockout_ = 0; s->balance_ = 0; s->ball_size_ = 1.0f; }
}
// pick up another spaz by one of its bodies (0 head, 1 torso, 2 pelvis); -1 holder drops
void bsSpazHold(int i, int other, int body_id) {
  Spaz* s = g_world.spazzes[i];
  if (other < 0) { s->DropHeldObject(); s->hold_node_ = nullptr; s->hold_prop_ = -1; return; }
  s->SetHoldNode(g_world.spazzes[other], body_id, g_world.time_ms);
}
void bsSpazThrow(int i, int with_bomb_button, int bomb_pressed) {
  Spaz* s = g_world.spazzes[i];
  s->bomb_pressed_ = bomb_pressed != 0;
  s->Throw(with_bomb_button != 0, g_world.time_ms);
}
int bsSpazHolding(int i) { return g_world.spazzes[i]->holding_something_ ? 1 : 0; }

// ---- props (PropNode): shape 0 = box (crate: lx ly lz), 1 = barrel (radius lx, length ly);
// mass is RigidBody::SetDimensions' density 5 x density_mult over the shape
int bsPropCreate(int shape, float lx, float ly, float lz, float density_mult, float x, float y, float z,
                 float yaw, unsigned flags, float friction, float bounce) {
  World* w = &g_world;
  int idx = -1;
  for (int i = 0; i < 64; i++) if (!w->props[i].used) { idx = i; break; }
  if (idx < 0) return -1;
  Prop* p = &w->props[idx];
  *p = Prop();
  p->used = true;
  p->info.prop = idx;
  p->info.flags = flags;
  p->info.friction = friction;
  p->info.bounce = bounce;
  p->body = dBodyCreate(w->world);
  float density = 5.0f * density_mult;
  dMass m;
  if (shape == 0) {
    p->geom = dCreateBox(w->space, lx, ly, lz);
    dMassSetBox(&m, density, lx, ly, lz);
  } else {
    // DEPARTURE: Ballistica has no barrel. ODE has no cylinder-cylinder test (the mushroom drums
    // and other barrels), so the barrel collides as an octagonal prism: a box and the same box
    // turned 45 degrees (in a geom transform, as RigidBody builds its composite cylinder), with
    // a cylinder's mass.
    float side = 2.0f * lx * cosf(kPi / 8.0f);  // octagon across the flats = 2 r cos(22.5)
    p->geom = dCreateBox(w->space, side, ly, side);
    p->geom2 = dCreateGeomTransform(w->space);
    dGeomTransformSetCleanup(p->geom2, 1);
    dGeomTransformSetInfo(p->geom2, 1);
    dGeomID inner = dCreateBox(nullptr, side, ly, side);
    dMatrix3 r;
    dRFromAxisAndAngle(r, 0, 1, 0, kPi * 0.25f);
    dGeomSetRotation(inner, r);
    dGeomTransformSetGeom(p->geom2, inner);
    dMassSetCylinder(&m, density, 2, lx, ly);
  }
  dBodySetMass(p->body, &m);
  dGeomSetBody(p->geom, p->body);
  dGeomSetData(p->geom, &p->info);
  if (p->geom2) { dGeomSetBody(p->geom2, p->body); dGeomSetData(p->geom2, &p->info); }
  dBodySetPosition(p->body, x, y, z);
  dQuaternion q;
  dQFromAxisAndAngle(q, 0, 1, 0, yaw);
  dBodySetQuaternion(p->body, q);
  return idx;
}
void bsPropDestroy(int idx) {
  World* w = &g_world;
  Prop* p = &w->props[idx];
  if (!p->used) return;
  for (int i = 0; i < w->spaz_count; i++) {
    Spaz* s = w->spazzes[i];
    if (s->hold_prop_ == idx) { s->DropHeldObject(); s->hold_prop_ = -1; s->have_thrown_ = false; }
  }
  dGeomDestroy(p->geom);
  if (p->geom2) dGeomDestroy(p->geom2);
  dBodyDestroy(p->body);
  *p = Prop();
}
// out: pos 3, quat 4 (w x y z), vel 3, avel 3, enabled  (= 14 floats)
int bsPropRead(int idx, float* out) {
  dBodyID b = g_world.props[idx].body;
  const dReal* p = dBodyGetPosition(b);
  const dReal* q = dBodyGetQuaternion(b);
  const dReal* v = dBodyGetLinearVel(b);
  const dReal* a = dBodyGetAngularVel(b);
  int k = 0;
  for (int i = 0; i < 3; i++) out[k++] = p[i];
  for (int i = 0; i < 4; i++) out[k++] = q[i];
  for (int i = 0; i < 3; i++) out[k++] = v[i];
  for (int i = 0; i < 3; i++) out[k++] = a[i];
  out[k++] = dBodyIsEnabled(b) ? 1.0f : 0.0f;
  return k;
}
float bsPropMass(int idx) { dMass m; dBodyGetMass(g_world.props[idx].body, &m); return m.mass; }
void bsPropSetVel(int idx, float vx, float vy, float vz) {
  dBodyID b = g_world.props[idx].body; dBodyEnable(b); dBodySetLinearVel(b, vx, vy, vz);
}
void bsPropSetAVel(int idx, float vx, float vy, float vz) {
  dBodyID b = g_world.props[idx].body; dBodyEnable(b); dBodySetAngularVel(b, vx, vy, vz);
}
void bsPropSetPos(int idx, float x, float y, float z) {
  dBodyID b = g_world.props[idx].body; dBodyEnable(b); dBodySetPosition(b, x, y, z);
}
// SpazNode::SetHoldNode with a prop node
void bsSpazHoldProp(int i, int prop) { g_world.spazzes[i]->SetHoldProp(prop, g_world.time_ms); }
int bsDebugContacts(float* out) { memcpy(out, g_world.dbg, sizeof(float) * 10 * g_world.dbg_count); return g_world.dbg_count; }
int bsWorldContactCount() { return g_world.contact_count; }
float bsWorldTimeMs() { return g_world.time_ms; }
}
