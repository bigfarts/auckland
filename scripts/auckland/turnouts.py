"""Check measured vehicle crossings between a garage apron and a road."""
from argparse import ArgumentParser
from pathlib import Path
import json

import numpy as np
import rasterio as rio
import shapely as sh


def samples(q, name, survey, pages):
    origin = np.array(q["key"].split("_"), int) * 1200
    x, z = np.array([q["x"], q["z"]]) - origin
    nx, nz = q["nx"], q["nz"]

    def points(step):
        margin = round(39 / step)
        a, b = np.floor(np.array([x, z]) / step).astype(int)
        j, i = np.mgrid[b-margin:b+margin, a-margin:a+margin]
        i, j = i.ravel(), j.ravel()
        dx, dz = (i + 0.5) * step - x, (j + 0.5) * step - z
        train = (i + 3 * j) % 5 != 4
        return i, j, dx * nz - dz * nx, dx * nx + dz * nz, train

    def grid(layer):
        with rio.open(survey / layer / name) as dataset:
            assert dataset.crs.to_epsg() == 2193 and dataset.res == (1, 1)
            return dataset.read(
                1,
                window=rio.windows.Window(
                    origin[0] + 1756000 - dataset.bounds.left + i.min(),
                    origin[1] + dataset.bounds.top - 5919600 + j.min(),
                    int(i.max() - i.min() + 1),
                    int(j.max() - j.min() + 1),
                ),
            ).ravel()

    i, j, u, v, light_train = points(0.6)
    image = pages.read_page(q["key"], 1)
    blue, green, red = image[j + 1, i + 1].astype("f4").T
    light = 0.24 * red + 0.63 * green + 0.13 * blue
    spread = np.maximum(np.maximum(abs(blue - red), abs(green - red)), abs(green - blue))
    vegetation = (
        ((green - red > 3) & (green - blue > 5))
        | ((green - blue > 13) & (green - red > -4))
        | ((green - blue > 24) & (green - red > -9))
    )
    mineral = (~vegetation) & (spread < 24) & (light > 46) & (light < 232)
    i, j, a, b, grid_train = points(1)
    dem, dsm = grid("dem"), grid("dsm")
    height = dsm - dem
    valid = np.isfinite(height) & (dsm > -30) & (dem > -30)
    low = valid & (height > -0.46) & (height < 0.42)
    return dict(u=u, v=v, A=light_train, B=grid_train, a=a, b=b, light=light, lawn=vegetation,
                paved=mineral, ground=low, valid=valid, height=height, dem=dem)


def check_approach(q, sample):
    # Count each cell once and exclude the already fitted door apron.
    def footprint(p):
        a, b, c, d, half = p
        return sh.LineString([(a, b), (c, d)]).buffer(half, cap_style="flat")

    p = sh.union_all([footprint(x) for x in q["paths"]]) - footprint(q["pad"])
    core = p.buffer(-0.13)
    evidence = []
    for x, y, test, mask in [
        ("u", "v", "paved", "A"),
        ("a", "b", "ground", "B"),
    ]:
        inside = sh.contains_xy(core, sample[x], sample[y])
        split = inside & ~sample[mask]
        evidence.append((
            int((inside & sample[test]).sum()), int(inside.sum()),
            int((split & sample[test]).sum()), int(split.sum())
        ))
    print(q["key"], q["id"], *evidence)


def laser(q, source):
    # The large tree canopy over the western end hides the ground in
    # the colour mosaic and DSM. Check the classified points separately.
    import laspy
    from scipy.spatial import cKDTree

    points = []
    x, z, nx, nz = (q[k] for k in ("x", "z", "nx", "nz"))
    with laspy.open(source, laz_backend=laspy.LazBackend.Lazrs) as cloud:
        for a in cloud.chunk_iterator(100000):
            dx = np.asarray(a.x) - 1756000 - x
            dz = 5919600 - np.asarray(a.y) - z
            u, v = dx * nz - dz * nx, dx * nx + dz * nz
            keep = (u >= -40) & (u <= 20) & (v > -25) & (v < 25)
            if keep.any():
                columns = (u, v, np.asarray(a.z), a.intensity, a.classification,
                           a.number_of_returns, a.point_source_id)
                points.append(np.column_stack([col[keep] for col in columns]))
    u, v, y, i, k, n, s = np.vstack(points).T
    # Use one flight line only. Multiple hits under the canopy can
    # depress intensity, so split them out when comparing surface tones.
    ground = (s == 2199) & (k == 2)
    xy = np.column_stack([u, v])
    _, nearest = cKDTree(xy[ground]).query(xy)
    h = y - y[ground][nearest]

    def tone(name, mask):
        total = mask & ground
        clean = total & (n == 1)
        med = int(np.median(i[clean])) if clean.any() else None
        print(name, "all", total.sum(), "single", clean.sum(), "median", med)

    for name, x, z in [
        ("open court", 0, 4), ("rear wall", -9, 7), ("bend", -21, 7.8),
        ("lawn", -20, 2), ("road", -37, 5)
    ]:
        tone(name, (abs(u-x) < 1.5) & (abs(v-z) < 1))
    ends = q["paths"][-1]
    a, b, c, d, radius = ends
    t = ((u-a)*(c-a) + (v-b)*(d-b)) / ((c-a)**2 + (d-b)**2)
    offset = np.hypot(u-a-t*(c-a), v-b-t*(d-b))
    gate = (t >= 0) & (t <= 1) & (offset < radius)
    tone("under trees", gate)
    print("under trees mid-height returns", (gate & (h > 0.35) & (h < 2.12)).sum())

    # Project to the archived eastern parcel chord, relative to the door.
    a, b, c, d = -0.8865, -11.7693, 8.3581, 8.2609
    length = np.hypot(c-a, d-b)
    station = ((u-a)*(c-a)+(v-b)*(d-b)) / length
    side = ((u-a)*(d-b)-(v-b)*(c-a)) / length
    inside = (station >= 0) & (station <= 12.67) & (abs(side) < 0.9) & (h > 0.42)
    print("front hedge", inside.sum(), np.percentile(h[inside], [15, 50, 85]).round(2))
    tone("union verge", (station >= 4) & (station < 22) & (side > 1.5) & (side < 3.08))


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("rows", type=Path)
    parser.add_argument("survey", type=Path, nargs="?")
    parser.add_argument("--laser", type=Path)
    args = parser.parse_args()
    if not args.laser and not args.survey:
        parser.error("provide the survey directory, --laser or both")
    if args.survey:
        from shed_surveys import pages, tiles
        names = tiles(args.survey)

    total = missing = accepted = 0
    with args.rows.open() as src:
        for q in map(json.loads, src):
            total += 1
            if not q["roads"]:
                missing += 1
            if q["paths"] == [q["pad"]]:
                continue
            accepted += 1
            if args.survey:
                sample = samples(q, names[q["key"]], args.survey, pages)
                check_approach(q, sample)
            if args.laser and q["id"] == 4134792:
                laser(q, args.laser)
    print("openings", total, "no nearby lane or public road", missing, "extensions", accepted)


if __name__ == "__main__":
    main()
