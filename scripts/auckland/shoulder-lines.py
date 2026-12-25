"""Measure road edge paint in the Auckland 2024–25 urban survey.

See shoulder-lines.md for coverage, validation and limitations.
"""

from argparse import ArgumentParser
import gzip
import json
import struct
from collections import Counter, defaultdict
from functools import lru_cache
from importlib.util import spec_from_file_location, module_from_spec
from pathlib import Path

import cv2
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter1d
from scipy.spatial import cKDTree
from shapely.geometry import LineString, Point

from shoulder_fit import continuous, measure
from shoulder_kerbs import estimate, sealed, widen

spec = spec_from_file_location(
    "centre_traces", Path(__file__).with_name("centre-traces.py")
)
traces = module_from_spec(spec)
spec.loader.exec_module(traces)
survey = traces.survey
dest = survey.project / "src/auckland/streetscape-shoulder-data.js"
kerb_dest = dest.with_name("streetscape-shoulder-kerbs.js")
kinds = (4, 5)
step = 0.3
half = 57


@lru_cache(maxsize=4)
def surface(i, j):
    page = survey.data / "sheets" / f"{i}_{j}.js"
    if not page.exists():
        return []
    b = gzip.decompress(survey.read(page))
    page = json.loads(b[-struct.unpack_from("<I", b, 16)[0]:])
    return [sealed(p) for p in page["c"]]


def kerbside(points):
    # Check the 2 cm polygon, including median noses and tapers. Both
    # ends and the middle of the dash must stay close to the actual edge.
    i, j = np.floor(points.mean(0) / 1200).astype(int)
    a, b = points - [i * 1200, j * 1200]
    dash = LineString([a, b])
    for part in surface(i, j):
        if part.contains(dash):
            kerb = part.boundary
            return dash.distance(kerb) >= 0.10 and all(
                Point(p).distance(kerb) <= 0.82 for p in (a, (a + b) / 2, b)
            )
    return False


class Reserved:
    """Avoid the existing amber approaches, crossings and bus cages."""

    def __init__(self):
        self.stops = set()
        self.junctions = set()
        self.ends = defaultdict(set)

    def visit(self, x, z, page):
        for k, u, v, *_ in page["p"]:
            if k == 3:
                self.stops.add((x + u * 0.1, z + v * 0.1))
            if k in (1, 2, 21):
                self.junctions.add((x + u * 0.1, z + v * 0.1))
        for _, kind, _, _, flags, speed, name, p in page["r"]:
            if kind > 8 or flags & 6 or len(p) < 4:
                continue
            for i, j, sign in [(0, 2, 1), (-2, -4, -1)]:
                at = (x + p[i] * 0.05, z + p[i + 1] * 0.05)
                if kind not in kinds or not name or flags & 94 or speed > 60:
                    self.junctions.add(at)
                    continue
                flow = 0 if not flags & 1 else -sign if flags & 8192 else sign
                self.ends[at].add((name, flow, p[j] - p[i], p[j + 1] - p[i + 1]))

    def build(self):
        # A clip boundary or the start of a central island can split a
        # named street without any crossing or intersecting road. Preserve
        # the full reserve for every other end, bus stop or marked crossing.
        through = set()
        for at, rays in self.ends.items():
            if continuous(rays):
                through.add(at)
            else:
                self.junctions.add(at)
        self.ends.clear()
        self.through = cKDTree(list(through)) if through else None
        self.trees = [
            (cKDTree(list(group)), radius)
            for group, radius in ((self.stops, 35), (self.junctions, 20))
            if group
        ]
        self.stops.clear()
        self.junctions.clear()

    def clear(self, points, kerb):
        xy = points * 0.05
        centre = xy.mean(0)
        for tree, radius in self.trees:
            if tree.query(centre, distance_upper_bound=radius)[0] < radius:
                return False
        if self.through is not None:
            if self.through.query(centre, distance_upper_bound=20)[0] < 20:
                return kerb and kerbside(xy)
        return True


def ways(raw):
    for key, clips in raw.items():
        r = clips[0][2]
        if r[2] < 738:
            continue
        path = survey.merge(clips, kinds)
        if path is None or any(r[1:4] != q[1:4] for _, _, q in clips):
            continue
        length = float(np.linalg.norm(np.diff(path, axis=0), axis=1).sum())
        if length < (400 if r[1] == 4 else 25):
            continue
        yield key, path, length


def blocks(path, length):
    yield from survey.survey(path, [(0, length)], step=step, half=half)


def prepare(paths, fetch):
    need = set()
    for _, path, length in paths:
        for key, index, *_ in blocks(path, length):
            need.add((key, index))
    keys = sorted({k for k, _ in need})
    survey.ensure([(k, 0, 16384) for k in keys], fetch)
    ranges = [(k, *survey.strips(k)[n]) for k, n in sorted(need)]
    print(len(ranges), "overview blocks", len(paths), "ways", flush=True)
    if sum(n for _, _, n in ranges) > 1_400_000_000:
        raise ValueError("Unexpected survey volume")
    for i in range(0, len(ranges), 640):
        survey.ensure(ranges[i : i + 640], fetch)


@lru_cache(maxsize=32)
def rgb(key, offset):
    return np.asarray(Image.open(survey.filename(key, offset)).convert("RGB"))


def section(path, length):
    strip = np.zeros((len(survey.frame(path, step)[0]), 2 * half + 1, 3), np.uint8)
    for key, k, row, col, pos in blocks(path, length):
        offset, _ = survey.strips(key)[k]
        tile = rgb(key, offset)
        # The OpenCV remap axis has a 32,767 pixel limit.
        for i in range(0, len(row), 30000):
            sl = slice(i, i + 30000)
            xy = pos[::-1, sl].T.astype("f4").reshape(-1, 1, 2)
            sample = cv2.remap(
                tile, xy, None, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE
            )
            strip[row[sl], col[sl]] = sample[:, 0]
    return strip


def project(path, line):
    # Convert the 30 cm profile stations using the same metric map as
    # the centre traces. Keep the surveyed starts and ends of each dash.
    axis = np.arange(line.start, line.end)
    if line.kind == "amber":
        stations = np.asarray([axis[0] - 0.5, axis[-1] + 0.5])
        points = traces.world_points(path, 2 * stations, line.offsets[[0, -1]])
        length = np.linalg.norm(points[-1] - points[0])
        if not 0.46 < length < 1.94:
            return
    else:
        points = traces.world_points(path, 2 * axis, line.offsets)
        # Do not bridge a kink or a folded projection near a bend.
        if np.max(np.linalg.norm(np.diff(points, axis=0), axis=1)) > 0.96:
            return
        points = gaussian_filter1d(
            np.pad(points, ((5, 5), (0, 0)), mode="reflect", reflect_type="odd"),
            2.2,
            axis=0,
        )[5:-5]
        points[0] += 0.5 * (points[0] - points[1])
        points[-1] += 0.5 * (points[-1] - points[-2])
        jumps = np.linalg.norm(np.diff(points, axis=0), axis=1)
        if np.max(jumps) > 0.59 or np.min(jumps) < 0.08:
            return
        points = cv2.approxPolyDP(points.astype("f4"), 0.064, False).reshape(-1, 2)
    q = np.rint(points * 20).astype(int)
    if len(q) < 2 or np.any(np.all(q[1:] == q[:-1], axis=1)):
        return
    return q


def markings(path, r, lines, reserved):
    half = r[2] * 0.005
    amber = []
    for line in lines:
        offsets = np.abs(line.offsets)
        if np.max(offsets) > half - 0.14:
            continue
        if line.kind == "amber" and ((r[4] & 4096) or np.min(offsets) < half - 1.5):
            continue
        q = project(path, line)
        if q is None:
            continue
        if line.kind == "white":
            yield line.kind, q
        elif reserved.clear(q, np.min(offsets) >= half - 0.75):
            amber.append((line, q))
    # A guard near a crossing may have removed most of a short train.
    # Omit leftover individual marks after clipping to the live kerb.
    for side in (-1, 1):
        group = []
        for line, q in amber:
            if line.offsets[0] * side <= 0:
                continue
            if group:
                previous = group[-1][0]
                delta = (
                    (line.start + line.end - previous.start - previous.end) * step * 0.5
                )
                if delta > 3.5 or abs(line.offsets[0] - previous.offsets[0]) > 0.28:
                    if len(group) >= 3:
                        for _, mark in group:
                            yield "amber", mark
                    group = []
            group.append((line, q))
        if len(group) >= 3:
            for _, mark in group:
                yield "amber", mark


def fit_kerb(entries, clips, strip, lines):
    x, z, r = clips[0]
    key = f"{x//1200}_{z//1200}"
    if key in entries:
        return clips
    result = estimate(strip, lines, r, clips)
    if result is None:
        return clips
    width, observations = result
    # Replay only on the precise original ring and lane. An edited ring
    # may serve several roads, so this pass accepts one fit per sheet.
    page = survey.data / "sheets" / (key + ".js")
    b = gzip.decompress(survey.read(page))
    n = struct.unpack_from("<I", b, 16)[0]
    entry = widen(json.loads(b[-n:]), r, width)
    if entry is None:
        return clips
    print("kerbs", r[0], r[6], r[2], width, len(observations))
    entries[key] = entry
    return [[x, z, [r[0], r[1], width, *r[3:]]]]


def contours(entries):
    return (
        "// Kerb contours and widths measured by scripts/auckland/shoulder-lines.py.\nexport default "
        + json.dumps(entries, separators=(",", ":"), sort_keys=True)
        + "\n"
    )


def source(rows):
    return (
        "// Auckland Council 2024–25 via LINZ. Measured longitudinal edge markings.\n"
        "// Regenerate with scripts/auckland/shoulder-lines.py. Visual use only.\n"
        "export default {\n"
        + ",\n".join(f'{i}:"{rows[i]}"' for i in sorted(rows))
        + "\n}\n"
    )


def run(cache, fetch, check):
    survey.cache = cache
    if fetch:
        cache.mkdir(parents=True, exist_ok=True)
    survey.native = survey.catalogue(fetch)
    reserved = Reserved()
    raw = survey.roads(kinds, reserved.visit)
    reserved.build()
    paths = list(ways(raw))
    prepare(paths, fetch)
    rows = {}
    entries = {}
    stats = Counter()
    names = set()
    for i, (fid, path, length) in enumerate(paths):
        strip = section(path, length)
        lines = list(measure(strip))
        clips = fit_kerb(entries, raw[fid], strip, lines)
        shapes = list(markings(path, clips[0][2], lines, reserved))
        if not shapes:
            continue
        rows[fid] = traces.packet(clips, path, shapes, [])
        names.add(clips[0][2][6])
        stats["clips"] += len(clips)
        for kind, q in shapes:
            stats[kind] += 1
            stats[kind + " m"] += (
                np.linalg.norm(np.diff(q, axis=0), axis=1).sum() * 0.05
            )
        if i % 100 == 0:
            print(i, len(rows), flush=True)
    out = source(rows)
    kerbs = contours(entries)
    print(len(rows), "ways", len(names), "names", len(out), "bytes")
    print({k: round(float(v), 1) for k, v in sorted(stats.items())})
    if not rows:
        raise ValueError("No survey coverage")
    if check:
        if out != dest.read_text() or kerbs != kerb_dest.read_text():
            raise SystemExit("Shoulder marks or kerbs are stale")
        print("Shoulder marks match.")
    else:
        dest.write_text(out)
        kerb_dest.write_text(kerbs)


if __name__ == "__main__":
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("cache", type=Path)
    parser.add_argument("--fetch", action="store_true")
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    run(args.cache, args.fetch, args.check)
