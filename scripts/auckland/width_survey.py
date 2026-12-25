"""Measure unrecorded garage hardstands between vegetated shoulders."""
from argparse import ArgumentParser
from collections import Counter
from pathlib import Path
import json
import numpy as np
import rasterio as rio
import shapely as sh
from drive_sides import palette, tiles

# Fit both edges without conditioning on the present shutter width.
CENTRES, WIDTHS = np.meshgrid(np.arange(-2.75, 2.76, .125), np.arange(2.25, 6.16, .25))
CENTRES, WIDTHS = CENTRES.ravel(), WIDTHS.ravel()
LEFT, RIGHT = CENTRES-WIDTHS/2, CENTRES+WIDTHS/2


def profile(t, hard, green, mask):
    # Cumulative counts in wall coordinates, one contribution per
    # source pixel. Permit a narrow transition zone at either edge.
    indices = np.flatnonzero(mask)
    order = indices[t[indices].argsort()]
    position = t[order]
    grey = np.r_[0, hard[order].cumsum()]
    grass = np.r_[0, green[order].cumsum()]

    def rate(channel, a, b, minimum):
        i, j = np.searchsorted(position, (a, b))
        return np.where(j-i >= minimum, (channel[j]-channel[i])/np.maximum(1, j-i), 0)

    l = rate(grass, LEFT-1.29, LEFT-.16, 3)
    r = rate(grass, RIGHT+.16, RIGHT+1.29, 3)
    core = rate(grey, LEFT+.19, RIGHT-.19, 7)
    # Require separate positive support just inside both boundaries.
    a = rate(grey, LEFT+.13, LEFT+1.15, 3)
    b = rate(grey, RIGHT-1.15, RIGHT-.13, 3)
    return np.stack([l, r, core, a, b])


def fraction(values, mask):
    return round(float(values[mask].mean()), 3) if mask.any() else -1


def tally(values, mask):
    return [int((values & mask).sum()), int(mask.sum())]


def response(photo, j, i):
    blue, green, red = photo[j+1, i+1].astype('f4').T
    light = .24*red+.63*green+.13*blue
    excess = (2*green-red-blue)/(1+light)
    grass = (excess > .15) & (green > red+1) & (green > blue+5)
    spread = np.maximum.reduce([red, green, blue])-np.minimum.reduce([red, green, blue])
    grey = (excess < .142) & (spread < 27) & (light > 47) & (light < 233)
    return grey, grass


def page(path, origin):
    with rio.open(path) as dataset:
        assert dataset.crs.to_epsg() == 2193 and dataset.res == (1, 1)
        window = rio.windows.Window(1756000+origin[0]-dataset.bounds.left,
                                    origin[1]+dataset.bounds.top-5919600, 1200, 1200)
        return dataset.read(1, window=window)


def fit(q, photo, dem, dsm):
    x, z, nx, nz, w, station, span = q['face']
    if q.get('drive'):
        bx, bz, half, rim, depth = q['drive']
        dx, dz = bx-x, bz-z
        length = dx*nx+dz*nz
        slope = (dx*nz-dz*nx)/length
        end = min(7.38, length-1.47)
        if end < 5.42 or abs(slope) > .27:
            return
    else:
        slope, end = 0., 6.75

    def cells(step):
        pad = int(np.ceil(12.2/step))
        a, b = int(x/step), int(z/step)
        j, i = np.mgrid[b-pad:b+pad+1, a-pad:a+pad+1].reshape(2, -1)
        u, v = (i+.5)*step, (j+.5)*step
        along = (u-x)*nx + (v-z)*nz
        across = (u-x)*nz - (v-z)*nx
        valid = (along > -5.31) & (along < end+.2) & (abs(across) < 9.8)
        return i[valid], j[valid], u[valid], v[valid], along[valid], across[valid], ((i+3*j)%5 != 4)[valid]

    i, j, _, _, d, raw, train = cells(.6)
    t = raw-d*slope
    grey, grass = response(photo, j, i)
    use = (d > 1.04) & (d < end)
    front = d < (end+1.04)*.5
    if grey[use & train & (abs(t) < 4)].sum() < 16:
        return
    first = profile(t, grey, grass, use & train & front)
    last = profile(t, grey, grass, use & train & ~front)
    score = (first+last)*.5
    quality = .30*score[2]+.23*(score[0]+score[1])+.12*(score[3]+score[4])
    value = quality - .114*abs(first-last).mean(axis=0) - .008*abs(CENTRES)
    ix = value.argmax()
    if quality[ix] < .5:
        return
    # An entirely different station fitting equally well may be the
    # actual car approach or an unrelated path. Keep this ambiguity.
    margin = value[ix]-max(value[abs(CENTRES-CENTRES[ix]) >= .95])
    centre, width = CENTRES[ix], WIDTHS[ix]
    left, right = LEFT[ix], RIGHT[ix]
    old_width = q['drive'][2]*2 if q.get('drive') else w
    new_width = 3.09 if width < 4.19 else 4.96
    old = use & ~train & (abs(t) < old_width*.5)
    new = use & ~train & (abs(t-centre) < new_width*.5)
    old_verge = use & ~train & (abs(t) > old_width*.5+.19) & (abs(t) < old_width*.5+1.16)
    verge = use & ~train & (abs(t-centre) > new_width*.5+.19) & (abs(t-centre) < new_width*.5+1.16)
    checks = [*tally(grey, old), *tally(grey, new), *tally(grass, old_verge), *tally(grass, verge)]

    i, j, px, pz, d, t, train = cells(1.)
    height = dsm[j, i]-dem[j, i]
    available = np.isfinite(height) & (dsm[j, i] > -30) & (dem[j, i] > -30)
    low, high = (height > -.4) & (height < .44), height > 1.84
    drive = (d > 1.12) & (d < end) & (abs(t-d*slope-centre) < new_width*.5-.22)
    body = sh.Polygon(np.array(q['ring']).reshape(-1, 2)*.1)
    interior = (d < -.65) & (d > -4.89) & (abs(t-centre) < new_width*.5-.31)
    on_plan = sh.contains_xy(body, px, pz)
    free = train & drive
    above = train & interior
    if free.sum() < 6 or above.sum() < 5 or not available[free | above].all():
        return
    laser = [fraction(low, free), round(float(height[free].max()), 2),
             fraction(high & on_plan, above), round(float(np.median(height[above])), 2),
             round(float(np.ptp(dem[j, i][free])), 2)]
    checks += [*tally(low, drive & ~train & available), *tally(high & on_plan, interior & ~train & available)]
    return dict(pad=[float(centre), float(width), round(float(quality[ix]), 3), round(float(margin), 3)],
                near=first[:, ix].round(3).tolist(), far=last[:, ix].round(3).tolist(), laser=laser,
                check=checks)


def brightness(q, photo, dem, dsm):
    """Measure neutral paving within a clear portion of the reviewed strip."""
    x, z, nx, nz = q['face'][:4]
    a, b = int(x/.6), int(z/.6)
    j, i = np.mgrid[b-22:b+23, a-22:a+23].reshape(2, -1)
    u, v = (i+.5)*.6, (j+.5)*.6
    d, t = (u-x)*nx+(v-z)*nz, (u-x)*nz-(v-z)*nx
    card = q['selection']
    start, stop = card['paving']
    _, l, r = card['edge']
    area = (d >= start) & (d <= stop) & (t > l+.24) & (t < r-.24)
    if 'grass' in card:
        area &= abs(t-(l+r)*.5-card['grass'][3]) > card['grass'][2]*.5+.085
    grey, _ = response(photo, j, i)
    cells = v.astype(int), u.astype(int)
    height = dsm[cells]-dem[cells]
    low = (height > -.4) & (height < .44) & (dsm[cells] > -30) & (dem[cells] > -30)
    good = area & grey & low
    b, g, r = photo[j[good]+1, i[good]+1].astype('f4').T
    light = (.29*r+.60*g+.11*b)
    train = ((i[good]+3*j[good])%5 != 4)
    if train.sum() < 4 or good.sum()*2 < area.sum():
        raise ValueError('Insufficient clear neutral samples')
    level = int(np.median(light[train])+.5)
    return level, int(train.sum()), light[~train]


def verify(rows, survey):
    # Reproject both final approaches after the finer native review.
    # Only the reserved fifth of the two grids contributes here.
    rasters = tiles(survey)
    counts = Counter()
    for q in json.loads(rows.read_text()):
        key = q['key']
        origin = np.array(key.split('_'), int)*1200
        x, z, nx, nz, _, _, _ = q['face']

        def cells(step):
            pad = int(np.ceil(12.2/step))
            a, b = int(x/step), int(z/step)
            j, i = np.mgrid[b-pad:b+pad+1, a-pad:a+pad+1].reshape(2, -1)
            valid = (i+3*j)%5 == 4
            i, j = i[valid], j[valid]
            u, v = (i+.5)*step, (j+.5)*step
            d = (u-x)*nx+(v-z)*nz
            return j, i, u, v, d

        def approach(p, grid):
            j, i, u, v, d = grid
            dx, dz = p['bx']-p['ax'], p['bz']-p['az']
            length = np.hypot(dx, dz)
            a, b = u+origin[0]-p['ax'], v+origin[1]-p['az']
            side = abs(a*dz-b*dx)/length
            region = (d > 1.04) & (d < min(7.38, dx*nx+dz*nz-1.47))
            return region & (side < p['half']), region & (side > p['half']+.19) & (side < p['half']+1.16)

        grid = cells(.6)
        photo = palette.read_page(key, 1)
        grey, grass = response(photo, grid[0], grid[1])
        for name in ('previous', 'route'):
            core, margin = approach(q[name], grid)
            counts[name+'_cover'] += int((grey & core).sum())
            counts[name+'_total'] += int(core.sum())
            counts[name+'_margin'] += int((grass & margin).sum())
            counts[name+'_outer'] += int(margin.sum())

        grid = cells(1.)
        j, i, u, v, d = grid
        dem, dsm = [page(survey/name/rasters[key], origin) for name in ('dem', 'dsm')]
        ground, top = dem[j, i], dsm[j, i]
        # Only the reserved pixels determine the colour check. All
        # observed heights may veto non-ground pixels for this test.
        light, n, check = brightness(q, photo, dem, dsm)
        if q['selection']['light'] != light:
            raise ValueError(f"{q['id']} expected brightness {light}")
        counts['tone_fit'] += n
        counts['tone_test'] += len(check)
        if len(check):
            counts['tone_sites'] += 1
            counts['tone_error'] += round(abs(float(np.median(check))-light), 2)
        valid = np.isfinite(ground+top) & (ground > -30) & (top > -30)
        low = (top-ground > -.4) & (top-ground < .44)
        use = approach(q['route'], grid)[0] & valid
        counts['low'] += int((low & use).sum())
        counts['approach'] += int(use.sum())
        g = q['now']
        t = (u+origin[0]-g['x'])*nz-(v+origin[1]-g['z'])*nx
        plan = sh.Polygon(np.array(q['ring']).reshape(-1, 2)*.1)
        under = (d < -.65) & (d > -4.89) & (abs(t) < g['w']*.5-.17) & valid
        counts['roof'] += int((under & sh.contains_xy(plan, u, v) & (top-ground > 1.84)).sum())
        counts['interior'] += int(under.sum())
    print(counts)


def run(source, survey, output=None, verify_only=False):
    if verify_only:
        return verify(source, survey)
    if output is None:
        raise ValueError('Specify an output file for the fit')
    rasters = tiles(survey)
    counts = Counter()
    with output.open('w') as out:
        for key, rows in map(json.loads, source.open()):
            if key not in rasters:
                continue
            origin = np.array(key.split('_'), int)*1200

            photo = palette.read_page(key, 1)
            if photo.shape[0] != 2002:
                continue
            dem, dsm = [page(survey/name/rasters[key], origin) for name in ('dem', 'dsm')]
            measured = []
            for row in rows:
                evidence = fit(row, photo, dem, dsm)
                if evidence is None:
                    continue
                counts[row.get('control', 'fits')] += 1
                measured.append(dict(row, **evidence))
            if measured:
                print(json.dumps([key, measured], separators=(',', ':')), file=out)
            counts['pages'] += 1
            if counts['pages'] % 150 == 0:
                print(counts, flush=True)
    print(counts)


if __name__ == '__main__':
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('source', type=Path)
    parser.add_argument('survey', type=Path)
    parser.add_argument('output', type=Path, nargs='?')
    parser.add_argument('--verify-only', action='store_true')
    run(**vars(parser.parse_args()))
