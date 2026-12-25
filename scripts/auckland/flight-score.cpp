// Accumulate oriented photo contrast at the predicted displacement
// for each complete roof separately. Positions are east and south.
#include <algorithm>
#include <cassert>
#include <cmath>

extern "C" void accumulate_roofs(int n, const float *rows, const int *ids,
                                 const float *gx, const float *gy,
                                 const float *gd, float *out, int radius,
                                 float step) {
  const int span = radius * 2 + 1;
  assert(radius > 0 && span <= 39);
  const int stride = span * span + 6;
  for (int i = 0; i < n; ++i) {
    const float *e = rows + 6 * i;
    const float x = e[0] / .6f + .5f, z = e[1] / .6f + .5f, h = e[2], nx = e[3],
                nz = e[4];
    const float w = h * step / .6f;
    if (x - radius * w < 0 || x + radius * w >= 2001 || z - radius * w < 0 ||
        z + radius * w >= 2001)
      continue;
    float *p = out + ids[i] * stride;
    p[0] += 1;
    p[1] += nx * nx;
    p[2] += nx * nz;
    p[3] += h;
    p[4] += e[0];
    p[5] += e[1];
    p += 6;
    int xi[39];
    float fr[39];
    for (int a = 0; a < span; ++a) {
      const float u = x + (a - radius) * w;
      xi[a] = int(u);
      fr[a] = u - xi[a];
    }
    for (int b = 0; b < span; ++b) {
      const float u = z + (b - radius) * w;
      const int base = int(u) * 2002;
      const float t = u - int(u);
      for (int a = 0; a < span; ++a) {
        const int j = base + xi[a];
        const float r = fr[a];
        auto interp = [&](const float *f) {
          return ((1 - r) * f[j] + r * f[j + 1]) * (1 - t) +
                 ((1 - r) * f[j + 2002] + r * f[j + 2003]) * t;
        };
        *p++ +=
            interp(gx) * nx * nx + interp(gy) * nz * nz + interp(gd) * nx * nz;
      }
    }
  }
}
