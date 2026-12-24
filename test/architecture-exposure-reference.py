"""Compare frozen estimates to native crops not used by the fitting script."""

from importlib import import_module
from collections import Counter, defaultdict
from functools import lru_cache
from pathlib import Path
import argparse
import json
import sys

import cv2
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts" / "auckland"))
study = import_module("architecture-exposure")
overview = study.overview
native = study.native
courses = study.courses
survey = study.survey


def controls(survey_root, source, manifest):
    samples = courses.extract(survey_root, source, manifest)
    result = {}
    for key, r, p, a in native.candidates(study.SHEETS, samples):
        label = native.select(r, p, a)
        result[r[0]] = (label[:2] if label else None, list(survey.qualifying(a)))
    return result


def luminance(r):
    return round(float(np.dot(survey.split(r[5]), [0.299, 0.587, 0.114])))


def exposure(v):
    return "low" if v < 90 else "mid" if v < 150 else "high"


def summary(rows, truth, ids=None):
    stats = Counter()
    angles = Counter()
    errors = []
    for values in rows.values():
        for r, cover, mm, axis, _, audit, _ in values:
            if len(audit) != 10 or r[0] not in truth or (ids is not None and r[0] not in ids):
                continue
            label, weak = truth[r[0]]
            angles[tuple(weak)] += 1
            if not label:
                stats["unresolved"] += 1
            elif label[0] == cover:
                errors.append(abs(mm - label[1]))
                stats[exposure(luminance(r))] += 1
            else:
                stats["disagrees"] += 1
                print("Disagreement", r[0], label, cover, mm)
    print("References", len(truth), "strict", stats, "spectral only", angles)
    if errors:
        print("Spacing discrepancy in mm, median/p90/max", np.percentile(errors, [50, 90, 100]))


class Reduced:
    def __init__(self, source, batch):
        self.source = source
        self.chips = defaultdict(list)
        for name, items in batch.items():
            for i in items:
                col, row = i % 13, i // 13
                self.chips[name, 7 * (row // 2) + col // 2].append((col, row))

    @lru_cache(maxsize=6)
    def image(self, name, k):
        rgb = np.zeros((512, 512, 3), dtype=np.uint8)
        for x, z in self.chips[name, k]:
            u, v = 256 * (x % 2), 256 * (z % 2)
            chip = self.source.chip(name, x, z)
            rgb[v : v + 256, u : u + 256] = cv2.resize(chip, (256, 256), interpolation=cv2.INTER_AREA)
        return rgb

    @lru_cache(maxsize=32)
    def sample(self, root, name, k):
        field = courses.field(root, *overview.centre(name, k), span=90)
        loc = overview.probes(field, name, k)
        if not loc:
            return
        u, v, a = loc
        keep = np.zeros(len(u), bool)
        for x, z in self.chips[name, k]:
            du, dv = u - 256 * (x % 2), v - 256 * (z % 2)
            keep |= (du >= 19) & (dv >= 19) & (du <= 237) & (dv <= 237)
        if keep.any():
            return study.analyse(self.image(name, k), u[keep], v[keep], a[keep])

    def proposals(self, root):
        manifest = defaultdict(list)
        for key, k in self.chips:
            manifest[key].append(k)
        for key, blocks in overview.pages(manifest, study.SHEETS):
            chunks = [q for name, k in blocks if (q := self.sample(root, name, k)) is not None]
            if chunks:
                for r, p, a in study.groups(study.SHEETS, key, np.vstack(chunks)):
                    yield key, r, p, a


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("survey", type=Path)
    parser.add_argument("predictions", type=Path)
    parser.add_argument("report", type=Path)
    parser.add_argument("sources", type=Path, nargs="+")
    args = parser.parse_args()
    rows = json.loads(args.predictions.read_bytes())
    report = json.loads(args.report.read_bytes())
    packed = {q[1] for q in report}
    data = study.inputs()
    source = courses.Source(args.sources)

    for fine in (True, False):
        cases = defaultdict(list)
        for group in rows.values():
            for r, cover, mm, _, _, audit, _ in group:
                if (len(audit) == 7) != fine or r[0] not in packed:
                    continue
                cases[cover, exposure(luminance(r))].append(audit[5])
        for k, group in sorted(cases.items()):
            valid = [q for q in group if q]
            print("Native" if fine else "Overview", k, len(group), "separate ends", len(valid))
            print(Counter(tuple(item[:2]) for item in valid))
            if valid:
                print(
                    "Median, p90, maximum relative spacing error",
                    np.percentile([q[3] for q in valid], [50, 90, 100]),
                )

    paired = controls(args.survey, source, data["paired"])
    print("Real overview vs withheld 7.5 cm, all proposals")
    summary(rows, paired)
    print("Real overview vs withheld 7.5 cm, new registrations")
    summary(rows, paired, packed)

    holdout = data["reserve"]
    other = controls(args.survey, source, holdout)
    small = Reduced(source, holdout)
    probes = study.collect({}, small.proposals(args.survey), small)
    print("Separate 2x2 reduction vs withheld 7.5 cm")
    summary(probes, other)


if __name__ == "__main__":
    main()
