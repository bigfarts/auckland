"""Measure Auckland plan shifts with the 1 m laser grid and linked aerials.

See offset-survey.md. This is an offline analysis and never mutates the archive.
"""

import argparse
import base64
from collections import Counter, defaultdict
import ctypes as ct
from importlib import import_module
import json
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory

import cv2
import numpy as np
import rasterio
import shapely as sh

from infill_fit import objects
from offset_lean import compare, fit, raster_edges, walls

a = import_module("architecture-appearance")
b = import_module("alignment-returns")
cv2.setNumThreads(1)


def library(directory):
    path = Path(directory) / "offset.so"
    subprocess.run(
        [
            "c++",
            "-O3",
            "-std=c++17",
            "-shared",
            "-fPIC",
            str(Path(__file__).with_name("offset-edges.cpp")),
            "-o",
            str(path),
        ],
        check=True,
    )
    kernel = ct.CDLL(str(path.resolve())).scan_edges
    p, i = ct.c_void_p, ct.c_int
    kernel.argtypes = [p, p, i, i, i, i, i, p, p]
    kernel.restype = None
    return kernel


def grid(kernel, planfile, survey, rasters):
    """Recover the common movement agreed by straight eaves around a plan."""
    pages = {}
    counts = Counter()
    for line in planfile.open("rb"):
        k = line.split(b'"', 2)[1].decode()
        pages[tuple(1200 * int(v) for v in k.split("_"))] = line
    shortlist = {}
    # Use the order of the export in both passes so the resulting pages are reproducible.
    order = list(pages)
    with rasterio.Env(GDAL_CACHEMAX=32000000):
        for name in sorted(rasters):
            tile = survey / "dsm" / (name + ".tiff")
            with rasterio.open(tile) as a, rasterio.open(survey / "dem" / tile.name) as b:
                assert (
                    a.transform == b.transform
                    and a.shape == b.shape
                    and a.crs.to_epsg() == 2193
                    and a.res == (1, 1)
                )
                u, v = round(a.bounds.left - 1756000), round(5919600 - a.bounds.top)
                dsm, dem = a.read(1, out_dtype="float32"), b.read(1, out_dtype="float32")
            for x in range(0, dsm.shape[1], 1200):
                for z in range(0, dsm.shape[0], 1200):
                    line = pages.pop((u + x, v + z), None)
                    if line is None:
                        continue
                    key, plans = json.loads(line)
                    records = [
                        r
                        for r in plans
                        if 8 <= len(r[8]) <= 72
                        and not (r[7] or r[9])
                        and 15 <= r[4] <= 180
                        and r[5] < 260
                    ]
                    if not records:
                        continue
                    data = np.array(
                        [k for r in records for k in (*r[3:6], len(r[8]) // 2, *r[8])],
                        dtype=np.int32,
                    )
                    results = np.zeros((len(records), 16), "f")
                    kernel(
                        dsm.ctypes.data,
                        dem.ctypes.data,
                        dsm.shape[1],
                        dsm.shape[0],
                        x,
                        z,
                        len(records),
                        data.ctypes.data,
                        results.ctypes.data,
                    )
                    rows = []
                    counts["tested"] += len(records)
                    for n in np.flatnonzero(results[:, 7]):
                        record, values = records[n], results[n]
                        metrics = [*record[:2], *np.rint(values * 1000).astype(int).tolist()]
                        if eligible(metrics):
                            rows.append((metrics, record))
                    if rows:
                        shortlist[key] = rows
            del dsm, dem
    print(counts["tested"], "plans with survey grid coverage checked for shifts")
    return {key: shortlist[key] for u, v in order if (key := f"{u//1200}_{v//1200}") in shortlist}


def eligible(row):
    # RMS of signed distances, station support, condition of the normal
    # equations, matched probes and the two interleaved estimates.
    x, z, width, rms, good, cond, support, sides, probes, _, u, v, left, a, b, right = (
        np.array(row[2:]) * 0.001
    )
    dist = np.hypot(x, z)
    return (
        0.71 < dist <= 2.16
        and rms <= 0.31
        and abs(width) < 0.46
        and good >= 0.83
        and cond >= 0.09
        and support >= 0.46
        and sides >= 4
        and probes >= 15
        and np.hypot(u - a, v - b) <= 0.29
        and abs(left - right) <= 0.27
    )


def select(shortlist):
    jobs = defaultdict(dict)
    for k, t in shortlist.items():
        for r, p in t:
            plan = np.reshape(p[8], (-1, 2)) * 0.1 + np.array(k.split("_"), int) * 1200
            lo = np.floor(plan.min(0)).astype(int) - 8
            hi = np.ceil(plan.max(0)).astype(int) + 8
            name, x, z = a.tile(*plan.mean(0))
            tile = name.replace("_1000", "")
            if np.all(lo >= [x, z]) and np.all(hi <= [x + 480, z + 720]) and np.max(hi - lo) < 155:
                jobs[tile][r[0]] = (lo, hi, plan, r, p)
    return jobs


def scan(jobs, files, root, laz):
    """Compare with dense classified points on an explicitly delimited set of tiles."""
    for key in files:
        if key not in jobs:
            raise ValueError(f"No cases on control tile {key}")
        job = jobs[key]
        bounds = {fid: v[:2] for fid, v in job.items()}
        probes = b.local_points(laz / (key + ".laz"), bounds)
        assert set(job) == set(probes), key
        for fid, q in probes.items():
            lo, hi, plan, r, p = job[fid]
            name, x, z = a.tile(*plan.mean(0), 10)
            with rasterio.open((root / "dem") / (name + ".tiff")) as dem:
                u, v = lo - [x, z]
                w, h = hi - lo
                surface = dem.read(1, window=((v, v + h), (u, u + w)))
            coords = np.floor(q[:, :2] - lo).astype(int)
            y = q[:, 2] - surface[coords[:, 1], coords[:, 0]]
            info = b.vote(q, y, plan, lo, hi)
            shift = np.array(r[2:4]) * 0.001
            e = np.linalg.norm(np.array(info["fit"]) * 0.1 - shift)
            result = [key, fid, round(e, 3), r[2:5], info]
            yield result


def optical(shortlist, root, cloud=None):
    raw = cloud is not None
    measures = {}
    jobs = defaultdict(dict)
    counts = Counter()
    for key, items in sorted(shortlist.items()):
        for r, p in items:
            if raw and p[0] not in cloud:
                continue
            if p[2] not in (1, 2) or p[6] == 2:
                continue
            xy = np.reshape(p[8], (-1, 2)) * 0.1 + np.array(key.split("_"), int) * 1200
            t = a.tile(*xy.mean(0), 10)
            jobs[t].setdefault(key, []).append((r, p, xy))
    with rasterio.Env(GDAL_CACHEMAX=32000000):
        for j, ((key, x, z), pages) in enumerate(jobs.items()):
            with rasterio.open(root / "dsm" / (key + ".tiff")) as ds, rasterio.open(
                root / "dem" / (key + ".tiff")
            ) as dg:
                h = ds.read(1, out_dtype="float32") - dg.read(1, out_dtype="float32")
            for page, cases in pages.items():
                path = Path("Auckland-data/detail") / (page + ".js")
                if not path.is_file():
                    continue
                packet = base64.b64decode(path.read_bytes().split(b'"')[3])
                photo = cv2.imdecode(np.frombuffer(packet, "u1"), 1)
                assert photo.shape[:2] == (2002, 2002)
                poi = np.array(page.split("_"), int) * 1200
                for r, p, plan in cases:
                    counts["cases"] += 1
                    delta = np.rint(np.array(r[2:4]) * 0.01) * 0.1
                    dil = max(-0.24, min(r[4] * 0.001, 0.43))
                    if raw:
                        delta, dil = cloud[r[0]]
                    if np.linalg.norm(delta) < 0.35:
                        continue
                    # Crop both rasters to an integral 90 m square.
                    middle = np.rint((plan.mean(0) + delta) / 3).astype(int) * 3
                    corner = middle - 45
                    ii, jj = corner - [x, z]
                    u, v = np.round((corner - poi) / 0.6).astype(int) + 1
                    if ii < 0 or jj < 0 or ii + 90 > h.shape[1] or jj + 90 > h.shape[0]:
                        continue
                    local = h[jj : jj + 90, ii : ii + 90]
                    ed = walls(plan, local, corner, delta)
                    if ed is None:
                        continue
                    pic = np.zeros((150, 150, 3), "u1")
                    w = max(0, u + 150 - 2002)
                    t = max(0, v + 150 - 2002)
                    pic[max(0, -v) : 150 - t, max(0, -u) : 150 - w] = photo[
                        max(0, v) : v + 150 - t, max(0, u) : u + 150 - w
                    ]
                    if np.any(np.abs(plan - middle) > 30):
                        continue
                    counts["usable"] += 1
                    mask = sh.union(sh.Polygon(plan), sh.Polygon(plan + delta)).buffer(4.8)
                    c = fit(
                        raster_edges(local),
                        pic,
                        0.6,
                        corner,
                        mask,
                        middle,
                        R=41,
                        sigma=0.41,
                        minimum=68,
                    )
                    if c is None:
                        continue
                    counts["fit"] += 1
                    check = compare(ed, pic, corner, [c["dx"], c["dz"]], delta, dil)
                    if check is None:
                        continue
                    measures[r[0]] = (c, check)

    print("Aerial checks", counts)
    return measures


def check(c, q):
    return [
        c["n"] >= 168
        and c["z"] >= 1.90
        and c["gap"] >= 0.02
        and c["split"] < 0.15
        and c["near"] < 0.15,
        q["gain"] >= 4 and q["weakest"] > 0 and q["min_edge"] > 18 and q["better"] >= 2,
        0.59 <= q["peak"] <= 1.32,
        q["margin"] >= 4,
    ]


def stable(info):
    return info["max_spread"] <= 3 and info["gap"] >= 15 and info["worst_net"] >= 8


def save(folder, name, rows):
    (folder / (name + ".json")).write_text(
        json.dumps(rows, separators=(",", ":"), default=float) + "\n"
    )


def choose(shortlist, root, work, raw, optic, rawoptic):
    targets = {p[0]: (key, m, p) for key, t in shortlist.items() for m, p in t}
    control = {}
    manifest = defaultdict(list)
    source = defaultdict(dict)
    counts = Counter()
    checks = {}
    for fid, (key, r, p) in targets.items():
        if p[2] not in (1, 2) or p[6] == 2 or p[9] or fid <= -1e11:
            continue
        obs = optic.get(fid)
        via = False
        if not obs:
            continue
        counts["available"] += 1
        tests = check(*obs)
        if not all(tests[:4]):
            continue
        counts["grid_photo"] += 1
        delta = np.rint(np.array(r[2:4]) * 0.01).astype(int)
        if fid in raw:
            if not stable(raw[fid][4]) or fid not in rawoptic:
                continue
            if raw[fid][2] > 0.41:
                continue
            if not all(check(*rawoptic[fid])[:2]):
                continue
            delta = np.array(raw[fid][4]["fit"], int)
            via = True
        counts["raw_ok"] += 1
        if not 6 <= np.linalg.norm(delta) <= 21.65:
            continue
        origin = np.array(key.split("_"), int) * 1200
        plan = np.reshape(p[8], (-1, 2)) * 0.1 + origin
        if np.min(np.minimum(plan - origin, origin + 1200 - plan)) < 4:
            continue
        source[a.tile(*plan.mean(0), 10)][fid] = (key, p, plan, delta, r, via)

    for (name, x, z), rows in source.items():
        with rasterio.open(root / "dsm" / (name + ".tiff")) as ds, rasterio.open(
            root / "dem" / (name + ".tiff")
        ) as dg:
            for fid, (key, p, plan, delta, r, via) in rows.items():
                lo = np.floor(plan.min(0)).astype(int) - 5
                hi = np.ceil(plan.max(0)).astype(int) + 5
                u, v = lo - [x, z]
                w, h = hi - lo
                if u < 0 or v < 0 or u + w > ds.width or v + h > ds.height:
                    continue
                win = ((v, v + h), (u, u + w))
                heights = (ds.read(1, window=win) - dg.read(1, window=win)).ravel()
                if len(heights) != w * h or np.max(abs(heights)) > 100:
                    continue
                xy = np.stack(np.mgrid[0:h, 0:w][::-1], axis=-1).reshape(-1, 2) + lo + 0.5
                base = sh.Polygon(plan)
                moved = sh.Polygon(plan + delta * 0.1)
                if not base.is_valid or base.area < 36 or base.area > 550:
                    continue
                # Avoid lost coverage, require newly covered pixels to overlap standing returns
                # Compare observed eave pixels with the joint overhang estimate
                dil = raw[fid][4]["overhang"] if via else np.clip(r[4] * 0.001, -0.22, 0.43)
                roof = base.buffer(dil, join_style="mitre")
                proposed = moved.buffer(dil, join_style="mitre")
                inside = sh.contains_xy(roof, *xy.T)
                after = sh.contains_xy(proposed, *xy.T)
                plain = sh.contains_xy(base, *xy.T)
                corrected = sh.contains_xy(moved, *xy.T)
                gained = after & ~inside
                lost = inside & ~after
                yes = heights >= 1.83
                if not gained.any() or not lost.any():
                    continue
                prop = yes[after].mean()
                frac1, frac2 = yes[gained].mean(), yes[lost].mean()
                high = np.median(heights[after])

                counts["checked"] += 1
                if (
                    prop < 0.89
                    or frac1 < 0.74
                    or frac2 > 0.32
                    or high < 2.2
                    or high > 11
                    or np.sum(gained) < 5
                    or np.sum(lost) < 5
                ):
                    continue
                if yes[corrected].mean() + 1e-4 < yes[plain].mean():
                    continue
                counts["height"] += 1
                control[fid] = dict(
                    key=key,
                    offset=delta.tolist(),
                    corr=via,
                    covered=round(prop, 3),
                    gain=int(yes[gained].sum()),
                    enter=int(gained.sum()),
                    loss=int(yes[lost].sum()),
                    exit=int(lost.sum()),
                    old=int(yes[inside].sum()),
                    new=int(yes[after].sum()),
                    prior=int(inside.sum()),
                    post=int(after.sum()),
                )
                checks[key] = None
    for key in checks:
        old = objects(tuple(map(int, key.split("_"))))["b"]
        for row in old:
            fid = row[0]
            if fid not in control or control[fid]["key"] != key:
                continue
            if len(row) > 11 and row[11] or b.fingerprint(row) != targets[fid][1][1]:
                counts["stamp"] += 1
                continue
            if any(row[k] for k in [10, 13, 14] if k < len(row)):
                counts["other"] += 1
                continue
            delta = control[fid]["offset"]
            manifest[key].append([fid, row[1], [v + delta[k % 2] for k, v in enumerate(row[1])]])
            counts["ok"] += 1
    print("Screened", counts, "pages", len(manifest))
    save(work, "proposals", manifest)
    save(work, "stats", control)
    return control


def analyse(plans, root, laz, work, reuse):
    work.mkdir(exist_ok=True, parents=True)
    inputs = json.loads(Path(__file__).with_name("offset-controls.json").read_text())
    assert not set(inputs["fit"]).intersection(inputs["check"])

    def stage(key, fn):
        file = work / (key + ".json")
        if reuse and file.exists():
            return json.loads(file.read_text())
        results = fn()
        save(work, key, results)
        return results

    with TemporaryDirectory() as tmp:
        shortlist = stage(
            "short-offset", lambda: grid(library(tmp), plans, root, inputs["rasters"])
        )
    print("Candidates", sum(map(len, shortlist.values())))
    jobs = select(shortlist)
    raw = {r[1]: r for r in stage("fit", lambda: list(scan(jobs, inputs["fit"], root, laz)))}
    cloud = {fid: (np.array(r[4]["fit"]) * 0.1, r[4]["overhang"]) for fid, r in raw.items()}
    print("Dense checks", len(raw))

    def compare_photos(name, *args):
        return {int(k): v for k, v in stage(name, lambda: optical(shortlist, root, *args)).items()}

    first = compare_photos("optical")
    second = compare_photos("optical-points", cloud)
    control = choose(shortlist, root, work, raw, first, second)
    # Revisit the eight weaker one-metre edge tests only after the proposals
    # have been frozen. These additional point clouds cannot define a move.
    extra = {key: {fid: jobs[key][fid]} for key, fid in inputs["check"].items()}
    for key, fid, _, _, info in stage("checks", lambda: list(scan(extra, extra, root, laz))):
        expected = np.array(info["fit"])
        proposed = np.array(control[fid]["offset"])
        d = np.linalg.norm(expected - proposed) * 0.1
        print(key, fid, "validation error to laser fit (m)", round(d, 3))
        assert d <= 0.301 and d < np.linalg.norm(expected) * 0.1 and info["worst_net"] > 0


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    for key in ["plans", "root", "laz", "work"]:
        parser.add_argument(key, type=Path)
    parser.add_argument(
        "--reuse", action="store_true", help="Reuse stages in an unchanged working directory"
    )
    analyse(**vars(parser.parse_args()))
