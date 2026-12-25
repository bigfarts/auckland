"""Find visible paving between the end of a garden walk and a public footway."""

import argparse, json, subprocess
from pathlib import Path
import numpy as np
from house_court_fit import cells, pigment
from loading_surfaces import grid, heights, photo


def survey(row, rgb, dem, surface):
    ident, stamp, cm, x, z, tx, tz, half, gap, road, target, kind = row
    end = cm * 0.01

    def point(u, v):
        return x + tz * u + tx * v, z - tx * u + tz * v

    # Require a visible continuation both before the gap and across it.
    # Do not accept a strip that disappears under a car, hedge or bank.
    X, Z = point(
        np.linspace(-half, half, 11)[None, :], np.arange(-1.12, end + 0.18, 0.08)[:, None]
    )
    I, J = X.astype(int), Z.astype(int)
    h = surface[J, I]
    if not ((h > -0.26) & (h < 0.36) & (dem[J, I] > 0.4)).all():
        return
    cells1 = np.unique(J * 1200 + I)
    j, i = np.divmod(cells1, 1200)
    if len(cells1) < 2:
        return
    ground = dem[j, i]
    distance = np.hypot(i[:, None] - i, j[:, None] - j)
    if (np.abs(ground[:, None] - ground) > 0.16 * distance + 0.041).any():
        return

    # Short gaps can be only one aerial pixel wide. Check the complete
    # transition including one metre of the existing private walk.
    w = half - 0.031
    corners = np.array(
        [point(u, v) for u, v in ((-w, -1), (w, -1), (w, end + 0.48), (-w, end + 0.48))]
    )
    i, j = cells(corners, 0.6)
    dx, dz = (i + 0.5) * 0.6 - x, (j + 0.5) * 0.6 - z
    v = dx * tx + dz * tz
    span = (v >= 0) & (v <= end + 0.12)
    obs = (i + 2 * j) % 5 != 1
    if obs.sum() < 4 or obs.all() or not (span & obs).any():
        return
    hard, day, leaf, light = (a[j, i] for a in rgb)
    if leaf[obs].any() or hard[obs].mean() < 0.91 or day[obs].mean() < 0.63:
        return
    if not hard[span & obs].all() or light[obs].std() > 31 or light[obs].min() < 91:
        return
    if (light[obs] > 218).mean() > 0.19 or np.median(light[obs]) < 118:
        return
    # The cell centres above can miss a grass edge or the corner of a bed.
    A, B = (X / 0.6).astype(int), (Z / 0.6).astype(int)
    seen = ((A + 2 * B) % 5 != 1) & (np.abs(np.linspace(-half, half, 11)[None, :]) < 0.37)
    if (rgb[2][B, A] & seen).any() or rgb[0][B, A][seen].mean() < 0.83:
        return
    return {
        "fit": [int(obs.sum()), int(hard[obs].sum()), int(day[obs].sum())],
        "held": [int((~obs).sum()), int(hard[~obs].sum()), int(leaf[~obs].sum())],
        "heights": len(ground),
        "maximum": round(float(h.max()), 3),
    }


def screen(source, survey_dir, output):
    seen = fits = 0
    with output.open("w") as out:
        for line in source.open():
            key, rows = json.loads(line)
            rgb = pigment(photo(key))
            dem, h = heights(key, survey_dir)
            for row in rows:
                seen += 1
                audit = survey(row, rgb, dem, h)
                if audit:
                    fits += 1
                    print(json.dumps([key, *row, audit]), file=out)
    print("Checked", seen, "proposed", fits, flush=True)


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
    source = cache / "ends.jsonl"
    with source.open("w") as out:
        subprocess.run(
            node + ["scripts/auckland/scan-walk-ends.mjs"],
            input=json.dumps(pages),
            text=True,
            stdout=out,
            check=True,
        )

    fits = cache / "proposals.jsonl"
    screen(source, args.survey, fits)
    accepted = cache / "accepted.jsonl"
    table = cache / "ends.js"
    subprocess.run(
        node
        + [
            "scripts/auckland/register-walk-ends.mjs",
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
        "Length added",
        round(sum((q[3] - 16) * 0.01 for q in rows), 2),
        "m",
        "probes",
        sum(q[-1]["probes"] for q in rows),
        "max rise",
        max(q[-1]["rise"] for q in rows),
    )
    target = Path("src/auckland/streetscape-walk-end-data.js")
    if args.check:
        if table.read_bytes() != target.read_bytes():
            raise ValueError("Published table differs")
    else:
        target.write_bytes(table.read_bytes())


if __name__ == "__main__":
    main()
