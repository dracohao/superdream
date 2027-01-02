// Offline visibility bake for Littleroot. Input triangles and output light
// volume are supplied by the CLI. Red: area sun visibility, green:
// cosine-weighted sky visibility, blue: fraction of the hemisphere with nearby
// sunlit bounce surfaces.
#include "../../visibility.hpp"
constexpr int N = 384, S = 64;
unsigned char dataOut[N * N * 4];
atomic<int> nextRow{0};
void bake() {
  const V sun = {1.62f, 1, .43f};
  int j;
  while ((j = nextRow++) < N) {
    mt19937 rng(100 + j);
    uniform_real_distribution<float> uniform;
    for (int i = 0; i < N; i++) {
      V base = {20 * (i + .5f) / N - .5f, .023f, 20 * (j + .5f) / N - .5f};
      float sky = 0, lit = 0, bounce = 0, offset = uniform(rng) * 6.283f;
      for (int n = 0; n < S; n++) {
        float a = offset + n * 2.399963f, r = sqrtf((n + .5f) / S),
              x = cosf(a) * r, z = sinf(a) * r;
        V p = base + V{x * .029f, 0, z * .029f};
        V light = sun + V{x * .083f, 0, z * .083f};
        lit += !Ray(p, light, 9).trace(0, true);
        Ray skyRay(p, {x, sqrtf(1 - r * r), z}, 6);
        if (!skyRay.trace(0, false))
          sky += 1;
        else {
          V hit = p + skyRay.d * (skyRay.t - .008f);
          if (!Ray(hit, light, 8).trace(0, true))
            bounce += 1 / (1 + skyRay.t * .65f);
        }
      }
      auto dst = dataOut + 4 * (j * N + i);
      dst[0] = roundf(lit * 255 / S);
      dst[1] = roundf(sky * 255 / S);
      dst[2] = roundf(bounce * 255 / S);
      dst[3] = 255;
    }
  }
}
// Irradiance probes spaced one fifth of a tile apart, packed X,Z,Y.
// Store visibility above the probe, local bounce, and broad sun visibility.
constexpr int W = 100, H = 34;
unsigned char probes[H][W][W][4];
atomic<int> nextSlice{0};
void bakeVolume() {
  int j;
  while ((j = nextSlice++) < W * H) {
    int y = j / W, z = j % W;
    for (int x = 0; x < W; x++) {
      V p = {(x + .5f) * .2f - .5f, (y + .5f) * .2f, (z + .5f) * .2f - .5f};
      float sky = 0, bounce = 0, lit = 0;
      constexpr int samples = 36;
      for (int i = 0; i < samples; i++) {
        float k = (i + .5f) / samples, a = i * 2.399963f + .157f;
        float u = cosf(a), v = sinf(a), r = sqrtf(1 - k * k);
        V sun = {1.62f + .082f * u, 1, .43f + .082f * v};
        if (i % 3 == 0)
          lit += Ray(p, sun, 9).trace(0, true) ? 0 : 3;
        Ray above(p, {u * r, k, v * r}, 8);
        if (!above.trace(0, false))
          sky += 1;
        else if (above.t > .08f) {
          V hit = p + above.d * (above.t - .023f);
          if (!Ray(hit, sun, 9).trace(0, true))
            bounce += .72f / (1 + above.t);
        }
        if (i % 2 == 0) {
          Ray below(p, {-u * r, -k, -v * r}, min(5.f, p.y / k));
          below.trace(0, false);
          V hit = p + below.d * (below.t - .02f);
          if (!Ray(hit, sun, 9).trace(0, true))
            bounce += 1.8f / (1 + .48f * below.t);
        }
      }
      auto out = probes[y][z][x];
      out[0] = roundf(255 * sky / samples);
      out[1] = roundf(255 * min(1.f, bounce / samples));
      out[2] = roundf(255 * lit / samples);
      out[3] = 255;
    }
  }
}
int main(int argc, char **argv) {
  if (argc != 3)
    return 1;
  FILE *f = fopen(argv[1], "rb");
  if (!f)
    return 1;
  Point a[3];
  while (fread(a, sizeof(Point), 3, f) == 3) {
    V m = (a[0].p + a[1].p + a[2].p) * (1.f / 3);
    if (m.x > -8 && m.z > -8 && m.x < 27 && m.z < 27 && m.y > .01)
      tris.push_back({a[0], a[1], a[2], m});
  }
  fclose(f);
  if (tris.empty())
    return 1;
  build(0, tris.size());
  fprintf(stderr, "%zu triangles, %d primary rays\n", tris.size(),
          2 * S * N * N);
  vector<thread> workers;
  for (int i = 0; i < 8; i++)
    workers.emplace_back([] {
      bake();
      bakeVolume();
    });
  for (auto &t : workers)
    t.join();
  f = fopen(argv[2], "wb");
  if (!f)
    return 1;
  fwrite(dataOut, 1, sizeof dataOut, f);
  fwrite(probes, 1, sizeof probes, f);
  return fclose(f);
}
