"""Survey low paved ground at residential steps. See inner-steps.md."""

from pathlib import Path
import argparse, json, subprocess
import numpy as np
from loading_surfaces import grid, heights, photo
from house_court_fit import cells, pigment


def measure(key, row, colour, dem, above):
    # Work in a wall frame at the door, with v increasing into the yard.
    ident, stamp, x, z, nx, nz, offset, width, toe, stairs, target = row

    def point(u, v):
        return x + nz * u + nx * v, z - nx * u + nz * v

    if target:
        way, digest, k, half, px, pz, tx, tz = target
        dot = nx * tz - nz * tx
        if abs(dot) < 0.84:
            return
        # Intersect each side of the proposed pour with the actual lane
        # edge. An endpoint or bend must still cover the complete return
        # after rounding to the archived coordinates.
        depth = ((px - x) * tz - (pz - z) * tx) / dot - (half - 0.19) / abs(dot)
        tilt = (nz * tz + nx * tx) / dot
        if not toe + 1.43 <= depth <= toe + 10.05:
            return
    else:
        way = digest = k = 0
        depth = toe + 10.8
        tilt = 0

    def samples(u, v):
        X, Z = point(u, v)
        i, j = (X / 0.6).astype(int), (Z / 0.6).astype(int)
        h = above[Z.astype(int), X.astype(int)]
        hard, day, leaf, _ = colour
        seen = (i + 2 * j) % 5 != 1
        return seen, hard[j, i], day[j, i], leaf[j, i], (h > -0.26) & (h < 0.42)

    # Only a handful of steps have a readable strip directly ahead.
    # Screen those first, without touching the withheld colour pixels.
    u = np.array([-0.53, 0, 0.53])[None, :]
    v = np.linspace(toe + 0.09, min(depth - 0.26, toe + 2.74), 7)[:, None]
    seen, hard, day, leaf, low = samples(u, v)
    if (seen & hard).sum() < 0.74 * seen.sum() or (seen & leaf).sum() > 1 or low.mean() < 0.74:
        return
    u = np.linspace(-0.42 * width, 0.42 * width, 13)[None, :] - offset
    X, Z = point(u, -np.array([0.92, 1.66, 2.45])[:, None])
    h = above[Z.astype(int), X.astype(int)]
    if ((h > 2.12) & (h < 35)).mean() < 0.74:
        return

    # For a mapped way, fit the two ends of the abutment separately.
    # Otherwise require the far end to have a visible change of surface.
    pitch = 0.39
    across = (np.arange(-15, 15) + 0.5) * pitch
    u = across[None, :]
    end = depth - u * tilt
    d = np.arange(0.54, depth + abs(tilt) * 5.9 + 1.68, 0.33)[:, None]
    seen, hard, day, leaf, low = samples(u, d)
    proposals = []
    for start in (0, toe - 0.35) if target else (0,):
        if start and toe < 0.98:
            continue
        body = (d > start + 0.12) & (d < end - 0.12)
        obs = body & seen

        def acc(arr):
            return np.cumsum(arr, axis=0)

        n = acc(obs)
        floor = body & (d > 0.82)
        ok = (acc(obs & leaf) == 0) & (acc(obs & hard) >= n * 0.785) & (acc(obs & day) >= n * 0.23)
        ok &= (n >= 3) & (acc(floor & low) >= acc(floor) * 0.79)
        ok &= (abs(offset + u) < width * 0.5 + 0.18) & (end > toe + 0.72)
        if target:
            ok = ok[-1:]
        else:
            ok &= (d >= toe + 3.15) & (d < depth - 1.18)
        cuts = np.diff(np.pad(ok.astype("i1"), ((0, 0), (1, 1))), axis=1)
        index, lo = np.where(cuts == 1)
        hi = np.where(cuts == -1)[1]
        for a, b, i in zip(lo, hi, index):
            if a > 13 or b < 17 or b - a < (4 if target else 7):
                continue
            l, r = (a - 15) * pitch, (b - 15) * pitch
            if start:
                # A narrow tongue ending at the last tread, never a
                # wide slab disconnected from the house wall.
                l, r = max(l, -stairs * 0.61), min(r, stairs * 0.61)
            length = depth if target else d[i, 0] + 0.105
            active = obs[:, a:b] & (d < length + abs(tilt) * 5.9)

            def fraction(mask):
                return (active & mask[:, a:b]).sum() / max(active.sum(), 1)

            if fraction(hard) < 0.85 or fraction(day) < 0.45:
                continue
            if not target:
                cap = seen[i + 1 : i + 6, a:b]
                edge = leaf | ~low | ~hard
                broken = (edge[i + 1 : i + 6, a:b] & cap).sum() / max(cap.sum(), 1)
                if broken < 0.51:
                    continue
            score = (length - start) * (r - l) * (0.7 + fraction(day) * 0.3)
            proposals.append((score, l, r, length, (start if start else -0.115)))
    if not proposals:
        return
    # The colour run can continue beyond a lot limit, neighbouring
    # structure or lane endpoint. Keep a small number of inset widths
    # so a rejected shoulder need not discard the other side as well.
    proposals.sort(reverse=True)

    def check(l, r, end, start):
        corners = np.asarray(
            [point(l, start), point(r, start), point(r, end - tilt * r), point(l, end - tilt * l)]
        )
        q = np.rint(corners * 10).astype("i4")

        def exact(res):
            i, j = cells(q * 0.1, res)
            dx, dz = (i + 0.5) * res - x, (j + 0.5) * res - z
            v = dx * nx + dz * nz
            u = dx * nz - dz * nx
            core = (v > 0.68) & (v < end - tilt * u - (0.265 if target else 0))
            return i[core], j[core], u[core], v[core]

        i, j, u, v = exact(1)
        if len(i) < 5:
            return
        h = above[j, i]
        low = (h > -0.26) & (h < 0.42)
        # A low planter or railing at a short step can disappear in
        # a broad yard average. Reserve the full central opening if
        # even one return is raised beyond the eave allowance.
        if ((abs(u) < 1.12) & (v > 1.04) & (v < toe + 1.26) & (h > 0.74)).any():
            return
        ground = dem[j, i]
        model = np.column_stack([u, v, np.ones_like(v)])
        coeff = np.linalg.lstsq(model, ground, rcond=None)[0]
        slope = np.linalg.norm(coeff[:2])
        error = np.max(abs(model @ coeff - ground))
        if low.mean() < 0.877 or slope > 0.119 or error > 0.163:
            return
        i, j, u, v = exact(0.6)
        seen = (i + 2 * j) % 5 != 1
        hard, day, leaf, lum = (mask[j, i] for mask in colour)
        if seen.sum() < (12 if target else 28) or not (~seen).any():
            return
        if hard[seen].mean() < 0.876 or day[seen].mean() < 0.52 or leaf[seen].any():
            return
        if any(
            mask.sum() < 4 or hard[mask].mean() < 0.74
            for mask in (seen & (u < 0), seen & (u >= 0))
        ):
            return
        value = int(np.median(lum[seen]))
        # Dark, variegated strips can combine unrelated surfaces.
        if value < 131 and np.std(lum[seen]) > 32:
            return
        if not 122 <= value <= 217:
            return
        audit = dict(
            width=round(r - l, 2),
            start=round(start, 2),
            end=round(end, 2),
            toe=round(toe, 2),
            ground=[len(h), int(low.sum())],
            grade=round(slope, 4),
            error=round(error, 3),
            colour=[int(seen.sum()), int(hard[seen].sum()), int(day[seen].sum())],
            held=[int((~seen).sum()), int(hard[~seen].sum()), int(leaf[~seen].sum())],
            light=value,
            open=round(0.36 * ((v > toe + 0.04) | (abs(u) > stairs / 2)).sum(), 2),
            kind=k,
        )
        return [key, ident, stamp, way, digest, q.flatten().tolist(), audit]

    _, l, r, end, start = proposals[0]
    limits = [(l, r)]
    if start <= 0:
        # A shoulder may be reduced by a quarter or a half.
        # Even the smaller rectangles must pass all the checks.
        for f in (0.75, 0.5):
            left, right = min(-0.79, l * f), max(0.79, r * f)
            limits.extend([(left, r), (l, right), (left, right)])
    result = []
    for a, b in limits:
        if b - a < (1.55 if target else 2.68):
            continue
        if not target:
            # Recheck the far boundary of the reduced interval.
            i = round((end - 0.105 - 0.54) / 0.33)
            sub = np.s_[i + 1 : i + 6, (across > a) & (across < b)]
            if (edge[sub] & seen[sub]).sum() < 0.52 * seen[sub].sum():
                continue
        candidate = check(a, b, end, start)
        if candidate:
            result.append(candidate)
    if target and start < 0:
        half = min(0.84, stairs * 0.54)
        candidate = check(max(-half, l), min(half, r), end, max(toe - 0.29, 0.23))
        if candidate:
            result.append(candidate)
    return sorted(result, key=lambda r: -r[6]["open"])


def fit(survey, source, output):
    totals = np.zeros(4, "i4")
    with output.open("w") as out:
        for line in source.open():
            key, rows = json.loads(line)
            colour = pigment(photo(key))
            dem, above = heights(key, survey)
            for q in rows:
                lane = int(q[-1] is not None)
                totals[lane] += 1
                row = measure(key, q, colour, dem, above)
                if row:
                    for item in row:
                        print(json.dumps(item), file=out)
                    totals[2 + lane] += 1
    print("Searched and fitted, internal then lane-connected", totals.tolist(), flush=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("survey", type=Path, help="2024 survey with dem and dsm directories")
    parser.add_argument("cache", type=Path, help="scratch directory for the survey reports")
    parser.add_argument(
        "--check", action="store_true", help="verify instead of writing the published table"
    )
    parser.add_argument(
        "--reuse",
        action="store_true",
        help="keep the extraction and image fits for unchanged sources",
    )
    args = parser.parse_args()
    cache = args.cache
    cache.mkdir(exist_ok=True, parents=True)

    def available(key):
        # The two museum sheets are reserved for separate site work.
        if key in {"-2_0", "-2_1"}:
            return False
        name = grid(key)[0] + ".tiff"
        return (
            all((args.survey / d / name).is_file() for d in ("dem", "dsm"))
            and Path("Auckland-data/sheets", key + ".js").is_file()
        )

    pages = sorted(p.stem for p in Path("Auckland-data/detail").glob("*.js") if available(p.stem))
    if not pages:
        raise ValueError("No overlapping survey and aerial sheets")
    node = ["node", "--v8-pool-size=1"]
    extract = cache / "steps.jsonl"
    choices = cache / "choices.jsonl"
    if not args.reuse:
        (cache / "pages.json").write_text(json.dumps(pages))
        with extract.open("w") as output:
            subprocess.run(
                node + ["scripts/auckland/scan-inner-steps.mjs"],
                input=json.dumps(pages),
                text=True,
                stdout=output,
                check=True,
            )
        fit(args.survey, extract, choices)
    report = cache / "accepted.jsonl"
    rejected = cache / "rejected.jsonl"
    table = cache / "courts.js"
    subprocess.run(
        node + ["scripts/auckland/register-inner-steps.mjs", choices, report, table, rejected],
        check=True,
    )
    rows = [json.loads(line)[6] for line in report.open()]
    if not rows:
        raise ValueError("No registered surfaces")
    print("Homes", len(rows), "lane or path joins", sum(q["kind"] > 0 for q in rows))
    for k in ("colour", "held", "ground"):
        print(k, [sum(c) for c in zip(*(row[k] for row in rows))])
    print(
        "Open m²",
        round(sum(q["open"] for q in rows)),
        "probes",
        sum(q["probes"] for q in rows),
        "largest rise",
        max(q["rise"] for q in rows),
    )
    target = Path("src/auckland/streetscape-inner-court-data.js")
    if args.check:
        if table.read_bytes() != target.read_bytes():
            raise ValueError("Published table differs")
    else:
        target.write_bytes(table.read_bytes())


if __name__ == "__main__":
    main()
