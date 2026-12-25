"""Replay the 2024 sports-field survey and check summer goal shadows."""

import argparse
from importlib import import_module
from itertools import combinations
import json
from scipy.ndimage import gaussian_filter, map_coordinates
from subprocess import check_output
from pathlib import Path
import numpy as np
from scipy.ndimage import uniform_filter
from scipy.spatial import cKDTree
from scipy.sparse.csgraph import connected_components
import laspy

photo = import_module("architecture-appearance")


def field(path):
    """Full 2024 cloud. Select sparse non-ground returns in open areas."""
    options = laspy.DecompressionSelection.base().decompress_z().decompress_classification()
    with laspy.open(path, laz_backend=laspy.LazBackend.Lazrs, decompression_selection=options) as points:
        header = points.header
        if header.point_format.id != 6:
            return
        ox, oz = round(header.mins[0]) - 1756000, 5919600 - round(header.maxs[1])
        sx, sz = header.offsets[0] - 1756000 - ox, 5919600 - header.offsets[1] - oz
        assert np.allclose(header.scales, 0.001)
        assert abs(sx) < 2e6 and abs(sz) < 2e6
        N, M = 248, 368
        size = N * M
        count = np.zeros((3, size))
        other = []
        for row in points.chunk_iterator(200_000):
            x, z = row.X + int(sx * 1e3), int(sz * 1e3) - row.Y
            y = row.Z + int(header.offsets[2] * 1e3)
            g = row.classification == 2
            index = (z // 2000 + 4) * N + x // 2000 + 4
            count[0] += np.bincount(index[g], minlength=size)
            count[1] += np.bincount(index[g], weights=y[g], minlength=size)
            count[2] += np.bincount(index[~g], minlength=size)
            useful = ~g & (row.classification != 6)
            if useful.any():
                other.append(np.column_stack((x[useful], z[useful], y[useful], row.classification[useful])))
    # Ignore dense shrubs, buildings and surrounding roof edges.
    coarse = uniform_filter(count.reshape(3, M, N), size=(1, 4, 4), mode="constant") * 16
    density, ground, upper = coarse.reshape(3, size)
    low = ground / np.maximum(1, density)
    clear = (density > 95) & (upper < 132)
    keep = []
    for rows in other:
        x, z, y, q = rows.T
        index = (z // 2000 + 4) * N + x // 2000 + 4
        h = y - low[index]
        fit = clear[index] & (h > 950) & (h < 34800)
        keep.append(
            np.column_stack((x[fit] + ox * 1e3, z[fit] + oz * 1e3, y[fit], h[fit], q[fit] * 1000)) * 0.001
        )
    return np.vstack(keep) if keep else np.empty((0, 5))


def clusters(p):
    if len(p) == 0:
        return
    tree = cKDTree(p[:, :2])
    graph = tree.sparse_distance_matrix(tree, 1.63, output_type="coo_matrix")
    n, labels = connected_components(graph, directed=False)
    for j, count in enumerate(np.bincount(labels)):
        if 6 <= count <= 175:
            yield p[labels == j]


def line(p):
    h0 = np.median(p[:, 3])
    y = np.median(p[:, 2])
    inlier = abs(p[:, 2] - y) < 0.175
    if inlier.sum() < 5 or inlier.mean() < 0.42:
        return
    xy = p[inlier, :2]
    centre = xy.mean(0)
    u = np.linalg.svd(xy - centre, full_matrices=False)[2][0]
    s = (xy - centre) @ u
    origin = centre + u * (s.min() + s.max()) * 0.5
    v = np.array([-u[1], u[0]])
    lateral = (p[:, :2] - origin) @ v
    if np.ptp(s) < 3.3 or np.ptp(s) > 8.91 or np.quantile(abs(lateral[inlier]), 0.9) > 0.38:
        return
    return origin, u, y, h0, inlier.sum(), np.ptp(s)


def view(native, origin, t, width=7.5):
    n = round(width / 0.075)
    V, U = np.mgrid[-n : n + 1, -n : n + 1] * 0.075
    x, z = origin[0] + U * t[0] - V * t[1], origin[1] + U * t[1] + V * t[0]
    result = np.zeros((*x.shape, 3), dtype=np.uint8)
    for a in range(int(x.min() // 480), int(x.max() // 480) + 1):
        for b in range(int((z.min() + 26400) // 720), int((z.max() + 26400) // 720) + 1):
            key, l, k = photo.tile(a * 480 + 1, b * 720 - 26400 + 1)
            C = ((x - l) // 38.4).astype(int)
            R = ((z - k) // 38.4).astype(int)
            for c in range(max(0, C.min()), min(12, C.max()) + 1):
                for r in range(max(0, R.min()), min(18, R.max()) + 1):
                    idx = (C == c) & (R == r) & (x < l + 480) & (z < k + 720)
                    if not idx.any():
                        continue
                    try:
                        chip = native.chip(key, c, r)
                    except FileNotFoundError:
                        continue
                    p, q = photo.corner(key, c, r)
                    ix = np.floor((x[idx] - p) / 0.075).astype(int)
                    iz = np.floor((z[idx] - q) / 0.075).astype(int)
                    result[idx] = chip[iz, ix]
    return result


def find_pairs(clouds):
    # Find physically opposed bars before opening any image. No pitch
    # borders, tags or rendered coordinates enter this stage.
    bars = []
    for key, cloud in clouds.items():
        for p in clusters(cloud):
            fit = line(p)
            if fit is None:
                continue
            centre, u, y, h, n, width = fit
            if 2.65 <= h <= 3.18 and width >= 4.7 and n >= 14:
                bars.append((key, centre, u, y, h, p))
    for a, b in combinations(bars, 2):
        c = a[1] - b[1]
        d = np.linalg.norm(c)
        if not 76 <= d <= 106 or abs(a[4] - b[4]) > 0.26 or abs(a[2] @ b[2]) < 0.987:
            continue
        along = c / d
        if max(abs(a[2] @ along), abs(b[2] @ along)) > 0.105:
            continue
        across = np.array([along[1], -along[0]])
        if across[0] < 0:
            across = -across

        def uprights(row):
            xy = row[5][:, :2] - row[1]
            up = (row[5][:, 2] > row[3] + 0.76) & (row[5][:, 3] < 16)
            return np.count_nonzero(up & (abs(xy @ along) < 0.46) & (abs(abs(xy @ across) - 2.8) < 0.47))

        if uprights(a) + uprights(b) > 0:
            yield a, b, across


def white_fraction(y):
    n = len(y) // 2
    band = y[n - 14 : n + 14, n - 25 : n + 25]
    # Missing imagery cannot serve as a negative control.
    assert np.mean(band > 0) > 0.88
    return (band > max(191, np.percentile(band, 29) + 30)).mean(axis=1).max()


def observe(native, point, across, control):
    bar, slope, tip = control
    n = 185
    image = view(native, point, across, n * 0.075)
    y = image.mean(axis=2)
    bright = white_fraction(y)
    assert bright > 0.75
    # A white field marking may also register as a bright horizontal
    # stripe. Require a distinct, parallel dark band at the shadow.
    v = n + bar
    u = n + round(slope * bar)
    profile = y[v - 4 : v + 5, u - 29 : u + 30].mean(axis=1)
    assert profile[[0, 1, -2, -1]].mean() - min(profile[3:7]) > 6

    # Align the two post shadows together in their first 1.79 bar
    # heights. Check the annotated endpoint against the extension
    # beyond this range. Their typical separation is 5.6 m.
    v = np.arange(1, 179)
    offsets = np.arange(-7, 7, 0.25)[:, None, None] + 2.8 / 0.075
    slope_grid = slope + np.linspace(-0.117, 0.117, 55)[None, :, None]
    contrast = gaussian_filter(y, 3) - gaussian_filter(y, 0.44)

    def projected(u):
        rows, cols = np.broadcast_arrays(n + v, n + u + slope_grid * v)
        return map_coordinates(contrast, [rows, cols], order=1, cval=0)

    strength = (projected(offsets) + projected(offsets - 5.6 / 0.075)) * 0.5
    scores = strength[:, :, : int(bar * 1.79)].mean(-1)
    signal = strength[np.unravel_index(scores.argmax(), scores.shape)]
    inside = np.median(signal[tip - 11 : tip - 1])
    outside = np.median(signal[tip + 1 : tip + 11])
    assert inside - outside > 3 and np.median(signal[int(bar * 1.2) : tip]) > 4
    return bright, tip / bar


def register(native, registration, trial, controls):
    fid, first, second, top, *extra = registration
    a, b, across = trial
    if np.linalg.norm(a[1] - first[:2]) > np.linalg.norm(b[1] - first[:2]):
        a, b = b, a
    estimates = []
    for model, row, control in zip([first, second], [a, b], controls):
        _, origin, _, y, _, p = row
        assert np.linalg.norm(origin - model[:2]) < 0.012
        axis = (p[:, :2] - origin) @ across
        near = np.abs(axis) < 2.79
        measured = np.median(p[near & (abs(p[:, 3] - 3) < 0.29), 2])
        if len(model) == 4:
            # At the combined goal two nearly overlapping elevations
            # occur in the same nadir pixels. Measure each separately.
            outside = (abs(axis) > 3.14) & (abs(p[:, 3] - 2.56) < 0.3)
            measured = np.median(p[near & (abs(p[:, 3] - 3.1) < 0.11), 2])
            assert abs(np.median(p[outside, 2]) - model[3]) < 0.065
        assert abs(measured - model[2]) < 0.05
        bright, ratio = observe(native, origin, across, control)
        ground = np.median(p[near, 2] - p[near, 3])
        estimates.append((model[2] - ground) * ratio)
        print(
            fid,
            origin.round(2),
            "bar elevation",
            round(measured, 3),
            "white fraction",
            round(bright, 2),
            "tip",
            round(estimates[-1], 2),
        )
    assert max(abs(v - top) for v in estimates) < 0.47


def lights(native, p, banks):
    # Require a level, narrow high bank and bright housing on the
    # aerial at the far end of the oblique shaft. The shaft feet
    # have little direct laser support.
    for x, z, X, Z, h, d, yaw in banks:
        selected = (np.hypot(p[:, 0] - X, p[:, 1] - Z) < 2) & (abs(p[:, 2] - h) < 0.46)
        points = p[selected]
        observed = np.linalg.svd(points[:, :2] - points[:, :2].mean(axis=0), full_matrices=False)[2][0]
        assert abs(observed @ [np.cos(yaw), -np.sin(yaw)]) > 0.9999
        assert (X - x) * np.sin(yaw) + (Z - z) * np.cos(yaw) > 0
        direction = np.array([0.67, 0.742361])
        depth = np.array([-direction[1], direction[0]])
        along = (points[:, :2] - [X, Z]) @ direction
        across = (points[:, :2] - [X, Z]) @ depth
        assert len(points) >= 20 and abs(np.ptp(along) - (2 * d + 0.79)) < 0.25
        assert np.ptp(across) < 1.14 and abs(np.quantile(points[:, 2], 0.95) - h) < 0.1
        # Centimetre-scale foot control is unavailable. Check the
        # shadow converges on the concrete base within a few pixels.
        crop = view(native, [X, Z], direction, 9.0)
        channel = crop.mean(-1)
        u, v = np.rint(([x - X, z - Z] @ np.stack([direction, depth]).T) / 0.075).astype(int) + 120
        shadow = np.array([channel[v - k, u + k - 2 : u + k + 3].min() for k in range(6, 26)])
        assert np.median(shadow) < np.median(channel) - 15
        print("lamp bank", len(points), "hits", round(np.median(points[:, 2]), 3), "foot", x, z)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("las", type=Path, help="Directory of classified 2024 files, e.g. BA33_2905.laz")
    parser.add_argument("native", type=Path, help="7.5 cm block cache")
    parser.add_argument(
        "--download", type=int, default=0, help="Optional public range byte limit for missing imagery"
    )
    parser.add_argument("--all", action="store_true", help="Search the original 150 survey tiles")
    args = parser.parse_args()
    register_file = Path(__file__).with_suffix(".json")
    data = json.loads(register_file.read_text())
    model = json.loads(
        check_output(["node", "test/field-frames.mjs", "--model"], cwd=register_file.parents[2])
    )
    keys = data["survey"] if args.all else sorted({row[1] for row in data["controls"]})
    clouds = {}
    for key in keys:
        cloud = field(args.las / (key + ".laz"))
        assert cloud is not None
        clouds[key] = np.round(cloud, 3)
    trials = list(find_pairs(clouds))
    print(len(keys), "tiles", len(trials), "laser candidates")
    if args.all:
        assert len(trials) == 16
    native = photo.Native(args.native, download=args.download)
    for modelrow, (fid, key, *controls) in zip(model["fieldFrames"], data["controls"], strict=True):
        assert fid == modelrow[0]

        def match(t):
            return all(
                key == q[0] and min(np.linalg.norm(q[1] - r[:2]) for r in modelrow[1:3]) < 0.02
                for q in t[:2]
            )

        (trial,) = [item for item in trials if match(item)]
        register(native, modelrow, trial, controls)
        trials = [item for item in trials if item is not trial]
    for a, b, across in trials:
        control = [white_fraction(view(native, q[1], across, 2.4).mean(axis=2)) for q in [a, b]]
        print("Seasonal or unresolved", a[0], a[1].round(2), np.round(control, 2))
        assert max(control) < 0.3
    lights(native, clouds["BA33_2905"], model["fieldLights"])


if __name__ == "__main__":
    main()
