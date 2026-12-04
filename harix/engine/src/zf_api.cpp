// HARIX's engine behind AFC's engine API (native/src/gf_api.h): the same calls the Godot side already makes
// (start, frame, state, input), served by zocram4cc's engine instead of Google's.
//
// Their engine is a whole program with its own clock and threads, so it runs as one: gf_start writes a config
// (a headless full match, the left team played through the scripted pad), changes into the data folder and
// starts their main() on a thread of its own. The match then runs in real time on that thread; gf_frame does
// nothing, gf_state reads the latest positions under the engine's put-buffer lock, and gf_input hands the
// player's stick and buttons to the pad (hid/scriptedgamepad.hpp, SetAuto).
#include <unistd.h>

#include <atomic>
#include <chrono>
#include <cmath>
#include <cstdio>
#include <fstream>
#include <mutex>
#include <string>
#include <thread>

#include "../../../native/src/gf_api.h"
#include "gametask.hpp"
#include "hid/scriptedgamepad.hpp"
#include "main.hpp"
#include "onthepitch/ball.hpp"
#include "onthepitch/match.hpp"
#include "onthepitch/player/humanoid/humanoid.hpp"
#include "onthepitch/player/player.hpp"
#include "onthepitch/team.hpp"

int zf_main_entry(int argc, const char** argv);   // their main(), renamed at compile time
std::shared_ptr<GameTask> GetGameTask();

namespace afc {

static std::thread g_thread;
static std::atomic<bool> g_running{false};
static std::string g_argv0, g_config;

// their skeleton is keyed by name; AFC's 14 joints in AFC's order
static const char* const kZfJoint[J_COUNT] = {"player",     "body",           "middle",      "neck",
                                              "left_shoulder", "left_elbow", "right_shoulder", "right_elbow",
                                              "left_thigh", "left_knee",    "left_ankle",  "right_thigh",
                                              "right_knee", "right_ankle"};

static Match* live_match() {
  std::shared_ptr<GameTask> gt = GetGameTask();
  return gt ? gt->GetMatch() : nullptr;
}

bool gf_start(const GfSetup& s) {
  if (g_running) return live_match() != nullptr;
  g_config = s.data_dir + "/harix.config";
  std::ofstream c(g_config);
  c << "\"graphics3d_renderer\" \"null\"\n"
    << "\"menu_smoke_test_full_match\" \"true\"\n"
    << "\"menu_smoke_test_gamepad_match\" \"" << (s.human_players > 0 ? "true" : "false") << "\"\n"
    << "\"input_script\" \"" << (s.human_players > 0 ? "live" : "") << "\"\n"
    << "\"match_duration_minutes\" \"" << std::max(1, s.match_frames / 6000) << "\"\n"
    << "\"menu_smoke_match_time_scale\" \"1.0\"\n"
    << "\"intro_cutscene_seconds\" \"2.0\"\n"
    << "\"random_seed\" \"" << s.seed << "\"\n"
    << "\"stadium_object\" \"media/objects/stadiums/test/test.object\"\n";
  c.close();
  g_argv0 = s.data_dir + "/harix";
  if (chdir(s.data_dir.c_str()) != 0) return false;
  g_running = true;
  g_thread = std::thread([] {
    const char* argv[2] = {g_argv0.c_str(), g_config.c_str()};
    zf_main_entry(2, argv);
    g_running = false;
  });
  g_thread.detach();
  // their loading takes a few seconds: wait for the match to exist
  for (int i = 0; i < 600 && !live_match(); i++) std::this_thread::sleep_for(std::chrono::milliseconds(50));
  return live_match() != nullptr;
}

bool gf_running() { return g_running && live_match() != nullptr; }
void gf_frame() {}   // their engine keeps its own time
void gf_stop() {}

void gf_input(float dx, float dy, unsigned b) {
  std::string s;
  if (b & GF_SPRINT) s += 'S';
  if (b & GF_DRIBBLE) s += 'D';
  if (b & GF_SHORT_PASS) s += 'P';
  if (b & GF_HIGH_PASS) s += 'H';
  if (b & GF_LONG_PASS) s += 'L';
  if (b & GF_SHOT) s += 'T';
  if (s.empty()) s = "-";
  ScriptedGamepad::SetAuto(dx, dy, s);
}

static void put_quat(float* o, const Quaternion& q) {
  o[0] = (float)q.elements[0];
  o[1] = (float)q.elements[1];
  o[2] = (float)q.elements[2];
  o[3] = (float)q.elements[3];
}

void gf_state(GfState* out) {
  *out = GfState{};
  Match* m = live_match();
  if (!m) return;
  std::shared_ptr<GameTask> gt = GetGameTask();
  std::lock_guard<std::timed_mutex> lock(gt->PutMutex());
  Ball* b = m->GetBall();
  const Vector3 bp = b->Predict(0);
  for (int k = 0; k < 3; k++) out->ball[k] = (float)bp.coords[k];
  const Vector3 bv = b->GetMovement();
  for (int k = 0; k < 3; k++) out->ball_vel[k] = (float)bv.coords[k];
  out->goals[0] = m->GetScore(0);
  out->goals[1] = m->GetScore(1);
  out->in_play = m->IsInPlay() ? 1 : 0;
  out->game_mode = m->IsInSetPiece() ? 3 : 0;
  out->minute = m->GetMatchTime_ms() / 60000.0f;
  out->ball_owner_team = -1;
  out->ball_owner_player = -1;
  out->controlled = -1;
  out->last_goal_team = -1;
  out->setpiece_taker = -1;
  out->last_scorer = -1;
  for (int t = 0; t < 2; t++) {
    std::vector<Player*> ps;
    m->GetTeam(t)->GetAllPlayers(ps);
    for (int i = 0; i < 11 && i < (int)ps.size(); i++) {
      GfPlayer& gp = out->players[t * 11 + i];
      Player* p = ps[i];
      Humanoid* h = p->CastHumanoid();
      if (!h) continue;
      const Vector3 pos = h->GetHumanoidNode()->GetPosition();
      gp.pos[0] = (float)pos.coords[0];
      gp.pos[1] = (float)pos.coords[1];
      gp.pos[2] = (float)pos.coords[2];
      const Quaternion hr = h->GetHumanoidNode()->GetRotation();
      const Vector3 fwd = hr * Vector3(0, -1, 0);
      gp.yaw = (float)std::atan2(fwd.coords[1], fwd.coords[0]);
      const NodeMap& nm = h->GetNodeMap();
      const Vector3 rp = nm.at("player")->GetPosition();
      for (int k = 0; k < 3; k++) gp.root[k] = (float)rp.coords[k];
      for (int j = 0; j < J_COUNT; j++) put_quat(gp.joints[j], nm.at(kZfJoint[j])->GetRotation());
      gp.role = (int)p->GetFormationEntry().role;
      gp.active = p->IsActive() ? 1 : 0;
      gp.has_ball = p->HasPossession() ? 1 : 0;
      if (gp.has_ball) {
        out->ball_owner_team = t;
        out->ball_owner_player = i;
      }
      if (t == 0 && m->GetTeam(0)->IsHumanControlled(p->GetID())) out->controlled = i;
    }
  }
}

// the rest of AFC's API: not served by this engine yet
bool gf_brain_on() { return false; }
int gf_brain_last(int) { return -1; }
void gf_brain_obs(TzObs*, bool) {}
void gf_substitute(int, int) {}
void gf_set_player_stats(int, int, const float*) {}
void gf_set_style(int, int) {}
void gf_pass_to(float, float, int) {}
void gf_set_tactics(int, float, float, float) {}

}  // namespace afc
