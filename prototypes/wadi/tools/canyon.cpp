// WADI canyon heightmap: FastNoise2 noise + a winding dry riverbed carved through terraced sandstone.
// out: raw float32 heights (metres), N x N, 1 m per sample.
#include <FastNoise/FastNoise.h>
#include <cmath>
#include <cstdio>
#include <vector>
#include <algorithm>
static float smooth(float a, float b, float x) { float t = std::clamp((x - a) / (b - a), 0.f, 1.f); return t * t * (3 - 2 * t); }
int main(int argc, char** argv) {
  const int N = 1024;
  auto simplex = FastNoise::New<FastNoise::Simplex>();
  simplex->SetScale(260);
  auto ridged = FastNoise::New<FastNoise::FractalRidged>();
  ridged->SetSource(simplex); ridged->SetOctaveCount(5); ridged->SetGain(0.5f);
  auto s2 = FastNoise::New<FastNoise::Simplex>();
  s2->SetScale(140);
  auto fbm = FastNoise::New<FastNoise::FractalFBm>();
  fbm->SetSource(s2); fbm->SetOctaveCount(6); fbm->SetGain(0.5f);
  auto warp = FastNoise::New<FastNoise::DomainWarpGradient>();
  warp->SetSource(fbm); warp->SetWarpAmplitude(40.f);
  auto s3 = FastNoise::New<FastNoise::Simplex>(); s3->SetScale(18);
  auto fbm3 = FastNoise::New<FastNoise::FractalFBm>(); fbm3->SetSource(s3); fbm3->SetOctaveCount(4);
  std::vector<float> R(N * N), F(N * N), D(N * N);
  ridged->GenUniformGrid2D(R.data(), 0, 0, N, N, 1, 1, 1337);
  warp->GenUniformGrid2D(F.data(), 0, 0, N, N, 1, 1, 7);
  fbm3->GenUniformGrid2D(D.data(), 0, 0, N, N, 1, 1, 99);
  std::vector<float> H(N * N);
  for (int z = 0; z < N; z++) {
    float cx = 512 + 150 * std::sin(z / 170.f) + 55 * std::sin(z / 61.f + 1.f);
    float plaza = smooth(430, 470, z) * (1 - smooth(560, 600, z));          // the ruins sit in a wide bowl
    for (int x = 0; x < N; x++) {
      int i = z * N + x;
      float d = std::fabs(x - cx) + F[i] * 14;
      float w = 26 + 10 * F[i] + plaza * 70;
      float plateau = 64 + 5 * R[i] + 3 * F[i];
      float floor = 3 + 1.2f * F[i];
      float h;
      if (d < w) h = floor;
      else {
        float t = std::clamp((d - w) / 110.f, 0.f, 1.f);
        float k = t * 5, fl = std::floor(k), fr = k - fl;
        float terr = (fl + smooth(0.62f, 0.95f, fr)) / 5;                      // sandstone ledges and risers
        h = floor + (plateau - floor) * std::min(1.f, terr * 0.85f + t * 0.15f);
      }
      h += 0.25f * D[i] + (d < w ? 0.f : 0.45f * D[i] * std::min(1.f, (d - w) / 40.f));
      H[i] = h;
    }
  }
  FILE* f = fopen(argv[1], "wb"); fwrite(H.data(), 4, H.size(), f); fclose(f);
  float mn = *std::min_element(H.begin(), H.end()), mx = *std::max_element(H.begin(), H.end());
  printf("%d x %d, %.1f .. %.1f m\n", N, N, mn, mx);
}
