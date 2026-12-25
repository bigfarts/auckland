"""Recover continuous ground between separately modelled entrances."""

from pathlib import Path
import argparse
import json
import subprocess
import numpy as np
from loading_surfaces import grid, heights, photo
from house_court_fit import cells, pigment


def consistent(row, ring, lum, excess, mid):
    # Avoid colour leakage from turf next to a narrow concrete strip.
    # Keep a conservative lightness and tint range around the edges too.
    x, z, tx, tz = row[4:8]
    tip = row[10]

    def samples(poly):
        i, j = cells(poly, 0.6)
        observed = (i + 2 * j) % 5 != 1
        return j[observed], i[observed]

    inside = samples(ring)
    light = lum[inside]
    if mid < 149 or np.std(light) > 22 or np.percentile(light, 15) < 124:
        return False
    if np.median(excess[inside]) > (11 if mid >= 172 else 7):
        return False
    edges = np.roll(ring, -1, axis=0) - ring
    edges /= np.linalg.norm(edges, axis=1)[:, None]
    outward = np.column_stack([edges[:, 1], -edges[:, 0]])
    around = samples(ring + 0.32 * (outward + np.roll(outward, 1, axis=0)))
    fringe = excess[around]
    if (
        np.count_nonzero(fringe > 15) > 1
        or fringe.max() > 21
        or np.percentile(lum[around], 10) < 109
    ):
        return False

    # Some cul-de-sacs are wider in the imagery than the modelled seal.
    # Reject street-coloured extensions rather than continuing paving
    # directly over a turning head. The outboard strip is a colour
    # control only, never an alignment for a new driveway or kerb.
    centre = ring.mean(axis=0)
    along = (x - centre[0]) * tx + (z - centre[1]) * tz + tip
    facing = np.array([tx, tz])
    lateral = np.array([tz, -tx])
    compare = np.array(
        [
            centre + facing * (along + d) + lateral * u
            for d, u in ((2.9, -1.9), (2.9, 1.9), (6.3, 1.9), (6.3, -1.9))
        ]
    )
    return bool(mid >= np.median(lum[samples(compare)]) + 19)


def measure(key, row, rgb, dem, h):
    (
        ident,
        owner,
        road,
        stamp,
        x,
        z,
        tx,
        tz,
        a,
        length,
        tip,
        peer,
        other,
        b,
        run,
        u,
        v,
        du,
        dv,
        side,
        drive,
        gap,
        cx,
        cz,
        nx,
        nz,
    ) = row
    # A 2017 footprint can remain on an empty site. Require actual returns
    # over the centres of both homes. This check has no say in their shape.
    for X, Z in {(cx, cz), (nx, nz)}:
        roof = h[int(Z) - 2 : int(Z) + 3, int(X) - 2 : int(X) + 3]
        if np.count_nonzero((roof > 1.9) & (roof < 15)) < 21:
            return
    parallel = dv > 0.787
    if parallel:
        # Keep the measured margins a little below the original paths.
        # When the private approaches diverge, follow their actual sides.
        tip2 = v + du * (b - 0.22)
        end = min(tip - 0.08, tip2)

        def right(d):
            return u + (du * (d - v) - b + 0.22) / dv

        if right(end) < a + 0.35:
            return
    else:
        end = tip - 0.08

        def right(d):
            return u + 1.64

    def at(U, V):
        return x + tz * side * U + tx * V, z - tx * side * U + tz * V

    def local(X, Z):
        return side * ((X - x) * tz - (Z - z) * tx), (X - x) * tx + (Z - z) * tz

    # Fast rejection along the common throat. The same held pixels stay
    # out of this screen and every shape comparison below.
    v0 = min(-1.48, end - 0.96)
    vf = min(end, 0.14)
    D = np.linspace(v0, vf, 10)[:, None]
    fractions = np.linspace(0.12, 0.88, 6)[None, :]
    U = a + fractions * (right(D) - a - 0.22)
    X, Z = at(U, D)
    i, j = (X / 0.6).astype(int), (Z / 0.6).astype(int)
    obs = (i + 2 * j) % 5 != 1
    hard, day, green, lum, excess = rgb
    y = h[Z.astype(int), X.astype(int)]
    if (
        obs.sum() < 15
        or hard[j, i][obs].mean() < 0.76
        or green[j, i][obs].mean() > 0.04
        or ((y > -0.25) & (y < 0.41)).mean() < 0.86
    ):
        return

    def candidate(start, lo=0.33, cross=None, finish=end):
        # Common source of error near kerbs is a short bright sidewalk
        # with grass immediately behind it. Require a deeper clear return.
        if -start > length - 0.27 or finish - start < 2.47:
            return
        if parallel and dv * (start - v) + du * (right(start) - u) < 0.16 - run:
            return
        near = right(start) if cross is None else cross
        far = right(finish) if cross is None else cross
        if min(near, far) < lo + 0.68 or max(near, far) > 6.4:
            return
        uv = [(lo, start), (near, start), (far, finish), (lo, finish)]
        if side < 0:
            uv = [uv[i] for i in (1, 0, 3, 2)]
        quad = np.rint(np.array([at(U, V) for U, V in uv]) * 10).astype("i4")
        ring = quad * 0.1
        i, j = cells(ring, 0.6)
        U, V = local((i + 0.5) * 0.6, (j + 0.5) * 0.6)
        if not len(U):
            return
        # Count fresh support only in the gap, outside both existing
        # strips. Count held pixels on that same subset.
        active = (np.abs(U) < a) & (V < tip)
        active |= (np.abs((U - u) * dv - (V - v) * du) < b) & ((V - v) * dv + (U - u) * du < 0.16)
        new = ~active
        if new.sum() < 10:
            return
        obs = (i + 2 * j) % 5 != 1
        pick = new & obs
        if pick.sum() < 7 or (~obs & new).sum() < 2:
            return
        if green[j[obs], i[obs]].any() or excess[j[obs], i[obs]].max() > 15:
            return
        if not hard[j[pick], i[pick]].all() or day[j[pick], i[pick]].mean() < 0.59:
            return
        if hard[j[obs], i[obs]].mean() < 0.94:
            return
        L = lum[j[pick], i[pick]]
        mid = np.median(L)
        if mid < 131 or mid > 211 or L.std() > 25 or L.min() < 102:
            return
        for side_of in (U < (lo + near) * 0.5, V < (start + finish) * 0.5):
            for mask in (side_of, ~side_of):
                selected = obs & mask
                if selected.sum() < 2 or hard[j[selected], i[selected]].mean() < 0.786:
                    return

        k, l = cells(ring, 1)
        if len(k) < 4:
            return
        floors = dem[l, k]
        low = h[l, k]
        if (floors < 0.43).any() or low.min() < -0.25 or low.max() > 0.145:
            return
        steps = np.hypot(k[:, None] - k, l[:, None] - l)
        if (np.abs(floors[:, None] - floors) > 0.155 * steps + 0.043).any():
            return
        # Check the footprint against tall cells and vegetation. The raster
        # centre alone can miss a narrow intrusion just inside a corner.
        t = np.linspace(0.04, 0.96, 10)[None, :]
        along = np.linspace(0.04, 0.96, 17)[:, None]
        U = lo + (near * (1 - along) + far * along - lo) * t
        V = start + (finish - start) * along
        X, Z = at(U, V)
        H = h[Z.astype(int), X.astype(int)]
        if H.max() > 0.145 or H.min() < -0.25:
            return
        I, J = (X / 0.6).astype(int), (Z / 0.6).astype(int)
        if (green[J, I] & ((I + 2 * J) % 5 != 1)).any():
            return
        withheld = ~obs & new
        audit = dict(
            kind="drive" if drive else "parallel" if parallel else "corner",
            light=int(mid),
            consistent=consistent(row, ring, lum, excess, int(mid)),
            ground=len(k),
            maximum=round(float(max(H.max(), low.max())), 3),
            fit=[
                int(pick.sum()),
                int(hard[j[pick], i[pick]].sum()),
                int(day[j[pick], i[pick]].sum()),
            ],
            held=[
                int(withheld.sum()),
                int(hard[j[withheld], i[withheld]].sum()),
                int(green[j[withheld], i[withheld]].sum()),
            ],
            otherGreen=int(green[j[~obs], i[~obs]].sum()),
            open=round(float(new.sum() * 0.36), 2),
            width=round(0.5 * (near + far) - lo, 3),
            length=round(finish - start, 3),
        )
        return [key, ident, owner, road, stamp, peer, other, quad.flatten().tolist(), audit]

    # Test conservative rounded overlaps into the existing approaches.
    # A short angled drive beside a walk extended to a curved sidewalk
    # admits a fuller hardstand only with support across the extra width.
    choices = []
    for depth in (1.44, 1.98, 2.64, 3.36, 4.16, 5.12, 6.27, 7.57):
        if parallel:
            proposal = candidate(-depth)
            if proposal:
                choices.append(proposal)
            if drive and gap > 1.23 and tip > 1:
                for left in (-1.08, -0.59):
                    proposal = candidate(-depth, left, u + 0.12, min(tip + 0.35, v))
                    if proposal:
                        choices.append(proposal)
        else:
            if -depth > v - b + 0.05:
                continue
            for left in (-1.04, -0.29, 0.28):
                for back in (1.32, 2.18, 3.06):
                    proposal = candidate(-depth, left, u + back)
                    if proposal:
                        choices.append(proposal)
    return sorted(choices, key=lambda c: -c[-1]["open"])


def screen(source, survey, output):
    sites = proposals = 0
    with output.open("w") as out:
        for line in source.open():
            key, items = json.loads(line)
            image = photo(key)
            blue, veg, red = image.astype("i2").transpose(2, 0, 1)
            rgb = (*pigment(image), 2 * veg - red - blue)
            dem, h = heights(key, survey)
            h[dem <= -9990] = -9999
            for item in items:
                rows = measure(key, item, rgb, dem, h)
                sites += 1
                if rows:
                    for row in rows:
                        print(json.dumps(row), file=out)
                    proposals += 1
    print("Checked", sites, "proposed", proposals, flush=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("survey", type=Path, help="2024 survey with dem and dsm directories")
    parser.add_argument("cache", type=Path, help="temporary directory for records and proposals")
    parser.add_argument("--check", action="store_true", help="compare with the published table")
    args = parser.parse_args()
    cache = args.cache
    cache.mkdir(exist_ok=True, parents=True)

    def available(key):
        if key in {"-2_0", "-2_1"}:
            return False
        name = grid(key)[0] + ".tiff"
        return (
            all((args.survey / d / name).is_file() for d in ("dem", "dsm"))
            and Path("Auckland-data/sheets", key + ".js").is_file()
        )

    pages = sorted(p.stem for p in Path("Auckland-data/detail").glob("*.js") if available(p.stem))
    if not pages:
        raise ValueError("No overlapping surveys")
    node = ["node", "--v8-pool-size=1"]
    source = cache / "pairs.jsonl"
    with source.open("w") as out:
        subprocess.run(
            node + ["scripts/auckland/scan-apron-pairs.mjs"],
            input=json.dumps(pages),
            text=True,
            stdout=out,
            check=True,
        )

    fits = cache / "proposals.jsonl"
    screen(source, args.survey, fits)
    accepted = cache / "accepted.jsonl"
    table = cache / "aprons.js"
    subprocess.run(
        node
        + [
            "scripts/auckland/register-apron-pairs.mjs",
            fits,
            accepted,
            table,
            cache / "rejected.jsonl",
        ],
        check=True,
    )
    rows = [json.loads(line) for line in accepted.open()]
    if not rows:
        raise ValueError("No observed joins")
    for k in ("fit", "held"):
        print(k, [sum(v) for v in zip(*(q[-1][k] for q in rows))])
    print(
        "Projected gap area",
        round(sum(q[-1]["fresh"] for q in rows), 2),
        "m²",
        "probes",
        sum(q[-1]["probes"] for q in rows),
        "max rise",
        max(q[-1]["rise"] for q in rows),
    )
    target = Path("src/auckland/streetscape-shared-apron-data.js")
    if args.check:
        if table.read_bytes() != target.read_bytes():
            raise ValueError("Published table differs")
    else:
        target.write_bytes(table.read_bytes())


if __name__ == "__main__":
    main()
