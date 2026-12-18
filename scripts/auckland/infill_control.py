"""Blindly recover eroded infill in tiles where a measured outline exists.

This is a control, not a reported error for the houses with no LINZ ring.
A 4 m elevation base from the archive and the 1 m surface approximate
the original infill.py mask. Vector roofs are hidden during the measurement.
After matching isolated returns by centre, score all accepted contours.
"""
from argparse import ArgumentParser
import base64
from collections import Counter
import gzip
import json
from pathlib import Path
import struct

import cv2
import numpy as np
import shapely as sh

from infill_fit import page, photo, read, fit, axes, accepted


def sheet(key):
    data = gzip.decompress(base64.b64decode(page("sheets", key).read_bytes().split(b'"')[3]))
    raw = np.frombuffer(data, "<i2", count=301*301, offset=20).reshape(301, 301)
    ground = np.cumsum(np.cumsum(raw, 0, "i2"), 1, "i2").astype("f4") / 32
    size = struct.unpack_from("<I", data, 16)[0]
    return json.loads(data[-size:])["b"], ground


def controls(cache, key):
    rows, ground = sheet(key)
    selected, stats = [], Counter()
    rgb = photo(key)
    for r in rows:
        if r[0] <= 0 or r[6] not in (1, 2, 7) or any(r[10:]):
            continue
        plan = sh.Polygon(np.reshape(r[1], (-1, 2))*.1)
        if not plan.is_valid or not 110 <= plan.area <= 1350:
            continue
        stats["source"] += 1
        patch = read(cache, key, rgb, r)
        if patch is None:
            continue
        _, lo, _, h, image, offset = patch
        # As in infill.gaps(), reject inconsistent height neighbourhoods.
        z, x = np.mgrid[:h.shape[0], :h.shape[1]].astype("f4")
        x += .5
        z += .5
        raw = h+cv2.remap(ground, (x+lo[0])*.25, (z+lo[1])*.25, cv2.INTER_LINEAR)
        rgb1 = cv2.remap(image, (x-offset[0])/.6-.5, (z-offset[1])/.6-.5,
                         cv2.INTER_NEAREST, borderMode=cv2.BORDER_REPLICATE)
        b, g, red = cv2.split(rgb1)
        green = ((g > red*1.055) & (g > b*1.16)) | (g <= 43)
        k = np.ones((3, 3), "u1")
        roughness = cv2.dilate(raw, k)-cv2.erode(raw, k)
        plate = np.uint8((h > 2.42) & ~green & (roughness < 1.91))
        plate = cv2.morphologyEx(plate, cv2.MORPH_OPEN, k)
        plate = cv2.morphologyEx(plate, cv2.MORPH_CLOSE, np.ones((5, 5), "u1"))
        masks, _ = cv2.findContours(plate, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
        for m in sorted(masks, key=cv2.contourArea, reverse=True):
            area = cv2.contourArea(m)
            box = cv2.minAreaRect(m)
            width, depth = box[1]
            if min(width, depth) < 3 or area < 58 or not .48 <= area/(width*depth) <= .76:
                continue
            # Only matching returns, not adjoining buildings or fragments
            # at crop edges. No known ring vertex is passed to the solver.
            pts = m[:, 0]
            if pts.min() < 1 or np.any(pts.max(axis=0)+1 >= np.array(h.shape[::-1])):
                continue
            coords = cv2.approxPolyDP(m, 1.18, True)[:, 0]
            if not 5 <= len(coords) <= 31:
                continue
            approx = sh.Polygon(coords+.5+lo)
            if not approx.is_valid or approx.centroid.distance(plan.centroid) > 2.5:
                continue
            coarse = np.rint(10*(coords+.5+lo)).astype(int).ravel().tolist()
            row = [r[0], coarse, *r[2:9]]
            stats["matched"] += 1
            source = read(cache, key, rgb, row)
            result = source is not None and fit(source, row)
            if not result:
                break
            nxt, conf = result
            if not accepted(conf) or not axes(coarse, nxt):
                break
            stats["accepted"] += 1
            revised = sh.Polygon(np.reshape(nxt, (-1, 2))*.1)

            def iou(p):
                return p.intersection(plan).area / p.union(plan).area

            def edge(p):
                return p.symmetric_difference(plan).area / plan.length

            measures = [iou(approx), iou(revised), edge(approx), edge(revised)]
            selected.append([key, row, nxt, measures, r[1]])
            break
    return selected, stats


def compare(cache, work):
    selected, counts = [], Counter()
    # Fixed, spatially dispersed control selection independent of fit.
    names = sorted(json.loads((work/"clear.json").read_text()))
    pages = [tuple(map(int, name.split("_"))) for name in names[::11]]
    for key in sorted(pages, key=lambda q: (q[0]//4, (q[1]+22)//6, q)):
        rows, stats = controls(cache, key)
        counts.update(stats)
        selected.extend(rows)
    print(len(pages), "pages", counts)
    (work/"controls.json").write_text(json.dumps(selected, separators=(",", ":"))+"\n")
    for kind in (1, 7):
        rows = np.array([q[3] for q in selected if (q[1][6] == 7) == (kind == 7)])
        if not rows.size:
            continue
        print(kind, len(rows), "increase", np.sum(rows[:, 0] < rows[:, 1]),
              "median", np.median(rows, axis=0), "mean", rows.mean(axis=0))


if __name__ == "__main__":
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("cache", type=Path)
    parser.add_argument("work", type=Path)
    options = parser.parse_args()
    compare(options.cache, options.work)
