"""Check the six sideline covers against BA32_4528 and the native ortho."""

import argparse
from importlib import import_module
import json
from pathlib import Path
from subprocess import check_output

import numpy as np
import shapely as sh

photo = import_module("open-pitches")
scan = import_module("hockey-pitches")
surface = import_module("ostend-club")


def score(a):
    return [
        len(a),
        int(np.isfinite(a).sum()),
        int((a < 0.15).sum()),
        round(float(np.median(a[np.isfinite(a)])), 3),
    ]


def check(args):
    data = json.loads(check_output(["node", "test/dugouts.mjs", "--surfaces"]))
    sites = data["sites"]
    plots = [sh.Point(q["axis"][:2]).buffer(7) for q in sites]
    x, z, y, k = scan.cloud(args.laser / "BA32_4528.laz", plots)
    native = photo.source.Native(args.native, download=args.download)
    errors = {}
    floor = 0
    sections = []
    for q in sites:
        ident = str(q["source"][0])
        X, Z, angle = q["axis"]
        half = q["half"]
        c, s = np.cos(angle), np.sin(angle)
        u = (x - X) * c + (z - Z) * s
        v = (z - Z) * c - (x - X) * s
        # Count the entire canopy cluster, including missing edges.
        take = (abs(u) < half + 0.46) & (v > -0.38) & (v < 3.46) & (y > 12.28) & (y < 13.27)
        low = (abs(u) < half - 0.3) & (v > 0.24) & (v < 2.7) & (k == 2)
        floor += int(low.sum())
        u, v, h = u[take], v[take], y[take]
        assert low.sum() >= 10 and take.sum() >= 75
        print(ident, take.sum(), "roof", low.sum(), "ground")
        # Refit the section from the other five covers, using the
        # centre of this cover only for its vertical datum.
        rel = v / q["depth"]
        sections.append((rel, h - np.median(h[(rel > 0.23) & (rel < 0.65)])))
        model = data["report"][ident]
        for tag in ("walk", "packed"):
            before, after = [
                surface.rendered(model[name], q["axis"], u, v, h)[0] for name in (tag + "Before", tag)
            ]
            errors.setdefault(tag + "Before", []).append(before)
            errors.setdefault(tag, []).append(after)
            assert np.isfinite(after).sum() >= np.isfinite(before).sum()
            assert (after < 0.15).sum() > (before < 0.15).sum()
            assert np.median(after[np.isfinite(after)]) < 0.035
            print(tag, score(before), score(after))
        a, b = np.mgrid[-half + 0.34 : half - 0.34 : 0.075, 0.43:2.48:0.075]
        rgb = photo.pixels(native, np.stack([X + c * a - s * b, Z + s * a + c * b], axis=-1))
        observed = np.median(rgb, axis=(0, 1))
        tone = np.array([(q["tone"] >> i) & 255 for i in [16, 8, 0]])
        assert np.max(abs(tone - observed)) <= 1
    holdout = []
    for j, (v, h) in enumerate(sections):
        base, H = np.concatenate(sections[:j] + sections[j + 1 :], axis=1)
        edges = np.linspace(0, 1, 16)
        fit = np.array([np.median(H[(base >= a) & (base < b)]) for a, b in zip(edges, edges[1:])])
        held = np.interp(v, (edges[:-1] + edges[1:]) / 2, fit)
        holdout.extend(abs(h - held))
    print("floor", floor, "cross-section control", np.percentile(holdout, [50, 90]).round(3))
    assert np.median(holdout) < 0.05 and np.percentile(holdout, 90) < 0.14
    for name, series in errors.items():
        print(name, score(np.concatenate(series)))
    assert all(sum((e < 0.15).sum() for e in errors[k]) >= 810 for k in ["walk", "packed"])


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("laser", type=Path)
    parser.add_argument("native", type=Path)
    parser.add_argument("--download", type=int, default=0)
    check(parser.parse_args())
