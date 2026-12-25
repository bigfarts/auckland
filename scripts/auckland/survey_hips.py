"""Fit two perpendicular hip ridges from separate LAS flight lines.

Used by inferred-groups.py when canopy hides the roof from the DSM. The
aligned survey frame and traced walls are fixed before fitting either hip.
The second source strip verifies the fit, including later laser returns.
"""
import laspy
import numpy as np
import shapely as sh
from scipy.optimize import least_squares


def crop(path, site, polygon, timing=False):
    i, j = map(int, site["sheet"].split("_"))
    west, north = 1756000 + i * 1200, 5919600 - j * 1200
    bounds = polygon.buffer(1.6)
    rows = []
    with laspy.open(path, laz_backend=laspy.LazBackend.Lazrs) as source:
        for cloud in source.chunk_iterator(180_000):
            x, z = np.asarray(cloud.x) - west, north - np.asarray(cloud.y)
            k = sh.contains_xy(bounds, x, z)
            if k.any():
                fields = [x[k], z[k], cloud.z[k], cloud.classification[k],
                          cloud.point_source_id[k], cloud.return_number[k]]
                if timing:
                    fields.append(cloud.gps_time[k])
                rows.append(np.column_stack(fields))
    return np.concatenate(rows)


def solve(site, polygon, cells, dem, dsm, inner, basis, folder):
    file, train, test = site["flights"]
    assert train != test and site["angle"] * 4 % 1 == 0
    samples = crop(folder / file, site, polygon)
    xy, y = samples[:, :2], samples[:, 2]
    cls, strip, first = samples[:, 3:].T
    ground, roof = cls == 2, cls == 6
    learn = roof & (strip == train) & (first == 1)
    check = roof & (strip == test)
    assert min(learn.sum(), check.sum()) >= 250
    assert not sh.contains_xy(polygon, *xy[ground].T).any()
    base = int(round(np.median(dem[inner]) * 10))
    assert ground.sum() >= 60 and abs(np.median(y[ground]) - base * .1) < .25

    # Each wing has a peak, slope, two hip limits and a transverse offset.
    # Choose the higher surface in the valley. Start from rough ridgelines
    # in the source frame. Do not let the tree canopy move the wall plan.
    def height(uv, wings):
        u, v = uv.T
        def ridge(a, b, h, slope, start, end, mid):
            return h - slope * np.maximum(abs(b - mid), np.maximum(start - a, a - end))
        return np.maximum(ridge(u, v, *wings[:5]), ridge(v, u, *wings[5:]))

    uv = (xy - site["origin"]) @ basis
    seed = [value for endpoints in site["hips"] for value in (np.median(y[learn]), .35, *endpoints)]
    def error(p):
        return height(uv[learn], p) - y[learn]
    fit = least_squares(error, seed, loss="soft_l1", f_scale=.053)
    assert fit.success
    raw = abs(height(uv[check], fit.x) - y[check])
    assert raw.mean() < .12 and np.quantile(raw, .95) < .18
    outline = np.asarray(polygon.exterior.coords[:-1])
    rim = height((outline - site["origin"]) @ basis, fit.x)
    wall = int(round(np.quantile(rim, .2) * 10))
    assert 23 <= wall - base <= 39

    # Pack the same signed ridge rows consumed by walking and distant roofs.
    offset = (site["origin"] - outline.min(axis=0)) @ basis
    pitch = [round(site["angle"] * 4)]
    packed = []
    for i, (peak, slope, start, end, mid) in enumerate(fit.x.reshape(2, 5)):
        gain, rise = round(slope * 100), round(peak * 10) - wall
        a, b = round((start + offset[i]) * 10), round((end + offset[i]) * 10)
        k = round((mid + offset[1 - i]) * 10)
        assert 8 <= gain <= 95 and 4 <= rise <= 39 and b - a >= 10
        pitch.extend([gain if not i else -gain, rise, a, b, k])
        packed.extend([(wall + rise) * .1, gain * .01, a * .1, b * .1, k * .1])
    def model(xz):
        return np.maximum(wall * .1, height((xz - outline.min(axis=0)) @ basis, packed))

    # Test the renderer on every held-out return safely inside the walls.
    deep = check & sh.contains_xy(polygon.buffer(-.65), *xy.T)
    delta = abs(model(xy[deep]) - y[deep])
    assert len(delta) >= 120 and delta.mean() < .12 and np.quantile(delta, .95) < .20
    controls = samples[deep, :3].round(4)
    controls = controls[np.lexsort((controls[:, 1], controls[:, 0]))].tolist()
    visible = inner & (abs(dsm - model(cells)) < .25)
    assert visible.sum() >= 20
    print(site["id"], "first", learn.sum(), "held", check.sum(), "mae", round(raw.mean(), 3),
          "packed", len(delta), round(delta.mean(), 3), "DSM roof cells", visible.sum())
    return base, wall - base, max(pitch[2], pitch[7]) + wall - base, pitch, controls, visible
