"""Measure collector-road paint in the Auckland 2024–25 urban survey.

See centre-traces.md for coverage, validation and limitations.
"""

import base64
from argparse import ArgumentParser
from collections import Counter
import json
import struct
from pathlib import Path
from importlib.util import spec_from_file_location, module_from_spec

import cv2
import numpy as np
from scipy.ndimage import gaussian_filter1d
from centre_trace_fit import hatches, measured
from paint_packets import white_shoulders

# Share the same checked TIFF block reader, road eligibility, sampling
# grid and sheet-collar reconciliation as the unmarked centre survey.
spec = spec_from_file_location("centre_gaps", Path(__file__).with_name("centre-gaps.py"))
survey = module_from_spec(spec)
spec.loader.exec_module(survey)
dest = survey.project / "src/auckland/streetscape-trace-data.js"


def prepare(raw, fetch, arterial=False):
    ways = {}
    need = set()
    for fid, clips in raw.items():
        path = survey.merge(clips, (4,) if arterial else (5,))
        if path is None:
            continue
        extent = float(np.linalg.norm(np.diff(path, axis=0), axis=1).sum())
        if arterial and (clips[0][2][2] < 738 or extent < 400):
            continue
        if extent < 10:
            continue
        ways[fid] = (path, extent)
        for key, k, *_ in survey.survey(path, [(0, extent)]):
            need.add((key, k))
    keys = sorted({k for k, _ in need})
    survey.ensure([(k, 0, 16384) for k in keys], fetch)
    parts = [(k, *survey.strips(k)[i]) for k, i in sorted(need)]
    print(len(parts), "overview blocks covering", len(ways), "ways", flush=True)
    if sum(n for _, _, n in parts) > 900_000_000:
        raise ValueError("Unexpected volume of collector imagery")
    for i in range(0, len(parts), 640):
        survey.ensure(parts[i : i + 640], fetch)
    return ways


def world_points(path, axis, offsets):
    distance = np.r_[0.0, np.cumsum(np.linalg.norm(np.diff(path, axis=0), axis=1))]
    stations = np.clip(0.25 + 0.15 * axis, 0.0, distance[-1])
    i = np.minimum(len(path) - 2, np.searchsorted(distance, stations, side="right") - 1)
    v = path[i + 1] - path[i]
    tangent = v / np.linalg.norm(v, axis=1)[:, None]
    return (
        path[i]
        + tangent * (stations - distance[i])[:, None]
        + tangent[:, ::-1] * [1.0, -1.0] * offsets[:, None]
    )


def project_line(path, stroke):
    n = stroke.end - stroke.start
    axis = np.arange(stroke.start, stroke.end)
    points = world_points(path, axis, stroke.offset)
    # Fit in projected metres. The mapped path can have a kink even
    # where the paint follows a continuous radius.
    extent = min(8, n - 1)
    extended = np.pad(points, ((extent, extent), (0, 0)), mode="reflect", reflect_type="odd")
    points = gaussian_filter1d(extended, 3.4, axis=0)[extent : extent + n]
    # Expand half a sample to account for the first and last pixel centres.
    points[0] += 0.5 * (points[0] - points[1])
    points[-1] += 0.5 * (points[-1] - points[-2])
    # A packet describes one uninterrupted stroke. Never connect a seam
    # at a folded-back or poorly matched road segment.
    jumps = np.linalg.norm(np.diff(points, axis=0), axis=1)
    if np.max(jumps) > 0.37 or np.min(jumps) < 0.045:
        return
    simple = cv2.approxPolyDP(points.astype("f4"), 0.065, False).reshape(-1, 2)
    if len(simple) < 2:
        return
    q = np.rint(simple * 20).astype(int)
    if np.any(np.all(q[:-1] == q[1:], axis=1)):
        return
    return q


def measure(scan, path, shoulders=None):
    def covered(row, lateral):
        points = world_points(path, row, lateral)
        blocked = np.zeros(len(points), bool)
        for stroke in shoulders:
            for p, q in zip(stroke, stroke[1:]):
                v = q - p
                along = np.clip((points - p) @ v / (v @ v), 0, 1)
                delta = points - p - along[:, None] * v
                blocked |= np.sum(delta**2, axis=1) < 0.19**2
        return blocked

    lines, pairs = measured(scan, covered if shoulders else None)
    open_runs = survey.intervals(scan)
    coverage = list(open_runs)
    shapes = []
    for line in lines:
        points = project_line(path, line)
        if points is None:
            continue
        kind = "dash" if line.dash else "solid"
        a, b = [0.25 + 0.15 * u for u in (line.start - 0.5, line.end - 0.5)]
        shapes.append((kind, points, a, b))
        pad = 4.2 if line.dash else 1.7
        coverage.append((max(0, round((a - pad) * 10)), round((b + pad) * 10)))
    g = scan.astype("f4")
    for a, b, left, right in pairs:
        for quad in hatches(g, a, b, left, right):
            points = world_points(path, quad[:, 0], quad[:, 1])
            q = np.rint(points * 20).astype(int)
            if not cv2.isContourConvex(q.astype("i4")):
                continue
            area = cv2.contourArea(q.astype("i4")) * 0.0025
            if not 0.41 < area < 7.9:
                continue
            shapes.append(("bar", q, 0.25 + 0.15 * quad[:, 0].min(), 0.25 + 0.15 * quad[:, 0].max()))
    merged = []
    for a, b in sorted(map(tuple, coverage)):
        # If there is less than a stroke length between trusted
        # intervals, a default dash would overlap the survey.
        if merged and a <= merged[-1] + 28:
            merged[-1] = max(merged[-1], b)
        else:
            merged.extend([a, b])
    return shapes, merged, open_runs, sum((b - a) * 0.15 for a, b, *_ in pairs)


def lane_stamp(r):
    h = 2166136261
    for v in (r[1], r[2], r[4] & 255, len(r[7]), *r[7]):
        h = ((h ^ (v & 0xFFFFFFFF)) * 16777619) & 0xFFFFFFFF
    return h


def apply_widths(raw):
    # The shoulder pass can update a full road on a single sheet.
    # Its original lane stamp must match before measuring against
    # the width read by both live draw paths.
    source = dest.with_name("streetscape-shoulder-kerbs.js")
    kerbs = json.loads(source.read_text().split("export default ")[1])
    for key, (fid, old, width, _) in kerbs.items():
        if len(raw[fid]) != 1:
            raise ValueError(f"Refresh the shoulder survey for way {fid}")
        x, z, r = raw[fid][0]
        if key != f"{x//1200}_{z//1200}" or lane_stamp(r) != old:
            raise ValueError(f"Stale kerb width on way {fid}")
        r[2] = width


def packet(clips, path, shapes, coverage):
    distance = np.r_[0.0, np.cumsum(np.linalg.norm(np.diff(path, axis=0), axis=1))]
    index = {tuple(key): i for i, key in enumerate(np.rint(path * 20).astype(int))}
    data = bytearray(struct.pack("<H", len(clips)))
    for x, z, r in clips:
        start = (x * 20 + r[7][0], z * 20 + r[7][1])
        h = lane_stamp(r)
        offset = round(distance[index[start]] * 1e6)
        data.extend(struct.pack("<hhII", x // 1200, z // 1200, h, offset))
    origin = np.rint((path.min(0) + path.max(0)) / 200).astype(int)
    assert not coverage or coverage[-1] < 65536
    data.extend(struct.pack("<hhH", *origin, len(coverage)))
    data.extend(np.array(coverage, dtype="<u2").tobytes())
    for kind, q, *_ in shapes:
        local = q - origin * 2000
        assert np.max(abs(local)) < 32768
        # Negative counts denote the secondary batch, whose drawing
        # style depends on the layer (hatching or amber paint).
        data.extend(struct.pack("<h", -len(q) if kind in ("bar", "amber") else len(q)))
        data.extend(local.astype("<i2").tobytes())
    return base64.b64encode(data).decode("ascii")


def source(rows, arterial=False):
    category = "arterials" if arterial else "collectors"
    return (
        f"// Urban two-way {category} measured on the 15 cm LINZ overviews.\n"
        "// Regenerate with scripts/auckland/centre-traces.py. Visual use only.\n"
        "export default {\n" + ",\n".join(f'{i}:"{rows[i]}"' for i in sorted(rows)) + "\n}\n"
    )


def run(cache, fetch, check, arterial=False):
    output = dest.with_name("streetscape-arterial-data.js") if arterial else dest
    survey.cache = cache
    if fetch:
        cache.mkdir(parents=True, exist_ok=True)
    survey.native = survey.catalogue(fetch)
    raw = survey.roads((4,) if arterial else (5,))
    if arterial:
        apply_widths(raw)
    ways = prepare(raw, fetch, arterial)
    sides = white_shoulders()
    stats = Counter()
    rows = {}
    names = set()
    for i, (key, (path, extent)) in enumerate(ways.items()):
        v = survey.high(path, [(0, extent)])
        if not np.any(v):
            continue
        shapes, mask, opens, pairs = measure(v, path, sides.get(key))
        if not mask:
            continue
        rows[key] = packet(raw[key], path, shapes, mask)
        names.add(raw[key][0][2][6])
        stats["clips"] += len(raw[key])
        stats["open intervals"] += len(opens)
        stats["open metres"] += sum(b - a for a, b in opens) * 0.1
        stats["paired metres"] += pairs
        for kind, q, a, b in shapes:
            stats[kind] += 1
            if kind != "bar":
                stats["paint metres"] += b - a
        if i % 200 == 0:
            print(i, len(rows), flush=True)
    result = source(rows, arterial)
    print(len(rows), "ways", len(names), "street names", len(result), "bytes")
    print({k: round(float(v), 1) for k, v in sorted(stats.items())})
    if check:
        if result != output.read_text():
            raise SystemExit(f"{output.name} is stale")
        print(output.name, "matches.")
    else:
        if not rows:
            raise ValueError("No survey coverage")
        output.write_text(result)


if __name__ == "__main__":
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("cache", type=Path)
    parser.add_argument("--fetch", action="store_true")
    parser.add_argument("--check", action="store_true")
    parser.add_argument("--arterial", action="store_true", help="Fit longer urban two-lane arterials")
    args = parser.parse_args()
    run(args.cache, args.fetch, args.check, args.arterial)
