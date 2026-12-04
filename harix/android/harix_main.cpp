// HARIX on Android: SDL's activity calls SDL_main here. The game's data ships as APK assets (listed in
// harix_files.txt); the first run copies them to the app's internal storage, then their main() runs there
// with a config for the phone: full screen at the display's size, OpenGL ES, a match against the computer
// with the left team on the touch controls (opengl_renderer3d.cpp, ZfTouch).
#include <SDL.h>
#include <sys/stat.h>
#include <unistd.h>

#include <cstdio>
#include <cstring>
#include <iterator>
#include <fstream>
#include <sstream>
#include <string>
#include <vector>
#include <csignal>
#include <fcntl.h>

int zf_main_entry(int argc, const char** argv);

// What went wrong last time, shown on the next start: everything the game prints goes to harix_out.txt, and a
// crash writes its signal to harix_crash.txt (async-signal-safe: open/write only).
static char g_crashPath[512];
static void CrashHandler(int sig) {
  int fd = open(g_crashPath, O_WRONLY | O_CREAT | O_TRUNC, 0644);
  if (fd >= 0) {
    const char* m = sig == SIGSEGV ? "crash: SIGSEGV (bad memory access)\n" : sig == SIGABRT ? "crash: SIGABRT (abort)\n"
                    : sig == SIGBUS ? "crash: SIGBUS\n" : sig == SIGFPE ? "crash: SIGFPE\n" : "crash: signal\n";
    write(fd, m, strlen(m));
    close(fd);
  }
  signal(sig, SIG_DFL);
  raise(sig);
}

static std::string tail_lines(const std::string& path, int n) {
  std::ifstream f(path);
  std::vector<std::string> lines;
  std::string l;
  while (std::getline(f, l)) {
    if (l.find("ALSA") != std::string::npos) continue;
    lines.push_back(l.size() > 160 ? l.substr(0, 160) : l);
    if ((int)lines.size() > n) lines.erase(lines.begin());
  }
  std::string out;
  for (auto& x : lines) out += x + "\n";
  return out;
}

static const char* kVersion = "harix-data-0.4";   // bump with every release whose data changed: the phone copies it again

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
  // the last run: if it crashed or never got to the match, say so (a screenshot of this tells what failed)
  const std::string outPath = root + "/harix_out.txt", crashPath = root + "/harix_crash.txt";
  {
    std::ifstream cf(crashPath);
    std::string crash((std::istreambuf_iterator<char>(cf)), std::istreambuf_iterator<char>());
    if (!crash.empty()) {
      const std::string msg = crash + "\nlast lines:\n" + tail_lines(outPath, 14);
      SDL_ShowSimpleMessageBox(SDL_MESSAGEBOX_ERROR, "HARIX - last run crashed", msg.c_str(), nullptr);
      remove(crashPath.c_str());
    }
  }
  snprintf(g_crashPath, sizeof(g_crashPath), "%s", crashPath.c_str());
  for (int sig : {SIGSEGV, SIGABRT, SIGBUS, SIGFPE, SIGILL}) signal(sig, CrashHandler);
  freopen(outPath.c_str(), "w", stdout);
  setvbuf(stdout, nullptr, _IOLBF, 0);
  dup2(fileno(stdout), 2);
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
