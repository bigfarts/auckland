"""Review the released quantised proposal on reserved laser returns."""

from argparse import ArgumentParser
from collections import defaultdict
from importlib import import_module
from pathlib import Path
import json
import numpy as np

clouds = import_module("dormer-clouds")


def verify(record, points, profiles):
    _, ring, (_, _, _, drop, r) = record
    xy = points[:, :2] * 0.001
    sample = clouds.groups(xy) == 4
    xy, y = xy[sample], points[sample, 2] * 0.001
    prior = clouds.roof(ring, drop, r)[0](xy)
    updated = prior.copy()
    for x, z, angle, width, peak, pitch, grade, foot in profiles:
        t = angle * np.pi / 720
        c, s = np.cos(t), np.sin(t)
        u, v = ((xy - np.array([x, z]) * 0.01) @ [[c, -s], [s, c]]).T
        levels = 0.01 * (peak - pitch * np.abs(v))
        tip = (peak - foot) / grade
        inside = (u >= 0) & (u < tip) & (np.abs(v) <= width * 0.01)
        updated[inside] = np.maximum(updated[inside], levels[inside])
    changed = updated > prior + 0.001
    error = np.column_stack([np.abs(prior - y), np.abs(updated - y)])
    return error, error[changed]


def assess(args):
    sites = {row[-1][-1][0]: row for rows in clouds.survey(args.sites).values() for row in rows}
    results = defaultdict(list)
    for tile, key, fid, stamp, profiles, checks in map(json.loads, args.output.open()):
        with np.load(args.cache / (tile + ".npz")) as arrays:
            record = sites[fid]
            if record[-1][0:3] != (tile, key, stamp):
                raise ValueError("Stale parent " + str(fid))
            all_error, local = verify(record, arrays[str(fid)], profiles)
        split = "pilot" if fid in args.pilot else "others"
        results[split].append((all_error, local))
        results["all"].append((all_error, local))
        print(tile, fid, len(profiles), len(local), local.mean(axis=0).round(4))
    for key, sample in sorted(results.items()):
        for label, rows in zip(["entire plan", "raised area"], zip(*sample)):
            errors = np.vstack(rows)
            gain = [row[:, 0].mean() - row[:, 1].mean() for row in rows]
            print(
                key,
                label,
                len(rows),
                "sites,",
                len(errors),
                "returns, mean abs. errors",
                errors.mean(axis=0).round(5),
                "m, smallest site gain",
                round(min(gain), 5),
                "m",
            )


if __name__ == "__main__":
    parser = ArgumentParser(description=__doc__)
    for name in ["sites", "cache", "output"]:
        parser.add_argument(name, type=Path)
    parser.add_argument("--pilot", nargs="*", type=int, default=())
    assess(parser.parse_args())
