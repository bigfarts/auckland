"""Refine the planes in house-frontages.json from local 2024 NZTM LAS tiles.

Run from the project root. See house-frontages.md for input licensing and
the limits of same-flight checks. No point clouds go in the viewer.
"""
import argparse
import importlib
import json
import math
from pathlib import Path

import numpy as np
from scipy.optimize import least_squares
from shapely import Polygon, contains_xy


def surface(roofs, u, w):
    heights, facets = [], []
    for (l, r, a, d), planes in roofs:
        h = np.array([z+b*u+c*w for z,b,c in planes])
        visible = (l <= u) & (u <= r) & (a <= w) & (w <= d)
        heights.append(np.where(visible, h.min(axis=0), -np.inf))
        facets.append(h.argmin(axis=0))
    return np.max(heights, axis=0), np.argmax(heights, axis=0), facets


def verify_perimeter(row, u, w, y, held):
    """Check all four drip lines and the two visible wall strips."""
    path = np.asarray(row['path'])
    assert len(path) == 4 and len(row['roofs']) == len(row['roofs'][0][1]) == 1
    h, a, b = row['roofs'][0][1][0]
    near = ~held & (np.abs(y-h-a*u-b*w) < .12)
    strips = {i: limits for i, *limits in row['vertical']}
    assert any((i+1) % len(path) in strips for i in strips)
    for i, (p, q) in enumerate(zip(path, np.roll(path, -1, axis=0))):
        length = np.linalg.norm(q-p)
        dx, dz = (q-p)/length
        along = dx*(u-p[0])+dz*(w-p[1])
        inward = dx*(w-p[1])-dz*(u-p[0])
        # Use the outermost roof pulse in successive strips. Continue
        # the fitted plane beyond its supplied box for this comparison.
        hit = near & (inward > -1.5) & (inward < .5) & (along < length-.24)
        depths = [np.max(-inward[hit & (along >= x) & (along < x+.95)], initial=-1)
                  for x in np.arange(.24, length-.87, .95)]
        keep = np.abs(np.asarray(depths)-row['projection']) < .18
        print(row['id'], i, 'lip', np.median(depths).round(3), keep.sum(), '/', len(keep))
        assert len(keep) >= 5 and keep.mean() > .78
        if i in strips:
            start, end, low, high = strips[i]
            assert 0 <= start < end <= length and 0 < low < high < row['wall']
            pulses = (~held & (along > start) & (along < end) & (y > low)
                      & (y < high) & (np.abs(inward) < .6))
            assert pulses.sum() >= 4 and np.ptp(along[pulses]) > .8
            miss = np.median(np.abs(inward[pulses]))
            print(row['id'], i, 'wall returns', pulses.sum(), 'median distance', miss.round(3))
            assert miss < .15


def verify_rebuild(row, points):
    """The former footprint is part of the new house and part open ground."""
    clear = row['clear']
    pad = Polygon(clear['ring']).buffer(-.15)
    q = points[contains_xy(pad, points[:, 0], points[:, 1])]
    x, z, c, s = row['base']
    u, w = ((q[:, :2]-[x, z]) @ [[c, s], [s, -c]]).T
    y = q[:, 2]-row['datum']
    # Include the drip edge and the uncertainty of the registered corners
    # when separating the newly roofed area from the surviving courtyard.
    roofs = [([l-.25, r+.25, a-.25, d+.25], planes)
             for (l,r,a,d), planes in row['roofs']]
    top = surface(roofs, u, w)[0]
    covered = np.isfinite(top)
    grade = (q[:, 3]==2) & ~covered
    ground = np.median(y[grade])
    assert grade.sum() > 150
    # The boundary itself can support a narrow fence. On removing 20 cm
    # from the former edge no independent overhead surface may remain.
    open_pad = ~covered & contains_xy(pad.buffer(-.2), q[:, 0], q[:, 1])
    assert len(y[open_pad]) > 100 and y[open_pad].max() < ground + 1.65
    core = ~covered & contains_xy(pad.buffer(-.48), q[:, 0], q[:, 1])
    assert core.sum() > 110 and (grade & core).sum() > .85*core.sum()
    assert np.quantile(y[core], .98)-ground < .31
    high = (q[:, 3]==6) & (q[:, 4]==1) & (y>ground+4.4)
    assert high.sum() >= 32 and covered[high].all()
    agree = np.abs(top[high]-y[high]) < .15
    assert agree.mean() > .85
    # Verify there is physical plan overlap as well as an overhang.
    wall = Polygon(row['path'])
    assert contains_xy(wall, u[high], w[high]).sum() >= 15
    print('rebuilt site', clear['id'], 'upper', agree.sum(), 'of', high.sum(),
          'ground', (grade & core).sum(), 'of', core.sum())


def fit(row, points, perimeter=None):
    # The older garage must be clear at grade before the porch can
    # become walkable. Require the actual ground class in the old ring.
    if row.get('clear', {}).get('overbuilt'):
        verify_rebuild(row, points)
    elif row.get('clear'):
        pad = Polygon(row['clear']['ring']).buffer(-.15)
        q = points[contains_xy(pad,points[:,0],points[:,1])]
        ground = q[q[:,3]==2,2]
        assert len(ground)>=200 and len(ground)>.72*len(q)
        # A narrow line of elevated hits survives at the porch beside
        # the drive. It must not extend across the old roof. Class 18
        # (high noise) cannot establish an occupied building.
        roof = q[(q[:,2] > np.median(ground)+.58)&(q[:,3]!=18)]
        if len(roof):
            x,z,c,s = row['base']
            u = (roof[:,0]-x)*c+(roof[:,1]-z)*s
            assert len(roof)<len(q)*.08 and np.ptp(u)<.81 and u.min()>-3.5
        core = q[contains_xy(pad.buffer(-.35),q[:,0],q[:,1])]
        assert len(core)>120 and np.quantile(core[:,2],.95)-np.median(ground)<.35
        print('clear site', row['clear']['id'], len(ground), 'of', len(q))
    x, z, c, s = row['base']
    A = np.array([[c,s],[s,-c]])
    sub = points[np.sum((points[:,:2]-[x,z])**2, axis=1) < 30**2]
    u, w = ((sub[:,:2]-[x,z]) @ A).T
    y = sub[:,2]-row['datum']
    if row.get('patio'):
        importlib.import_module('patio-echoes').verify(row, sub, u, w, y)
    # Open shade roofs can be too light for the building-only class.
    # Confirm broad support in the exposed area, including unclassified
    # first returns. Keep low returns in those classes in the denominator.
    for index, l, r, a, d in row.get('overhangChecks', []):
        (x0, x1, z0, z1), planes = row['roofs'][index]
        assert x0 <= l < r <= x1 and z0 <= a < d <= z1 and len(planes) == 1
        h, dx, dz = planes[0]
        area = (u > l) & (u < r) & (w > a) & (w < d)
        first = area & np.isin(sub[:, 3], [1, 6]) & (sub[:, 4] == 1)
        good = first & (np.abs(y-h-dx*u-dz*w) < .155)
        cells = np.histogram2d(u[good], w[good], bins=(4, 3), range=((l, r), (a, d)))[0]
        assert cells.min() >= 3 and good.sum() >= .75*first.sum()
        print(row['id'], 'overhang', index, good.sum(), '/', first.sum(), 'smallest cell', int(cells.min()))
    # Open decks show both their top and the lower floor in an oblique
    # laser flight. Check the two heights independently along the whole
    # ledge. A single high roof return cannot establish a third storey.
    for side, lower, upper in row.get('sideSurvey', []):
        (x0, z0), (x1, z1) = [row['path'][k % len(row['path'])] for k in (side, side+1)]
        length = math.hypot(x1-x0, z1-z0)
        along = ((u-x0)*(x1-x0)+(w-z0)*(z1-z0))/length
        outside = ((u-x0)*(z1-z0)-(w-z0)*(x1-x0))/length
        for k in (lower, upper):
            (l, r, a, d), planes = row['roofs'][k]
            (rise, dx, dz), = planes
            assert dx == dz == 0 and 2.7 < row['roofs'][upper][1][0][0]-row['roofs'][lower][1][0][0] < 3.3
            part = (sub[:,3] == 6) & (outside > .08) & (along > 0) & (along < length)
            visible = part & (u > l) & (u < r) & (w > a) & (w < d) & (abs(y-rise) < .086)
            reach = along[visible]
            assert len(reach) >= 80 and np.ptp(reach) > 3.8 and np.ptp(outside[visible]) > .78
            counts = np.histogram(reach, bins=6)[0]
            assert counts.min() >= 6
            print(row['id'], 'ledge', side, rise, len(reach), 'returns')
    mask = (sub[:,3]==6) & (sub[:,4]==1)
    u, w, y = u[mask], w[mask], y[mask]
    roofs = row['roofs']
    # Choose one group of contiguous 70 cm squares as a consistency check.
    held = (np.floor(1.4*u)+np.floor(1.4*w)*2)%5 == 2
    expected, block, part = surface(roofs,u,w)
    for i, (_, planes) in enumerate(roofs):
        for k, p in enumerate(planes):
            # Keep sparse hips or low canopies at the interpreted pitch.
            use = (block==i)&(part[i]==k)&(np.abs(expected-y)<.14)&~held
            if use.sum()<90:
                continue
            M = np.asarray([np.ones(use.sum()),u[use],w[use]]).T
            if np.linalg.cond(M)>210:
                continue
            def residual(b):
                return M @ b-y[use]
            sol = least_squares(residual,p,loss='cauchy',f_scale=.034)
            if abs(M@(sol.x-p)).max()<.078:
                planes[k] = sol.x.round(5).tolist()
    # A roof shape may use several rectangular pieces to describe a
    # single sheet of iron. Independently fitting those facets creates
    # a seam even when there is no change in slope. Estimate one plane
    # across all exposed parts, retaining the same check cells.
    for group in row.get('continuous', []):
        source = [row['roofs'][i][1][k] for i,k in group]
        use = np.logical_or.reduce([(block==i)&(part[i]==k) for i,k in group])
        use &= (np.abs(expected-y)<.14)&~held
        M = np.asarray([np.ones(use.sum()),u[use],w[use]]).T
        assert len(M) >= 90 and np.linalg.cond(M) < 210
        sol = least_squares(lambda p: M @ p-y[use],source[0],loss='cauchy',f_scale=.034)
        assert np.max(np.abs(M@sol.x-expected[use])) < .078
        for i,k in group:
            roofs[i][1][k] = sol.x.round(5).tolist()
    if row.get("ringOnly"):
        verify_perimeter(row, u, w, y, held)
    actual = surface(roofs,u,w)[0]
    footprint = Polygon(perimeter or row['path'])
    assert footprint.is_valid
    inside = contains_xy(footprint.buffer(-.15),u,w)
    assert np.isfinite(actual[inside]).all(), row['id']
    check = held & inside
    err = abs(actual[check]-y[check])
    print(row['id'], 'interior check', check.sum(), 'median / P80 / P95 m',
          np.round(np.quantile(err,[.5,.8,.95]),3), 'within 15cm', np.mean(err<.15).round(3))
    assert len(err)>140 and np.quantile(err,.8)<.18
    prior = row.get('flue')
    if prior:
        fx, fz, width, depth, rise = prior
        a, b = ([fx,fz]-np.array([x,z])) @ A
        # A high isolated classification or an offset object is ambiguous.
        # Require that even the highest pulse near the suspected stack is
        # well below the old cap, and lies directly on the registered roof.
        nearby = ((u-a)**2+(w-b)**2 < (width**2+depth**2)*.34)
        deltas = y[nearby]-actual[nearby]
        print('old stack', nearby.sum(), 'highest excess', round(deltas.max(),3))
        assert nearby.sum()>=6 and deltas.max()<min(.24,rise*.4)
    xx, zz = (np.stack([u[check],w[check]],axis=1) @ A.T + [x,z]).T
    return np.column_stack([xx,zz,y[check]+row['datum'],actual[check]+row['datum']]).round(5).tolist()


def check_peak(samples, wall, sequence, photos, frames, entry, check):
    """Check the slopes of a dormer sash together with its sill and bars."""
    _, left, right, sill, shoulder, bars, rail = entry
    rise, swing = check['peaked']
    assert rise > .15 and abs(swing) <= 1 and rail is None and len(set(frames)) >= 2
    u, v, x, z = wall[6:10]
    span = math.hypot(x-u, z-v)*.1-1e-6
    mid, high = .5*(left+right), shoulder+rise
    top = high+.334
    image = samples.plane(wall, [0, span, sill-.24, top], 128)
    edges = [(left, sill, right, sill), (left, shoulder, mid, high), (mid, high, right, shoulder)]
    edges.extend((t, sill, t, high-.17) for t in bars)
    # A hidden outer jamb precludes counting a complete opening.
    if not check.get('partial'):
        edges.extend([(left, sill, left, shoulder), (right, sill, right, shoulder)])
    along, offset = np.mgrid[.115:.89:.012, -.11:.118:.01]
    for x, y, a, b in edges:
        # Trace a 6 cm contrast step perpendicular to each member.
        length = math.hypot(a-x, b-y)
        px = (x+(a-x)*along+(b-y)*offset/length)*128
        py = (top-y-(b-y)*along+(a-x)*offset/length)*128
        observations = []
        for f in frames:
            field = samples.view(sequence['frames'][str(f)], image, photos)
            strip = samples.cv2.remap(field, px.astype('f4'), py.astype('f4'), samples.cv2.INTER_LINEAR)
            grey = strip @ [.299, .587, .114]
            d = np.median(grey[:, :-6]-grey[:, 6:], axis=0)
            shift = np.arange(len(d))-8
            k = int(np.argmax(abs(d)*np.exp(-.5*(shift/5.2)**2)))
            assert abs(d[k]) >= 8 and abs(shift[k]) <= 7, (wall[0], f, x, y)
            observations.append([shift[k], np.sign(d[k])])
        drift, polarity = np.ptp(observations, axis=0)
        assert drift <= 5 and not polarity, (wall[0], x, y, observations)


def check_slats(samples, wall, sequence, photos, frames, boxes, slats):
    assert len(boxes) == len(slats) and len(set(frames)) >= 2
    for light, expected in zip(boxes, slats):
        if expected is None:
            continue
        points = samples.plane(wall, light[:4], 160)
        images = [samples.view(sequence['frames'][str(f)], points, [photos]) for f in frames]
        mm = samples.slat_pitch(images, light)
        assert mm == expected, (wall[0], light, mm, expected)
        print(wall[0], 'verified slats', mm, 'mm', len(light[4])+1, 'panes', frames)


def check_segment(samples, wall, sequence, photos, frames, light, spring, rise):
    """Check the observed curve separately from the rectangular sash below."""
    left, right, _, head = light[:4]
    half = (right-left)*.5
    assert half > .4 and .12 < rise < half and .06 < spring < .62
    radius = (half*half + rise*rise)/(2*rise)
    offsets = np.arange(-8, 9)*.01
    # Exclude the two corner joins. Sample the first dark trim line by
    # tracing the outside of a circular segment over the transom.
    x = np.linspace(-.84, .84, 9)*half
    curve = head + spring + rise - radius + np.sqrt(radius*radius - x*x)
    box = [left, right, head, head + spring + rise + .15]
    plane = samples.plane(wall, box, 100)
    cols = np.rint(100*(x+half)).astype(int)
    rows = np.rint(100*(box[-1]-curve[:,None]-offsets[None,:])).astype(int)
    aligned = []
    for frame in frames:
        rgb = samples.view(sequence['frames'][str(frame)], plane, [photos])
        y = rgb @ [.299, .587, .114]
        strips = np.stack([np.median(y[:,j-3:j+4], axis=1) for j in cols])
        intercept = np.arange(len(cols))[:,None]
        edge = strips[intercept,rows-2]-strips[intercept,rows+2]
        peak = np.argmax(edge, axis=1)
        assert np.min(edge[np.arange(len(cols)),peak]) > 18
        assert np.median(abs(offsets[peak])) <= .054
        aligned.append(offsets[peak])
    assert np.max(np.ptp(aligned,axis=0)) <= .113


def check_windows(row, photos, wings):
    """Check the photographed outer frame and its internal divisions."""
    samples = importlib.import_module('street-cladding')
    samples.cv2.setNumThreads(1)
    source = json.loads(wings.with_name('street-cladding.json').read_text())
    survey = source['sequences'][str(row['sequence'])]
    # A resection against the new wall planes can refine the aperture
    # checks independently of the earlier wall colour measurements.
    if row.get('cameraFit'):
        views = row['cameraFit']
        extra = set(views)-survey['frames'].keys()
        if extra:
            # Some originally reviewed panel views predate the window
            # survey. Resolve the exact original capture before resection.
            tints = json.loads(wings.with_name('panel-tints.json').read_text())
            key = str(row['sequence'])
            ref, = (q for q in tints['reviewed'] if q[0] == key and q[1] == row['id'])
            assert ref[3] == row['stamp'] and set(map(int, extra)) <= set(ref[4:7])
            cameras = tints['cameras'][key]['extra']
            survey = {**survey, 'frames': {**survey['frames'], **{k: cameras[k] for k in extra}}}
        assert set(map(int, views)) <= set(row['frames'])
        survey = {**survey, 'localCameras': {str(row['id']): [row['stamp'], views]}}
    sequence = samples.local_cameras(survey, row['id'], row['stamp'])

    def segment(a, b, edge, frames, white='shade'):
        x, z, c, s = row['base']
        points = [[10*(x+c*u+s*w), 10*(z+s*u-c*w)] for u, w in [a, b]]
        assert (set(frames) <= set(row['frames']) or
                set(frames) <= set(row.get('reverseFrames', [])))
        return [row['id'], row['stamp'], 0, 0, 0, edge, *points[0], *points[1],
                10*row['datum'], 0, frames, white]

    if row.get('carport'):
        q = row['carport']
        frames, span = q['frames'], q['span']
        assert len(set(frames)) >= 2
        wall = segment(span[:2], span[2:], q['source'], frames)
        points = samples.plane(wall, q['boards'], 100)
        mm = [samples.cycle(samples.view(sequence['frames'][str(i)], points, [photos]), 'g', 100)
              for i in frames]
        assert all(mm) and np.ptp(mm) <= .009 and 5*round(200*np.median(mm)) == q['mm']

    for fixture in row.get('service', []):
        if 'box' not in fixture:
            continue
        i, frames = fixture['face'], fixture['frames']
        wall = segment(row['path'][i], row['path'][(i+1) % len(row['path'])], i, frames)
        x, width, bottom, top, depth = fixture['box']
        seam = fixture['seam']
        assert len(set(frames)) >= 2
        # On a narrow domestic service cabinet, the upper slot and the
        # joint between the two panels cast shadows across the whole front.
        for frame in frames:
            def strip(t, below, above, half, offset):
                wall[11] = -offset
                field = samples.plane(wall, [x-half,x+half,t-below,t+above], 150)
                patch = samples.view(sequence['frames'][str(frame)], field, [photos])
                return np.median(patch.mean(axis=2), axis=1)
            slot = strip(top, .113, -.021, width*.26, depth)
            split = strip(top, .61, -.468, width*.26, depth)
            base = strip(bottom, .075, .075, width*.26, depth)
            join = strip(seam, .065, .065, .31, .024)
            assert min(np.ptp(slot), np.ptp(split)) > 39
            assert np.ptp(base) > 20 and np.ptp(join) > 29
    # The wing is only visible through one gap in nearby foliage.
    # Two disjoint patches in that frame can establish a repeat,
    # never a verified colour or complete aperture.
    for face, frame, pitch, fields in row.get('siding', []):
        a, b = row['path'][face], row['path'][(face+1) % len(row['path'])]
        wall = segment(a, b, face, [frame])
        assert len(fields) >= 2 and fields[0][1] < fields[1][0]
        mm = [samples.cycle(samples.view(sequence['frames'][str(frame)],
                            samples.plane(wall, box, 100), [photos]), 'w', 100)
              for box in fields]
        assert all(mm) and np.ptp(mm) <= .009 and 5*round(200*np.median(mm)) == pitch
    # A new lower wing can hide the old wall. Require its own sampled
    # surface at the new plan, even when an upper plane has similar paint.
    for field in row.get('fieldChecks', []):
        f = field['face']
        a, b = row['path'][f], row['path'][(f+1) % len(row['path'])]
        wall = segment(a, b, field['edge'], field['frames'], field['white'])
        tint = samples.measure(wall, sequence, [photos], 'w', field['boards'])
        assert tint == (field['body'], field['mm']), tint
    # An upper wall over a low wing starts inside the footprint. Use that
    # exact segment for both the boards and the lights that punctuate it.
    for check in row.get('returnChecks', []):
        index, edge, frames = check['joint'], check['edge'], check['frames']
        joint = row['joints'][index]
        wall = segment(joint[2:4], joint[4:6], edge, frames, check['white'])
        colour, pitch = samples.measure(wall, sequence, [photos], 'w', check['boards'])
        assert colour == check['body'] and pitch == check['mm'], (colour, pitch)
        lights = [v for v in row['dormers'] if v[0] == index]
        assert len(lights) == len(check['posts'])
        if check.get('peaked'):
            light, = lights
            check_peak(samples, wall, sequence, [photos], frames, light, check)
            print(row['id'], 'verified sloping sash', index, 'partial', bool(check.get('partial')))
            continue
        boxes = [[l, r, low, high, x if isinstance(x, list) else [x],
                  [] if y is None else [y], half, []]
                 for (_, l, r, low, high, x, y), half in zip(lights, check['posts'])]
        samples.verify_windows(wall, sequence, [photos], frames, boxes,
                               registered=True, visible=bool(check.get('visible')))
        if check.get('slats'):
            check_slats(samples, wall, sequence, photos, frames, boxes, check['slats'])
        print(row['id'], 'verified return', index, 'windows', len(lights), 'frames', frames)
    for frames, box, expected in row.get('paletteChecks', []):
        wall = segment(row['path'][0], row['path'][1], 0, frames)
        tint, _ = samples.measure(wall, sequence, [photos], 'p', box)
        assert tint == expected, (tint, expected)
    # A camera can see one bay of a long elevation but not its neighbour.
    # Test each complete upper sash only in its own unobstructed pair.
    for panel in row['faces']:
        checks = panel.get('viewPairs')
        if checks is None:
            continue
        assert len(checks) == len(panel['windows']) and not panel.get('reverse')
        narrow = panel.get('narrow', [])
        assert set(narrow).issubset(range(len(checks))) and len(set(narrow)) == len(narrow)
        f, start = panel['face'], panel.get('start', 0)
        a, b = row['path'][f], row['path'][(f+1) % len(row['path'])]
        if panel.get('slats'):
            assert len(panel['slats']) == len(checks)
        for i, (box, (frames, channels)) in enumerate(zip(panel['windows'], checks)):
            wall = segment(a, b, f, frames)
            l, r, low, high, bars, rails = box
            light = [l-start, r-start, low, high, [x-start for x in bars], rails]
            samples.verify_windows(wall, sequence, [photos], frames, [light],
                                   registered=True, visible=True, jamb_channels=channels, narrow=i in narrow)
            if panel.get('segment') and panel['segment'][0] == i:
                check_segment(samples, wall, sequence, photos, frames, light, *panel['segment'][1:])
            if panel.get('slats'):
                check_slats(samples, wall, sequence, photos, frames, [light], [panel['slats'][i]])
            print(row['id'], 'verified bay', round(l-start, 2), 'frames', frames)
    for face, edge, half in row['windowChecks']:
        panel, = (o for o in row['faces'] if o['face'] == face)
        wall, = (q for q in sequence['walls'] if q[0] == row['id'] and q[5] == edge)
        assert wall[1] == row['stamp'] and set(wall[12]) <= set(row['frames'])
        if str(face) in row.get('faceFrames', {}):
            assert not panel.get('start') and not panel.get('reverse')
            wall = segment(row['path'][face], row['path'][(face+1) % len(row['path'])],
                           edge, row['faceFrames'][str(face)])
        # Post centres continue to be measured from the same survey
        # origin. For a broad divider check both edges in both views.
        windows = [box + [half, []] for box in panel['windows']]
        samples.verify_windows(wall, sequence, [photos], wall[12], windows, registered=True)
        print(row['id'], 'verified windows', len(windows), 'frames', wall[12])


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--photos', type=Path, help='Optional directory of processed street photographs')
    ap.add_argument('--wings',type=Path,help='Independent roof-only controls on existing plans')
    ap.add_argument('out',type=Path)
    ap.add_argument('las',type=Path,nargs='+')
    args = ap.parse_args()
    args.out.mkdir(parents=True,exist_ok=True)
    rows = json.loads((args.wings or Path(__file__).with_suffix('.json')).read_text())
    samples = importlib.import_module('terrace-bands').samples
    tests = {}
    if args.wings:
        # Each row may cross one or more supplied tiles. Keep one local
        # cloud in memory and check every plane against first returns.
        contours = {}
        if any(row.get('oblique') for row in rows):
            fronts = json.loads(args.wings.with_name('oblique-fronts.json').read_text())
            contours = {(v['id'],v['stamp']): v['walls'] for v in fronts}
        for row in rows:
            if args.photos and (row.get('windowChecks') or row.get('returnChecks')
                                or row.get('paletteChecks') or any(o.get('viewPairs') for o in row.get('faces', []))):
                check_windows(row, args.photos, args.wings)
            if args.photos and row.get('boardSamples'):
                import cv2
                cv2.setNumThreads(1)
                for frame,key,x,y,u,v,r,g,b in row['boardSamples']:
                    image = cv2.imread(str(args.photos / f'{key}.jpg'))
                    assert image is not None and frame in row['frames']
                    rgb = np.median(image[y:v,x:u,::-1],axis=(0,1))
                    assert np.max(abs(rgb-[r,g,b])) <= 1
            centre = np.rint(row['base'][:2])
            pieces = [samples(path,centre,np.eye(2),optional=True,pulses=bool(row.get('patio')))
                      for path in args.las]
            if not any(len(p) for p in pieces):
                raise ValueError(f"No survey tile intersects building {row['id']}")
            cloud = np.concatenate(pieces)
            cloud[:,:2] += centre
            # Use the actual revised perimeter for the interior check,
            # retaining the translated reference path for registration.
            plan = contours[row['id'], row['stamp']] if row.get('oblique') else None
            tests[row['id']] = fit(row,cloud,plan)
    else:
        centre = np.array([-9157,-529])
        pts = np.concatenate([samples(f,centre,np.eye(2)) for f in args.las])
        pts[:,:2] += centre
        tests = {row['id']:fit(row,pts) for row in rows}
    for name,o in [('frontage-checks',tests),('frontages',rows)]:
        (args.out/(name+'.json')).write_text(json.dumps(o,separators=(',',':'))+'\n')


if __name__=='__main__':
    main()
