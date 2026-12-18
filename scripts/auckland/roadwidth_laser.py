"""Disambiguate an apparent road edge from a drainage swale or path.

Optional input is the public Auckland 2024 NZTM point cloud (LAS or LAZ),
as distributed by OpenTopography and LINZ. Keep the original classified
points, intensity, return number and source strip. Only files intersecting
an ambiguous widening are decompressed. This pass never widens a road.

    https://doi.org/10.5069/G9HH6H8T
    https://doi.org/10.5069/G9M906V9
"""
from collections import defaultdict

import numpy as np
from scipy.ndimage import gaussian_filter1d
from scipy.spatial import cKDTree

from common import E, N
from roadwidth_survey import STEP, frame


def inspect(fit, profiles, block):
    """Screen only exceptional, unverified widening proposals.

    A ditch beyond a grass berm produces two repeatable low points in
    bare earth, even when the actual seal is much narrower. A row of
    concrete driveways can also look like a continuous parking lane in
    60 cm imagery. Check for grass *inside* the fitted edges. Under full
    canopy look instead for unusually steep drops on both sides.
    """
    if fit.proposed <= fit.prior or fit.measured < 7.5 or fit.mapped >= .3:
        return ''
    a,b = block
    rows = np.flatnonzero(profiles.clear[a:b]) + a
    mid = profiles.ground.shape[1] // 2
    sign = np.array([[-1,1]])
    radius = fit.measured*.5 + sign*fit.offset

    def at(field, shift):
        index = mid + sign*np.rint((radius+shift)/STEP).astype('i4')
        return field[rows[:,None],index].astype('f4')

    descent = (at(profiles.ground,-2.5) - at(profiles.ground,-.5))*.02
    steep = float(np.median(descent.mean(axis=1)))
    if steep < .049:
        return ''
    surface = profiles.obstacle
    visible = np.maximum(at(surface,-.75),at(surface,-2.)) < 8
    canopy = surface[rows,mid] > 21
    if (steep >= .13 and np.median(descent,axis=0).min() >= .099 and
            canopy.mean() > .45 and visible.mean() < .25):
        return 'concealed'
    delta = at(profiles.colour,-1.25) - profiles.colour[rows,None,mid]
    green = delta[:,:,1] - .48*delta[:,:,0] - .52*delta[:,:,2]
    vegetation = ((green > 7) & visible).mean()
    excess = np.median(green)
    if vegetation > .08 and excess > 1.4:
        return 'grass' if vegetation > .14 and excess > 2.4 else 'inspect'
    return ''


def ground_cloud(roads, folder):
    """Read class 2 ground returns in the road frame, once per tile."""
    import laspy

    groups = defaultdict(list)
    for file in sorted([*folder.glob('*.las'), *folder.glob('*.laz')]):
        with laspy.open(file, laz_backend=laspy.LazBackend.Lazrs) as src:
            head = src.header
            ax,az = head.mins[0]-E, N-head.maxs[1]
            bx,bz = head.maxs[0]-E, N-head.mins[1]
            targets = {}
            for fid,way in roads.items():
                xmin,zmin = way.xy.min(axis=0) - 10.
                xmax,zmax = way.xy.max(axis=0) + 10.
                if xmin < bx and xmax > ax and zmin < bz and zmax > az:
                    targets[fid] = (xmin,zmin,xmax,zmax)
            if not targets:
                continue
            for chunk in src.chunk_iterator(250000):
                valid = np.flatnonzero((chunk.classification==2) & (chunk.intensity>0))
                if not len(valid):
                    continue
                x = np.asarray(chunk.x)[valid] - E
                z = N - np.asarray(chunk.y)[valid]
                for fid,(xmin,zmin,xmax,zmax) in targets.items():
                    use = (x>=xmin) & (x<xmax) & (z>=zmin) & (z<zmax)
                    if not use.any():
                        continue
                    p = chunk[valid[use]]
                    data = np.column_stack([x[use], z[use], p.intensity,
                                            np.asarray(p.return_number), p.point_source_id])
                    groups[fid].append(data.astype('f4'))
            print('Ground intensity', file.name, len(targets), 'nearby ways', flush=True)
    for fid,items in groups.items():
        cloud = np.vstack(items)
        way = roads[fid]
        arc = np.arange(0,way.length,.2)
        base = frame(way,arc)
        dist,index = cKDTree(base[:,:2]).query(cloud[:,:2])
        use = dist < 9.5
        points = cloud[use]
        section = base[index[use]]
        delta = points[:,:2]-section[:,:2]
        lateral = np.sum(delta * section[:,2:],axis=1)
        station = arc[index[use]] - delta[:,0]*section[:,3] + delta[:,1]*section[:,2]
        yield fid, np.column_stack([station,lateral,points[:,2:]]).astype('f4')


def reflectance(data):
    # Normalize against nearby asphalt for each flight strip and return
    # order. A ground return under branches can be much fainter than a
    # first return from the same surface. No global intensity threshold.
    _,d,intensity,order,strip = data.T
    raw = np.log(np.maximum(intensity,1.))
    core = abs(d) < 1.25
    result = raw - np.median(raw[core] if core.any() else raw)
    key = 32*strip + order
    for group in np.unique(key):
        mask = key == group
        inside = core & mask
        if inside.sum() >= 14:
            result[mask] = raw[mask] - np.median(raw[inside])
    return result


def transition(x,y):
    """Find a sustained material transition in 20 cm intensity bins."""
    index = np.floor((x+1.)/.2).astype('i4')
    use = (index>=0) & (index<52)
    index = index[use]
    if len(index) < 180:
        return
    counts = np.bincount(index,minlength=52)
    good = counts >= 4
    valid = np.flatnonzero(good)
    if len(valid) < 20:
        return
    start = counts.cumsum() - counts
    values = y[use][np.argsort(index)]
    medians = [np.median(values[start[j]:start[j]+counts[j]]) for j in valid]
    a = np.interp(np.arange(52),valid,medians)
    high = np.clip(np.percentile(a[14:40],86),.44,.88)
    v = gaussian_filter1d(np.clip((a-.055)/high,0.,1.),.7)
    k = np.arange(12,44)
    inside = np.mean([v[k-j-1] for j in range(5)],axis=0)
    outside = np.mean([v[k+j] for j in range(5)],axis=0)
    broad = np.mean([v[k+j] - v[k-j-1] for j in range(4,8)],axis=0)
    support = np.mean([good[k+j] for j in range(-5,5)],axis=0)
    quality = (.77*(outside-inside) + .23*broad) * np.minimum(1,support*1.18)
    # Penalize responses beyond an earlier bright shoulder. This avoids
    # switching to a sidewalk after already leaving the dark asphalt.
    score = quality - .32*np.maximum.accumulate(inside)
    j = np.argmax(score)
    if j==0 or j==len(k)-1:
        return
    curvature = max(.001,2*score[j]-score[j+1]-score[j-1])
    shift = .5*np.clip((score[j+1]-score[j-1])/curvature,-1.,1.)
    # The transition starts just inside the seal in mixed returns.
    radius = (k[j]+shift)*.2 - 1 + .08
    if quality[j] > .43 and score[j] > .32 and inside[j] < .40 and outside[j] > .49:
        return radius,quality[j]


def sections(way, cloud):
    """Yield station, seal width, signed centre and weaker edge score."""
    if len(cloud) < 500:
        return
    s,d = cloud[:,:2].T
    intensity = reflectance(cloud)
    # Independent sections starting clear of the two end flares. Missing
    # tiles count against coverage, even if every visible section agrees.
    count = max(2,round((way.length-16)/20))
    stations = np.linspace(8,way.length-8,count+1)
    for a,b in zip(stations,stations[1:]):
        mask = (s>=a) & (s<b)
        if mask.sum() < 350:
            continue
        pos,ref = d[mask],intensity[mask]
        right = transition(-pos,ref)
        left = transition(pos,ref)
        if not right or not left:
            continue
        centre = .5*(left[0]-right[0])
        if abs(centre) <= 1.45:
            yield .5*(a+b),left[0]+right[0],centre,min(left[1],right[1])


def measurement(way, fit, cloud):
    count = max(2,round((way.length-16)/20))
    samples = [row[1:] for row in sections(way,cloud)]
    if len(samples) < 3:
        return
    widths,offsets,quality = np.asarray(samples).T
    repeat = abs(widths-np.median(widths)) < .62
    n = int(repeat.sum())
    coverage = n/count
    agreement = n/len(samples)
    if n < 3 or coverage < .5 or agreement < .75 or widths[repeat].std() > .34:
        return
    width = float(np.median(widths[repeat]))
    offset = float(np.median(offsets[repeat]))
    level = float(np.median(quality[repeat]))
    # Require both independently found seal edges well inside the two
    # drainage valleys, and preserve the original archive acceptance bounds.
    inset = (fit.measured-width)*.5 - abs(fit.offset-offset)
    proposed = round(width*100)
    if (inset < .4 or fit.measured-width < 2. or abs(offset) > 1. or
            level < .52 or proposed < max(480,fit.prior-406) or
            proposed > min(fit.limit,fit.prior+385) or proposed >= fit.proposed):
        return
    confidence = .68 + .13*min(1.,(level-.42)/.28) + .12*coverage + .07*agreement
    return width,offset,min(fit.confidence,confidence),n


def refine(roads, fits, folder=None):
    """Resolve suspected swales after continuity and before serialization."""
    pending = {f.fid:f for f in fits if f.drainage and f.proposed > f.prior}
    if not pending:
        return []
    confirmed = []
    if folder is not None:
        if not folder.is_dir():
            raise FileNotFoundError(folder)
        targets = {fid:roads[fid] for fid in pending}
        for fid,cloud in ground_cloud(targets,folder):
            fit = pending[fid]
            result = measurement(roads[fid],fit,cloud)
            if result is None:
                continue
            fit.measured,fit.offset,fit.confidence,fit.laser_sections = result
            fit.proposed = round(fit.measured*100)
            fit.reason = 'laser'
            confirmed.append(fit)
            del pending[fid]
    for fit in pending.values():
        # In a concealed swale or clear interior grass, the terrain
        # evidence cannot justify the proposed widening by itself.
        if fit.drainage in ('concealed','grass'):
            fit.proposed = 0
            fit.reason = 'swale'
    return confirmed
