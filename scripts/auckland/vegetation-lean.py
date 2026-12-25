"""Pair isolated ALTO crowns with unchanged LINZ survey peaks.

Write 33 by 33 metre height windows for vegetation-lean-fit.mjs.
See vegetation-lean.md for the complete replay and attribution.
"""

import argparse, csv, gzip, math, struct, time
from array import array
from collections import defaultdict
from operator import itemgetter
from pathlib import Path

import numpy as np
from scipy.spatial import cKDTree

from loading_surfaces import grid, heights
from pack import decode


def candidates(path):
    cloud = array("f")
    picks = array("i")
    # Keep the possible rival peaks even if heavily masked or unclassified.
    with gzip.open(path, "rt") as inp:
        rows = csv.reader(inp)
        h = next(rows)
        fields = (
            "crown_status x_2193 y_2193 height_max_m crown_area_m2 evidence_tier "
            "height_check elongation p_deciduous_broadleaf p_evergreen_broadleaf "
            "ndvi_mean gap_filled_fraction n_veg_returns n_building_returns"
        )
        pos = [h.index(n) for n in fields.split()]
        cols = itemgetter(*pos)
        for line in rows:
            (
                state,
                x,
                z,
                height,
                area,
                tier,
                check,
                ratio,
                decid,
                ever,
                ndvi,
                gaps,
                veg,
                building,
            ) = cols(line)
            if state != "active" or height == "NA":
                continue
            b = float(height)
            if b < 4:
                continue
            k = len(cloud) // 4
            mass = float(area)
            cloud.extend((float(x) - 1756000, 5919600 - float(z), b, mass))
            if (
                11.5 <= b <= 25.5
                and 60 <= mass <= 425
                and tier == "very_likely"
                and check == "NA"
                and ratio != "NA"
                and float(ratio) < 1.86
                and ndvi != "NA"
                and float(ndvi) > 0.34
                and gaps != "NA"
                and float(gaps) < 0.45
                and int(veg) > 3 * mass
                and int(building) < int(veg) * 0.095
                and decid != "NA"
                and float(decid) + float(ever) > 0.91
            ):
                picks.append(k)
    rows = np.frombuffer(cloud, np.float32).reshape(-1, 4)
    sel = np.frombuffer(picks, np.int32)
    index = cKDTree(rows[:, :2])
    out = []
    # Keep large specimens with a clear separation from neighbouring trees.
    for k in sel:
        x, z, h, area = rows[k].tolist()
        radius = math.sqrt(area / math.pi)
        ids = index.query_ball_point((x, z), radius * 1.68 + 3)
        ok = True
        for m in ids:
            if k == m:
                continue
            u, v, height, a = rows[m].tolist()
            if height < 0.39 * h:
                continue
            if (
                math.hypot(x - u, z - v)
                < 1.19 * radius + min(0.57 * radius, 0.91 * math.sqrt(a / math.pi)) + 0.74
            ):
                ok = False
                break
        if ok:
            out.append(k)
    print(len(rows), "peaks,", len(sel), "broad crowns,", len(out), "isolated")
    return rows[out]


def shortlist(rows, survey):
    groups = defaultdict(list)
    for x, z, h, area in rows.tolist():
        i, j = int(x // 1200), int(z // 1200)
        u, v = x - 1200 * i, z - 1200 * j
        tag = f"{i}_{j}"
        if 19 <= u < 1181 and 19 <= v < 1181:
            groups[tag].append([u, v, h, area])
    out = []
    for key in sorted(groups, key=grid):
        sheet = Path("Auckland-data/sheets", key + ".js")
        if not sheet.exists():
            continue
        name = grid(key)[0] + ".tiff"
        if not all((survey / d / name).exists() for d in ["dem", "dsm"]):
            continue
        raw = decode(sheet, False)[3].astype("i4")
        if not len(raw):
            continue
        x = raw[:, 0] + raw[:, 1] * 256 + 0.5
        z = raw[:, 2] + raw[:, 3] * 256 + 0.5
        h = raw[:, 4] * 0.2
        rx, rz = raw[:, 5] / 12, raw[:, 6] / 12
        peaks = np.array(groups[key])
        # Anonymous broad forms outside groves. The worker then checks
        # whether the root or habit has since changed.
        keep = (
            (raw[:, 8] & 135 == 0)
            & (h >= 11.4)
            & (h <= 25.4)
            & (np.minimum(rx, rz) >= 3.65)
            & (np.maximum(rx, rz) <= 11.5)
        )
        survey_index = cKDTree(np.c_[x, z])
        dist, ix = survey_index.query(peaks[:, :2])
        ok = keep[ix] & (dist < 1.57) & (np.abs(h[ix] - peaks[:, 2]) <= 1.04)
        ratio = np.pi * rx[ix] * rz[ix] / peaks[:, 3]
        ok &= (ratio > 0.64) & (ratio < 1.52)
        for m in np.where(ok)[0]:
            k = ix[m]
            r = max(rx[k], rz[k])
            rivals = survey_index.query_ball_point((x[k], z[k]), r * 1.34 + 1.54)
            if any(h[l] > 0.41 * h[k] for l in rivals if l != k):
                continue
            out.append([key, int(x[k]), int(z[k]), round(peaks[m, 2], 2), peaks[m, 3]])
    return out


def windows(rows, root, path):
    t = time.monotonic()
    n = 0
    prev = None
    with open(path, "wb") as f:
        for key, x, z, actual, area in rows:
            if prev != key:
                _, delta = heights(key, root)
                prev = key
            i, j = map(int, key.split("_"))
            p = x + i * 1200 + 0.5
            q = z + j * 1200 + 0.5
            block = delta[z - 16 : z + 17, x - 16 : x + 17]
            if np.any(~np.isfinite(block)) or block.max() > 75 or block.min() < -12:
                continue
            f.write(struct.pack("<4f", p, q, actual, area))
            f.write(block.astype("<f").tobytes())
            n += 1
    print(n, "height windows,", round(time.monotonic() - t), "s")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("crowns", type=Path, help="ALTO 6.5 crowns CSV gzip")
    parser.add_argument("survey", type=Path, help="2024 metre grids under dem and dsm")
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    rows = shortlist(candidates(args.crowns), args.survey)
    windows(rows, args.survey, args.output)
