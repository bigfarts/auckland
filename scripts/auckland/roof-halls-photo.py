"""Audit measured steps against optical contrast along interior roof lines.

Run only after registration is frozen. The original eligibility test used
perimeter visibility, vegetation and exposure. This comparison asks whether
the orthophoto has stronger edges along the actual interior step locations
than on the same roof a few metres to either side.
"""

from argparse import ArgumentParser
import gzip
import json
from pathlib import Path

import numpy as np
import shapely as sh

from replacement_sites import photo


def compare(ring, center, section, image):
    angle, left, *data = section
    strips = np.reshape(data, (-1, 3)) * 0.01
    cuts = np.r_[left * 0.01, strips[:, 2]]
    normal = np.array([np.cos(angle * 1e-5), np.sin(angle * 1e-5)])
    axis = normal[::-1] * [1, -1]
    along = (ring - center) @ axis
    samples = center + np.arange(along.min(), along.max(), 0.6)[:, None] * axis
    core = sh.Polygon(ring).buffer(-0.9)
    for i in range(1, len(strips)):
        if strips[i, 0] == strips[i - 1, 1]:
            continue
        # Compare identical stations on three lines 3 m apart. Look up
        # to 60 cm to either side of each line to allow pixel phase and
        # registration error. Never sample a neighbouring pitch break.
        if min(cuts[i] - cuts[i - 1], cuts[i + 1] - cuts[i]) < 4.2:
            continue
        offset = np.array([-3.0, 0.0, 3.0])[:, None] + np.arange(-2, 3) * 0.6
        sites = samples[:, None, None, :] + (cuts[i] + offset[:, :, None]) * normal
        keep = sh.contains_xy(core, sites[..., 0], sites[..., 1]).all(axis=(1, 2))
        if np.sum(keep) < 12:
            continue
        x, z = np.moveaxis(np.floor(sites[keep] / 0.6).astype(int) + 1, -1, 0)
        rgb = image[z, x].astype(float)
        delta = abs(rgb[:, :, :-2] - rgb[:, :, 2:]).mean(axis=-1)
        # Each of the three searches gets the same three offsets. A
        # single misplaced machine or light is not a whole-roof signal.
        scores = np.median(delta, axis=0).max(axis=-1)
        yield i, int(keep.sum()), scores


def run(opts):
    selected = {q["id"]: q for q in json.loads(opts.selection.read_text())["accepted"]}
    fits = {}
    with opts.fits.open() as proposals:
        for key, rows in map(json.loads, proposals):
            for r in rows:
                if r[0] in selected:
                    assert key == selected[r[0]]["page"]
                    fits[r[0]] = r
    records = []
    with gzip.open(opts.plans, "rt") as plans:
        for key, rows in map(json.loads, plans):
            image = None
            for row in rows:
                item = fits.pop(row[0], None)
                if item is None or not item[6]:
                    continue
                assert item[1] == row[8]
                if image is None:
                    image = photo(key)
                ring = np.reshape(row[1], (-1, 2)) * 0.1
                center = np.array(row[14:16]) * 0.05
                for idx, n, scores in compare(ring, center, item[2], image):
                    records.append([key, row[0], idx, n, *scores.tolist()])
    assert not fits
    opts.output.write_text(json.dumps(records) + "\n")
    if records:
        lower, line, upper = np.array([r[-3:] for r in records]).T
        print("Checked joins", len(line), "on", len({r[1] for r in records}), "plans")
        print("Usable stations", sum(r[3] for r in records))
        print("Stronger than both controls", int((line > np.maximum(lower, upper)).sum()))
        print("Median contrast at joins", round(float(np.median(line)), 2))
        print("Median contrast at controls", round(float(np.median(np.r_[lower, upper])), 2))


if __name__ == "__main__":
    p = ArgumentParser(description=__doc__)
    for name in ["plans", "fits", "selection", "output"]:
        p.add_argument(name, type=Path)
    run(p.parse_args())
