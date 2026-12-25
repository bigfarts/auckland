"""Compare actual near and packed clubhouse surfaces with BA33_2905.laz."""

from pathlib import Path
from subprocess import check_output
import argparse
import json

import laspy
import numpy as np


def survey(path, axis):
    x0, z0, angle = axis
    c, s = np.cos(angle), np.sin(angle)
    chunks = []
    with laspy.open(path, laz_backend=laspy.LazBackend.Lazrs) as lidar:
        for row in lidar.chunk_iterator(100_000):
            x = np.asarray(row.x)-1756000-x0
            z = 5919600-np.asarray(row.y)-z0
            u, v = x*c+z*s, z*c-x*s
            keep = (u >= -10) & (u <= 31) & (v >= -8) & (v <= 15)
            if keep.any():
                chunks.append(np.column_stack([u[keep], v[keep], np.asarray(row.z)[keep],
                                               np.asarray(row.classification)[keep],
                                               np.asarray(row.point_source_id)[keep]]))
    return np.vstack(chunks).T


def rendered(vertices, axis, u, v, y):
    x0, z0, angle = axis
    c, s = np.cos(angle), np.sin(angle)
    x = x0+c*u-s*v
    z = z0+s*u+c*v
    top = np.full(len(x), -np.inf)
    nearest = np.full(len(x), np.inf)
    for a, b, d in np.reshape(vertices, (-1, 3, 3)):
        p, q = b-a, d-a
        det = p[0]*q[2]-p[2]*q[0]
        if abs(det) < 1e-8:
            continue
        h = ((x-a[0])*q[2]-(z-a[2])*q[0])/det
        k = ((z-a[2])*p[0]-(x-a[0])*p[2])/det
        use = (h >= 0) & (k >= 0) & (h+k <= 1)
        plane = a[1]+h[use]*p[1]+k[use]*q[1]
        top[use] = np.maximum(top[use], plane)
        nearest[use] = np.minimum(nearest[use], abs(plane-y[use]))
    return np.abs(top-y), nearest


def elevations(mesh):
    # Project the measured exterior head corners onto two full-size
    # 1200 x 900 views. The pane sits 106 mm behind the jamb.
    x0, z0, angle = mesh["axis"]
    x, y, z = np.array(mesh["glass"]).T
    c, s = np.cos(angle), np.sin(angle)
    along = (x-x0)*c+(z-z0)*s
    offset = (z-z0)*c-(x-x0)*s
    heads = np.stack([along, offset, y], axis=1).reshape(-1, 4, 3)[:, 2:]
    poses = [
        ("car park", [33.2107, 25.8064, 3.4814, 2.4021, .0912, .015, 897.98],
         13.33, 1, [368, 415, 578, 613, 849, 943]),
        ("steps", [6.5479, -9.9291, 3.7508, -.7852, .0202, -.0442, 904.365],
         1.564, -1, [305, 345, 375, 411, 464, 502, 607, 666, 701, 797, 821, 925]),
    ]
    for name, (u, v, h, yaw, pitch, roll, focal), wall, sign, columns in poses:
        select = np.abs(heads[:, 0, 1]+sign*.106-wall) < .001
        a, b, t = heads[select].reshape(-1, 3).T
        dx, dz, dy = a-u, b+sign*.106-v, t-h
        width = -np.cos(yaw)*dx-np.sin(yaw)*dz
        depth = -np.sin(yaw)*dx+np.cos(yaw)*dz
        high = np.sin(pitch)*depth-np.cos(pitch)*dy
        distance = np.cos(pitch)*depth+np.sin(pitch)*dy
        col = 600+focal*(width*np.cos(roll)-high*np.sin(roll))/distance
        error = abs(np.sort(col)[:len(columns)]-columns)
        print(name, len(error), "jamb columns, median and max px", np.round(np.quantile(error, [.5, 1]), 2))
        assert np.median(error) < 3 and error.max() < 12


def report(mesh, u, v, y, kind, strip):
    def inside(l, t, r, d):
        return (u >= l) & (u < r) & (v >= t) & (v < d)

    hall = inside(.865, -.554, 29.425, 13.58)
    monitor = inside(10.33, 4.418, 22.94, 7.24)
    annex = inside(-7.89, 7.87, -.418, 13.58)
    roof = (hall | annex) & (kind == 6)
    print("Roof points", int(roof.sum()), "strip IDs", np.unique(strip[roof]))
    assert roof.sum() > 4000
    # Check the annex independently of the main gable. Reject wall
    # and gutter returns from its fit only, never the evaluation.
    plane = np.column_stack([np.ones(len(u)), v, u])
    mask = annex & roof
    for limit in [.7, .3, .18, .114, .091, .086]:
        fit = np.linalg.lstsq(plane[mask], y[mask], rcond=None)[0]
        mask = annex & roof & (np.abs(plane@fit-y) < limit)
    print("Annex height coefficients", np.round(fit, 5), "on", int(mask.sum()), "inliers")
    assert np.allclose(fit, [8.27, -.21566, .02525], atol=.002)

    # Compare every class 6 return in the two measured rectangles,
    # including flues, wall hits and points under the monitor eave.
    errors = {}
    for name in ("walkBefore", "packedBefore", "walk", "packed"):
        top, nearest = rendered(mesh[name], mesh["axis"], u[roof], v[roof], y[roof])
        errors[name] = top
        for label, area in [("all", roof), ("monitor", monitor), ("annex", annex)]:
            selected = area[roof]
            covered = selected & np.isfinite(top)
            stats = np.quantile(top[covered], [.5, .9, .95])
            count = int((top[covered] <= .15).sum())
            print(name, label, int(covered.sum()), "/", int(selected.sum()), "median, p90, p95",
                  np.round(stats, 3), "within 0.15 m of top", count)
            if name.endswith("Before"):
                continue
            assert covered.sum() >= selected.sum()*.99
            assert stats[0] < .05
            prior = errors[name+"Before"]
            pair = covered & np.isfinite(prior)
            gains = int(((prior[pair]-top[pair]) > .25).sum())
            losses = int(((top[pair]-prior[pair]) > .25).sum())
            for err in [prior, top]:
                print("  shared", int(pair.sum()), "median, p90, p95",
                      np.round(np.quantile(err[pair], [.5, .9, .95]), 3))
            print("  over 25 cm better / worse", gains, losses,
                  "within 15 cm of either layer", int((nearest[covered] <= .15).sum()))
            assert (prior[selected] <= .15).sum() < count
            assert np.quantile(top[pair], .9) < np.quantile(prior[pair], .9)
            assert top[pair].mean() < prior[pair].mean()
            if label == "all":
                assert stats[1] < .08 and count >= 4_000

    # Secondary features have mixed classification and occlusion.
    # Use the observed height populations for these checks.
    for label, area, target in [
        ("deck", inside(.95, -3.15, 29, -.6), 2.682),
        ("gap", inside(-.4, 0, .8, 13), 2.647),
        ("mast", inside(20, -7, 26, -5) & (y > 5), 19.1),
    ]:
        level = np.median(y[area])
        print(label, int(area.sum()), "median", round(float(level), 3))
        assert area.sum() >= 20 and abs(level-target) < .04


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("cloud", type=Path)
    model = json.loads(check_output(["node", "test/ostend-club.mjs", "--surfaces"],
                                    cwd=Path(__file__).resolve().parents[2]))
    elevations(model)
    report(model, *survey(cli.parse_args().cloud, model["axis"]))
