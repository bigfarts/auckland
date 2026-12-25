"""Cross-check bank steps in two strips of the same Auckland LiDAR survey."""

from pathlib import Path
import argparse
import json

import laspy
import numpy as np

from bowling_greens import basis, registered_frames
from bowling_shades import greens


def load(tile, frame):
    lo = np.min([q[1:3] for q in frame], axis=0) - 35
    hi = np.max([q[1:3] for q in frame], axis=0) + 35
    out = []
    with laspy.open(tile, laz_backend=laspy.LazBackend.Lazrs) as file:
        for p in file.chunk_iterator(100000):
            x = np.asarray(p.x) - 1756000
            z = 5919600 - np.asarray(p.y)
            mask = (x >= lo[0]) & (x <= hi[0]) & (z >= lo[1]) & (z <= hi[1])
            if mask.any():
                out.append(np.column_stack([
                    x[mask], z[mask], np.asarray(p.z)[mask], np.asarray(p.classification)[mask],
                    np.asarray(p.number_of_returns)[mask], np.asarray(p.point_source_id)[mask],
                ]))
    if not out:
        raise ValueError("The tile misses these pitches")
    return np.vstack(out)


def transition(t, d, xyz, source):
    # t runs along the original straight edge. Positive d points away
    # from the pitch. Prefer ground-like single returns. A median of
    # the neighbouring level surface removes the flight datum.
    h, code, echoes, flight = xyz[:, 2:].T
    near = (abs(t) < 16) & (echoes == 1) & (flight == source)
    local = near & (d >= -5) & (d < 2.95) & np.isin(code, [1, 2, 3])
    floor = np.median(h[local & (d < -2)])
    local &= abs(h - floor) < .38
    across, y = d[local], h[local] - floor
    # First sustained 9 cm rise. The hypotheses are spaced every
    # 25 mm, with a 20 cm median and a further 75 mm confirmation.
    levels = []
    steps = np.arange(-.4, 2.41, .025)
    for depth in steps:
        band = y[abs(across - depth) <= .1]
        levels.append(np.median(band) if len(band) >= 4 else 0)
    centres = np.flatnonzero(np.convolve(np.array(levels) >= .09, np.ones(4), "valid") == 4)
    if not len(centres):
        raise ValueError(("No sustained step", source))
    step = round(float(steps[centres[0]]), 3)
    crest = y[(across > step+.2) & (across < step+.45)]
    if not .12 <= np.median(crest) <= .28:
        raise ValueError(("Unconfirmed outer level", source, step))
    # Audit the strip again including points excluded from the fit.
    # Never extend the playing perimeter across a building.
    added = near & np.isin(code, [1, 2, 3, 4, 5, 6]) & (d > 0) & (d < step+.08)
    high = added & (h > floor+.3)
    assert added.sum() >= 60 and high.sum() < added.sum()*.01 and not (added & (code == 6)).any()
    # A narrow sample mixes the top and the lower playing side.
    # Keep the full profile for a robust upper estimate by flight.
    rim = h[local & (abs(d-step) < .2)]
    return (step, np.median(crest), added.sum(), high.sum()), rim


def verify(tile):
    records = json.loads(Path(__file__).with_name("open-pitches.json").read_text())
    moves = {int(k): v for row in records for k, v in row.get("laserBanks", {}).items()}
    caps = {int(k): v for row in records for k, v in row.get("capCm", {}).items()}
    assert caps.keys() == moves.keys()
    frames = [r for site in records for r in site["greens"] if r[0] in moves]
    points = load(tile, frames)
    stamps = dict(greens())
    reports = {}
    for fid, x, z, l, w, angle, *_ in frames:
        u, v = ((points[:, :2] - [x, z]) @ basis(angle).T).T
        offsets, rims = [], [[], []]
        for side in range(4):
            if side % 2:
                t, d = u, (2-side)*v - .5*w
            else:
                t, d = v, (1-side)*u - .5*l
            first, a = transition(t, d, points, 2195)
            other, b = transition(t, d, points, 2494)
            rims[0].extend(a)
            rims[1].extend(b)
            # The visible bank has 8 cm between its centre and its
            # outside face. Store the new outside extent to the cm.
            offsets.append(round((first[0]+.08)*100))
            assert abs(first[0] - other[0]) <= .1
            reports[fid, side] = [*first, *other]
        assert offsets == moves[fid], (fid, offsets)
        heights = [np.percentile(samples, 95) for samples in rims]
        assert min(map(len, rims)) >= 300 and abs(heights[0]-heights[1]) < .04
        assert round(np.mean(heights)*100) == caps[fid]
        print(fid, "bank offsets (cm)", offsets, "upper levels (m)", np.round(heights, 3))
    # Compare the second strip with the actual packed frames. Keep
    # the rotation and origin quantisation in this final calculation.
    by_id = {r[0]: r for r in frames}
    old, new = [], []
    for fid, x, z, l, w, angle, *_ in registered_frames(records):
        if fid not in by_id:
            continue
        stamp = stamps[fid]
        assert [round(x*40), round(z*40), round(l*100), round(w*100),
                round(angle*32768/np.pi)] == stamp
        _, cx, cz, length, width, a, *_ = by_id[fid]
        X, Z, L, W, A = stamp
        basis2 = basis(A*np.pi/32768)
        for side in range(4):
            axis = side % 2
            direction = 1 if side < 2 else -1
            n = direction*basis(a)[axis]
            radius = (length, width)[axis]*.5
            test = reports[fid, side][4]
            measured = np.array([cx, cz]) + n*(radius+test)
            estimate = np.array([X*.025, Z*.025]) + direction*basis2[axis]*((L, W)[axis]*.005-.08)
            old.append(abs(test+.08))
            new.append(abs((estimate-measured) @ n))
    stats = np.array(list(reports.values()))
    assert len(new) == len(moves)*4 and max(new) < .12 and min(old) > max(new)
    print("second strip median absolute offset (m)", np.round([np.median(old), np.median(new)], 3),
          "maximum", round(max(new), 3))
    print("crest range (m)", np.round([stats[:, [1, 5]].min(), stats[:, [1, 5]].max()], 3))
    print("added and elevated returns by source", stats[:, [2, 3, 6, 7]].sum(axis=0).astype(int))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("tile", type=Path)
    verify(parser.parse_args().tile)
