"""Measure kerb-to-kerb widths for residential street ways.

Run after producing the unmodified widths.npy, 1 m bare-earth/height
caches and .6 m aerial cache. The output is an optional patch, not a
replacement for widths.npy. Report rows include rejected measurements.

    python roadwidth.py CACHE PATCH.npz --sheet=-1_-1 --report SAMPLE.csv
    python roadwidth.py CACHE PATCH.npz --all --report ALL.csv --laser LAS_FOLDER

LAS_FOLDER is optional. If supplied, the ambiguous swale check reads NZTM
LAS/LAZ ground points using laspy and lazrs. For a revised survey after
installation, pass --baseline REVIEW/before/widths.npy from the first patch.

For a separate network build, call apply(tags, path) after reconcile().
Reprofile the affected sheets to rebuild their full buffered kerb rings.
"""
import argparse
import csv
import math
import time
from collections import Counter, defaultdict
from dataclasses import asdict, dataclass
from pathlib import Path

import numpy as np

import roadwidth_laser
from roadwidth_survey import EXCLUDE, SPACING, STEP, frame, stations, survey, ways

# Positive distance is away from the centre line, independently per side.
D = np.arange(1.5, 8.75, STEP, dtype='f4')
WIDTH = D[:,None] + D[None,:]
OFFSET = (D[None,:] - D[:,None]) * .5
MIN_CONFIDENCE = .76


def evidence(data):
    """Edge responses sampled outwards on the right and left.

    Weight the terrain more heavily than the colour. The kerb usually
    survives in the filtered ground model under parked cars and trees.
    Responses are bounded before pooling so a wall, bright bonnet or
    driveway does not dominate the many less distinct kerb observations.
    """
    def both(values):
        # Include 2 m across the centre for the innermost stencil.
        mid = values.shape[1] // 2
        return np.stack([values[:,mid+8::-1], values[:,mid-8:]], axis=1).astype('f4')

    def at(profile, distance):
        start = 8 + round((D[0] + distance) / STEP)
        return profile[:,:,start:start+len(D)]

    h = both(data.ground) * .02
    ground = (h.min(axis=2) > -280) & (h.max(axis=2) < 600)
    h[:,:,1:-1] = .5*h[:,:,1:-1] + .25*(h[:,:,:-2] + h[:,:,2:])
    # The gutter is a shallow valley just inside the kerb. Combine
    # curvatures at two scales and the change in crossfall, cancelling
    # the incline of the traffic lanes on banked and sloping streets.
    inner = at(h,-.75) - at(h,-1.75)
    lip = at(h,1.) - at(h,0.)
    outer = at(h,2.25) - at(h,1.25)
    sharp = at(h,-1.25) + at(h,.75) - 2*at(h,-.25)
    broad = (at(h,-1.75) + at(h,1.25) - 2*at(h,-.25)) * .5
    bend = np.clip((sharp+broad)*.5, -.05, .1)
    rise = np.clip(lip - .78*inner - .22*outer, -.05, .11)
    weight = np.clip((.23 - np.maximum(abs(inner),abs(lip)))*13., 0., 1.)
    grade = (bend*.75 + rise*.25) / .064 * weight * ground[:,:,None]

    blue, green, red = map(both, data.colour.transpose(2,0,1))
    y = .13*blue + .58*green + .29*red
    excess = green - .48*blue - .52*red
    objects = both(data.obstacle)
    # Obstructions are encoded as sqrt(128 * height in metres). Exclude
    # dark and bright clipping, not whole blocks lying in partial shadow.
    occ = np.maximum(np.maximum(at(objects,-.75),at(objects,.25)), at(objects,.75))
    visible = np.clip((11.-occ)*.28, 0., 1.)
    bright = np.maximum(np.maximum(at(y,-.75),at(y,.25)),at(y,.75))
    dark = np.minimum(np.minimum(at(y,-.75),at(y,.25)),at(y,.75))
    visible *= np.clip((200.-bright)*.045,0.,1.) * np.clip((dark-24.)*.05,0.,1.)
    edge = np.clip((at(y,.25)-at(y,-.75))/(8.+.094*at(y,-.75)), -.78, 1.2)
    crest = np.clip((2*at(y,0)-at(y,-.75)-at(y,.75))/(11.+.12*at(y,-.75)), -.6, 1.2)
    verge = np.clip((at(excess,1.)-at(excess,-1.))/7, -.7, 1.15)
    image = (edge*.75 + crest*.38 + verge*.42) * visible

    # A parallel mapped sidewalk bounds the seal. Its verge can be
    # several metres wide, so distance to the sidewalk is not a width.
    gap = data.path[:,:,None] - D
    path = np.where(data.path[:,:,None] > 0,
                    .045*np.exp(-((gap-1.3)/.8)**2) - np.clip((.68-gap)*1.25, 0.,1.3), 0)
    mapped = np.exp(-((data.kerb[:,:,None]-D)/.48)**2)
    mapped *= data.kerb[:,:,None] > 0
    return grade, image, mapped, path


@dataclass
class Fit:
    fid: int
    name: str
    prior: int
    flags: int
    length: float
    measured: float = 0.
    offset: float = 0.
    confidence: float = 0.
    used: int = 0
    clear: int = 0
    agreement: float = 0.
    mapped: float = 0.
    limit: int = 1550
    reason: str = 'short'
    proposed: int = 0
    drainage: str = ''
    laser_sections: int = 0


def sections(blocks, data):
    """Independent, roughly 30 m sections away from junction flares."""
    for k, (i,j) in enumerate(blocks):
        cuts = i + np.rint(np.linspace(0, j-i, max(1, round((j-i)/20)) + 1)).astype('i4')
        for a,b in zip(cuts, cuts[1:]):
            select, = np.nonzero(data.clear[a:b])
            if len(select) < 8:
                continue
            yield k, a + select


def segments(blocks, data):
    owners, indices, counts = [], [], []
    for k, rows in sections(blocks,data):
        owners.append(k)
        counts.append(len(rows))
        indices.append(rows)
    if not indices:
        return
    n = np.array(counts)
    start = n.cumsum() - n
    rows = np.concatenate(indices)
    def pool(x):
        return np.add.reduceat(x[rows],start,axis=0) / n.astype('f4')[:,None,None]
    return np.array(owners), n, tuple(pool(x) for x in evidence(data))


def locate(components, prior):
    grade, image, mapped, path = components
    # Optimise the two edges together. A little centreline uncertainty
    # is ordinary. A change of several metres is often a different
    # carriageway, an island, or the outer edge of a private driveway.
    score = grade + .78*image + path + 1.5*mapped
    joint = score[:,0,:,None] + score[:,1,None,:] - .12*abs(OFFSET)**1.3
    joint -= .009*(WIDTH-prior[:,None,None])**2
    k = joint.reshape(len(score), -1).argmax(axis=1)
    idx = np.column_stack(np.unravel_index(k,WIDTH.shape))
    def value(x, shift=0):
        i = np.clip(idx+shift, 0, len(D)-1)
        return np.take_along_axis(x, i[:,:,None], 2)[:,:,0]
    peak = value(score)
    left, right = value(score,-1), value(score,1)
    curvature = np.maximum(2*peak-left-right, .001)
    adjust = .5*np.clip((right-left)/curvature, -1., 1.)
    snapped = value(mapped)
    # The blurred rise across a 1 m cell is slightly outside the kerb
    # face. Preserve the actual projected coordinate of a mapped kerb.
    edge = D[idx] + STEP*adjust - .07*(1.-snapped)
    width = edge.sum(axis=1)
    offset = (edge[:,1]-edge[:,0])*.5
    other = np.max(np.where(abs(D[None,None,:] - D[idx][:,:,None]) > .85, score, -2.), axis=2)
    # This is a bounded evidence score, not a statistical probability.
    level = np.clip(peak / .91, 0., 1.)
    distinct = np.clip((peak-other) / .47, 0., 1.)
    physical = np.clip((value(grade) + snapped*1.5) / .67, 0., 1.)
    reliability = (.34*level + .32*distinct + .34*physical).min(axis=1)
    reliability[(idx.min(axis=1)==0) | (idx.max(axis=1)==len(D)-1)] = 0
    return width, offset, reliability, snapped.min(axis=1)


def weighted_median(a, weight):
    order = np.argsort(a)
    total = np.cumsum(weight[order])
    return a[order[np.searchsorted(total, total[-1]*.5)]]


def consensus(fit, data, block, width, offset, reliability, mapped, n):
    i,j = block
    fit.clear = int(data.clear[i:j].sum())
    if not len(width):
        return
    # A single value must remain valid on every sheet containing this
    # way. Keep the old width for asymmetric, shifting or ambiguous roads.
    capable = (reliability >= .6) & (abs(offset) <= 1.45)
    fit.reason = 'weak'
    if not np.any(capable):
        return
    weight = reliability**2 * n * capable
    centre = weighted_median(width, weight)
    support = capable & (abs(width - centre) <= .68)
    fit.used = int(n[support].sum())
    fit.agreement = float(weight[support].sum() / weight.sum())
    weight *= support
    weight /= weight.sum()
    fit.measured = float(width @ weight)
    fit.offset = float(offset @ weight)
    fit.mapped = float(mapped @ weight)
    # Count repeated agreement in independent sections. Do not award
    # that support to a short approach or a genuinely changing width.
    scatter = math.sqrt(float((width-fit.measured)**2 @ weight))
    repeated = min(1.,max(0.,(support.sum()-2)/3)) * min(1.,max(0.,(.36-scatter)/.18))
    quality = 1. - (1.-float(reliability @ weight)) * (1.-.38*repeated)
    coverage = fit.used / fit.clear
    fit.confidence = min(1., float(quality * (.70 + .30*fit.agreement) * (.62 + .38*coverage)
                                   * min(1., .61 + fit.used/44)))
    change = fit.measured - fit.prior*.01
    if fit.used < 12 or fit.clear < (j-i)*.36:
        fit.reason = 'sparse'
    elif fit.agreement < .76 or coverage < .59:
        fit.reason = 'variable'
    elif abs(fit.offset) > .96 or abs(offset) @ weight > 1.05:
        fit.reason = 'asymmetric'
    elif fit.confidence < MIN_CONFIDENCE:
        fit.reason = 'uncertain'
    elif not 4.66 <= fit.measured <= 15.5 or not -4.06 <= change <= 3.85:
        fit.reason = 'range'
    elif (fit.measured < 4.9 or change > 3.2) and fit.confidence < .86:
        fit.reason = 'range'
    else:
        path = data.path[i:j][data.clear[i:j]]
        # Width changes are symmetric in the packed network. Check the
        # resulting clearance at the original centreline, not the fitted
        # centre, before accepting a wider carriageway.
        rank = int(fit.clear*.17)
        near = np.partition(np.where(path > 0, path, np.inf), rank, axis=0)[rank].min()
        if np.isfinite(near):
            fit.limit = max(fit.prior, math.floor((float(near)-.42)*200))
        proposed = round(fit.measured*100)
        if proposed > fit.limit + 90:
            fit.reason = 'sidewalk'
        else:
            fit.reason = 'supported'
            fit.proposed = min(proposed,fit.limit)


def measure(group, blocks, data):
    fits = [Fit(r.fid,r.name,r.width,r.flags,float(r.length)) for r in group]
    sections = segments(blocks,data)
    if sections is None:
        return fits
    owners, n, means = sections
    observations = locate(means, np.array([r.width*.01 for r in group],'f4')[owners])
    breaks = np.searchsorted(owners, np.arange(len(group)+1))
    for j,fit in enumerate(fits):
        a,b = breaks[j:j+2]
        consensus(fit, data, blocks[j], *(col[a:b] for col in observations), n[a:b])
        fit.drainage = roadwidth_laser.inspect(fit,data,blocks[j])
    return fits


def connect(roads, fits):
    """Remove small steps where a through street has multiple OSM IDs.

    Require independently measured evidence on *each* side of the
    join. Equal names alone are insufficient, as are adjacent fragments
    of the same name with different road class, heading, or width.
    """
    ends = defaultdict(list)
    pooled = defaultdict(list)
    for fit in fits:
        if not fit.proposed or not fit.name:
            continue
        road = roads[fit.fid]
        ends[tuple(road.xy[0])].append((road, fit, 1))
        ends[tuple(road.xy[-1])].append((road, fit, -1))
    for pairs in ends.values():
        if len(pairs) != 2:
            continue
        (a, first, u), (b, second, v) = pairs
        if (a.fid == b.fid or a.name != b.name or a.kind != b.kind
                or abs(first.proposed-second.proposed) > 52):
            continue
        def inward(way, sign):
            point = 3. if sign > 0 else way.length - 3.
            return sign * frame(way, [point])[0,2:]
        if inward(a,u) @ inward(b,v) < -.92:
            pooled[a.fid].append(second)
            pooled[b.fid].append(first)
    smooth = {}
    for fit in fits:
        if fit.fid not in pooled:
            continue
        neighbours = [fit, *pooled[fit.fid]]
        weights = [min(54, r.used)*r.confidence for r in neighbours]
        target = round(np.average([r.proposed for r in neighbours], weights=weights))
        smooth[fit.fid] = max(fit.prior-406, min(fit.limit, target, fit.prior+385))
    for fit in fits:
        if not fit.proposed:
            continue
        fit.proposed = smooth.get(fit.fid, fit.proposed)
        if abs(fit.proposed - fit.prior) < 30:
            fit.proposed = 0
            fit.reason = 'similar'


def batches(roads, batch_size=6200):
    def order(r):
        x,z = r.xy[len(r.xy)//2]
        return x//4800, (z+4800)//7200, x//1200, z//1200, r.fid
    group, bounds, rows = [], [], []
    n = 0
    for way in sorted(roads.values(), key=order):
        p = stations(way)
        if n and n + len(p) > batch_size:
            yield group, bounds, np.vstack(rows)
            group, bounds, rows = [], [], []
            n = 0
        group.append(way)
        bounds.append((n,n+len(p)))
        n += len(p)
        rows.append(p)
    if rows:
        yield group, bounds, np.vstack(rows)


def estimate(root, roads, detail=None, laser=None):
    started = time.monotonic()
    fits = []
    n = 0
    active = {key:r for key,r in roads.items() if r.length >= 31.5}
    for i,(group, bounds, points) in enumerate(batches(active)):
        profiles = survey(root,points,detail)
        fits.extend(measure(group,bounds,profiles))
        n += len(points)
        if i == 0 or (i+1) % 30 == 0 or len(fits)==len(active):
            print(f'{len(fits)} / {len(active)} ways, {n} profiles in {time.monotonic()-started:.1f}s', flush=True)
    connect(roads, fits)
    confirmed = roadwidth_laser.refine(roads,fits,laser)
    if confirmed:
        connect(roads,confirmed)
    return sorted(fits, key=lambda fit:fit.fid)


def affected(ways):
    # Conservative candidate set. The roadbed encoder retains segments
    # inside a 24 m collar, including those crossing a sheet at a corner.
    from common import SPAN
    keys = set()
    for way in ways:
        for (x,z),(xx,zz) in zip(way.xy,way.xy[1:]):
            for i in range(math.floor((min(x,xx)-24.1)/SPAN), 1+math.floor((max(x,xx)+24.1)/SPAN)):
                for j in range(math.floor((min(z,zz)-24.1)/SPAN), 1+math.floor((max(z,zz)+24.1)/SPAN)):
                    keys.add((i,j))
    return sorted(keys)


def save(path, roads, fits):
    changes = [f for f in fits if f.proposed]
    fields = [[f.fid,f.prior,f.proposed,f.flags,round(10000*f.confidence),f.used] for f in changes]
    rows = np.asarray(fields, dtype='<u4').reshape(-1,6)
    keys = np.asarray(affected(roads[f.fid] for f in changes), dtype='<i4').reshape(-1,2)
    path = Path(path)
    path.parent.mkdir(exist_ok=True,parents=True)
    tmp = path.with_suffix('.npz.part')
    with tmp.open('wb') as stream:
        np.savez_compressed(stream, schema='AKRW1', rows=rows, keys=keys)
    tmp.replace(path)
    print('Outcomes', dict(Counter(r.reason for r in fits)))
    print('Patch',len(rows),'changes on',len(keys),'candidate sheets')


def patch(file):
    with np.load(file, allow_pickle=False) as p:
        if str(p['schema']) != 'AKRW1':
            raise ValueError('Unknown road width archive format')
        a = p['rows']
        keys = p['keys']
    if a.dtype != '<u4' or a.ndim != 2 or a.shape[1] != 6:
        raise ValueError('Invalid road width archive')
    ids = a[:,0]
    if np.any(ids[1:] <= ids[:-1]):
        raise ValueError('Road IDs must be sorted and unique')
    return a, [tuple(map(int,key)) for key in keys]


def apply(tags, file):
    """Apply an archive to network.py's *in-memory* dictionary.

    Validate the entire baseline first. Re-running is safe. Neither side
    flags nor any other attribute is changed when replacing a width.
    """
    rows, _ = patch(file)
    updates = {}
    for record in rows:
        fid, old, new, flags, score, used = map(int,record)
        if (flags & EXCLUDE or not flags & 128 or not 466 <= new <= 1550 or
                abs(new-old) < 30 or not -406 <= new-old <= 385 or not 7600 <= score <= 10000 or used < 12):
            raise ValueError(f'Invalid residential road measurement on way {fid}')
        if fid not in tags or tags[fid][0] not in (old,new) or tags[fid][1] != flags:
            raise ValueError(f'Stale road patch on way {fid}. Regenerate against baseline widths.')
        if tags[fid][0] != new:
            updates[fid] = [new, flags]
    tags.update(updates)
    return len(updates)


def main():
    cli = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    cli.add_argument('root', type=Path)
    cli.add_argument('output', type=Path)
    cli.add_argument('--report', type=Path, help='Detailed CSV including abstentions')
    cli.add_argument('--detail', type=Path, help='Optional fallback folder of packed .6 m aerial pages')
    cli.add_argument('--laser',type=Path,help='Optional classified NZTM LAS/LAZ folder for swale checks')
    cli.add_argument('--baseline',type=Path,help='Unmodified widths.npy if the cache already has a patch')
    selection = cli.add_mutually_exclusive_group(required=True)
    selection.add_argument('--all',action='store_true')
    selection.add_argument('--sheet', action='append', help='Sheet key, e.g. --sheet=-1_-1. Repeatable.')
    selection.add_argument('--id', action='append', type=int, help='OSM way ID. Repeatable.')
    args = cli.parse_args()
    keys = {tuple(map(int, key.split('_'))) for key in args.sheet} if args.sheet else None
    codes = None
    if args.baseline:
        base = np.load(args.baseline,allow_pickle=False)
        codes = {int(fid):(int(w),int(flags)) for fid,w,flags in base}
    roads = ways(args.root, keys, set(args.id) if args.id else None, codes)
    print('Urban two-way street candidates',len(roads),flush=True)
    fits = estimate(args.root, roads, args.detail, args.laser)
    save(args.output, roads, fits)
    if args.report:
        with args.report.open('w', newline='', encoding='utf-8') as file:
            writer = csv.DictWriter(file, fieldnames=Fit.__annotations__)
            writer.writeheader()
            for fit in fits:
                writer.writerow({k:round(v,4) if isinstance(v, float) else v for k,v in asdict(fit).items()})


if __name__ == '__main__':
    main()
