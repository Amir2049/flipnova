// HARIX on Android: SDL's activity calls SDL_main here. The game's data ships as APK assets (listed in
// harix_files.txt); the first run copies them to the app's internal storage, then their main() runs there
// with a config for the phone: full screen at the display's size, OpenGL ES, a match against the computer
// with the left team on the touch controls (opengl_renderer3d.cpp, ZfTouch).
#include <SDL.h>
#include <sys/stat.h>
#include <unistd.h>

#include <cstdio>
#include <fstream>
#include <sstream>
#include <string>
#include <vector>

int zf_main_entry(int argc, const char** argv);

static const char* kVersion = "harix-data-1";

static void make_dirs(const std::string& path) {
  for (size_t i = 1; i < path.size(); i++)
    if (path[i] == '/') mkdir(path.substr(0, i).c_str(), 0755);
}

static bool copy_asset(const std::string& name, const std::string& dest) {
  SDL_RWops* in = SDL_RWFromFile(name.c_str(), "rb");
  if (!in) return false;
  make_dirs(dest);
  FILE* out = fopen(dest.c_str(), "wb");
  if (!out) { SDL_RWclose(in); return false; }
  std::vector<char> buf(1 << 16);
  size_t n;
  while ((n = SDL_RWread(in, buf.data(), 1, buf.size())) > 0) fwrite(buf.data(), 1, n, out);
  fclose(out);
  SDL_RWclose(in);
  return true;
}

static std::string read_asset(const std::string& name) {
  SDL_RWops* in = SDL_RWFromFile(name.c_str(), "rb");
  if (!in) return "";
  std::string s;
  std::vector<char> buf(1 << 16);
  size_t n;
  while ((n = SDL_RWread(in, buf.data(), 1, buf.size())) > 0) s.append(buf.data(), n);
  SDL_RWclose(in);
  return s;
}

extern "C" int SDL_main(int argc, char* argv[]) {
  SDL_Init(SDL_INIT_VIDEO);
  const std::string root = std::string(SDL_AndroidGetInternalStoragePath()) + "/harix";
  const std::string stamp = root + "/.version";
  std::ifstream st(stamp);
  std::string have;
  std::getline(st, have);
  if (have != kVersion) {
    std::istringstream list(read_asset("harix_files.txt"));
    std::string f;
    int n = 0;
    while (std::getline(list, f))
      if (!f.empty() && copy_asset(f, root + "/" + f)) n++;
    SDL_Log("HARIX: copied %d data files", n);
    std::ofstream(stamp) << kVersion << "\n";
  }
  SDL_DisplayMode mode{};
  SDL_GetCurrentDisplayMode(0, &mode);
  int w = mode.w, h = mode.h;
  if (h > w) std::swap(w, h);   // landscape
  const std::string config = root + "/harix.config";
  std::ofstream c(config);
  c << "\"graphics3d_renderer\" \"opengl\"\n"
    << "\"context_x\" \"" << w << "\"\n\"context_y\" \"" << h << "\"\n"
    << "\"context_fullscreen\" \"true\"\n"
    << "\"menu_smoke_test_full_match\" \"true\"\n"
    << "\"menu_smoke_test_gamepad_match\" \"true\"\n"
    << "\"input_script\" \"live\"\n"
    << "\"match_duration_minutes\" \"10\"\n"
    << "\"menu_smoke_match_time_scale\" \"1.0\"\n"
    << "\"intro_cutscene_seconds\" \"3.0\"\n"
    << "\"stadium_object\" \"media/objects/stadiums/test/test.object\"\n";
  c.close();
  chdir(root.c_str());
  const std::string argv0 = root + "/harix";
  const char* args[2] = {argv0.c_str(), config.c_str()};
  return zf_main_entry(2, args);
}
