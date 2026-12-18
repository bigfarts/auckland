"""Narrow urban two-way seals which run over independently mapped footways.

Only measure specified problem corridors. Regeneration uses the same cache
and whole-way stationing as roadwidth.py. Output is a separate AKRW1 patch
against *current* widths, following the main regional pass.
"""
import argparse
import csv
from pathlib import Path
import numpy as np
from roadwidth_survey import survey, ways
from roadwidth import Fit, MIN_CONFIDENCE, batches, locate, save, segments


def evaluate(fit, paths, size, n, w, o, q, g, d, c, v):
    """Test native grade, colour and mapped sidewalk clearance separately."""
    fit.clear = len(paths)
    if len(n) < 4 or fit.clear < size*.50:
        return
    old = .01*fit.prior
    m = np.where(paths > 0, paths, np.inf).min(axis=1)
    fit.mapped = float(np.mean(m < np.inf))
    fit.reason = 'clear'
    if fit.mapped < .72 or np.mean(m < old*.5+.18) < .38:
        return

    # The patched width must work symmetrically throughout the entire way.
    # Favour the upper quartile plus half an edge sample to retain shoulders.
    # Preserve a two-way minimum and the main pass's maximum reduction.
    fit.measured = float(np.quantile(w, .75))
    target = max(5.45, fit.measured+.125, old-4.06)
    fit.reason = 'little gain'
    if target > old-1.1:
        return

    grade = (abs(g-w) < 1.03) & (abs(o-d) < .61)
    photo = (abs(c-w) < 1.19) & (abs(o-v) < .83)
    credible = (q > .59) | ((q > .31) & grade & photo)
    supported = credible & (grade | photo) & (abs(o) < .98) & (abs(w-target) < 1.23)
    wide = (w > target+1.) & ((q > .65) | (grade & photo))
    fit.agreement = float(np.mean(supported))
    fit.used = int(n[supported].sum())
    fit.reason = 'variable'
    if wide.any() or fit.agreement < .5 or supported.sum() < 3:
        return
    fit.offset = float(np.mean(o[supported]))
    # Bounded agreement score, not a probability. Test how often the
    # inferred seal is sufficient, mapped footways are outside the seal,
    # confident aligned sections repeat and BOTH isolated returns fit.
    room = np.mean(m > target*.5+.155)
    upper = np.mean(w < target+.86)
    both = np.mean((g < target+.97) & (c < target+.97))
    fit.confidence = float((room + upper + fit.agreement + both) * .25)
    fit.reason = 'uncertain'
    if fit.confidence < MIN_CONFIDENCE or room < .75 or abs(fit.offset) > .6:
        return
    fit.proposed = round(target*100)
    fit.reason = 'supported'


def continue_short(roads, fits, short):
    # At a change of tags OSM sometimes splits a continuous two-way
    # carriageway. A short fragment with both paths and an independent
    # grade fit can substantiate the same seal up to the next junction.
    accepted = [f for f in fits if f.proposed]
    for fit in fits:
        if fit.fid not in short or fit.proposed:
            continue
        road = roads[fit.fid]
        ends = {}
        for other in accepted:
            past = roads[other.fid]
            if road.name != past.name or road.kind != past.kind or road.width != past.width:
                continue
            for i in (0,-1):
                for j in (0,-1):
                    if not np.array_equal(road.xy[i], past.xy[j]):
                        continue
                    a = road.xy[1 if i==0 else -2] - road.xy[i]
                    b = past.xy[1 if j==0 else -2] - past.xy[j]
                    if a @ b < -.974*np.linalg.norm(a)*np.linalg.norm(b):
                        ends[other.fid] = other
        if len(ends) != 1:
            continue
        neighbour, = ends.values()
        w, g, o, n, quality = short[fit.fid]
        target = neighbour.proposed*.01
        if abs(w-target) > .32 or abs(g-target) > .49:
            continue
        fit.measured = w
        fit.used = n
        fit.offset = o
        fit.mapped = fit.agreement = 1.
        fit.confidence = min(neighbour.confidence, quality)
        fit.reason = 'continuation'
        fit.proposed = neighbour.proposed


def measure(root, roads):
    result = []
    short = {}
    for group, blocks, points in batches(roads):
        data = survey(root, points)
        found = segments(blocks, data)
        if found is None:
            continue
        owner, n, means = found
        prior = np.array([r.width*.01 for r in group], 'f4')[owner]
        width, centre, score, _ = locate(means, prior)
        zero = np.zeros_like(means[0])
        grade, axis = locate((means[0], zero, zero, zero), prior)[:2]
        colour, line = locate((zero, means[1], zero, zero), prior)[:2]
        for j, road in enumerate(group):
            a, b = blocks[j]
            sel = owner == j
            fit = Fit(road.fid, road.name, road.width, road.flags, float(road.length))
            evaluate(fit, data.path[a:b][data.clear[a:b]], b-a,
                     *(v[sel] for v in (n, width, centre, score, grade, axis, colour, line)))
            if fit.reason == 'short' and road.length <= 66 and fit.clear >= (b-a)*.70:
                right = data.path[a:b][data.clear[a:b]]
                if (sel.sum() and n[sel].sum() >= 20 and (right > 0).mean() > .98
                        and (right < road.width*.005+.2).mean() > .65):
                    mask = sel & (score >= .61) & (abs(centre) < .8)
                    mask &= (abs(centre-axis) < .23) & (abs(width-grade) < .52)
                    if mask.sum() == sel.sum():
                        # All clear sections share these two independent
                        # returns and both mapped boundaries.
                        short[road.fid] = (float(np.mean(width[sel])), float(np.mean(grade[sel])),
                                           float(np.mean(centre[sel])), int(n[sel].sum()),
                                           float((1.+np.mean(score[sel]))*.5))
            result.append(fit)
    continue_short(roads, result, short)
    return sorted(result, key=lambda x:x.fid)


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('root', type=Path)
    cli.add_argument('output', type=Path)
    cli.add_argument('--ways', required=True, help='Comma-separated OSM way IDs')
    cli.add_argument('--baseline', type=Path, help='Prior widths.npy if already installed')
    cli.add_argument('--report', type=Path)
    args = cli.parse_args()
    codes = None
    if args.baseline:
        base = np.load(args.baseline, allow_pickle=False)
        codes = {int(fid):(int(w), int(flags)) for fid, w, flags in base}
    roads = ways(args.root, ids=set(map(int, args.ways.split(','))), codes=codes)
    fits = measure(args.root, roads)
    save(args.output, roads, fits)
    if args.report:
        with args.report.open('w', newline='', encoding='utf-8') as file:
            writer = csv.DictWriter(file, fieldnames=Fit.__annotations__)
            writer.writeheader()
            for fit in fits:
                writer.writerow(vars(fit))


if __name__ == '__main__':
    main()
