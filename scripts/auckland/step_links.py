"""Short joins between surveyed way edges and interior steps. See step-links.md."""

from pathlib import Path
import argparse, json, subprocess
import numpy as np
from loading_surfaces import grid, photo, heights
from house_court_fit import cells, pigment


def lane_distance(x, z, nx, nz, path, half):
    points = np.reshape(path, (-1, 2)) - np.array([x, z])
    local = points @ np.array([[nz, nx], [-nx, nz]])
    spans = []
    for (a, b), (c, d) in zip(local, local[1:]):
        length = (c - a) ** 2 + (d - b) ** 2
        if length < 1e-6:
            continue
        t = np.clip((-a * (c - a) - b * (d - b)) / length, 0, 1)
        if (a + t * (c - a)) ** 2 + (b + t * (d - b)) ** 2 > 225:
            continue
        spans.append((a, b, c - a, d - b, length))

    def signed(u, v):
        result = 1e3
        for a, b, c, d, length in spans:
            t = np.clip(((u - a) * c + (v - b) * d) / length, 0, 1)
            result = np.minimum(result, (u - a - t * c) ** 2 + (v - b - t * d) ** 2)
        return np.sqrt(result) - half

    return signed


def fit(tag, q, rgb, dem, above):
    ident, stamp, wx, wz, nx, nz, t, w, toe, stairs, target = q
    way, digest, k, half, px, pz, path = target
    x = wx + nx * toe
    z = wz + nz * toe
    gap = np.hypot(px - x, pz - z) - half
    if gap < 1.56:
        return

    def point(u, v):
        return x + nz * u + nx * v, z - nx * u + nz * v

    # Confirm roof coverage and a clear, low opening at the foot.
    u = np.linspace(-0.42 * w, 0.42 * w, 13)[None, :] - t
    X, Z = point(u, -toe - np.array([0.93, 1.66, 2.46])[:, None])
    h = above[Z.astype(int), X.astype(int)]
    if ((h > 2.12) & (h < 35)).mean() < 0.74:
        return

    def samples(u, v):
        X, Z = point(u, v)
        i, j = (X / 0.6).astype(int), (Z / 0.6).astype(int)
        hard, day, leaf, light = rgb
        h = above[Z.astype(int), X.astype(int)]
        return (
            (i + 2 * j) % 5 != 1,
            hard[j, i],
            day[j, i],
            leaf[j, i],
            light[j, i],
            (h > -0.26) & (h < 0.42),
        )

    seen, hard, _, leaf, _, low = samples(
        np.array([-0.39, 0, 0.39])[None, :], np.array([0.01, 0.32, 0.73])[:, None]
    )
    if (seen & hard).sum() < 0.64 * seen.sum() or low.mean() < 0.76 or (seen & leaf).any():
        return
    edge = lane_distance(x, z, nx, nz, path, half)

    # Straight ahead, the direct bearing to the nearest point, and
    # oblique joins to a bend or end of the same mapped way.
    direct = ((px - x) * nz - (pz - z) * nx) / max(0.05, (px - x) * nx + (pz - z) * nz)
    slopes = np.unique(np.r_[np.arange(-5, 6) * 0.13, np.clip(direct, -0.72, 0.72)])
    test = np.arange(0.2, 10.31, 0.16)[None, :]
    hit = edge(slopes[:, None] * test, test) < -0.196
    dist = test[0, hit.argmax(axis=1)]
    keep = (dist >= 1.72) & (dist < 9.89) & (dist * np.sqrt(1 + slopes**2) < gap * 1.38 + 0.69)
    if not keep.any():
        return
    slopes = slopes[keep]
    dist = dist[keep]
    # Check the complete strip, omitting the caps under the tread
    # and existing way from the surface classification.
    v = np.linspace(0.06, 0.94, 28)[None, :, None] * dist[:, None, None]
    u = slopes[:, None, None] * v + np.array([-0.51, -0.31, 0, 0.31, 0.51])[None, None, :]
    seen, hard, day, leaf, light, low = samples(u, v)

    def fraction(mask):
        return (mask & seen).sum((1, 2)) / np.maximum(1, seen.sum((1, 2)))

    lower = low.mean((1, 2))
    useful = (
        (fraction(hard) > 0.836)
        & (fraction(day) > 0.32)
        & (fraction(leaf) < 0.008)
        & (lower > 0.862)
    )
    scores = (
        fraction(hard)
        + 0.21 * fraction(day)
        + 0.34 * lower
        - 0.099 * abs(slopes)
        - 0.016 * (dist - gap)
    )
    order = sorted(np.flatnonzero(useful), key=lambda a: -scores[a])
    if not order:
        return

    # Each shoulder must reach the mapped seal. The short fit starts just
    # behind the last tread. A longer fit requires a clear view to the wall.
    def check(slope, depth, radius, left=None, throat=None):
        # Where the entire strip can be traced to the wall, also
        # measure both flanks. Do not place a narrow walk across a
        # broader clearly visible apron.
        apron = left is not None
        begin = -toe - 0.112 if apron else -0.202
        left = left if apron else radius
        # A rounded lane end may accept a narrower mouth than
        # the open area by the porch. Only flare toward the house.
        u = np.array([radius, -left]) if throat is None else np.array([throat, -throat])
        bias = slope * begin
        if throat is not None:
            bias = np.clip(bias, -0.63, 0.63)
        if apron and (
            max(radius + bias + t, -t + left - bias) > w * 0.5 + 0.024 or abs(bias) > 0.97
        ):
            return
        steps = np.arange(0.06, depth + 2.14, 0.068)[None, :]
        hits = edge(u[:, None] + slope * steps, steps) < -0.178
        if not hits.any(axis=1).all():
            return
        far = steps[0, hits.argmax(axis=1)]
        if far.min() < 0.93 or abs(far[0] - far[1]) > 1.115 * (radius + left):
            return
        if apron and abs(u.mean() + slope * far.mean()) > 0.75 * far.mean():
            return
        middle = (far[0] + far[1]) * 0.5
        if abs(middle - depth) > (1.02 if apron else 0.57):
            return
        corners = [
            point(-left + bias, begin),
            point(radius + bias, begin),
            point(u[0] + slope * far[0], far[0]),
            point(u[1] + slope * far[1], far[1]),
        ]
        quad = np.rint(np.array(corners) * 10).astype("i4")

        def pixels(res):
            i, j = cells(quad * 0.1, res)
            dx, dz = (i + 0.5) * res - x, (j + 0.5) * res - z
            u = dx * nz - dz * nx
            v = dx * nx + dz * nz
            inside = (v > (0.77 - toe if apron else 0.014)) & (edge(u, v) > 0.018)
            return i[inside], j[inside], u[inside], v[inside]

        i, j, u, v = pixels(1)
        if len(i) < 3:
            return
        h = above[j, i]
        low = (h > -0.26) & (h < 0.42)
        if low.mean() < 0.92 or not apron and not low.all():
            return
        if (~low & (v > 1.04 - toe)).any():
            return
        ground = dem[j, i]
        for i1 in range(len(i)):
            steps = np.hypot(u - u[i1], v - v[i1])
            if (abs(ground - ground[i1]) > 0.134 * steps + 0.039).any():
                return
        i, j, u, v = pixels(0.6)
        obs = (i + 2 * j) % 5 != 1
        if obs.sum() < 6 or (~obs).sum() < 2:
            return
        hard, day, leaf, lum = (a[j, i] for a in rgb)
        if leaf[obs].any() or hard[obs].mean() < 0.897 or day[obs].mean() < 0.55:
            return
        if obs.sum() < 11 and not hard[obs].all():
            return
        mid = np.median(lum[obs])
        if mid < 122 or mid > 218 or np.std(lum[obs]) > 45:
            return
        if (lum[obs] > 222).mean() > 0.16:
            return
        for mask in (v < middle * 0.45, v > middle * 0.55, u > slope * v, u <= slope * v):
            pick = mask & obs
            if pick.sum() < 2 or hard[pick].mean() < 0.773:
                return
        # A diagonal can nick a roof or a parked vehicle in a cell whose
        # centre lies outside the rounded polygon. Test the actual walking
        # course and both sides of the viewer's 22 cm clearance separately.
        dx, dz = quad[2:].mean(axis=0) * 0.1 - [x, z]
        length = np.hypot(dx, dz)
        across = np.linspace(-0.22, 0.22, 5)[None, :] / length
        along = np.arange(0.22, length, 0.05)[:, None] / length
        X = x + along * dx + across * dz
        Z = z + along * dz - across * dx
        height = above[Z.astype(int), X.astype(int)]
        if not ((height > -0.26) & (height < 0.42)).all():
            return
        I, J = (X / 0.6).astype(int), (Z / 0.6).astype(int)
        if (rgb[2][J, I] & ((I + 2 * J) % 5 != 1)).any():
            return
        audit = dict(
            start=round(toe + begin, 3),
            toe=round(toe, 3),
            length=round(middle, 3),
            taper=throat is not None,
            width=round((left + radius) / np.sqrt(1 + slope * slope), 3),
            slope=round(float(slope), 5),
            kind=k,
            light=int(mid),
            ground=[len(ground), int(low.sum())],
            colour=[int(obs.sum()), int(hard[obs].sum()), int(day[obs].sum())],
            held=[int((~obs).sum()), int(hard[~obs].sum()), int(leaf[~obs].sum())],
            open=round(0.36 * ((v > 0.02) | (abs(u) > stairs * 0.5)).sum(), 2),
        )
        return [tag, ident, stamp, way, digest, quad.flatten().tolist(), audit]

    for index in order[:3]:
        slope = slopes[index]
        for radius in (0.84, 0.72, 0.61):
            if radius > stairs * 0.5 + 0.102 or radius / np.sqrt(1 + slope * slope) < 0.534:
                continue
            row = check(slope, dist[index], radius)
            if not row:
                continue
            choices = []
            for a in (0.84, 1.26, 1.68, 2.10, 2.52):
                for b in (0.84, 1.26, 1.68, 2.10, 2.52):
                    if a + b < 2.05 or abs(a - b) > 1.30:
                        continue
                    site = check(slope, dist[index], a, b)
                    if site:
                        choices.append(site)
            for a, b in [(1.26, 1.26), (0.84, 1.26), (1.26, 0.84)]:
                if 2 * radius < (a + b) * 0.633:
                    continue
                site = check(slope, dist[index], a, b, radius)
                if site:
                    choices.append(site)
            choices.sort(key=lambda x: -x[6]["open"])
            return choices + [row]


def screen(source, folder, output):
    found = total = 0
    with output.open("w") as out:
        for line in source.open():
            tag, rows = json.loads(line)
            rgb = pigment(photo(tag))
            dem, h = heights(tag, folder)
            # Two missing input cells both have the same sentinel. Their
            # difference is zero, which could masquerade as a clear floor.
            h[dem <= -9990] = np.nan
            for q in rows:
                row = fit(tag, q, rgb, dem, h)
                if row:
                    found += 1
                    for part in row:
                        print(json.dumps(part), file=out)
                total += 1
    print("Checked", total, "steps, proposed", found, flush=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("survey", type=Path, help="2024 survey with dem and dsm directories")
    parser.add_argument("cache", type=Path, help="scratch directory for records and candidates")
    parser.add_argument(
        "--reuse", action="store_true", help="reuse extraction for unchanged source data"
    )
    parser.add_argument("--check", action="store_true", help="compare with the published set")
    args = parser.parse_args()
    cache = args.cache
    cache.mkdir(exist_ok=True, parents=True)
    node = ["node", "--v8-pool-size=1"]
    source = cache / "links.jsonl"
    choices = cache / "choices.jsonl"
    if not args.reuse:

        def available(key):
            if key in {"-2_0", "-2_1"}:
                return False
            name = grid(key)[0] + ".tiff"
            return (
                all((args.survey / d / name).is_file() for d in ("dem", "dsm"))
                and Path("Auckland-data/sheets", key + ".js").is_file()
            )

        pages = sorted(
            p.stem for p in Path("Auckland-data/detail").glob("*.js") if available(p.stem)
        )
        if not pages:
            raise ValueError("No overlapping surveys")
        with source.open("w") as out:
            subprocess.run(
                node + ["scripts/auckland/scan-inner-steps.mjs", "--links"],
                input=json.dumps(pages),
                text=True,
                stdout=out,
                check=True,
            )
    screen(source, args.survey, choices)
    report = cache / "accepted.jsonl"
    table = cache / "links.js"
    subprocess.run(
        node
        + [
            "scripts/auckland/register-inner-steps.mjs",
            choices,
            report,
            table,
            cache / "rejected.jsonl",
            "--links",
        ],
        check=True,
    )
    accepted = [json.loads(line)[6] for line in report.open()]
    if not accepted:
        raise ValueError("No registered links")
    for key in ("colour", "ground", "held"):
        print(key, [sum(v) for v in zip(*(q[key] for q in accepted))])
    print(
        "Walks",
        sum(q["start"] > 0 for q in accepted),
        "open m²",
        round(sum(q["open"] for q in accepted)),
        "probes",
        sum(q["probes"] for q in accepted),
        "max rise",
        max(q["rise"] for q in accepted),
    )
    target = Path("src/auckland/streetscape-step-link-data.js")
    if args.check:
        if table.read_bytes() != target.read_bytes():
            raise ValueError("Published table differs")
    else:
        target.write_bytes(table.read_bytes())


if __name__ == "__main__":
    main()
