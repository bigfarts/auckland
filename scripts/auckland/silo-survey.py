"""Survey freestanding industrial bins with laser side returns, plus independent check rays."""

import argparse, json
from pathlib import Path

import laspy, numpy as np
from scipy.optimize import least_squares

# Origin in metres from NZTM (1756000,5919600), positive Z south.
origins = [(3000, 8450, "BA32_4907"), (900, 14850, "BB32_0802"), (-4160, -11400, "BA31_2142")]
# Seeds from measured concentrations at several heights: plan ID (0 where absent),
# local X, local Z, radius and the clear vertical belt for the wall.

targets = [
    [
        (3932388, 44, 14, 3.9, 12.5, 27),
        (3932392, 39.7, 26.1, 3.9, 12.5, 27),
        (3932390, 30.4, 7.0, 3.3, 13, 28),
        (3932394, 24.5, 22.6, 4.5, 15, 35),
        (3932394, 21.2, 32.1, 4.5, 15, 35),
    ],
    [
        (4073108, 16.4, 2.0, 2.45, 11.2, 22.9),
        (4073109, 11.5, -1.65, 2.45, 11.2, 22.9),
        (4073110, 1.8, -8.7, 2.45, 11.2, 22.9),
        (4073111, -3.0, -12.2, 2.45, 11.2, 22.9),
        (4073118, 6.8, -5.2, 2.45, 11.2, 22.9),
        (4073112, -1.7, -2.5, 3.1, 14, 26),
        (4073113, 5.0, 2.4, 3.1, 14, 26),
        (4073114, 11.4, 7.0, 3.1, 14, 26),
        (4073115, 6.8, 13.5, 3.1, 14, 26),
        (4073116, 0.3, 8.7, 3.1, 14, 26),
        (4073117, -6.3, 3.9, 3.1, 14, 26),
        (0, -12.8, -0.9, 3.1, 14, 26),
        (0, -19.2, -5.7, 3.1, 14, 26),
    ],
    [
        (3883013, 9.0, 8.65, 2.2, 52, 61),
        (3883014, -1.6, 3.3, 2.2, 52, 61),
        (3883015, 3.0, 7.0, 2.2, 52, 61),
        (3883016, 6.2, 2.5, 2.2, 52, 61),
        (3883017, 1.5, -1.0, 2.2, 52, 61),
    ],
]


def cloud(root, index):
    x0, z0, tile = origins[index]
    path = root / f"{tile}.laz"
    if not path.exists():
        path = root / f"CL2_{tile[:4]}_2024_1000_{tile[5:]}.laz"
    pts = []
    with laspy.open(path, laz_backend=laspy.LazBackend.Lazrs) as file:
        for g in file.chunk_iterator(200000):
            x = np.asarray(g.x) - (1756000 + x0)
            z = (5919600 - z0) - np.asarray(g.y)
            y = np.asarray(g.z)
            mask = (
                (abs(x) < 85)
                & (abs(z) < 60)
                & (y > -5)
                & (y < 105)
                & (g.classification != 7)
                & (g.classification != 18)
            )
            pts.append(np.column_stack((x[mask], z[mask], y[mask])))
    q = np.vstack(pts)
    flag = (
        (np.rint(q[:, 0] * 1000).astype(int) * 7 + np.rint(q[:, 1] * 1000).astype(int) * 13) % 11
    ) == 10
    return q[~flag], q[flag]


def wall(q):
    # Orthogonal projection against the 97.7 m NW facade of building 4073598.
    # Fit to side returns only, excluding the rear cones and roof. Intersect with
    # the two adjacent original edges, keeping all other vertices and plant.
    base = np.array([-19.074, -5.53])
    t = np.arctan2(575, 790)
    axes = np.array([[np.cos(t), -np.sin(t)], [np.sin(t), np.cos(t)]])
    u, v = ((q[:, :2] - base) @ axes).T
    ok = (u > -46) & (u < 50) & (v > 3.62) & (v < 5.1) & (q[:, 2] > 12) & (q[:, 2] < 20)
    p = least_squares(
        lambda p: p[0] + p[1] * u[ok] - v[ok], [4.33, 0.007], loss="cauchy", f_scale=0.08
    ).x
    err = abs(p[0] + p[1] * u[ok] - v[ok])
    assert sum(err < 0.17) > 200 and np.median(err) < 0.145
    print("Wall", p.round(5), sum(ok), np.median(err).round(3))

    def intersect(a, b):
        point = (np.array(a) - [9000, 4500]) * 0.1
        delta = (np.array(b) - a) * 0.1
        normal = axes @ np.array([-p[1], 1.0])
        distance = (p[0] - ((point - base) @ normal)) / (delta @ normal)
        assert abs(distance) < 1 and 2.5 < np.linalg.norm(delta * distance) < 4.3
        return np.rint(np.array(a) + 10 * distance * delta).astype(int).tolist()

    return intersect([8426, 4179], [6867, 6247]) + intersect([9216, 4754], [9259, 4695])


def ring(q, target):
    id, x, z, r, lo, hi = target
    p = np.array([x, z, r])
    v = q[(q[:, 2] >= lo) & (q[:, 2] < hi), :2]
    for tol, cut in [(0.42, 1.10), (0.16, 0.65), (0.073, 0.27), (0.05, 0.20)]:
        a = v[abs(np.linalg.norm(v - p[:2], axis=1) - p[2]) < cut]
        p = least_squares(
            lambda p: np.linalg.norm(a - p[:2], axis=1) - p[2], p, loss="cauchy", f_scale=tol
        ).x
    x, z, r = p
    rms = np.abs(np.linalg.norm(a - p[:2], axis=1) - p[2])
    arc = np.arctan2(a[:, 1] - z, a[:, 0] - x)
    sectors = np.unique(np.floor(arc * 12 / np.pi)).size
    print(id, p.round(3), len(a), sectors, round(float(np.median(rms)), 3))
    assert len(a) >= 52 and sectors >= 14 and np.median(rms) < 0.095
    d = np.linalg.norm(q[:, :2] - p[:2], axis=1)

    def cap(u, v, f):
        w = (d >= u) & (d < v) & (q[:, 2] > hi)
        samples = q[w, 2]
        result = least_squares(
            lambda x: x[0] + x[1] * d[w] - samples,
            [np.median(samples), f],
            loss="cauchy",
            f_scale=0.08,
        ).x
        assert np.median(abs(result[0] + result[1] * d[w] - samples)) < 0.14
        return result

    if id == 3932394:
        # Twin drums with a shared, stepped headhouse, see silo-site.md.
        return p, [36.95, 40.86 if z < 27 else 43.18]
    if id in [3932388, 3932392]:
        top, tilt = cap(0, 2.5, -0.45)
        lower, decline = cap(2.60, r - 0.15, -0.36)
        neck = np.median(d[(d < 2.85) & (d > 2.35) & (q[:, 2] > 29) & (q[:, 2] < 31.7)])
        return p, [lower + decline * r, top, neck, lower + decline * neck, top + tilt * neck]
    peak, slope = cap(0, r - 0.07, -0.2)
    return p, [peak + slope * r, peak]


def survey(root):
    sites = []
    check = []
    for i, rows in enumerate(targets):
        q, frozen = cloud(root, i)
        x0, z0, _ = origins[i]
        site = {"origin": [x0, z0], "rings": []}
        if i == 1:
            site["wall"] = wall(q)
        probes = []
        for k, row in enumerate(rows):
            (x, z, r), profile = ring(q, row)
            id = row[0] or -6000007008300 - (k - 10)
            site["rings"].append(
                [id, *np.rint(100 * np.array([x, z, r, *profile])).astype(int).tolist()]
            )
            # Independent first-principles tests: horizontal wall residuals,
            # and vertical rays cast into all actual meshes using the same returns.
            d = np.hypot(frozen[:, 0] - x, frozen[:, 1] - z)
            belt = (frozen[:, 2] > row[4]) & (frozen[:, 2] < row[5]) & (abs(d - r) < 0.40)
            roof = (d < r - 0.19) & (frozen[:, 2] > row[5])
            probes.append([id, frozen[belt].round(3).tolist(), frozen[roof].round(3).tolist()])
        if i == 1:
            mask = (frozen[:, 2] > 12) & (frozen[:, 2] < 20)
            u = frozen[:, 0] * 0.8085 + frozen[:, 1] * 0.5885
            v = -frozen[:, 0] * 0.5885 + frozen[:, 1] * 0.8085
            mask &= (u > -62) & (u < 28) & (v > 10.1) & (v < 11.9)
            probes.append([4073598, frozen[mask].round(3).tolist(), []])
        sites.append(site)
        check.append(probes)
    return sites, check


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("laz", type=Path)
    parser.add_argument("survey", type=Path)
    parser.add_argument("check", type=Path)
    args = parser.parse_args()
    sites, checks = survey(args.laz)
    args.survey.write_text(json.dumps(sites, separators=(",", ":")) + "\n")
    args.check.write_text(json.dumps(checks, separators=(",", ":")) + "\n")
