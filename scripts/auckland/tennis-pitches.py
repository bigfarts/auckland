"""Verify the open courts against the 2024 grid and native orthophotos."""

from importlib import import_module
from pathlib import Path
import argparse
import base64
import json
import math

import numpy as np
import shapely as sh

from tennis_frames import frame, register, rows

checks = import_module("open-pitches")


def replay(before, output):
    heading, body = before.read_text().split("export default ")
    pages = {}
    for k, v in json.loads(body).items():
        i = round(int(k) / 32768)
        pages[i, int(k) - i*32768] = bytearray(base64.b64decode(v))
    register(pages)
    data = {str(i*32768+j): base64.b64encode(b).decode() for (i, j), b in pages.items()}
    output.write_text(heading + "export default " + json.dumps(data, indent=2) + "\n")


def axes(key, record, prior=False):
    i, j = map(int, key.split("_"))
    raw = record["prior"] if prior else frame(key, record)[1:]
    cx, cz, l, w, angle, _, _, margin = raw
    x, z = i*1200 + cx*.025, j*1200 + cz*.025
    return x, z, l*.01, w*.01, math.pi*angle/32768, 1


def tennis(f, record):
    shift = record.get("shiftCm", 0)*.01
    return (*checks.world(f, np.asarray(0), np.asarray(shift)), 23.77, 10.97, f[4], 1)


def apron(f, record):
    u, v, a, b = np.asarray(record["margin"]) * .32
    x, z = checks.world(f, np.asarray((u-a)/2), np.asarray((v-b)/2))
    return checks.green_ring((x, z, f[2]+u+a, f[3]+v+b, f[4], 1))


def strokes(native, f, netball=False):
    # Sample parallel cross sections on either side of each expected
    # stroke. An isolated pale point or a single edge is insufficient.
    lines = ([-15.25, -30.5/6, 30.5/6, 15.25], [-7.625, 7.625]) if netball else (
        [-11.885, -6.4, 6.4, 11.885], [-5.485, -4.115, 0, 4.115, 5.485])
    supported = []
    for axis, targets in enumerate(lines):
        offset = np.arange(-10, 11)*.03
        span = (6.0 if netball else 3.85) if not axis else 10.5
        cross = np.linspace(-span, span, 137)
        grid = np.asarray(targets)[:, None, None] + offset[:, None] + cross*0
        along = grid*0 + cross
        coords = (grid, along) if not axis else (along, grid)
        raw = checks.pixels(native, checks.world(f, *coords)).mean(axis=-1)
        assert np.isfinite(raw).all()
        signal = raw[:, 6:-6] - np.maximum(raw[:, :-12], raw[:, 12:])
        support = np.mean(signal > 6, axis=-1)
        supported.extend(support.max(axis=1).tolist())
    return np.asarray(supported)


def verify(row, results, survey, files, native):
    fid, key = row["id"], row["key"]
    host, record, laser, match = results[fid]
    assert host == key and record[1] == row["stamp"] == laser[1] == match[1]
    assert row["survey"] == [*match[3:5], match[-1], *laser[3:5], *laser[7:9]]
    assert laser[2] == laser[3] and abs(laser[12]) <= 3
    raw = checks.source.rows(Path("Auckland-data/sheets"), key)
    plan = checks.source.shape(key, raw[fid])
    grid = checks.pair(survey, files[key])
    reference = checks.source.shape(key, raw[row["witness"][0]])
    high = checks.grid(*grid, reference, 1.3) > 1.8
    assert len(high) >= 60 and high.mean() >= .94
    inner = checks.grid(*grid, plan, 1.3)
    assert len(inner) >= 275 and (abs(inner) < .2).mean() > .97
    recent = row["survey"][1] == 2024
    if recent:
        assert (abs(inner) < .2).all()
    print(row["site"], fid, "standing reference", high.sum(), "/", len(high),
          "old footprint within 20 cm", (abs(inner) < .2).sum(), "/", len(inner))
    pads = []
    hits = []
    for c in row["courts"]:
        f = axes(key, c)
        t = tennis(f, c)
        old = axes(key, c, prior=True)
        box = checks.green_ring(t)
        assert box.intersection(plan).area / box.area >= .93
        pads.append(apron(f, c))
        h = checks.grid(*grid, box, 0)
        assert len(h) >= 250 and (abs(h) < .2).mean() >= .995 and h.max() < 1.5
        d = np.hypot(*(np.subtract(old[:2], t[:2])))
        before, after = strokes(native, old), strokes(native, t)
        assert d < 2.5 and abs(old[4]-f[4]) < .04
        good = after >= .30
        assert good[:4].sum() >= 3 and good[4:].sum() >= 3
        assert after.mean() > before.mean() + .35
        if recent:
            assert np.max(abs(h)) < .1 and after.min() >= .50
        u, v = np.meshgrid(np.linspace(-11, 11, 89), np.linspace(-5, 5, 45))
        rgb = checks.pixels(native, checks.world(t, u, v))
        median = np.median(rgb, axis=(0, 1))
        assert np.max(abs(median - c["rgb"])) <= 1
        print(c["way"], "cells", (abs(h)<.2).sum(), len(h), round(float(h.max()), 2),
              "fit", round(d, 3), round(box.intersection(plan).area / box.area, 4))
        print("   ", np.round(before, 2), np.round(after, 2), median)
        if c.get("netball"):
            dual = strokes(native, f, True)
            assert dual.min() >= .90
            print("   dual", np.round(dual, 2))
            for sign in (-1, 1):
                pos = checks.world(f, np.asarray(sign*15.25), np.asarray(0))
                end = checks.grid(*grid, sh.Point(pos).buffer(1.75), 0)
                assert len(end) >= 8 and np.max(np.abs(end)) < .1
        hits.append((before, after))
    overlap = sh.union_all(pads).intersection(plan).area / plan.area
    assert overlap > .85
    print("run-off share", round(overlap, 4))
    return hits


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("empty", type=Path, help="Original outline audit empty.json")
    parser.add_argument("survey", type=Path, help="Directory with paired dem and dsm grids")
    parser.add_argument("native", type=Path, help="Local 7.5 cm TIFF block cache")
    parser.add_argument("before", type=Path, help="Court module before paint registration")
    parser.add_argument("output", type=Path, help="Destination for the replayed court module")
    parser.add_argument("--download", type=int, default=0, help="Maximum optional public range bytes")
    args = parser.parse_args()
    results = {r[1][0]: r for r in json.loads(args.empty.read_text())}
    files = checks.tiles(args.survey)
    native = checks.source.Native(args.native, download=args.download)
    hits = []
    for row in rows:
        hits.extend(verify(row, results, args.survey, files, native))
    stats = np.asarray(hits)
    print("stroke counts", (stats >= .3).sum(axis=(0, 2)), "mean", stats.mean(axis=(0, 2)))
    replay(args.before, args.output)
    print(native.used, "bytes fetched")


if __name__ == "__main__":
    main()
