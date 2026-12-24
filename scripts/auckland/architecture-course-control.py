"""Compare 15 cm estimates with the native image over a preselected sample."""

from collections import Counter
from importlib import import_module
from pathlib import Path
import argparse
import json

import numpy as np
import shapely as sh

courses = import_module("architecture-courses")
native = courses.native
survey = courses.survey
overview = import_module("architecture-overview")


def patches(p):
    x, z, u, v = p.bounds
    for i in range(int(x // 480), int(u // 480) + 1):
        for j in range(int((z + 26400) // 720), int((v + 26400) // 720) + 1):
            key, left, top = survey.tile(i * 480 + 1, j * 720 - 26399)
            for col in range(max(0, int((x - left) // 38.4)), min(12, int((u - left) // 38.4)) + 1):
                for row in range(max(0, int((z - top) // 38.4)), min(18, int((v - top) // 38.4)) + 1):
                    a, b = survey.corner(key, col, row)
                    patch = sh.box(a + 2.4, b + 2.4, min(a + 36, left + 477.6), min(b + 36, top + 717.6))
                    if sh.intersects(p, patch):
                        yield key, col, row


def choose(report, source, density=False):
    known = set(courses.blocks()).union(native.blocks(), map(tuple, survey.NATIVE_BLOCKS))
    headers = set(json.loads(courses.MANIFEST.read_bytes())) | set(
        json.loads(overview.MANIFEST.read_bytes())
    )
    if density:
        # Keep the two random samples disjoint, including adjacent homes
        # that could share a validation image. Do not use the old labels.
        prior, _ = choose(report, source)
        for _, chips in prior.values():
            known.update(chips)
        headers.update(json.loads(Path(__file__).with_name("architecture-density.json").read_bytes()))
    sample = sorted(
        (q for q in report if len(q[9]) > 7 and (q[9][-1] == "density") == density),
        key=lambda q: (q[0], q[1]),
    )
    data = {}
    ranges = set()
    total = 0
    for i in np.random.default_rng(20241204 if density else 20241203).permutation(len(sample)):
        key, fid = sample[i][:2]
        r = survey.rows(Path("Auckland-data/sheets"), key)[fid]
        p = survey.shape(key, r)
        chips = list(patches(p))
        if not chips or known.intersection(chips) or any(k[0] not in headers for k in chips):
            continue
        parts = set()
        for name, col, row in chips:
            off, n = source.layout(name)[13 * row + col]
            if (name, off, n) not in ranges:
                parts.add((name, off, n))
        total += sum(t[2] for t in parts)
        if total > (59_500_000 if density else 47_500_000):
            break
        ranges.update(parts)
        data[str(fid)] = [key, chips]
    print(
        len(sample),
        "accepted estimates,",
        len(data),
        "control roofs,",
        len(ranges),
        "blocks,",
        sum(t[2] for t in ranges),
        "bytes",
    )
    return data, sorted(ranges)


def compare(root, source, report, data):
    lookup = {str(q[1]): q for q in report}
    labels, relaxed, differences = Counter(), Counter(), []
    for fid, (key, chips) in data.items():
        ref = lookup[fid]
        assert key == ref[0] and len(ref[9]) > 7 and ref[2] == "tile"
        r = survey.rows(Path("Auckland-data/sheets"), key)[int(fid)]
        p = survey.shape(key, r)
        core = p.buffer(-0.97)
        assert set(map(tuple, chips)) == set(patches(p))
        rows = []
        for k in chips:
            h = courses.field(root, *survey.corner(*k))
            for q in survey.texture(root, source, tuple(k), step=13, min_inband=0.35, field=h):
                if sh.contains_xy(core, q[0], q[1]):
                    rows.append(q)
        a = np.asarray(rows)
        if len(a) >= 8:
            soft = survey.qualifying(a)
            relaxed[tuple(soft.keys())] += 1
            vote = native.select(r, p, a)
            if vote:
                cover, mm = vote[:2]
                labels[cover] += 1
                if cover == "tile":
                    differences.append(abs(mm - ref[3]))
                print(key, fid, "overview", ref[3], "native", cover, mm)
                continue
        labels["unresolved"] += 1
        print(key, fid, "overview", ref[3], "unresolved", list(soft) if len(a) >= 8 else [])
    print("Native gate", labels)
    print("Spectrum only", relaxed)
    if differences:
        print("Absolute mm discrepancy, median/p90/max", np.percentile(differences, [50, 90, 100]))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("survey", type=Path)
    parser.add_argument("report", type=Path)
    parser.add_argument("sources", nargs="+", type=Path)
    parser.add_argument("--ranges", type=Path)
    parser.add_argument("--density", action="store_true")
    args = parser.parse_args()
    source = courses.Source(args.sources)
    report = json.loads(args.report.read_bytes())
    data, parts = choose(report, source, args.density)
    if args.ranges:
        args.ranges.write_text(json.dumps(parts) + "\n")
    else:
        compare(args.survey, source, report, data)
