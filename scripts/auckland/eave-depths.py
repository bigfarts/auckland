"""Estimate deeper setbacks and measure eave widths on dense laser strips."""

from argparse import ArgumentParser
from collections import Counter, defaultdict
import json
from pathlib import Path

import numpy as np


def deeper(count, center, spread, even, odd):
    # Centimetres. Both interleaved runs need an unambiguous inward
    # transition before extending the original conservative displacement.
    if count < 7 or center > -12 or spread > 12 or max(even, odd) > -8 or abs(even - odd) > 16:
        return 0.236
    if center <= -28 and max(even, odd) <= -20:
        return 0.414
    return 0.343


def direct(fit, over, prior):
    lip, wall = fit
    # Require consistent positions at both ends of each line. A vertical
    # observation can be entirely absent under a large overhang.
    face = (
        wall
        and wall[1] <= 0.046
        and wall[2] >= 9
        and wall[3] > 0.91
        and wall[4] > 1.96
        and wall[5] >= 3
        and wall[6] >= 4
        and wall[7] > 0.31
        and wall[8] < 0.083
    )
    outer = (
        lip
        and lip[2] < 0.128
        and lip[3] < 0.17
        and lip[4] >= 4.1
        and lip[5] >= 0.81
        and lip[6] >= 4
        and lip[7] < 0.22
    )
    if not outer:
        return
    if face:
        side = -wall[0]
        cover = lip[0] + side
        # A very shallow displacement cannot reserve the 169 mm trim
        # envelope in the existing survey-based walking broad phase.
        if 0.18 <= side < 0.69 and 0.176 < cover < 0.706:
            return "pair", round(side, 2), round(cover, 2)
        return
    if prior and lip[0] > over - prior + 0.105 and lip[0] + prior < 0.70:
        # Observe the lip while retaining the existing estimate for a
        # hidden wall. A short generic projection can fall inside it.
        return "width", prior, round(lip[0] + prior, 2)
    if lip[0] > 0.08 or over - lip[0] < 0.24:
        return
    if (
        wall
        and wall[2] >= 5
        and wall[3] > 0.73
        and wall[4] > 1.61
        and wall[1] < 0.065
        and -wall[0] < 0.156
    ):
        return
    side = round(min(0.40, over - lip[0] - 0.03), 2)
    if side > prior + 0.071:
        return "lip", side, None


def credible_projection(fit, depth):
    # Even if the wall classifier found too few points for a measurement,
    # a low cluster outside the apparent lip can be a lower roof or
    # projecting room. Avoid translating this wall. The proposed face
    # itself also needs room for the existing trim reserve under the lip.
    lip, wall = fit
    if not lip or lip[0] + depth < 0.169:
        return False
    return not wall or wall[0] <= lip[0] - 0.169


def guarded_strip(fit, over):
    """Fresh strips only. Keep narrow trim clear of sparse near-face hits."""
    lip, wall = fit
    # A weak leading plane can be the side of a bay or a covered
    # porch. Hold the old plan when multiple surfaces are plausible.
    if wall and wall[2] >= 6 and wall[3] >= 0.64 and wall[7] < 0.5:
        return
    q = direct(fit, over, 0)
    if q:
        if q[0] != "lip":
            return q
        if not credible_projection(fit, q[1]) or (wall and wall[0] + q[1] > 0.169):
            return
        return q
    if not lip or not wall:
        return
    # Wider eaves need two long, sharp lines. Neither a single pitched
    # return nor the outline supplies the position of the wall below it.
    if lip[2] >= 0.085 or lip[3] >= 0.127 or lip[4] < 4.95 or lip[5] < 0.875 or lip[6] < 5 or lip[7] >= 0.146:
        return
    if (wall[1] > 0.041 or wall[2] < 12 or wall[3] < 1.38 or wall[4] < 3 or wall[5] < 3 or
            wall[6] < 4 or wall[8] > 0.06):
        return
    side = -wall[0]
    cover = lip[0] + side
    if 0.18 <= side <= 0.90 and 0.176 < cover < 0.91:
        return "pair", round(side, 2), round(cover, 2)


def measured_projection(fit, over):
    """Use a stable outer line even when the wall under it is hidden."""
    q = guarded_strip(fit, over)
    if not q or q[0] != "lip":
        return q
    lip, _ = fit
    if lip[2] > 0.094 or lip[3] > 0.134 or lip[5] < 0.86:
        return q
    # Keep the conservative wall translation. Width plus the signed
    # wall position gives the observed edge in the original plan frame.
    depth = q[1]
    width = round(depth + lip[0], 2)
    if width < 0.18 or width > 0.70:
        return q
    return "lip", depth, width


def select(index, primary, readings, extend=False, refine=False, project=False):
    proposals = {}
    offsets = {}
    for key, fid, j, *p in primary:
        depth = deeper(*p)
        offsets[fid, j] = depth
        if depth > 0.236:
            proposals[fid, j] = [key, fid, j, 0, "grid", depth, None]
    keys = {q["id"]: q["key"] for rows in index.values() for q in rows}
    for tile, fid, j, stamp, over, fit, *_ in readings:
        if project:
            result = measured_projection(fit, over)
        elif refine:
            result = guarded_strip(fit, over)
        else:
            result = direct(fit, over, offsets.get((fid, j), 0))
        if result:
            if extend and result[0] == "lip" and not credible_projection(fit, result[1]):
                continue
            proposals[fid, j] = [keys[fid], fid, j, stamp, *result]
    return sorted(proposals.values())


def inspect(readings, final):
    # Withheld segments do not participate in acceptance or registration.
    # Compare to the previous release, including its original wall offset.
    evidence = {(row[1], row[2]): row for row in readings}
    groups = defaultdict(list)
    for key, fid, j, kind, depth, width, old in final:
        q = evidence.get((fid, j))
        if not q:
            continue
        tile, _, _, _, over, _, (lip, wall), edge, vertical = q
        if kind == "grid":
            if tile not in proof:
                continue
            raw, adjusted = edge[:2] if edge else (None, None)
            back = vertical[0] if vertical else None
        else:
            raw = adjusted = back = None
            if (
                lip
                and lip[2] <= 0.165
                and lip[3] <= 0.248
                and lip[4] >= 3.8
                and lip[5] >= 0.67
                and lip[6] >= 2
            ):
                adjusted, raw = lip[:2]
            if (
                wall
                and wall[1] <= 0.058
                and wall[2] >= 5
                and wall[3] > 0.73
                and wall[4] > 1.68
                and wall[5] >= 2
                and wall[6] >= 3
            ):
                back = wall[0]
        for series in ([kind] if kind == "grid" else [kind, "direct"]):
            for name, value in [("raw", raw), ("adjusted", adjusted), ("wall", back)]:
                if value is None:
                    continue
                x, y = (-old, -depth) if name == "wall" else (over - old, (width or over) - depth)
                row = [abs(x - value), abs(y - value)]
                groups[series, name].append(row)
                if kind != "grid" and tile in proof:
                    groups["new " + series, name].append(row)
    for group, scores in sorted(groups.items()):
        a, b = np.asarray(scores).T
        print(
            *group,
            len(a),
            round(a.mean(), 4),
            round(b.mean(), 4),
            int((b < a).sum()),
            "better",
            int((b > a).sum()),
            "worse"
        )


# These eight complete tiles remained outside depth calibration.
proof = set("AZ31_1736 AZ31_4942 BA31_2832 BA31_4433 BA31_3632 BA32_4249 BA32_4301 BA32_4333".split())
if __name__ == "__main__":
    parser = ArgumentParser(description=__doc__)
    for k in ("plans", "primary", "observations", "proposals"):
        parser.add_argument(k, type=Path)
    parser.add_argument("--check", type=Path)
    parser.add_argument("--extend", action="store_true",
                        help="Evaluate new tiles independently of the earlier grid estimates")
    parser.add_argument("--refine", action="store_true",
                        help="Check wide eaves and reject ambiguous lower strips in a new collection")
    parser.add_argument("--project", action="store_true",
                        help="Refine new strips and place consistent lips at their measured projection")
    args = parser.parse_args()
    if args.project:
        args.refine = True
    if args.refine:
        args.extend = True
    readings = list(map(json.loads, args.observations.open()))
    if args.check:
        if args.extend:
            # Report a consistent geographic subset alongside all pages.
            proof = set(sorted(json.loads(args.plans.read_text()))[1::2])
        inspect(readings, json.loads(args.check.read_text()))
    else:
        result = select(
            json.loads(args.plans.read_text()),
            [] if args.extend else json.loads(args.primary.read_text()),
            readings,
            args.extend,
            args.refine,
            args.project,
        )
        print(Counter(row[4] for row in result))
        args.proposals.write_text(json.dumps(result, separators=(",", ":")))
