"""Fit individual gables and connecting roofs to classified Auckland LiDAR.

Usage: python scripts/auckland/terrace-bands.py CLOUD.laz pages.jsonl OUTPUT
Use the corresponding controls file and raw 2024 classified returns, in
NZTM2000 / NZVD2016. See terrace-bands.md for sources and measurements.
"""
import argparse
import json
from pathlib import Path
import laspy
import numpy as np
from scipy.optimize import least_squares
import shapely as sh
from shapely.geometry.polygon import orient


def samples(file, centre, axes, *, optional=False, pulses=False):
    result = []
    with laspy.open(file) as tile:
        for p in tile.chunk_iterator(250000):
            xyz = np.column_stack([np.asarray(p.x) - 1756000, 5919600 - np.asarray(p.y)])
            near = np.sum((xyz-centre)**2, axis=1) < 130**2
            if near.any():
                extra = [np.asarray(a)[near] for a in (
                    p.gps_time, p.scanner_channel, p.point_source_id)] if pulses else []
                result.append(np.column_stack([
                    (xyz[near]-centre) @ axes.T, np.asarray(p.z)[near],
                    np.asarray(p.classification)[near], np.asarray(p.return_number)[near], *extra]))
    if not result:
        if optional:
            return np.empty((0, 8 if pulses else 5))
        raise ValueError('Wrong point tile')
    return np.concatenate(result)


class Fit:
    def __init__(self, cloud, control):
        u, v, h, c, pulse = cloud.T
        # Select first-return building points, excluding flags on vegetation,
        # ground, water, cables and noise. Adjacent pulses can be correlated.
        m = (c == 6) & (pulse == 1)
        self.u, self.v, self.h = u[m], v[m], h[m]
        # Reserve spatial patches before fitting. Select the same patches
        # regardless of LAZ sort order or decoder chunk size.
        self.check = (np.floor(self.u*1.4) + 2*np.floor(self.v*1.4)) % 5 == 2
        self.errors = []
        self.reserved = []
        self.control = control

    def validate(self, mask, errors, minimum):
        train = mask & ~self.check
        test = mask & self.check
        if train.sum() < minimum or test.sum() < minimum//10:
            raise ValueError('Insufficient LiDAR support')
        err = np.abs(errors[test])
        if np.quantile(err, .8) > .23:
            raise ValueError(('Check points off surface', np.quantile(err, [.1, .5, .8, .98])))
        self.errors.append([int(train.sum()), int(test.sum()), round(np.median(err)*1000),
                            round(np.mean(err)*1000), round(np.quantile(err, .8)*1000)])
        self.reserved.append(np.column_stack([self.u[test], self.v[test], self.h[test],
                                              self.h[test]+errors[test]]))
        return test

    def gable(self, u0, v1, width, depth, floor):
        u, v, h = self.u, self.v, self.h
        v0 = v1 - depth
        # Omit the verge and returns behind the eave. The observed wall
        # lies inboard of the outer edge of the metal roof.
        m = (np.abs(u-u0) < width-.08) & (v < v1-.12) & (v > v0+.11) & (h > floor) & (h < floor+3)
        train = m & ~self.check
        def residual(r):
            centre, pitch, peak = r
            return peak - pitch*np.abs(u[train]-centre) - h[train]
        fit = least_squares(residual, [u0, .5, np.median(h[train])+.59],
                            loss='cauchy', f_scale=.038)
        centre, pitch, peak = fit.x
        if not (.19 < pitch < .83 and abs(centre-u0) < .28):
            raise ValueError('No stable ridge')
        centre = round(centre, 2)
        peak, plate = round(peak, 2), round(peak-pitch*width, 2)
        predicted = peak - (peak-plate)/width*np.abs(u-centre)
        self.validate(m, predicted-h, 180)
        return [round(centre-width, 2), round(centre+width, 2),
                round(v0, 2), v1, plate, peak, 'ridge']

    def plane(self, bounds, minimum=30):
        u, v, h = self.u, self.v, self.h
        l, r, back, front, low, top = bounds
        m = (u > l+.13) & (u < r-.13) & (v < front-.14) & (v > back+.12)
        m &= (h > low) & (h < top)
        train = m & ~self.check
        t = (v-back)/(front-back)
        def residual(p):
            return p[0] + p[1]*t[train] - h[train]
        fit = least_squares(residual, [np.median(h[train]), .4], loss='cauchy', f_scale=.043)
        heel, head = round(fit.x[0], 2), round(sum(fit.x), 2)
        if not (0 < (head-heel)/(front-back) < .45):
            raise ValueError('No consistent plane')
        self.validate(m, heel+(head-heel)*t-h, minimum)
        return [l, r, back, front, heel, head, 'slope']

    def parts(self, building):
        if 'planes' in building:
            return [self.plane(record)+[n] for record,n in zip(building['planes'], building['fronts'])]
        controls = json.loads((self.control.parent / building['source']).read_text())
        assert controls['id'] == building['id']
        parts = []
        panels = controls['panels']
        assert len(building['near']) == len(panels) == len(building['gaps'])+1
        for k, panel in enumerate(panels):
            bay = self.gable(panel['centreU'], building['near'][k], building['halfWidth'],
                             building['wallDepth'], building['pitchFloor'])
            if parts:
                prior = parts[-1]
                l,r = prior[1], bay[0]
                a,b = max(prior[2],bay[2]), building['gaps'][k-1]
                core = ((self.u > l+.5) & (self.u < r-.5) & (self.v < b-.5) & (self.v > a+.5))
                height = np.median(self.h[core & ~self.check])
                inset = self.plane([l,r,a,b,height-.86,height+.86])
                parts.append(inset+[0])
            parts.append(bay+[panel['panel']])
        return parts

def shape(parts, frame, centre, sheet):
    # The exterior and every interior seam refer to a shared vertex list.
    # Quantise once, including the vertices where a lower roof ends part
    # way along a shared wall. Rectangle order is street / right / back / left.
    boxes = [sh.box(l,b,r,f) for l,r,b,f,*_ in parts]
    outline = sh.unary_union(boxes)
    assert sh.is_valid(outline) and isinstance(outline, sh.Polygon) and not outline.interiors
    assert abs(sum(q.area for q in boxes)-outline.area) < .0001
    ring = orient(outline, sign=-1)
    source = list(ring.exterior.coords)[:-1]
    start = min(range(len(source)), key=lambda k: source[k])
    source = source[start:] + source[:start]
    vertices = source[:]

    def index(p):
        if p not in vertices:
            vertices.append(p)
        return vertices.index(p)

    outside, wings, joints = [], [], []
    for n, (l,r,b,f,heel,peak,kind,front) in enumerate(parts):
        pts = [index(q) for q in [(l,f),(r,f),(r,b),(l,b)]]
        wings.append([*pts,round(heel*100),round(peak*100),int(kind=='ridge'),front])
        for j in range(n):
            cut = sh.intersection(boxes[n],boxes[j])
            if sh.length(cut) > .01:
                assert isinstance(cut,sh.LineString)
                a, d = cut.coords[0], cut.coords[-1]
                if not sh.is_ccw(sh.LinearRing([a,d,boxes[n].centroid.coords[0],a])):
                    a,d=d,a
                joints.append([n,j,index(a),index(d)])

    for x,y in zip(source,source[1:]+source[:1]):
        p = sh.LineString([x,y])
        hosts = [i for i,g in enumerate(boxes) if g.boundary.covers(p)]
        assert len(hosts) == 1
        n=hosts[0]
        l,r,b,f = parts[n][:4]
        side = (0 if x[1]==y[1]==f else 2 if x[1]==y[1]==b else 3 if x[0]==l else 1)
        outside.append(n*4+side)

    p = np.asarray(vertices) @ frame + centre - np.array(sheet)*1200
    dm = np.rint(p*10).astype('i4')
    polygon = sh.Polygon(dm[:len(source)])
    assert not polygon.exterior.is_ccw and polygon.is_valid
    if abs(polygon.area*.01 - ring.area) > .012*ring.area:
        raise ValueError('Plan changed during quantisation')
    return dict(path=dm[:len(source)].ravel().tolist(),extra=dm[len(source):].ravel().tolist(),
                wing=wings,edge=outside,joint=joints)


def check_vacant(rows, displaced, solids, tile, axes, origin, sheet):
    u,v,h,c,number = tile.T
    x,z = ((tile[:,:2] @ axes + origin) - np.asarray(sheet)*1200).T
    # The metal eaves extend 0.30–0.48 m beyond these wall faces.
    available = sh.unary_union(solids).buffer(.5)
    counts = []
    for fid in displaced:
        path = np.array(rows[fid][8]).reshape(-1,2)*.1
        g = sh.difference(sh.Polygon(path).buffer(-.08),available)
        hit = sh.contains_xy(g,x,z) & (number==1) & (c!=7) & (c!=18)
        ground = hit & (c==2)
        if ground.sum() < 5:
            raise ValueError(('No control', fid))
        roof = hit & (c==6) & (h > np.median(h[ground])+1.6)
        if hit.sum() < 45 or roof.sum() > .035*hit.sum():
            raise ValueError(('Check earlier footprint', fid, hit.sum(),roof.sum()))
        counts.append([int(hit.sum()),int(ground.sum()),int(roof.sum())])
    return counts


def build(args):
    controls = json.loads(args.control.read_text())
    sheet = list(map(int,controls['sheet'].split('_')))
    origin = np.array(controls['origin'])
    a,b = controls['forward']
    axes = np.array([[a,b],[-b,a]])
    tile = samples(args.tile,origin,axes)
    f = Fit(tile, args.control)
    rows = {r[0]: r for k, records in map(json.loads,args.pages.open()) if k==controls['sheet']
            for r in records}
    results, solids, tests = [], [], []
    for plan in controls['buildings']:
        fid = plan['id']
        f.reserved.clear()
        bands = f.parts(plan)
        if 'abut' in plan:
            other, part, next_part = plan['abut']
            limit = results[other]['dimensions'][next_part]
            bands[part][1], bands[part][2] = limit[0], limit[2]
        form = shape(bands, axes, origin, sheet)
        solids.append(sh.Polygon(np.array(form['path']).reshape(-1,2)*.1))
        results.append(dict(id=fid,before=rows[fid][1],**form,dimensions=bands))
        print('Building',fid,'sections',len(bands),'plan area',round(solids[-1].area,2))
        for u,v,h,predicted in np.concatenate(f.reserved):
            x,z = np.array([u,v]) @ axes + origin
            tests.append([fid,round(x,3),round(z,3),round(h,3),round(predicted,3)])
    for i,p in enumerate(solids):
        for other in solids[:i]:
            if p.intersection(other).area > .5:
                raise ValueError('Surveyed wings overlap')
    checks=check_vacant(rows,controls['displaced'],solids,tile,axes,origin,sheet)
    print('Superseded controls [first, ground, building]',checks)
    print('Model check [fit, reserved, median mm, mean mm, p80 mm]', f.errors)
    print('Fitted / reserved', np.sum(np.asarray(f.errors)[:,:2],0))
    out = dict(sheet=controls['sheet'],keep=results,
               drop=[[fid,rows[fid][1]] for fid in controls['displaced']])
    args.out.write_text(json.dumps(out, separators=(',',':'))+'\n')
    if args.validation:
        args.validation.write_text(json.dumps(tests,separators=(',',':'))+'\n')


if __name__ == '__main__':
    p = argparse.ArgumentParser(description=__doc__)
    for name in ('tile','pages','out'):
        p.add_argument(name,type=Path)
    p.add_argument('--validation',type=Path)
    p.add_argument('--control',type=Path,default=Path(__file__).with_name('terrace-bands.json'))
    build(p.parse_args())
