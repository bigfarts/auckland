"""Test possible garage positions against native cell centres, preserving
one fifth of each raster for subsequent independent checks."""
from argparse import ArgumentParser
from collections import Counter
import gzip
import json
from pathlib import Path
import sys
import numpy as np
import shapely as sh
from width_survey import tiles, palette, page


def options(q):
    """Candidate centre and door width in metres."""
    w = q['face'][4]
    if q['sign']:
        for width in [2.65, 4.92]:
            for margin in [.42, .72, 1.02, 1.32, 1.62, 1.92, 2.22]:
                if width+margin <= q['available']-.045:
                    t = (w*.5-margin-width*.5)*q['sign']
                    yield round(t*20)/20, width
    else:
        for width in (2.65, min(4.92, np.floor((w-.73)*20)/20)):
            if width != 2.65 and width < 4.45:
                continue
            for t in [0., -.3, .3, -.6, .6]:
                if abs(t)*2+width+.56 <= w:
                    yield t, width


def grid(x, z, nx, nz, t0, length, spacing):
    a = int((x+nz*t0+nx*length*.5)/spacing)
    b = int((z-nx*t0+nz*length*.5)/spacing)
    pad = int((length*.5+11)/spacing)+1
    j, i = np.mgrid[b-pad:b+pad+1, a-pad:a+pad+1].reshape(2, -1)
    u, v = (i+.5)*spacing-x, (j+.5)*spacing-z
    d, t = u*nx+v*nz, u*nz-v*nx
    keep = (d > -5.46) & (d < length) & (abs(t-t0) < 8)
    return j[keep], i[keep], d[keep], t[keep], (i[keep]+3*j[keep]) % 5 != 4


def colour(photo, j, i):
    blue, green, red = photo[j+1, i+1].astype('f4').T
    light = .24*red+.63*green+.13*blue
    spread = np.maximum.reduce([red, green, blue])-np.minimum.reduce([red, green, blue])
    leaf = ((green-red > 3) & (green-blue > 5)) | ((green-blue > 16) & (green-red > -3))
    grey = (~leaf) & (spread < 26) & (light > 46) & (light < 232)
    return light, leaf, grey


def rates(good, mask):
    return (mask & good).sum(axis=1) / np.maximum(1, mask.sum(axis=1))


def count(good, mask):
    return [int((good & mask).sum()), int(mask.sum())]


def analyse(q, photo, dem, dsm):
    x, z, nx, nz, w, reach, rim = q['face']
    bx, bz = q['end']
    t0 = q['t0']
    length = (bx-x)*nx+(bz-z)*nz
    skew = ((bx-x)*nz-(bz-z)*nx-t0)/length
    if length < 5.92 or abs(skew) > .223:
        return
    candidates = list(options(q))
    if not candidates:
        return
    centre, width = np.array(candidates).T[:, :, None]
    half = np.minimum(2.48, width*.5+.22)
    j, i, d, t, train = grid(x, z, nx, nz, t0, length, .6)
    light, green, grey = colour(photo, j, i)
    along = (d > 1.02) & (d < length-1.17)
    use = along & train
    if (grey & use).sum() < 13:
        return
    offset = t-d*skew-centre
    core = abs(offset) < half-.241
    field = use & core
    paved, lawn = rates(grey, field), rates(green, field)
    ok = (paved >= .605) & (lawn <= .261)
    if not ok.any():
        return
    left = use & (offset > -half-1.62) & (offset < -half-.15)
    right = use & (offset < half+1.62) & (offset > half+.15)
    a, b = rates(green, left), rates(green, right)
    contrast = rates(grey, left | right)
    first = 1.02+(length-2.19)*.33
    last = 1.02+(length-2.19)*.67
    near = rates(grey, field & (d < first))
    mid = rates(grey, field & (d >= first) & (d <= last))
    far = rates(grey, field & (d > last))
    edges = np.minimum(rates(grey, field & (offset < -.529)),
                       rates(grey, field & (offset > .529)))
    side = np.minimum(a, b)
    mineral = np.minimum.reduce([near, mid, far])
    ok &= (mineral >= .352) & (edges > .42)
    ok &= ((np.maximum(a, b) >= .183) | (contrast < .52))
    if not ok.any():
        return
    aj, ai, ad, at, fit = grid(x, z, nx, nz, t0, length, 1.)
    ground = dem[aj, ai]
    top = dsm[aj, ai]
    if np.minimum(ground, top).min() < -30:
        return
    height = top-ground
    high = height > 2.04
    low = (height < .431) & (height > -.4)
    inside = (ad < -.57) & (ad > -5.19) & (abs(at-centre) < width*.5-.105)
    ramp = (ad > 1.19) & (ad < length-1.14) & (abs(at-ad*skew-centre) < half-.283)
    roof = rates(high, inside & fit)
    clear = rates(low, ramp & fit)
    apron = rates(low, ramp & fit & (ad < 3.32))
    lip = rates(high, inside & fit & (ad > -1.96))
    peaks = np.max((ramp & fit)*height, axis=1)
    ok &= (clear >= .573) & (apron >= .33) & (lip >= .5) & (roof >= .836) & (peaks < 3.91)
    if not ok.any():
        return
    score = .284*paved + .124*mineral + .125*edges + .111*(a+b) + .069*side + \
        .086*clear + .082*roof - .062*contrast - .015*abs(centre[:, 0]-t0)
    plan = sh.Polygon(np.asarray(q['ring']).reshape(-1, 2)*.1)
    if not plan.is_valid:
        return
    for k in np.argsort(-score):
        if not ok[k]:
            continue
        t1, door = candidates[k]
        h = door*.5-.081
        footprint = sh.Polygon([(x+nz*(t1+v)-nx*s, z-nx*(t1+v)-nz*s)
                                for v,s in [(-h,.12), (-h,4.98), (h,4.98), (h,.12)]])
        if not plan.contains(footprint):
            continue
        core_fit = field[k] & grey
        if core_fit.sum() < 12:
            continue
        tone = int(np.median(light[core_fit])+.5)
        layer = height[inside[k] & fit]
        slope = np.ptp(ground[ramp[k] & fit])/length
        if slope > .163 or np.median(layer) < 2.53 or not 78 <= tone <= 225:
            continue
        rank = [score[k],paved[k],lawn[k],near[k],mid[k],far[k],edges[k],a[k],b[k],contrast[k]]
        laser = [clear[k],apron[k],roof[k],lip[k],peaks[k],slope,np.median(layer),np.ptp(layer)]
        metric = lambda row: [round(float(v),3) for v in row]
        return dict(q, t=t1, width=door, tone=tone, rank=metric(rank), laser=metric(laser))


def verify(q, origin, photo, dem, dsm):
    """Count support on the final rendered route using the reserved cells."""
    g, p = q['garage'], q['route']
    x, z = (g['x'], g['z'])-origin
    nx, nz = g['nx'], g['nz']
    dx, dz = p['bx']-p['ax'], p['bz']-p['az']
    length = dx*nx+dz*nz
    skew = (dx*nz-dz*nx)/length
    half = p['half']
    j, i, d, t, train = grid(x, z, nx, nz, 0, length, .6)
    along = ~train & (d > 1.02) & (d < length-1.17)
    offset = abs(t-d*skew)
    strip = along & (offset < half-.241)
    sides = along & (offset > half+.15) & (offset < half+1.62)
    _, green, hard = colour(photo, j, i)
    result = count(hard, strip)+count(hard, sides)+count(green, strip)+count(green, sides)
    j, i, d, t, train = grid(x, z, nx, nz, 0, length, 1.)
    inside = ~train & (d < -.57) & (d > -5.19) & (abs(t) < g['w']*.5-.105)
    ramp = ~train & (d > 1.19) & (d < length-1.14) & (abs(t-d*skew) < half-.283)
    height = dsm[j, i]-dem[j, i]
    low = (height > -.4) & (height < .431)
    return result+count(low, ramp)+count(height > 2.04, inside)


def validate(source, survey):
    rows = sorted(json.loads(source.read_text()), key=lambda q: q['key'])
    sheets = tiles(survey)
    key = None
    support = []
    for q in rows:
        if key != q['key']:
            key = q['key']
            origin = np.array(key.split('_'), int)*1200
            photo = palette.read_page(key, 1)
            dem, dsm = [page(survey/k/sheets[key], origin) for k in ('dem', 'dsm')]
        support.append(verify(q, origin, photo, dem, dsm))
    counts = np.array(support).reshape(len(rows), 6, 2)
    rates = counts[:, :, 0]/np.maximum(counts[:, :, 1], 1)
    fields = ['hard strip', 'hard shoulders', 'green strip', 'green shoulders', 'low approach', 'roof']
    for label, (covered, n) in zip(fields, counts.sum(axis=0)):
        print(f'{label}: {covered}/{n} cells')
    known = (counts[:, :2, 1] > 0).all(axis=1)
    print('Hard response greater inside the approach:',
          int(((rates[:, 0] > rates[:, 1]) & known).sum()), 'of', int(known.sum()))
    print('Of', len(rows), 'sites, no test cells by field:', (counts[:, :, 1] == 0).sum(axis=0))


def run(source, survey):
    sheets = tiles(survey)
    stats = Counter()
    for key, items in map(json.loads, gzip.open(source, 'rt')):
        if key not in sheets:
            continue
        origin = np.array(key.split('_'), int)*1200
        photo = palette.read_page(key, 1)
        if photo.shape[0] != 2002:
            continue
        dem, dsm = [page(survey/k/sheets[key],origin) for k in ('dem', 'dsm')]
        for q in items:
            control = q.get('reference')
            stats['reference' if control else 'sites'] += 1
            offer = analyse(q, photo, dem, dsm)
            if offer:
                print(json.dumps(dict(offer,key=key),separators=(',',':')))
                stats['control' if control else 'front' if q['sign'] else 'wing'] += 1
        stats['pages'] += 1
        if not stats['pages'] % 100:
            print(stats, file=sys.stderr)
    print(stats, file=sys.stderr)


if __name__ == '__main__':
    p = ArgumentParser(description=__doc__)
    p.add_argument('source', type=Path)
    p.add_argument('survey', type=Path)
    p.add_argument('--verify-only', action='store_true')
    args = p.parse_args()
    (validate if args.verify_only else run)(args.source, args.survey)
