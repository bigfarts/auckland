"""Local check of the Rogers Road measurements. See rebuilt.md."""
from io import BytesIO
import json
from pathlib import Path
import sys

import laspy
import numpy as np
from PIL import Image
import shapely as sh


def cloud(path, frame):
    ox, oz, c, s = frame
    local = []
    with laspy.open(path, laz_backend=laspy.LazBackend.Lazrs) as src:
        for p in src.chunk_iterator(250000):
            x = np.asarray(p.x) - 1756000
            z = 5919600 - np.asarray(p.y)
            u = c*(x-ox)+s*(z-oz)
            v = s*(x-ox)-c*(z-oz)
            mask = (u > -45) & (u < -2) & (v > 18) & (v < 38)
            if not mask.any():
                continue
            # The same reserved square-metre cells as the DSM check.
            held = (np.floor(x) + 3*np.floor(z)) % 5 == 4
            data = [x, z, u, v, np.asarray(p.z), np.asarray(p.classification), held]
            local.append(np.column_stack([a[mask] for a in data]))
    return np.concatenate(local).T


def overlay(fold):
    ends, front, rear = fold["plates"]
    rings = []
    for l, r, (u, a, b), (v, d, e) in zip(ends, ends[1:], front, rear):
        rings.append(sh.Polygon([(l, a), (u, a), (u, b), (r, b),
                                 (r, e), (v, e), (v, d), (l, d)]))
    return sh.union_all(rings)


def verify_points(site, path):
    f = site["fold"]
    x, z, u, v, y, kind, check = cloud(path, f["frame"])
    y -= f["datum"]*.1
    held = check == 1
    cap = overlay(f)
    points = sh.points(u, v)
    roof = (kind == 6) & (y > 4.4)
    core = roof & sh.contains(cap.buffer(-.15), points)
    cells = sh.points(x - 12000, z - 18000)
    walls = sh.union_all([sh.Polygon(np.array(r).reshape(-1, 2)*.1) for _, r, _ in f["plans"]])
    distance = sh.distance(walls.exterior, cells)
    ground = kind == 2
    # Some floor returns continue behind the perimeter. Report them
    # separately instead of treating roofed ground as a verified wall.
    old = sh.union_all([sh.Polygon(np.array(r).reshape(-1, 2)*.1) for _, r in site["old"]])
    for inset in (0, .35, 2):
        hits = [int(np.sum(ground & sh.contains(q.buffer(-inset), cells))) for q in (old, walls)]
        print("ground echoes at inset", inset, hits)
        assert hits[1] < hits[0] and (inset < 2 or hits[1] == 0)
    # A vertical run below each projecting bay should fall close to the
    # surveyed wall. The southernmost temporary vehicle is outside it.
    fronts = (kind == 6) & (y > .55) & (y < 4.6) & (v > 23.6) & (v < 26)
    close = fronts & (distance < .22)
    print("front returns, near wall", int(fronts.sum()), int(close.sum()))
    assert np.mean(close[fronts]) > .75
    for l, r in zip(f["plates"][0], f["plates"][0][1:]):
        assert np.sum(close & (u >= l) & (u < r)) >= 8

    matrix = np.column_stack([np.ones(len(u)), u, v])
    pred = matrix @ np.array(f["planes"]).T
    fitted = []
    for k in range(2):
        # Leave a margin around the visible fold in the training set.
        zone = core & ((v < 33) if k == 0 else (v > 33.65)) & ~held
        use = zone
        for width in (.24, .15, .1):
            model = np.linalg.lstsq(matrix[use], y[use], rcond=None)[0]
            use = zone & (abs(matrix @ model - y) < width)
        print("slope", model.round(5), "training returns", int(zone.sum()))
        assert abs(model[1]) < .005 and abs(model[2]-f["planes"][k][2]) < .01
        fitted.append(matrix @ model)
    validate = core & held
    for label, h in [("registration", pred.min(axis=1)), ("refit", np.minimum(*fitted))]:
        error = np.abs(y-h)[validate]
        p50, p90 = np.quantile(error, [.5, .9])
        print(label, len(error), round(p50, 4), round(p90, 4))
        assert len(error) > 1000 and p50 < .025 and p90 < .07
    rear = validate & (v > 34)
    assert rear.sum() > 90
    for h in (pred[:, 0], pred.min(axis=1)):
        print("rear", int(rear.sum()), round(float(np.median(abs(y-h)[rear])), 4))
    assert np.median(abs(y-pred[:, 0])[rear]) > .25
    assert np.median(abs(y-pred.min(axis=1))[rear]) < .05


def orthos(path):
    # Four native WebP blocks of the original LINZ aerial. Accept either
    # the local TIFF or just these byte ranges, with no network access.
    image = np.empty((1024, 1024, 3), dtype=np.uint8)
    key = "BB32_1000_1427"
    parts = [(11855410, 318960), (12174378, 317010), (15755902, 285944), (16041854, 319372)]
    for k, (start, size) in enumerate(parts):
        if path.is_dir():
            data = (path / f"{key}-{start}.webp").read_bytes()
        else:
            with path.open("rb") as tiff:
                tiff.seek(start)
                data = tiff.read(size)
        assert len(data) == size
        a, b = (k // 2)*512, (k % 2)*512
        image[a:a+512, b:b+512] = np.asarray(Image.open(BytesIO(data)).convert("RGB"))
    return image


def verify_aerial(site, path):
    f = site["fold"]
    image = orthos(path)
    x, z, c, s = f["frame"]

    def rgb(u, v, height):
        points = np.stack(np.meshgrid(u, v), axis=-1) @ [[c, s], [s, -c]]
        q = points + [x-12672, z-18998.4] + np.asarray(site["lean"])*height
        a, b = np.moveaxis(np.floor(q / .075).astype(int), -1, 0)
        assert min(a.min(), b.min()) >= 0 and max(a.max(), b.max()) < 1024
        return image[b, a]

    for seam in f["plates"][0][1:-1]:
        delta = np.arange(-1.2, 1.21, .025)
        # The narrow bright line crosses the whole roof, unlike local glare.
        blue = np.median(rgb(seam+delta, np.arange(25.9, 32.4, .09), 5.95)[:, :, 2], axis=0)
        at = np.argmax(blue)
        print("roof line", seam, "offset", round(delta[at], 3), "blue", blue[at])
        assert abs(delta[at]) < .4 and blue[at] > 245
        assert blue[at] > np.median(blue[abs(delta) > .5]) + 12
    samples = [rgb(np.arange(l, r, .075), np.arange(34.18, 35.61, .075), 5.2)
               for l, r in [(-39, -31), (-23, -16)]]
    tone = np.median(np.vstack([a.reshape(-1, 3) for a in samples]), axis=0)
    print("rear tone", tone)
    assert np.max(abs(tone - f["tone"])) <= 3


if __name__ == "__main__":
    sites = json.loads(Path(__file__).with_name("rebuilt.json").read_text())
    job, = (q for q in sites if q.get("route", [None])[0] == 1567833441)
    verify_points(job, Path(sys.argv[1]))
    verify_aerial(job, Path(sys.argv[2]))
