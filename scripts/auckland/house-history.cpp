// Survey-plane comparison between a registered dwelling and a historical image.
// Each run contributes samples to one of four opposing boundary directions.
// A single shadow or tree edge should never explain the whole building.
#include <algorithm>
#include <cmath>
#include <cstdint>
#include <vector>

namespace {
using namespace std;
using Pixel = uint8_t;
struct Tap {
    int pos;
    float x, y;
    Tap(int w, float a, float b) : pos(int(b) * w + int(a)), x(a - int(a)), y(b - int(b)) {}
    float value(const Pixel *g, int w, int delta) const {
        g += pos + delta;
        return (1 - y) * (g[0] + x * (g[1] - g[0])) + y * (g[w] + x * (g[w + 1] - g[w]));
    }
};
struct Probe {
    Tap inner, a, b, outer;
    int face;
    Probe(int w, float x, float y, float u, float v, int f)
        : inner(w, x - 2.03f * u, y - 2.03f * v), a(w, x - .86f * u, y - .86f * v),
          b(w, x + .86f * u, y + .86f * v), outer(w, x + 2.03f * u, y + 2.03f * v), face(f) {}
};
struct Band {
    float low = 0, high = 0, edge = 0;
    void add(float a, float b, float c, float d) {
        float along = b - c;
        float wide = a - d;
        float jump = .69f * along + .31f * wide;
        // Prefer a change right at the boundary over a broad terrain ramp.
        float close = abs(along);
        float lost = .18f * abs(a - b) + .12f * abs(c - d);
        float solid = min((abs(jump) - 4.f) / 34.f, (close + 5.f - lost) / 29.f);
        float weight = clamp(solid, 0.f, 1.f);
        low += jump < 0 ? weight : 0;
        high += jump >= 0 ? weight : 0;
        edge += min(70.f, close);
    }
};
struct Match {
    float score = -1.f, weak = 0, bright = 0, edge = 0;
    int dx = 0, dy = 0;
};
struct Ring {
    vector<Probe> taps;
    int sizes[4]{};
    int off, w;
    float scale;
    bool prepare(int n, const float *xy, int width, int height, float resolution) {
        w = width;
        scale = resolution;
        off = roundf(1.58f / scale);
        float longest = 0, ux = 0, uy = 0, area = 0;
        float margin = 4.2f / scale + 2;
        for (int i = 0, j = n * 2 - 2; i < n * 2; j = i, i += 2) {
            float x = xy[i], y = xy[i + 1];
            if (x < margin || x + margin >= width || y < margin || y + margin >= height)
                return false;
            float u = x - xy[j], v = y - xy[j + 1];
            float len = u * u + v * v;
            if (len > longest) {
                ux = u;
                uy = v;
                longest = len;
            }
            area += (xy[j] - xy[0]) * (y - xy[1]) - (xy[j + 1] - xy[1]) * (x - xy[0]);
        }
        if (longest * scale * scale < 14)
            return false;
        for (int i = 0, j = n * 2 - 2; i < n * 2; j = i, i += 2) {
            float x = xy[i], y = xy[i + 1], u = xy[j] - x, v = xy[j + 1] - y;
            float length = sqrtf(u * u + v * v) * scale;
            if (length < 2.18f)
                continue;
            float along = ux * u + uy * v, across = ux * v - uy * u;
            int dir = abs(along) >= abs(across) ? (along < 0) : (2 + (across < 0));
            int steps = max(1, int((length - .67f) / 1.01f));
            sizes[dir] += steps;
            float a = (area < 0 ? -1.f : 1.f) / length;
            for (int t = 0; t < steps; t++) {
                float f = (.59f + (length - 1.18f) * (t + .5f) / steps) / length;
                taps.emplace_back(w, x + f * u, y + f * v, -v * a, u * a, dir);
            }
        }
        return *min_element(sizes, sizes + 4) >= 3 && taps.size() >= 17;
    }

    Match find(const Pixel *img) const {
        Match best;
        for (int y = -off; y <= off; y++)
            for (int x = -off; x <= off; x++) {
                // Offset each lookup, so no pointer is formed before the first pixel.
                int delta = y * w + x;
                Band bands[4]{};
                bool masked = false;
                for (const auto &p : taps) {
                    float a = p.inner.value(img, w, delta), b = p.a.value(img, w, delta);
                    float c = p.b.value(img, w, delta), d = p.outer.value(img, w, delta);
                    if (min(min(a, b), min(c, d)) < .9f) {
                        masked = true;
                        break;
                    }
                    bands[p.face].add(a, b, c, d);
                }
                if (masked)
                    continue;
                float support[4], hi = 0, edges = 0;
                for (int k = 0; k < 4; k++) {
                    auto &s = bands[k];
                    support[k] = (max(s.low, s.high) + .25f * min(s.low, s.high)) / sizes[k];
                    hi += s.high;
                    edges += s.edge;
                }
                sort(support, support + 4);
                float score =
                    .21f * support[0] + .32f * support[1] + .29f * support[2] + .18f * support[3];
                score -= .017f * scale * scale * (x * x + y * y);
                if (score > best.score)
                    best = {score, support[1], hi / taps.size(), edges / taps.size(), x, y};
            }
        return best;
    }
};
} // namespace

extern "C" void measure(int count, const int32_t *ranges, const float *coords, const uint8_t *img,
                        int w, int h, float scale, float *results) {
    for (int i = 0; i < count; i++) {
        Ring ring;
        if (!ring.prepare(ranges[i + 1] - ranges[i], coords + 2 * ranges[i], w, h, scale))
            continue;
        Match m = ring.find(img);
        if (m.score < 0)
            continue;
        auto *out = results + 6 * i;
        out[0] = m.score;
        out[1] = m.weak;
        out[2] = m.bright;
        out[3] = m.edge;
        out[4] = m.dx * scale;
        out[5] = m.dy * scale;
    }
}

// Aerial absence needs a readable negative. Reject holes, clipped whites,
// strong texture and flat scans without nearby detail. Compare the entire
// enclosing box, including a halo, to the surrounding 90 m window.
extern "C" void context(int count, const int32_t *ranges, const float *coords, const uint8_t *img,
                        int w, int h, float scale, float *out) {
    for (int i = 0; i < count; i++, out += 6) {
        float x0 = w, x1 = 0, y0 = h, y1 = 0;
        for (int j = ranges[i]; j < ranges[i + 1]; j++) {
            float x = coords[j * 2], y = coords[j * 2 + 1];
            x0 = min(x0, x);
            x1 = max(x1, x);
            y0 = min(y0, y);
            y1 = max(y1, y);
        }
        int l = floorf(x0 - 1.71f / scale), r = ceilf(x1 + 1.71f / scale);
        int a = floorf(y0 - 1.71f / scale), b = ceilf(y1 + 1.71f / scale);
        if (l < 0 || a < 0 || r >= w || b >= h)
            continue;
        int total = 0, low = 255, high = 0, n = 0;
        double s = 0, t = 0;
        for (int y = a; y <= b; y++)
            for (int x = l; x <= r; x++) {
                int px = img[y * w + x];
                low = min(low, px);
                high = max(high, px);
                s += px;
                t += px * px;
                ++total;
            }
        if (!low || !total)
            continue;
        out[0] = float(s / total);
        out[1] = sqrt(max(0., t / total - (s / total) * (s / total)));
        out[2] = high - low;
        float rad = 45.f / scale;
        float midx = .5f * (l + r), midy = .5f * (a + b);
        s = 0;
        t = 0;
        double jump = 0;
        for (int k = -20; k <= 20; k++)
            for (int j = -20; j <= 20; j++) {
                int y = int(midy + k * rad * .05f), x = int(midx + j * rad * .05f);
                if (x < 0 || y < 0 || x + 2 >= w || y + 2 >= h ||
                    (l <= x && x <= r && a <= y && y <= b))
                    continue;
                auto p = img + (y * w + x);
                if (!p[0] || !p[2] || !p[2 * w])
                    continue;
                n++;
                jump += max(abs(p[2] - p[0]), abs(p[2 * w] - p[0]));
                s += p[0];
                t += p[0] * p[0];
            }
        if (!n)
            continue;
        out[3] = sqrt(max(0., t / n - (s / n) * (s / n)));
        out[4] = float(jump / n);
        out[5] = n;
    }
}
