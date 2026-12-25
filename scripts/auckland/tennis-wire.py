"""Replay court perimeter surveys against 2024 laser and 7.5 cm photos."""

import argparse
from importlib import import_module
import json
import math
from pathlib import Path

import laspy
import numpy as np

pitches = import_module("tennis-pitches")
source = pitches.checks.source


def survey(folder, site, x0, z0, angle):
    cloud = folder / (site["tile"] + ".laz")
    points = []
    with laspy.open(cloud, laz_backend=laspy.LazBackend.Lazrs) as data:
        for block in data.chunk_iterator(100_000):
            x = np.asarray(block.x) - 1756000 - x0
            z = 5919600 - np.asarray(block.y) - z0
            hit = (abs(x) < 40) & (abs(z) < 40)
            if hit.any():
                points.append(np.column_stack([x[hit], z[hit], np.asarray(block.z)[hit],
                                               np.asarray(block.classification)[hit]]))
    x, z, y, label = np.vstack(points).T
    c, s = math.cos(angle), math.sin(angle)
    u, v = x*c + z*s, -x*s + z*c
    a, b = site["ground"]
    interior = (abs(u) < a) & (abs(v) < b) & (label == 2)
    assert interior.sum() > 1000
    matrix = np.column_stack([np.ones(len(u)), u, v])
    plane = np.linalg.lstsq(matrix[interior], y[interior], rcond=None)[0]
    height = y - matrix @ plane
    assert np.percentile(abs(height[interior]), 95) < .1
    grade = [round(plane[0]*100), round(float(plane[1]), 4), round(float(plane[2]), 4)]
    return grade, (u, v, height, label)


def reader(native, site, x, z, angle):
    c, s = math.cos(angle), math.sin(angle)
    col, row = site["chip"]
    key = site["tile"].replace("_", "_1000_")
    left, top = source.corner(key, col, row)
    chips = {}

    def grey(i, j):
        cells = (i // 512)*13 + j // 512
        result = np.empty(cells.shape, float)
        for k in np.unique(cells):
            if k not in chips:
                chip = native.chip(key, col+int(k % 13), row+int(k // 13))
                chips[k] = chip.mean(axis=2)
            here = cells == k
            result[here] = chips[k][i[here] % 512, j[here] % 512]
        return result

    def sample(u, v):
        a = (x-left + c*u - s*v) / .075 - .5
        b = (z-top + s*u + c*v) / .075 - .5
        j = np.floor(a).astype(int)
        i = np.floor(b).astype(int)
        assert min(j.min(), i.min()) >= 0
        r, t = a-j, b-i
        return ((1-t)*((1-r)*grey(i, j) + r*grey(i, j+1))
                + t*((1-r)*grey(i+1, j) + r*grey(i+1, j+1)))

    return sample


def crown(position, cloud, read, sun):
    u, v, h, labels = cloud
    x, z, height = np.asarray(position)*.01
    high = (np.hypot(u-x, v-z) < .85) & (h > 9) & (h < 11)
    assert high.sum() >= 8
    centre = np.mean(u[high]), np.mean(v[high]), np.median(h[high])
    assert [round(q*100) for q in centre] == position
    assert np.ptp(h[high]) < 1
    # Labels include vegetation and high noise. Require a separate long,
    # narrow shadow, a consistent heading and an enlarged end in the photo.
    theta = math.atan2(sun[1], sun[0]) + np.arange(-14, 15)*.005
    angles, offsets = np.meshgrid(theta, np.arange(-25, 26)*.04)
    c = np.cos(angles).reshape(-1, 1)
    s = np.sin(angles).reshape(-1, 1)
    shift = offsets.reshape(-1, 1)

    def ray(distance, lateral):
        return read(x+c*distance-s*(shift+lateral), z+s*distance+c*(shift+lateral))

    t = np.arange(1.8, 12.9, .13)
    contrast = np.minimum(ray(t, .32), ray(t, -.32)) - ray(t, 0)
    i = np.argmax(np.median(contrast, axis=1))
    bearing = angles.ravel()[i]
    score = np.mean(contrast[i] > 15)
    assert np.median(contrast[i]) > 15 and score > .5
    t = np.arange(11, 16, .05)
    d = shift[i, 0]+np.arange(-.37, .38, .07)[:, None]
    field = read(x+c[i]*t-s[i]*d, z+s[i]*t+c[i]*d)
    length = t[np.argmin(field.mean(axis=0))]
    assert abs(length - np.hypot(*sun)*height) < 1
    print("mast", position, int(high.sum()), "classes", sorted(set(labels[high].astype(int).tolist())),
          "contrast", round(float(score), 3), "bearing", round(float(bearing), 3),
          "shadow", round(float(length), 2))
    return bearing


def supports(site, cloud, read):
    u, v, height, label = cloud
    du, dv = site["sun"]
    places = set()
    worst = 0
    matches = compared = 0
    for row, (start, stop) in zip(site["wire"], site["sections"], strict=True):
        axis, offset, _, posts, *shared = row
        assert len(posts) >= 2 and min(np.diff(posts)) > 100
        for j, station in enumerate(posts):
            point = (station, offset) if axis else (offset, station)
            if not shared or 0 < j < len(posts)-1:
                assert point not in places
                places.add(point)
            near = (np.hypot(u-.01*point[0], v-.01*point[1]) < .52) & (label == 2)
            assert near.any()
            worst = max(worst, abs(np.median(height[near])))

        # Trace each potential shadow and equally many parallel offsets
        # at the middle of each bay as a local contrast reference.
        def score(at):
            t = np.arange(start, stop, .04)
            a = at[:, None, None] + np.arange(-3, 4)[None, :, None]*.03
            b = offset*.01

            def sample(delta):
                x, z = (a+delta, b) if axis else (b, a+delta)
                return read(x+du*t, z+dv*t)

            dark = np.minimum(sample(.185), sample(-.185)) - sample(0)
            return dark.clip(-3, 22).mean(axis=-1).max(axis=1)

        at = np.asarray(posts)*.01
        contrast = score(at)
        control = score((at[:-1] + at[1:])*.5)
        ok = contrast > max(1., np.median(control)+1)
        print("row", axis, offset, int(ok.sum()), "/", len(ok), "contrast",
              round(float(np.median(contrast)), 1), "mid-bay", round(float(np.median(control)), 1))
        assert ok.mean() > .5 and np.median(contrast) > np.median(control) + 1
        matches += int(ok.sum())
        compared += len(ok)
    assert worst < .22
    print(len(places), "distinct uprights, worst local grade residual", round(float(worst), 3),
          "m, visible with repeated corners", matches, "/", compared)


def compact(row):
    return json.dumps(row, separators=(",", ":"))


def run():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("clouds", type=Path, help="Directory containing the two LAZ files")
    parser.add_argument("native", type=Path, help="Local 7.5 cm TIFF block cache")
    parser.add_argument("output", type=Path, help="Destination for the generated module")
    parser.add_argument("--download", type=int, default=0, help="Maximum optional public range bytes")
    args = parser.parse_args()
    native = source.Native(args.native, download=args.download)
    out = ["// Surveyed sports enclosures. See scripts/auckland/tennis-wire.md.",
           "// © OpenStreetMap contributors and Toitū Te Whenua LINZ. See public/credits.txt.",
           "export const courtWire=["]
    pitches_by_id = {row["id"]: row for row in pitches.rows}
    for site in json.loads(Path(__file__).with_suffix(".json").read_text()):
        row = pitches_by_id[site["shape"]]
        assert site["site"] == row["site"]
        stamps = []
        for court in row["courts"]:
            q = pitches.frame(row["key"], court)
            x, z, _, _, angle, _ = pitches.axes(row["key"], court)
            if not stamps:
                bearing = angle
            assert abs(bearing-angle) < .003
            stamps.append([q[0], round(x*40), round(z*40), *q[3:7], q[8]])
        x0, z0 = np.mean(np.asarray(stamps)[:, 1:3], axis=0)*.025
        grade, cloud = survey(args.clouds, site, x0, z0, bearing)
        print(site["site"], "grade", grade)
        read = reader(native, site, x0, z0, bearing)
        supports(site, cloud, read)
        if site["poles"]:
            angles = [crown(p, cloud, read, site["sun"]) for p in site["poles"]]
            assert np.ptp(angles) < .04
        out.extend(["  {", "    hosts:"+compact(stamps)+",", "    grade:"+compact(grade)+",",
                    "    rails:["])
        out.extend("      "+compact(rail)+"," for rail in site["wire"])
        out.extend(["    ],", "    masts:"+compact(site["poles"]), "  },"])
    args.output.write_text("\n".join([*out, "]", ""]))
    print(native.used, "bytes fetched")


if __name__ == "__main__":
    run()
