// Estimate common translations and an eave allowance from 1 m rooftop
// transitions. Use local metres with X to the east and Z to the south.
#include <algorithm>
#include <array>
#include <cmath>
#include <vector>

namespace {
struct Point {
  double x, z;
};
struct Obs {
  double x, z, d;
  int k;
};
struct Fit {
  double x, z, margin, rmse, good, quality;
};
// Repeatedly weight residuals, removing a common wall-to-eave allowance
// before solving for translation. Independent alternating station samples
// must agree on direction, scale and the width of that allowance.
bool fit(const std::vector<Obs> &samples, Fit &out, int part) {
  double x = 0, z = 0, d = 0;
  for (int pass = 0; pass < 4; ++pass) {
    double a = 0, b = 0, c = 0, l = 0, m = 0, n = 0, j = 0, k = 0, h = 0;
    for (const auto &q : samples) {
      if (part >= 0 && part != (q.k & 1))
        continue;
      double r = q.x * x + q.z * z + d - q.d;
      double w = pass ? 1 / (1 + r * r * 9) : 1;
      a += w * q.x * q.x;
      b += w * q.x * q.z;
      c += w * q.z * q.z;
      l += w * q.x;
      m += w * q.z;
      n += w;
      j += w * q.x * q.d;
      k += w * q.z * q.d;
      h += w * q.d;
    }
    if (n < 5)
      return false;
    a -= l * l / n;
    b -= l * m / n;
    c -= m * m / n;
    j -= l * h / n;
    k -= m * h / n;
    const double det = a * c - b * b;
    if (det < n * n * .048)
      return false;
    x = (j * c - k * b) / det;
    z = (a * k - b * j) / det;
    d = (h - l * x - m * z) / n;
    out.quality = det / (n * n);
  }
  double err = 0, good = 0, total = 0;
  for (const auto &q : samples) {
    if (part >= 0 && part != (q.k & 1))
      continue;
    double r = q.x * x + q.z * z + d - q.d;
    err += std::min(1., r * r);
    if (std::abs(r) < .47)
      good++;
    total++;
  }
  out = {x, z, d, std::sqrt(err / total), good / total, out.quality};
  return true;
}
} // namespace
extern "C" void scan_edges(const float *dsm, const float *dem, int w, int h,
                           int x0, int z0, int n, const int *data,
                           float *stats) {
  std::vector<Obs> samples;
  std::vector<Point> ring;
  for (int t = 0; t < n; ++t, stats += 16) {
    double ground = (*data++) * .1, eave = (*data++) * .1,
           high = (*data++) * .1;
    int count = *data++;
    ring.clear();
    samples.clear();
    for (int k = 0; k < count; ++k) {
      double x = x0 + .1 * data[2 * k], z = z0 + .1 * data[2 * k + 1];
      ring.push_back({x, z});
    }
    data += count * 2;
    double area = 0;
    for (int i = 0; i < count; ++i) {
      auto a = ring[i], b = ring[(i + 1) % count];
      area += a.x * b.z - a.z * b.x;
    }
    auto sample = [&](int x, int z) -> double {
      if (x < 0 || z < 0 || x >= w || z >= h)
        return -2;
      int k = z * w + x;
      double y = dsm[k], u = dem[k], roof = y - ground;
      if (!std::isfinite(y) || !std::isfinite(u) || y < -100 || u < -100 ||
          y > 1100 || u > 1100)
        return -2;
      if (y - u < 1.22)
        return 0;
      if (roof > high + 1.3 || roof < 1.13 || y - u < 1.6)
        return .5;
      if (roof < std::max(1.52, eave * .56))
        return .57;
      return 1;
    };
    auto at = [&](double x, double z) {
      int i = int(std::floor(x - .5)), j = int(std::floor(z - .5));
      double a = x - .5 - i, b = z - .5 - j;
      return (1 - b) * ((1 - a) * sample(i, j) + a * sample(i + 1, j)) +
             b * ((1 - a) * sample(i, j + 1) + a * sample(i + 1, j + 1));
    };
    int stations = 0, sides = 0;
    for (int i = 0; i < count; ++i) {
      auto a = ring[i], b = ring[(i + 1) % count];
      double dx = b.x - a.x, dz = b.z - a.z, length = std::hypot(dx, dz);
      if (length < 3.1)
        continue;
      dx /= length;
      dz /= length;
      double nx = area > 0 ? dz : -dz, nz = area > 0 ? -dx : dx;
      int n = std::max(1, int(std::round((length - 1.54) / 1.09)));
      int before = samples.size();
      for (int j = 0; j < n; ++j) {
        ++stations;
        double along = .77 + (j + .5) * (length - 1.54) / n,
               x = a.x + along * dx, z = a.z + along * dz;
        if (at(x - 2.73 * nx, z - 2.73 * nz) < .84 ||
            at(x + 2.73 * nx, z + 2.73 * nz) > .21)
          continue;
        double prev = 1., d = 0;
        bool seen = false, ok = true;
        for (int s = -13; s <= 13; ++s) {
          double v = at(x + nx * s * .2, z + nz * s * .2);
          if (v < 0 || v > prev + .17 || (seen && v > .5)) {
            ok = false;
            break;
          }
          if (v <= .5 && prev > .5) {
            d = (s - (.5 - v) / (prev - v)) * .2;
            seen = true;
          }
          prev = v;
        }
        if (!seen || !ok || std::abs(d) > 2.25)
          continue;
        if (at(x + (d - .84) * nx, z + (d - .84) * nz) < .87 ||
            at(x + (d + .84) * nx, z + (d + .84) * nz) > .16)
          continue;
        samples.push_back({nx, nz, d, j + i});
      }
      if (samples.size() - before >= 2)
        sides++;
    }
    if (sides < 3 || samples.size() < 11 || samples.size() < stations * .31)
      continue;
    Fit a, b, c;
    if (!fit(samples, a, -1) || !fit(samples, b, 0) || !fit(samples, c, 1))
      continue;
    stats[0] = a.x;
    stats[1] = a.z;
    stats[2] = a.margin;
    stats[3] = a.rmse;
    stats[4] = a.good;
    stats[5] = a.quality;
    stats[6] = double(samples.size()) / stations;
    stats[7] = sides;
    stats[8] = samples.size();
    stats[9] = stations;
    stats[10] = b.x;
    stats[11] = b.z;
    stats[12] = b.margin;
    stats[13] = c.x;
    stats[14] = c.z;
    stats[15] = c.margin;
  }
}
