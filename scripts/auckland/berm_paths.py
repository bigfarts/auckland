"""Sample signed urban footpath strips from the published Auckland-data detail pages, then check those
candidates against 15 cm LINZ overviews. The first stage reads only local
files. Network access for the second stage requires --fetch. See berm-paths.md.
"""

import argparse
import base64
from collections import defaultdict
import gzip
import io
import json
from pathlib import Path
import struct
import time

import numpy as np
from PIL import Image

root = Path(__file__).resolve().parents[2] / 'Auckland-data'
span = 1200
depth = np.arange(-8, 23, dtype=np.float32) * 0.3
dtype = np.dtype(
    [
        ('side', 'i4'),
        ('x', 'f4'),
        ('z', 'f4'),
        ('nx', 'f4'),
        ('nz', 'f4'),
        ('weight', 'f4'),
        ('flags', 'u4'),
        ('rgb', 'u1', (len(depth), 3)),
    ]
)


def unpack(path):
    return base64.b64decode(path.read_bytes().split(b'"')[3])


def roads(key):
    raw = gzip.decompress(unpack(root / 'sheets' / (key + '.js')))
    length = struct.unpack_from('<I', raw, 16)[0]
    return json.loads(raw[-length:])['r']


def sections(key):
    # Reconstruct exactly the offset chords of vergeLanes(). The ownership
    # page is determined from the carriageway centre, not the walking line.
    rows = []
    for record in roads(key):
        fid, kind, width, lanes, flags, speed, name, line = record[:8]
        if kind not in (5, 6, 7) or not (0 < fid < 2**31 and name and len(line) >= 4):
            continue
        if not flags & 128 or flags & 95 or flags >> 10 & 3 == 2 or speed > 65:
            continue
        if not 490 <= width <= 1500:
            continue
        path = np.asarray(line, np.float64).reshape(-1, 2) * 0.05
        tangent = (
            path[np.minimum(np.arange(1, len(path) + 1), len(path) - 1)]
            - path[np.maximum(np.arange(-1, len(path) - 1), 0)]
        )
        n = tangent[:, ::-1] * [1, -1] / np.maximum(0.001, np.linalg.norm(tangent, axis=1)[:, None])
        link = np.column_stack((path[:-1], path[1:], n[:-1], n[1:]))
        rows.append(
            np.column_stack(
                (link, np.full(len(link), width * 0.005), np.full(len(link), fid), np.full(len(link), flags))
            )
        )
    if not rows:
        return
    links = np.vstack(rows)
    ds = np.linalg.norm(links[:, :2] - links[:, 2:4], axis=1)
    count = np.ceil(ds / 1.5).astype(int)
    at = np.repeat(np.arange(len(ds)), count)
    s = links[at]
    t = ((np.arange(len(at)) - (np.cumsum(count) - count)[at] + 0.5) / count[at])[:, None]
    p = s[:, :2] * (1 - t) + s[:, 2:4] * t
    n = s[:, 4:6] * (1 - t) + s[:, 6:8] * t
    ok = np.flatnonzero(((p >= 0) & (p < span)).all(axis=1))
    if not len(ok):
        return
    a = np.empty((2, len(ok)), dtype)
    a['weight'] = (ds[at] / count[at])[ok]
    a['flags'] = s[ok, 10]
    for i, sign in enumerate((1, -1)):
        a['side'][i] = s[ok, 9] * sign
        a['nx'][i], a['nz'][i] = sign * n[ok].T
        a['x'][i], a['z'][i] = (p[ok] + sign * n[ok] * s[ok, 8:9]).T
    return a.ravel()


def sample_detail(key, rows):
    # 2,000 six-decimetre pixels plus a one-pixel collar on each edge.
    image = np.asarray(Image.open(io.BytesIO(unpack(root / 'detail' / (key + '.js')))).convert('RGB'))
    if image.shape != (2002, 2002, 3):
        raise ValueError(key)
    x = 0.5 + (rows['x'][:, None] + rows['nx'][:, None] * depth) / 0.6
    z = 0.5 + (rows['z'][:, None] + rows['nz'][:, None] * depth) / 0.6
    valid = (x >= 0) & (x < 2001) & (z >= 0) & (z < 2001)
    i, j = x.astype('i4').clip(0, 2000), z.astype('i4').clip(0, 2000)
    u, v = (x - i)[..., None], (z - j)[..., None]
    rgb = ((1 - u) * image[j, i] + u * image[j, i + 1]) * (1 - v) + (
        (1 - u) * image[j + 1, i] + u * image[j + 1, i + 1]
    ) * v
    rows['rgb'] = np.rint(rgb).clip(0, 255)
    rows['rgb'][~valid] = 0


def classify(rgb):
    red, green, blue = rgb.astype(np.float32).transpose(2, 0, 1)
    y = red * 0.223 + green * 0.672 + blue * 0.105
    colour = np.maximum(np.maximum(red, green), blue) - np.minimum(np.minimum(red, green), blue)
    excess = green - 0.65 * red - 0.35 * blue

    neutral = (colour < 12 + 0.145 * y) & (excess < 0.063 * y + 4)
    grass = (green > red * 1.012) & (green > blue * 1.050) & (excess > 5.2) & (y > 42)
    road = np.partition(y[:, 1:6], 2, axis=1)[:, 2:3]
    hard = neutral & (y > 85) & (y < 241)
    bright = hard & (y >= 109) & (y > 0.84 * road) & (road > 48) & (road < 195)

    # Interpolating a six-decimetre WebP blurs turf colour into
    # the adjacent concrete. Use brightness to locate both edges.
    def col(a, j=0):
        return a[:, 4 + j : 27 + j].astype(np.float32)

    def mean(a, i, j):
        return sum(col(a, k) for k in range(i, j + 1)) / (j - i + 1)

    crest = mean(y, -1, 1)
    low = mean(y, -4, -3)
    high = mean(y, 3, 4)
    edge = np.minimum(crest - low, crest - high)
    shoulder = mean(grass, -4, -3)
    front = mean(grass, 3, 4)
    solid = col(hard) * (mean(bright, -1, 1) >= 0.665)
    evidence = solid * (shoulder > 0) * (edge > 4) * (crest - low > 11)
    score = evidence * (0.48 + 0.15 * front + 0.17 * shoulder + 0.20 * np.clip((edge - 7) / 22, 0, 1))
    return np.stack([col(bright), score], axis=1)


def reserve(rows):
    # Keep whole 15 m grid squares for the audit. Alternating individual rows
    # would compare overlapping pixels from the same crossing.
    return ((np.floor(rows['x'] / 15) + 2 * np.floor(rows['z'] / 15)).astype('i8') % 5) == 0


def place(key, rows):
    i, j = map(int, key.split('_'))
    rows['x'] += i * span
    rows['z'] += j * span


def choose(row, pages):
    length, metres = row[:2]
    if length < 44 or metres < 33:
        return
    pale, score = row[2:].reshape(2, 23) / metres
    peak = np.argmax(score[6:]) + 6
    if not 13 <= peak <= 20:
        return
    window = slice(peak - 1, peak + 2)
    strength = score[window].mean()
    if round(float(strength), 3) < 0.12:
        return
    distance = depth[4:27]
    centre = np.average(distance[window], weights=score[window])
    other = score[np.abs(distance - centre) > 1].max()

    def local(q):
        return round(float(np.interp(q + np.array([-0.3, 0, 0.3]), distance, pale).mean()), 3)

    target = round(float(centre), 2)
    primary = round(float(strength), 3)
    secondary = round(float(other / strength), 3)
    if not 2.8 <= target <= 4.2 or secondary >= 0.9 or local(centre) - local(2.23) < -0.05:
        return
    return dict(
        target=target,
        length=round(float(length), 2),
        keys=pages,
        score=primary,
        second=secondary,
        fitm=round(float(metres), 2),
    )


def plan():
    # Two distances followed by 23 means each for the pale surface
    # and the paired shoulder score. Accumulate each whole signed way.
    stats = defaultdict(lambda: np.zeros(48))
    pages = defaultdict(list)
    start = time.monotonic()
    for index, page in enumerate(sorted((root / 'detail').glob('*.js'))):
        rows = sections(page.stem)
        if rows is None:
            continue
        sample_detail(page.stem, rows)
        place(page.stem, rows)
        for uid in np.unique(np.abs(rows['side'])):
            pages[int(uid)].append(page.stem)
        f = classify(rows['rgb']).reshape(len(rows), -1)
        weights = rows['weight'][:, None]
        train = weights * (~reserve(rows))[:, None]
        order = rows['side'].argsort(kind='stable')
        keys, first = np.unique(rows['side'][order], return_index=True)
        values = np.column_stack((weights, train, train * f))
        sums = np.add.reduceat(values[order], first, axis=0, dtype=np.float64)
        for key, s in zip(keys, sums):
            stats[int(key)] += s
        if index % 100 == 0:
            print(index + 1, len(stats), round(time.monotonic() - start, 1), 's', flush=True)
    return {i: q for i, row in stats.items() if (q := choose(row, pages[abs(i)]))}


source = 'https://nz-imagery.s3.ap-southeast-2.amazonaws.com/auckland/auckland_2024_0.075m/rgb/2193/'
step = 0.15
ncols = 7
dx = np.arange(-9, 24) * step


def identify(l, t):
    row, z = divmod(t + 26400, 36000)
    col, x = divmod(l, 24000)
    return f"{('AY','AZ','BA','BB','BC')[row+2]}{32+col}_1000_{1+z//720:02}{1+x//480:02}"


def slices(routes):
    lookup = defaultdict(list)
    for uid, r in routes.items():
        for key in r['keys']:
            lookup[key].append(int(uid))
    records = []
    for key, ids in sorted(lookup.items()):
        a = sections(key)
        place(key, a)
        rows = a[np.isin(a['side'], ids)]
        records.append(rows)
    return np.concatenate(records)


def cells(rows):
    x = rows['x'][:, None] + rows['nx'][:, None] * (dx + 2.23)
    z = rows['z'][:, None] + rows['nz'][:, None] * (dx + 2.23)
    pages = np.floor(x / 480).astype(int) + 1000 * np.floor((z + 26400) / 720).astype(int)
    for page in np.unique(pages):
        j, k = np.nonzero(pages == page)
        i = (page + 500) % 1000 - 500
        left, top = int(480 * i), int(720 * ((page - i) // 1000) - 26400)
        key = identify(left, top)
        u, v = (x[j, k] - left) / step - 0.5, (z[j, k] - top) / step - 0.5
        col = np.clip((u // 512).astype(int), 0, 6)
        row = np.clip((v // 512).astype(int), 0, 9)
        ids = row * ncols + col
        for number in np.unique(ids):
            use = ids == number
            yield key, int(number), j[use], k[use], u[use] - int(number % 7) * 512, v[use] - int(
                number // 7
            ) * 512


def source_file(cache, key, a):
    return cache / (key + '-' + str(a) + '.bin')


def table(cache, key):
    path = source_file(cache, key, 0)
    if not path.exists():
        return {}
    import tifffile

    with tifffile.TiffFile(path) as f:
        part = f.pages[1]
        if part.shape != (4800, 3200, 4) or (part.tilelength, part.tilewidth) != (512, 512):
            raise ValueError('Unexpected imagery for ' + key)
        return dict(enumerate(zip(part.dataoffsets, part.databytecounts)))


def fetch(cache, tasks, limit):
    from concurrent.futures import ThreadPoolExecutor
    import requests
    import threading

    local = threading.local()

    def request(task):
        key, a, n = task
        if not hasattr(local, 'session'):
            local.session = requests.Session()
        try:
            with local.session.get(
                source + key + '.tiff', headers={'Range': f'bytes={a}-{a+n-1}'}, stream=True, timeout=16
            ) as r:
                if r.status_code != 206 or not r.headers.get('Content-Range', '').startswith(
                    f'bytes {a}-{a+n-1}/'
                ):
                    raise ValueError('No byte range ' + str(r.status_code))
                data = r.raw.read(n)
                if len(data) != n:
                    raise ValueError('Incomplete range')
            source_file(cache, key, a).write_bytes(data)
        except (OSError, ValueError, requests.RequestException) as error:
            print('Skipped', key, error, flush=True)

    chosen = []
    for key, a, n in tasks:
        if source_file(cache, key, a).exists():
            continue
        if 0 < n <= min(limit, 500000):
            chosen.append((key, a, n))
            limit -= n
    print('New requests', len(chosen), flush=True)
    with ThreadPoolExecutor(max_workers=3) as pool:
        list(pool.map(request, chosen))
    return limit


def gather(cache, rows, limit):
    targets = defaultdict(float)
    for key, index, j, k, *_ in cells(rows):
        targets[key, index] += len(j) * 1.5 / len(dx)
    names = sorted(set(key for key, index in targets))
    cache.mkdir(exist_ok=True, parents=True)
    missing = [(name, 0, 16384) for name in names if not source_file(cache, name, 0).exists()]
    print('Sources', len(names), 'missing', len(missing), 'windows', len(targets), flush=True)
    if limit:
        limit = fetch(cache, missing, limit)
    if any(not source_file(cache, key, 0).exists() for key in names):
        raise SystemExit('Source headers missing. Use --fetch to cache or retry missing ranges.')
    tables = {key: table(cache, key) for key in names}
    wanted = []
    for key, index in sorted(targets, key=lambda x: (-targets[x], x)):
        if index not in tables[key]:
            continue
        a, n = tables[key][index]
        if not source_file(cache, key, a).exists():
            wanted.append((key, a, n))
    print('Missing', len(wanted), 'bytes', sum(t[-1] for t in wanted), flush=True)
    if limit:
        fetch(cache, wanted, limit)
    if any(not source_file(cache, key, a).exists() for key, a, n in wanted):
        raise SystemExit('Survey strips missing. Use --fetch to cache or retry missing ranges.')
    return tables


def sample_overview(cache, tables, rows):
    out = np.zeros((len(rows), len(dx), 3), np.uint8)
    for key, index, j, k, u, v in cells(rows):
        if index not in tables[key]:
            raise ValueError('Missing source for ' + key)
        a, n = tables[key][index]
        file = source_file(cache, key, a)
        if not file.exists():
            continue
        image = np.asarray(Image.open(file).convert('RGB'))
        x = u.astype(int).clip(0, 510)
        z = v.astype(int).clip(0, 510)
        p = (u - x).clip(0, 1)[:, None]
        q = (v - z).clip(0, 1)[:, None]
        c = (1 - q) * ((1 - p) * image[z, x] + p * image[z, x + 1]) + q * (
            (1 - p) * image[z + 1, x] + p * image[z + 1, x + 1]
        )
        out[j, k] = np.rint(c)
    return out


def material(rgb):
    red, green, blue = rgb.astype(np.float32).transpose(2, 0, 1)
    y = red * 0.223 + green * 0.672 + blue * 0.105
    warm = green - 0.65 * red - 0.35 * blue
    chroma = np.ptp(rgb, axis=2)
    grass = (green > red * 1.019) & (green > blue * 1.081) & (warm > 5.3) & (y >= 41)
    grey = (chroma < 7 + 0.113 * y) & (warm < 6.3) & (y > 87) & (y < 235)
    pale = grey & (y > 112)
    return y, grass, pale


def compare(profile, weights, position):
    y, grass, pale = profile
    j = round((position - 2.23 - dx[0]) / step)
    inside = y[:, j - 2 : j + 3].mean(axis=1)
    support = pale[:, j - 2 : j + 3].mean(axis=1) > 0.6
    turf = grass[:, j - 2 : j + 3].mean(axis=1)
    ahead = y[:, j - 9 : j - 6].mean(axis=1)
    behind = y[:, j + 6 : j + 9].mean(axis=1)
    near = grass[:, j - 9 : j - 6].any(axis=1)
    shape = support & near & (inside - ahead > 10) & (inside - behind > 7)
    return [float(np.average(x, weights=weights)) for x in (support, turf, shape)]


def edges(profile, weights, position):
    y, grass, pale = profile
    # Centred luminance gradient with a 0.3 m span. The transition lies
    # between the inner and outer sample. Search 0.3 to 1.2 m on either side.
    j = round((position - 2.23 - dx[0]) / step)
    slope = np.zeros_like(y)
    slope[:, 1:-1] = y[:, 2:] - y[:, :-2]
    left = j - 8 + np.argmax(slope[:, j - 8 : j - 1], axis=1)
    right = j + 2 + np.argmin(slope[:, j + 2 : j + 9], axis=1)
    ix = np.arange(len(y))
    centre = 2.23 + dx[0] + (left + right) * (0.5 * step)
    width = (right - left) * step
    ok = (slope[ix, left] >= 19) & (-slope[ix, right] >= 15) & (width >= 0.9) & (width <= 2.15)
    ok &= (pale[:, j - 2 : j + 3].sum(axis=1) >= 3) & (grass[ix, left - 2] | grass[ix, left - 3])
    if ok.sum() < 3:
        return None
    return dict(
        coverage=round(float(weights[ok].sum()), 2),
        width=round(float(np.median(width[ok])), 2),
        mean=round(float(np.average(width[ok], weights=weights[ok])), 2),
        scatter=round(float(width[ok].std()), 2),
        median=round(float(np.median(centre[ok])), 2),
        offset=round(float(centre[ok].std()), 2),
    )


def measure(rows, rgb, r):
    valid = (rgb.max(axis=2) > 0).all(axis=1)
    weight = rows['weight']
    train = valid & ~reserve(rows)
    if weight[train].sum() < r['fitm'] * 0.96:
        return
    d = r['target']
    w = weight[train]
    c = material(rgb[train])
    before = compare(c, w, 2.23)
    after = compare(c, w, d)
    m = edges(c, w, d)
    if not m or abs(m['median'] - d) > 0.28 or m['coverage'] < max(9, 0.07 * r['fitm']):
        return
    if after[0] < max(0.37, before[0] + 0.045) or after[1] > before[1] - 0.03 or after[2] < 0.072:
        return
    width = 169
    # Only replace the standard 1.69 m where several metres of paired
    # edges agree. A clipped lawn can make any one slab look narrow.
    if m['coverage'] >= max(19, 0.135 * r['fitm']) and m['scatter'] <= 0.212 and m['offset'] <= 0.25:
        width = int(np.clip(round(m['mean'] * 20) * 5, 135, 180))
    q = dict(r, width=width, measure=m, before=before, after=after)
    blind = valid & reserve(rows)
    q['audit'] = round(float(weight[blind].sum()), 2)
    if q['audit'] > 0.01:
        check = material(rgb[blind])
        q['old'] = compare(check, weight[blind], 2.23)
        q['new'] = compare(check, weight[blind], d)
    return q


def refine(work, fetch_limit):
    plan = json.loads((work / 'plan.json').read_text())
    report = json.loads((work / 'plan-report.json').read_text())
    # Discard all separately surveyed paths before requesting any of
    # the higher-resolution imagery. The geometry pass also applies
    # the effective sidewalk flags to the source roads.
    routes = {
        str(r['token']): plan[str(r['token'])] for r in report['rows'] if 'skip' not in r and not r['mapped']
    }
    cache = work / 'linz'
    rows = slices(routes)
    tables = gather(cache, rows, fetch_limit)
    rgb = sample_overview(cache, tables, rows)
    accepted = {}
    for uid, r in routes.items():
        which = rows['side'] == int(uid)
        m = measure(rows[which], rgb[which], r)
        if m:
            accepted[uid] = m
    print('Photo check', len(accepted), 'of', len(routes))
    return accepted


def audit(work):
    report = json.loads((work / 'final.json').read_text())
    source = json.loads((work / 'refined.json').read_text())
    walks = [source[str(r['token'])] for r in report['rows'] if 'skip' not in r]
    rows = [r for r in walks if r['audit'] > 0.01]
    weights = [r['audit'] for r in rows]
    print(len(walks), 'signed sidewalks,', sum(r['width'] != 169 for r in walks), 'measured widths')
    print(len(rows), 'with held-out strips spanning', round(sum(weights), 2), 'm')
    for label in ('old', 'new'):
        pale, turf, shape = np.average([v[label] for v in rows], weights=weights, axis=0)
        print(label, 'neutral, turf and bright ridge proportions', np.round([pale, turf, shape], 4))
    (work / 'keys').write_text(','.join(report['keys']))
    (work / 'cells').write_text(','.join(report['collar']))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('phase', choices=['plan', 'refine', 'audit'])
    parser.add_argument('work', type=Path)
    parser.add_argument(
        '--fetch', action='store_true', help='Allow up to 68 MB of public imagery byte ranges'
    )
    args = parser.parse_args()
    args.work.mkdir(parents=True, exist_ok=True)
    if args.phase == 'audit':
        audit(args.work)
    elif args.phase == 'plan':
        records = plan()
        (args.work / 'plan.json').write_text(json.dumps(records))
        print(len(records), 'candidates')
    else:
        records = refine(args.work, 68_000_000 if args.fetch else 0)
        (args.work / 'refined.json').write_text(json.dumps(records))
