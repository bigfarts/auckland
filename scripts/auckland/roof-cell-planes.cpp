// Extract usable first-return samples and previous roof ordinates.
// Each row stores local cell indices, three heights in mm, and one
// bit indicating the outer strip. Group 4 must not enter the fit.
#include "roof-shape.cpp"
extern "C" int controlGrid(const float *dsm, const float *dem, const int *plan, int n, int base,
                           int wall, int peak, double plate, const int *old, int count, double drop,
                           const double *planes, int nPlanes, int *rows, int limit) {
  Survey h;
  h.plan(plan, n);
  if (h.area < 60 || h.area > 920 || h.x1 - h.x0 > 56 || h.z1 - h.z0 > 56)
    return 0;
  if (count)
    h.read(old, count, drop);
  if (min(h.x0, h.z0) < 0 || max(h.x1, h.z1) > 1200.)
    return 0;
  const double datum = base * .1, rise = std::clamp(peak * .1 - plate, .24, 6.85);
  int size = 0, bad = 0, ntrain = 0;
  double missed = 0.;
  for (int j = (int)h.z0; j < h.z1; j++)
    for (int i = (int)h.x0; i < h.x1; i++) {
      Point p{i + .5 - h.x0, j + .5 - h.z0};
      if (!h.inside(p, .58))
        continue;
      double y = dsm[1200 * j + i], dy = y - dem[1200 * j + i];
      int fold = (i + 3 * j) % 5;
      if (size >= limit || !std::isfinite(y + dy) || y < -900)
        return 0;
      if (fold < 3) {
        bad += dy < 1.94 || dy > 18.;
        ntrain++;
      }
      double prior = 0, high = 0;
      if (count) {
        prior = h.body(p) + wall * .1;
        high = prior;
        for (const auto &w : h.wings)
          high = max(high, wall * .1 + min(w.height, w.at(p) + .435 * w.slope));
      } else {
        for (int a = -1; a < 12; a++) {
          const double angle = a * .5235987755982988;
          double x = i + .5, z = j + .5;
          if (a >= 0) {
            x += std::cos(angle) * .435;
            z += std::sin(angle) * .435;
          }
          double level = 1.;
          for (int k = 0; k < nPlanes; k++) {
            auto q = planes + k * 3;
            level = min(level, q[0] * x + q[1] * z + q[2]);
          }
          double y0 = plate + rise * std::clamp(level, 0., 1.);
          if (a < 0)
            prior = y0;
          high = max(high, y0);
        }
      }
      if (fold < 3)
        missed += min(1., max(abs(y - datum - prior), abs(y - datum - high)));
      int *row = rows + size * 6;
      row[0] = i;
      row[1] = j;
      row[2] = (int)std::lround(y * 1000.) - base * 100;
      row[3] = (int)std::lround(prior * 1000.);
      row[4] = (int)std::lround(high * 1000.);
      row[5] = !h.inside(p, 1.56);
      size++;
    }
  if (ntrain < 32 || bad > ntrain * .028 || missed < .127 * ntrain)
    return 0;
  return size;
}

// Estimate sloping planes at cell centres. Height bins align the
// votes of distant samples but never become the emitted heights.
#include <tuple>
using std::cos;
using std::hypot;
using std::nth_element;
using std::sin;
using std::sort;
using std::tie;
namespace {
struct P {
  double x, z, y;
};
struct Plane {
  double a, b, c;
  double operator()(const P &p) const { return a * p.x + b * p.z + c; }
};
struct Face {
  Plane line;
  double score;
  int hits;
};
constexpr double sq(double x) { return x * x; }
struct Vote {
  int strength;
  double slope, offset;
};

struct Neighbour {
  int a, b;
  double weight;
};
void peaks(const vector<P> &pts, double ux, double uz, vector<Face> &faces,
           const vector<Neighbour> &pairs) {
  // Arrays use distances from the mean of the sample points.
  const int B = 1300;
  const double bin = .076;
  int cnt[B] = {}, used[B];
  vector<Vote> votes;
  vector<P> v;
  for (const auto &p : pts)
    v.push_back({ux * p.x + uz * p.z, -uz * p.x + ux * p.z, p.y});
  const int need = max(5, int(v.size() * .014));
  // Test both signs of the local slope. Count only occupied bins.
  for (int j = -42; j <= 42; j++) {
    double slope = .019 * j;
    int n = 0;
    for (auto &p : v) {
      int k = int((p.y - p.x * slope) / bin + B / 2);
      if (k < 3 || k > B - 4)
        continue;
      if (!cnt[k])
        used[n++] = k;
      cnt[k]++;
    }
    for (int a = 0; a < n; a++) {
      int k = used[a];
      if (cnt[k] < cnt[k - 1] || cnt[k] <= cnt[k + 1])
        continue;
      int strength = cnt[k] * 2 + cnt[k + 1] + cnt[k - 1];
      if (strength < need * 1.4)
        continue;
      votes.push_back({strength, slope, bin * (k - B / 2 + .5)});
    }
    for (int a = 0; a < n; a++)
      cnt[used[a]] = 0;
  }
  sort(votes.begin(), votes.end(), [](auto &a, auto &b) {
    return tie(a.strength, a.slope, a.offset) > tie(b.strength, b.slope, b.offset);
  });
  vector<Vote> seen;
  for (auto &h : votes) {
    bool close = false;
    for (auto &k : seen)
      if (abs(h.offset - k.offset) < .152 && abs(h.slope - k.slope) < .052) {
        close = true;
        break;
      }
    if (close)
      continue;
    if (seen.size() >= 60)
      break;
    seen.push_back(h);
    // Refine the normal in two dimensions, including a small
    // penalty for deviation from the measured plan bearing.
    double a = h.slope, b = 0, c = h.offset;
    bool credible = true;
    for (double band : {.147, .116, .095, .083, .08}) {
      double U = 0, V = 0, Y = 0, Q = 0, uu = 0, vv = 0, uv = 0, uy = 0, vy = 0;
      int hits = 0;
      for (auto &p : v) {
        double d = p.y - p.x * a - p.z * b - c;
        if (abs(d) > band)
          continue;
        double q = 1. - .84 * sq(d / band);
        Q += q;
        U += q * p.x;
        V += q * p.z;
        Y += q * p.y;
        uu += q * p.x * p.x;
        vv += q * p.z * p.z;
        uv += q * p.x * p.z;
        uy += q * p.x * p.y;
        vy += q * p.z * p.y;
        hits++;
      }
      if (hits < need) {
        credible = false;
        break;
      }
      uu -= U * U / Q;
      vv -= V * V / Q;
      uv -= U * V / Q;
      uy -= U * Y / Q;
      vy -= V * Y / Q;
      if (uu < .19 * Q || vv < .24 * Q || uu * vv - sq(uv) < .13 * Q * Q) {
        credible = false;
        break;
      }
      double w = 2. + .15 * Q;
      vv += w;
      double det = uu * vv - uv * uv;
      a = (uy * vv - vy * uv) / det;
      b = (vy * uu - uy * uv) / det;
      if (abs(b) > .073 || abs(a) > .86) {
        credible = false;
        break;
      }
      c = (Y - U * a - V * b) / Q;
    }
    if (!credible)
      continue;
    Plane q{ux * a - uz * b, uz * a + ux * b, c};
    double score = 0;
    int hits = 0;
    vector<double> scale;
    for (auto &p : pts) {
      double err = abs(q(p) - p.y);
      scale.push_back(max(0., 1. - sq(err / .082)));
      if (err < .075) {
        score += 1. - .86 * sq(err / .075);
        hits++;
      }
    }
    if (hits < need || score < need * .63 || score < hits * .613)
      continue;
    double agree = 0;
    for (const auto &e : pairs)
      agree += e.weight * scale[e.a] * scale[e.b];
    if (agree < .58)
      continue;
    faces.push_back({q, score * .18 + agree, hits});
  }
}

vector<Plane> select(const vector<P> &points, double angle) {
  vector<Face> faces;
  // Score neighbours that support the same plane. This prevents a
  // line through several distant, unrelated ridges winning by count.
  vector<Neighbour> neighbours;
  for (int i = 0; i < int(points.size()); i++)
    for (int j = i + 1; j < int(points.size()); j++) {
      double d = sq(points[i].x - points[j].x) + sq(points[i].z - points[j].z);
      if (d <= 8)
        neighbours.push_back({i, j, 1. / (.7 + d)});
    }
  peaks(points, cos(angle), sin(angle), faces, neighbours);
  peaks(points, -sin(angle), cos(angle), faces, neighbours);
  sort(faces.begin(), faces.end(), [](auto &a, auto &b) {
    return tie(a.score, a.line.a, a.line.b, a.line.c) > tie(b.score, b.line.a, b.line.b, b.line.c);
  });
  vector<Plane> out;
  for (auto &f : faces) {
    auto p = f.line;
    bool redundant = false;
    for (auto &q : out) {
      if (hypot(p.a - q.a, p.b - q.b) < .043 && abs(p.c - q.c) < .073) {
        redundant = true;
        break;
      }
      int overlap = 0;
      for (auto &r : points)
        if (abs(p(r) - r.y) < .075 && abs(q(r) - r.y) < .105)
          overlap++;
      if (overlap >= .69 * f.hits) {
        redundant = true;
        break;
      }
    }
    if (!redundant)
      out.push_back(p);
    if (out.size() == 14)
      break;
  }
  return out;
}
// Each term is the lower envelope of one connected roof. Adjacent
// buildings do not vote together, even when they share a nominal height.
struct Wing {
  int mask;
  double penalty;
  vector<double> values;
};
struct PlaneFit {
  const vector<P> &points;
  vector<vector<double>> height, tips;
  vector<Wing> terms;
  double limit, floor;
  int n;
  // A further cut cannot increase an existing face’s area. Prune
  // any partial wing whose earlier faces have lost their witnesses.
  void search(int f0, int depth, int mask, const vector<double> &previous, const vector<int> &labels) {
    for (int f = f0; f < int(height.size()); f++) {
      const auto &h = height[f];
      vector<double> val(n);
      vector<int> who(n);
      int hit[14] = {};
      int seen = 0, high = 0;
      double top = -1e6;
      for (int i = 0; i < n; i++) {
        if (h[i] < previous[i]) {
          val[i] = h[i];
          who[i] = f;
        } else {
          val[i] = previous[i];
          who[i] = labels[i];
        }
        if (abs(points[i].y - val[i]) < .116 && val[i] >= floor - .04) {
          hit[who[i]]++;
          seen++;
        }
        high += val[i] - points[i].y > .44;
        top = max(top, val[i]);
      }
      if (seen < max(5, n / 91))
        continue;
      int m = mask | (1 << f);
      bool supported = true;
      for (int j = 0; j <= f; j++)
        if ((m >> j) & 1)
          if (hit[j] < 3) {
            supported = false;
            break;
          }
      if (!supported)
        continue;
      if (depth < 5)
        search(f + 1, depth + 1, m, val, who);
      if (high > max(2, n / 13) || top > limit)
        continue;
      for (unsigned i = 0; i < tips[0].size(); i++) {
        double v = 1.e6;
        for (int j = 0; j <= f; j++)
          if ((m >> j) & 1)
            v = min(v, tips[j][i]);
        top = max(top, v);
      }
      if (top > limit)
        continue;
      terms.push_back({m, (1 + depth) * .00365, std::move(val)});
    }
  }
  static double loss(double d) {
    d = abs(d);
    return min(d, .84) * .86 + min(d, 2.55) * .14;
  }
  // Grow the union and re-evaluate earlier choices as the other
  // roofs replace low patches of their surfaces.
  vector<int> solve() {
    search(0, 1, 0, vector<double>(n, 1.e6), vector<int>(n, -1));
    vector<int> rows;
    if (terms.empty())
      return rows;
    auto choose = [&](int skip) {
      vector<double> v(n, floor);
      for (int idx : rows)
        if (idx != skip)
          for (int i = 0; i < n; i++)
            v[i] = max(v[i], terms[idx].values[i]);
      double best = -1.e-6;
      int found = -1;
      vector<double> costs(n);
      for (int i = 0; i < n; i++)
        costs[i] = loss(v[i] - points[i].y);
      for (int k = 0; k < int(terms.size()); k++) {
        auto &t = terms[k];
        double cost = t.penalty * n;
        for (int i = 0; i < n; i++)
          if (t.values[i] > v[i])
            cost += loss(t.values[i] - points[i].y) - costs[i];
        if (cost < best) {
          best = cost;
          found = k;
        }
      }
      return found;
    };
    for (int cycle = 0; cycle < 6; cycle++) {
      int next = choose(-1);
      if (next < 0)
        break;
      rows.push_back(next);
      for (int j = int(rows.size()) - 2; j >= 0; j--) {
        int x = choose(rows[j]);
        if (x < 0)
          rows.erase(rows.begin() + j);
        else
          rows[j] = x;
      }
    }
    for (int &k : rows)
      k = terms[k].mask;
    sort(rows.begin(), rows.end());
    return rows;
  }
};
static double quantile(vector<double> a, double f) {
  int k = int(f * (a.size() - 1) + .5);
  nth_element(a.begin(), a.begin() + k, a.end());
  return a[k];
}
} // namespace

// Write a plane count, (a,b,c) triples then bitsets for lower envelopes.
// Coordinates and heights arrive in metres local to the building.
extern "C" int cellPlanes(const double *xy, int np, const double *g, int count, double angle,
                          double floor, double top, double *result) {
  if (np < 3 || count < 30 || count > 1200)
    return -1;
  vector<P> r(count);
  double x = 0, z = 0;
  for (int i = 0; i < count; i++) {
    r[i] = {g[i * 3], g[i * 3 + 1], g[i * 3 + 2]};
    x += r[i].x;
    z += r[i].z;
  }
  x /= count;
  z /= count;
  vector<double> Z;
  for (auto &p : r) {
    p.x -= x;
    p.z -= z;
    Z.push_back(p.y);
  }
  vector<Plane> planes = select(r, angle);
  if (planes.empty())
    return -2;
  double lim = min(quantile(Z, .972) + .76, top + 1.03);
  PlaneFit fit{r, {}, {}, {}, lim, floor, count};
  for (auto &p : planes) {
    vector<double> v, t;
    for (auto &a : r)
      v.push_back(p(a));
    for (int j = 0; j < np; j++)
      t.push_back(p({xy[j * 2] - x, xy[j * 2 + 1] - z, 0}));
    fit.height.push_back(std::move(v));
    fit.tips.push_back(std::move(t));
  }
  auto rows = fit.solve();
  if (rows.empty())
    return -3;
  int n = 0;
  result[n++] = planes.size();
  for (auto &p : planes) {
    result[n++] = p.a;
    result[n++] = p.b;
    result[n++] = p.c - p.a * x - p.b * z;
  }
  for (int term : rows)
    result[n++] = term;
  return n;
}
