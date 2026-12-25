"""Fit closed, ground-supported circular tanks from DSM and photo evidence."""
import argparse
from collections import Counter, defaultdict
import importlib
import json
from pathlib import Path

import numpy as np
import rasterio as rio
from scipy.optimize import least_squares
from shapely import Point, Polygon, STRtree
from replacement_sites import photo

catalogue = importlib.import_module('roof-wing').catalogue
parser = argparse.ArgumentParser()
parser.add_argument('work', type=Path)
parser.add_argument('survey', type=Path)
parser.add_argument('--pbf', type=Path)
opt = parser.parse_args()
work = opt.work


def facilities(pbf):
    import osmium
    from pyproj import Transformer

    tags = [('man_made', k) for k in ('storage_tank', 'reservoir_covered', 'water_tower')]
    tags += [('building', k) for k in ('storage_tank', 'water_tank', 'reservoir', 'water_tower')]
    ways = []
    for r in osmium.FileProcessor(str(pbf), osmium.osm.WAY).with_filter(osmium.filter.TagFilter(*tags)):
        if not 5 <= len(r.nodes) <= 155 or r.nodes[0].ref != r.nodes[-1].ref:
            continue
        attrs = {k: v for k, v in r.tags if k in ('man_made', 'building', 'content', 'substance',
            'name', 'water', 'waterway', 'diameter', 'height', 'material', 'colour')}
        ways.append((r.id, attrs, [n.ref for n in r.nodes]))
    ids = {i for _, _, seq in ways for i in seq}
    transform = Transformer.from_crs(4326, 2193, always_xy=True)
    points = {}
    for r in osmium.FileProcessor(str(pbf), osmium.osm.NODE).with_filter(osmium.filter.IdFilter(ids)):
        p = r.location
        if 174.2 < p.lon < 175.67 and -37.46 < p.lat < -35.91:
            e, n = transform.transform(p.lon, p.lat)
            points[r.id] = [round(e - 1756000, 2), round(5919600 - n, 2)]
    return [[k, t, [points[j] for j in seq]] for k, t, seq in ways if all(j in points for j in seq)]


def circle(path):
    xy = np.array(path, float).reshape(-1, 2) * .1
    if not 7 <= len(xy) <= 110:
        return
    width = np.ptp(xy, axis=0)
    area = Polygon(xy).area / np.prod(width)
    if width.min() < max(2.5, .77 * width.max()) or not .61 <= area <= .85:
        return
    # The source may be a simplified photogrammetric ring with uneven angles.
    eq = np.column_stack((2 * xy, np.ones(len(xy))))
    c = np.linalg.lstsq(eq, (xy ** 2).sum(1), rcond=None)[0][:2]
    d = np.linalg.norm(xy - c, axis=1)
    r = d.mean()
    deviation = abs(d - r)
    a = np.arctan2(*((xy - c).T))
    arc = np.abs(np.angle(np.exp(1j * (a - np.roll(a, 1)))))
    if deviation.max() > .05*r + .12 or deviation.mean() > .022*r + .05 or arc.max() > 1.35:
        return
    return (*c, r)


def match(key, cx, cz, r, ways, polygons, tree):
    x, z = np.array(key.split('_'), int) * 1200 + [cx, cz]
    centre = Point(x, z)
    disc = centre.buffer(r)
    hits = []
    for j in tree.query(disc):
        geom = polygons[j]
        if not geom.is_valid or not .54 < geom.area / disc.area < 1.76:
            continue
        overlap = geom.intersection(disc).area
        ratio = overlap / (geom.area + disc.area - overlap)
        if ratio < .42:
            continue
        fid, tags, _ = ways[j]
        hits.append((ratio, fid, tags))
    if len(hits) == 1 and hits[0][0] >= .56:
        return hits[0]


def outline(x, z, high, mask, r, special):
    """Fit horizontal transitions in four-neighbour samples. Require distributed coverage."""
    pairs = []
    for axis in (0, 1):
        valid = mask & np.roll(mask, 1, axis)
        k = valid & (high != np.roll(high, 1, axis))
        pairs.extend(zip(x[k] - (axis == 1)*.5, z[k] - (axis == 0)*.5))
    if len(pairs) < 12:
        return
    xy = np.array(pairs)
    def dist(c):
        return np.hypot(xy[:, 0] - c[0], xy[:, 1] - c[1])
    def fun(c):
        return dist(c) - c[2]
    c = np.array([0., 0., r])
    for scale in (.9, .42, .25):
        c = least_squares(fun, c, loss='soft_l1', f_scale=scale).x
    keep = abs(fun(c)) <= .58
    if keep.sum() < max(11, r * 1.7):
        return
    xy = xy[keep]
    c = least_squares(fun, c, loss='soft_l1', f_scale=.24).x
    residual = np.median(abs(fun(c)))
    occupied = np.unique(np.floor(np.arctan2(xy[:, 0]-c[0], xy[:, 1]-c[1])*6/np.pi))
    if len(occupied) < 7 or residual > .33:
        return
    if np.hypot(*c[:2]) > (3.05 if special else min(2.5, r*.25)) or abs(c[2]-r) > .12*r+.25:
        return
    if special:
        if not 5.65 <= c[2] <= 6.6:
            return
    # DSM cells across an edge include high-side returns even when
    # their centres are outside the roof. Use the source diameter and
    # the symmetric change of centre only. Check the observed expansion.
    expansion = c[2] - r
    if expansion < -.35 or expansion > 1.07:
        return
    if np.hypot(*c[:2]) < .35:
        c[:2] = 0
    c[2] = 5.8 if special else r
    return c, (round(float(expansion), 2), len(xy), len(occupied), round(float(residual), 2))


def rgb(raster, x, z, r):
    if raster is None:
        return
    left, top = np.maximum(1, np.floor((np.array([x,z])-r-2)/.6).astype(int))
    right, bottom = np.minimum(2001, np.ceil((np.array([x,z])+r+2)/.6).astype(int)+2)
    pic = raster[top:bottom,left:right].astype(float)
    u, v = np.meshgrid((np.arange(left, right)-.5)*.6-x, (np.arange(top,bottom)-.5)*.6-z)
    d = np.hypot(u, v)
    pixels = pic[d < r-.42]
    edge = pic[(d > r+.48) & (d < r+1.44)]
    if len(pixels) < max(5, 4*r*r) or len(edge) < 6:
        return
    centre = np.median(pixels, axis=0)
    red, green, blue = pixels.T
    vegetation = np.mean((green > red*1.07) & (green > blue*1.1))
    spread = np.median(np.linalg.norm(pixels-centre, axis=1))
    separation = np.mean(np.linalg.norm(edge-centre, axis=1) > 38)
    # Discard low-signal, mixed, vegetated and shadowed surfaces.
    if centre.mean() < 38 or vegetation > .37 or spread > 37 or separation < .26:
        return
    return int(np.rint(centre) @ [65536,256,1]), round(spread,1), round(float(separation),2)


def profile(dist, height, r):
    """Robust flat / straight generator / shallow paraboloid. Never use held cells."""
    top = np.median(height)
    if r <= 3.8 or len(dist) < 26:
        return top, top, 0, height-top
    best = None
    for power in (0,1,2):
        u = 1 - (dist/r)**power
        if power:
            def err(beta):
                return height-beta[0]-u*beta[1]
            model = least_squares(err, [top, .3], loss='soft_l1', f_scale=.11)
            lip, rise = model.x
            if rise < .14 or rise > r*(.36 if power == 1 else .24):
                continue
            errors = err(model.x)
        else:
            lip, rise, errors = top, 0., height - top
        score = np.minimum(.43, abs(errors)).mean() + [.0,.014,.023][power]
        if best is None or score < best[0]:
            best = score, lip, lip+rise, power, errors
    return best[1:]


def solve(plan, fit, osm, raster, window, surface, terrain):
    x, z, r = fit
    row = plan['r']
    key = plan['key']
    ratio, way, tags = osm
    # Exclude floating roofs, fermentation works and solids storage. Keep true ground tanks.
    use = tags.get('man_made', tags.get('building'))
    content = tags.get('content', tags.get('substance'))
    if use not in ('water_tower','storage_tank','water_tank','reservoir_covered','reservoir'):
        return 'use'
    if content not in (None, 'fuel', 'drinking_water', 'water') or tags.get('waterway'):
        return 'content'
    special = way == 199009321 and row[0] == 3940644 and tags.get('height') == '16.5'
    if row[6] not in [1,2,3,4,6,9] or len(row) > 14 or any(row[j] for j in (10,11) if j < len(row)):
        return 'structure'
    plant = row[13] if len(row)>13 else None
    # Review only a broad central square previously sitting on the
    # flat-cap approximation. Small and multiple fixtures stay reserved.
    if plant and (content!='fuel' or len(plant)!=6 or min(plant[3:5])<75):
        return 'plant'
    if len(row) > 9 and row[9] and row[9] != tags.get('name'):
        return 'name'
    if row[6] in (1,2,3,4) and (r<3.6 or ratio<.66):
        return 'use'
    size = int(np.ceil(r+6))
    a, b = int(x)+int(window.col_off)-size, int(z)+int(window.row_off)-size
    crop = rio.windows.Window(a,b,2*size,2*size)
    h = surface.read(1, window=crop, boundless=True, fill_value=-9999).astype(float)
    g = terrain.read(1, window=crop, boundless=True, fill_value=-9999).astype(float)
    i,j = np.meshgrid(np.arange(2*size)+int(x)-size,np.arange(2*size)+int(z)-size)
    u,v = i+.5-x,j+.5-z
    dist = np.hypot(u,v)
    valid = (h>-50)&(g>-50)&(dist<r+5)
    # All cells in this residue class are unavailable even to the edge finder.
    held = (i+2*j+abs(row[0]))%5 == 0
    train = valid & ~held
    inside = train & (dist<r-.33)
    if inside.sum() < 4:
        return 'few'
    top = np.median(h[inside])
    grade = np.median(g[inside])
    gap = top-grade
    if gap < 1.35 or gap > max(4., 2.25*r) and not special:
        return 'height'
    threshold = top - min(2.1 if r>7 else 1.1, gap*.52)
    high = h >= threshold
    belt = []
    if r >= 3.6:
        edge = outline(u, v, high, train & (dist > r-4.4), r, special)
        if edge is None:
            return 'rim'
        (dx,dz,rr),belt = edge
        x,z,r = x+dx,z+dz,rr
        dist = np.hypot(u-dx,v-dz)
    x,z,r = np.round([x,z,r],2)
    inside = train & (dist<r-.33)
    outside = train & (dist>r+.55)&(dist<r+1.68)
    clear = np.mean(~high[outside])
    if clear < (.38 if r<3.6 else .5) or inside.sum()<4:
        return 'clutter'
    grade = np.median(g[inside])
    if abs(row[2]*.1-grade) > 1.2:
        return 'grade'
    color = rgb(raster,x,z,r)
    if color is None:
        return 'photo'
    lip, peak, power, errors = profile(dist[inside], h[inside], r)
    if special:
        if abs(peak-grade-16.5)>1.1 or peak-lip>.35:
            return 'tower'
        lip,peak,power = np.median(h[inside]),np.median(h[inside]),0
        errors = h[inside]-peak
    if np.median(abs(errors))>.18 or np.mean(abs(errors)>.5)>.125 or np.mean(errors<-.64)>.065:
        return 'scatter'
    if power and np.mean(abs(errors[dist[inside]<r*.37])>.5)>.20:
        return 'crown'
    if content=='fuel' and not power:
        return 'floating'
    vents = []
    if content=='fuel':
        # Two separated high returns on the crowns of the same group
        # of fixed roofs. Preserve their observed height, avoiding a
        # large rectangular obstruction across an otherwise smooth cone.
        a,b = i[inside]+.5-x,j[inside]+.5-z
        inner = dist[inside]<4.1
        if np.mean(abs(errors[inner])<.19)<.77:
            return 'cap'
        for sign in (-1,1):
            mask = inner & (b*sign>1.) & (errors>.5)
            if not mask.any():
                return 'vents'
            du,dv = np.mean(a[mask]),np.mean(b[mask])
            if abs(du)>1.25 or not 1.8<abs(dv)<3.24:
                return 'vent position'
            vent = np.array([du,dv,np.median(h[inside][mask])])
            vents.extend(np.rint(vent*100).astype(int).tolist())
    if plant and (not vents or np.hypot(plant[1]*.1-x,plant[2]*.1-z)>.65):
        return 'fitting'
    if lip-grade < 1.35 or abs(row[3]*.1+row[2]*.1-lip)>max(3, gap*.75):
        return 'inconsistent'
    # Keep a border away from slope-breaking cells for both comparisons.
    common = (np.hypot(u,v)<fit[2]-.4) & (dist<r-.4) & valid
    if not (common&held).any() or (common&~held).sum()<3:
        return 'test'
    def probes(k):
        return np.round(np.column_stack((i[k]+.5,j[k]+.5,h[k])),3).tolist()
    family = 3 if special else 2 if content=='fuel' else 1 if (
        tags.get('material')=='concrete' or use in ('reservoir_covered','water_tower')
        or (content=='water' and r>9)) else 0
    cm = np.rint(np.array([x,z,r,lip,peak])*100).astype(int).tolist()
    # An independent occupancy diagnostic in a narrow band across both
    # rings. Include mixed edge cells at the nominal radius and at an
    # additional half-cell. These summaries do not select records.
    audit = []
    if belt:
        prior = np.hypot(u,v)-fit[2]
        current = dist-r
        sample = held & valid & ((abs(prior)<2.) | (abs(current)<2.))
        audit.append(int(sample.sum()))
        for pad in (0,.5):
            for boundary in (prior,current):
                audit.append(int(np.sum(sample & ((boundary<pad)!=high))))
    return dict(id=row[0],key=key,stamp=plan['stamp'],cm=cm,audit=audit,fit=[power,family,color[0]],vents=vents,
        source=[way, round(ratio,3),len(errors),round(float(np.median(abs(errors))),2),
            round(float(clear),2),*color[1:],*belt],
        training=probes(common&~held), withheld=probes(common&held))


def main():
    if opt.pbf:
        (work/'water.json').write_text(json.dumps(facilities(opt.pbf)))
    ways = json.loads((work/'water.json').read_text())
    polygons = [Polygon(xy) for _,_,xy in ways]
    tree = STRtree(polygons)
    catalogue_by_key = catalogue(opt.survey/'dsm')
    stats = Counter()
    groups = defaultdict(list)
    for q in json.loads((work/'inventory.json').read_text()).values():
        key, row = q['key'],q['r']
        if key not in catalogue_by_key or key in ['0_-2','0_-1','12_11','1_-2'] or row[0]==3972880:
            continue
        if q.get('skip'):
            if q['skip']!='missing' or np.prod(np.ptp(np.array(row[1]).reshape(-1,2)*.1,axis=0))>=18:
                continue
        fit = circle(row[1])
        if not fit:
            continue
        osm = match(key,*fit,ways,polygons,tree)
        if osm:
            groups[(catalogue_by_key[key][0],key)].append((q,fit,osm))
    result = []
    last = None
    for (path,key), rows in sorted(groups.items()):
        if path != last:
            if last:
                surface.close()
                terrain.close()
            surface = rio.open(path)
            terrain = rio.open(opt.survey/'dem'/path.name)
            last = path
        raster = photo(key)
        for q,fit,osm in rows:
            candidate = solve(q,fit,osm,raster,catalogue_by_key[key][1],surface,terrain)
            if isinstance(candidate, str):
                stats[candidate] += 1
                if fit[2]>5.5:
                    print(q['r'][0],round(fit[2],1),candidate)
            else:
                result.append(candidate)
    print('accepted',len(result),Counter(q['fit'][1] for q in result),stats)
    (work/'tank-fits.json').write_text(json.dumps(result, separators=(',',':')))


if __name__ == '__main__':
    main()
