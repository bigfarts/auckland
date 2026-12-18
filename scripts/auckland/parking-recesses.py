"""Recover open street-side bays missed by constant-width carriageways.

Run after packing the street sheets, in the same environment as roadwidth_survey.
python3 scripts/auckland/parking-recesses.py CITY /tmp/open-bays.json
node scripts/auckland/parking-recesses.mjs /tmp/open-bays.json src/auckland/parking-recess-data.js

Only the shared seal contour changes. Keep mapped lanes, heights, kerb profiles,
cutdowns and footways. Require a simple OSM parking polygon, an unambiguous
adjacent street and continuous dry paving in the LINZ survey. Omit private,
steep, occupied, planted or grade-separated approaches. The rounded fan ends
are inferred between surveyed edges. Do not turn a lot across a footpath into
a street, or add an opening across a tile seam.
"""
import argparse
from collections import Counter, defaultdict
import gzip
import json
import math
from pathlib import Path

import numpy as np
import shapely as sh

from common import SPAN, E, N, tag
from forecourt_survey import image, objects, tiles
from roadwidth_survey import _ground
from sample import catalog
from parking_evidence import sample


class Reject(Exception):
    pass


def unit(v):
    return v / np.linalg.norm(v)


def meetings(root):
    # The packed polygons also cover courtyards, paved walkways and car
    # parks. Only the original street_side tag identifies an open bay.
    with gzip.open(root / 'ways.gz', 'rb') as source:
        for row in source:
            if b'"street_side"' not in row:
                continue
            fid, p, t = json.loads(row)
            if (len(p) != 5 or p[0] != p[-1] or t.get('amenity') != 'parking' or
                    t.get('parking') != 'street_side' or t.get('bus') or
                    t.get('access', 'yes') not in ('yes', 'customers', 'destination', 'permissive') or
                    t.get('surface', 'asphalt') not in ('asphalt', 'paved', 'concrete')):
                continue
            points = np.array([(x - E, N - y) for x, y in p[:4]])
            key = tuple(map(int, np.floor(points.mean(axis=0) / SPAN)))
            points -= np.array(key) * SPAN
            if points.min() < 10 or points.max() > SPAN - 10:
                continue
            polygon = sh.Polygon(points)
            if not polygon.is_valid or polygon.area < 16:
                continue
            k = np.argmax(np.linalg.norm(np.roll(points, -1, 0) - points, axis=1))
            a, b, c, d = q = np.roll(points, -k, 0)
            size = np.linalg.norm(b - a)
            if not 10 <= size <= 78:
                continue
            u = unit(b - a)
            n = np.array([u[1], -u[0]])
            width = np.abs([n @ (c - b), n @ (d - a)])
            if not ((1.86 <= min(width) and max(width) <= 3.08) or
                    (3.9 <= min(width) and max(width) <= 6.4)):
                continue
            if (u @ (c - d) < max(8, size * .68) or abs(width[0] - width[1]) > 1.1 or
                    max(abs(u @ (d - a)), abs(u @ (c - b))) > 4.2):
                continue
            yield key, fid, q


def paths(sheet):
    # Cache sheet-local XY arrays and envelopes once for all candidates.
    rows = []
    for fid, k, w, lanes, flags, speed, name, p, *_ in sheet['r']:
        points = np.asarray(p).reshape(-1, 2) * .05
        rows.append((points.min(0), points.max(0), points, k, flags, w * .005, name, speed))
    return rows


def near(rows, q):
    lo, hi = q.min(0) - 16, q.max(0) + 16
    nearby = [(p, k, flags, w, name, speed) for a, b, p, k, flags, w, name, speed in rows
              if (b >= lo).all() and (a <= hi).all()]
    fit = []
    for frame in (q, np.roll(q, -2, 0)):
        a, b, c, d = frame
        length = np.linalg.norm(b - a)
        u = unit(b - a)
        n = np.array([u[1], -u[0]])
        if n @ (d - a) < 0:
            n = -n
        for p, k, flags, w, name, speed in nearby:
            if not 3 <= k <= 8 or flags & 94 or not flags & 128 or speed > 65:
                continue
            along, across = (p - a) @ u, (p - a) @ n
            for j in range(1, len(p)):
                l, r = along[j-1:j+1]
                if max(l, r) < .12 * length or min(l, r) > .88 * length:
                    continue
                if abs(r - l) < 1.5 or abs(across[j] - across[j-1]) > abs(r - l) * .34:
                    continue
                t = max(0, min(1, (.5 * length - l) / (r - l)))
                gap = -(1 - t) * across[j-1] - t * across[j] - w
                if not -1.07 < gap < 4.1:
                    continue
                side = 256 if (r - l) * (u[1] * n[0] - u[0] * n[1]) > 0 else 512
                cost = abs((1 - t) * l + t * r - length * .5) + abs(gap)
                fit.append((cost, name, flags & side, frame, np.column_stack([u, n])))
    if not fit:
        raise Reject('no street')
    _, name, walk, q, basis = min(fit, key=lambda e: e[0])
    if walk:
        raise Reject('tagged walk')
    return q, basis, nearby, name


def sheet_edges(sheet):
    result = {}
    for pi, polygon in enumerate(sheet['c']):
        for ri, ring in enumerate(polygon):
            p = np.array(ring).reshape(-1, 2) * .02
            result[pi, ri] = (p.min(0), p.max(0), p)
    return result


def facing(edges, q, basis):
    # The short ends can taper. Rejoin the through gutter just beyond
    # those ends, without altering the shape of the next road segment.
    a, b, c, d = q
    length = np.linalg.norm(b - a)
    depth = float((d - a) @ basis[:, 1])
    left, right = (d - a) @ basis[:, 0], (c - b) @ basis[:, 0]
    start = min(0., left * .18) - min(.86, max(0., left * .38))
    end = length + max(0., right * .18) + min(.86, max(0., -right * .38))
    u = np.linspace(start, end, int(end - start) + 4)
    middle = (a + b) * .5
    results = []
    for index, (lo, hi, raw) in edges.items():
        if (lo > middle + 5).any() or (hi < middle - 5).any():
            continue
        uv = (raw - a) @ basis
        l, r = uv[:-1, 0], uv[1:, 0]
        t, w = uv[:-1, 1], uv[1:, 1]
        mask = ((np.maximum(l, r) >= start) & (np.minimum(l, r) <= end) &
                (np.maximum(t, w) >= -4.42) & (np.minimum(t, w) <= 1.46))
        jj, = np.nonzero(mask)
        if not len(jj):
            continue
        if np.diff(jj).max(initial=0) > 1:
            continue
        first, last = int(jj[0]), int(jj[-1] + 1)
        # The buffer union may have ended on a short faceted chord.
        # Leave space for a tangent into the adjoining straight run.
        if first > 0 and min(abs(uv[first,0] - start), abs(uv[first,0] - end)) < 1.72:
            first -= 1
        if last + 1 < len(uv) and min(abs(uv[last,0] - start), abs(uv[last,0] - end)) < 1.72:
            last += 1
        reverse = bool(l[first] > r[last - 1])
        path = uv[first:last + 1]
        if reverse:
            path = path[::-1]
        if path[0, 0] > start or path[-1, 0] < end or np.any(np.diff(path[:, 0]) <= .01):
            continue
        v = np.interp(u, *path.T)
        if v.min() < -4.23 or v.max() > 1.16 or np.ptp(v) > 1.89:
            continue
        if max(np.abs(np.diff(v) / np.diff(u))) > .85:
            continue
        if depth < 3.1 and (v.min() < -1.25 or np.median(v) > .5):
            continue
        results.append((index, first, last, reverse, path, start, end))
    if len(results) != 1:
        raise Reject('edge')
    return results[0]


def fillet(a, p, b, radius):
    # Circular fillet between two straight lines. Truncate the returns
    # to preserve the straight back even on narrow or splayed bays.
    enter, leave = unit(p - a), unit(b - p)
    angle = math.acos(np.clip(enter @ leave, -1., 1.))
    if angle < .085:
        return [p]
    if angle > 2.55:
        raise Reject('acute corner')
    reach = min(radius * math.tan(angle * .5), .435 * np.linalg.norm(p - a),
                .435 * np.linalg.norm(b - p))
    if reach < .18:
        raise Reject('short corner')
    n = unit(leave - (leave @ enter) * enter)
    radius = reach / math.tan(angle * .5)
    first = p - reach * enter
    count = max(2, math.ceil(angle * 3.2))
    return [first + radius * (math.sin(t) * enter + (1 - math.cos(t)) * n)
            for t in np.linspace(0, angle, count + 1)]


def splice(q, basis, match):
    index, first, last, reverse, path, start, end = match
    a, b, c, d = q
    def mouth(u, back, side):
        # If the first short chord of a bend ends in the mouth, continue
        # to its near neighbour before rounding into the gutter.
        other = 0 if side < 0 else -1
        out = path[other]
        if (out[0] - u) * side < .68:
            u = out[0] - .68 * side
        if (back[0] - u) * side > 3.9:
            raise Reject('return length')
        return np.array([u, np.interp(u, *path.T)])

    left, right = (d - a) @ basis, (c - a) @ basis
    left_entry = mouth(start, left, -1)
    right_entry = mouth(end, right, 1)
    corners = [path[0], left_entry, left, right, right_entry, path[-1]]
    insert = []
    for j in range(1, 5):
        insert.extend(fillet(*corners[j-1:j+2], 1.18 if j in (1,4) else .76))
    if reverse:
        insert.reverse()
    points = np.rint((a + np.array(insert) @ basis.T) * 50).astype('i4')
    edge = np.vstack([np.rint((a + corners[0] @ basis.T)*50), points[::-1] if reverse else points,
                      np.rint((a + corners[-1] @ basis.T)*50)]) * .02
    chord = np.diff(edge, axis=0)
    lengths = np.linalg.norm(chord, axis=1)
    if min(lengths) < .12:
        raise Reject('short chord')
    tangents = chord / lengths[:,None]
    if np.min(np.sum(tangents[1:]*tangents[:-1],axis=1)) < .78:
        raise Reject('kink')
    return points


def shell(shape, q, match, insert):
    # Require exactly one opening, preserving all islands and every
    # through lane. Bound the 20 mm codec's deviation at the splice.
    (pi, ri), first, last, *_ = match
    ring = shape[pi][ri]
    prev = np.asarray(ring).reshape(-1,2) * .02
    new = np.vstack([prev[:first+1], insert * .02, prev[last:]])
    before, after = sh.Polygon(prev), sh.Polygon(new)
    if not after.is_valid or not before.is_valid:
        raise Reject('invalid ring')
    add, lose = (before.difference(after), after.difference(before)) if ri else (after.difference(before), before.difference(after))
    if lose.area > .04 * (np.linalg.norm(q[1]-q[0]) + .1):
        raise Reject('narrowing')
    # At most half a quantisation cell either side of the existing
    # gutter can be rounding noise.
    section = add.difference(sh.LineString(prev[first:last+1]).buffer(.019))
    if section.area < 9 or not section.is_valid or not sh.Polygon(q).buffer(5.).covers(section):
        raise Reject('patch')
    if section.buffer(.08).intersection(sh.Polygon(q)).area < sh.Polygon(q).area * .56:
        raise Reject('short bay')
    return section


def clear(sheet, q, nearby, section):
    # Only the newly opened rectangle is traversable. Do not open a
    # kerb at the expense of a separately mapped path, driveway or door.
    for p,k,flags,w,name,speed in nearby:
        if k <= 8 and not flags & 6 or k in (15,18,19,20):
            continue
        distance = sh.distance(sh.LineString(p), section)
        if distance < w + (.38 if k == 17 else .10):
            raise Reject('intersects way ' + str(k))
    for k,x,z,h,note in sheet['p']:
        if k not in (1,2,3,4,5,11,15,16,20,21,22,23,24,25,26,27,29,32,34,40,45,55,56):
            continue
        r = 2.14 if k in (1,2,3,21,27) else .67 if k in (11,22,25,29) else .28
        if sh.distance(section, sh.Point(x*.1,z*.1)) < r:
            raise Reject('intersects site ' + str(k))
    for x,z,code,note in sheet['s']:
        if code == 'RP 4':
            continue
        if sh.distance(section, sh.Point(x*.1,z*.1)) < .92:
            raise Reject('marked control ' + code)
    for k,h,spec,p in sheet['l']:
        if 4 <= k <= 8 and len(p)>2 and sh.distance(section,sh.LineString(np.asarray(p).reshape(-1,2)*.1)) < .27:
            raise Reject('boundary')
    for fid,line,*fields in sheet['b']:
        points = np.asarray(line).reshape(-1,2)*.1
        # Retail roofs may project beyond the footway. Preserve a
        # clearance even to the eave, and reject any actual walls below
        # the roof in the full inspection pass.
        if len(points)>2 and sh.distance(section, sh.Polygon(points)) < (.66 if fields[4]==4 else 1.38):
            raise Reject('building')


def evidence(root, key, section):
    # Test the parking and the entire opening together. Paved ground,
    # parking roofs and shadows have different brightness; neither vehicle
    # roofs nor canopy shadows on their own imply a usable entrance.
    x0, z0, x1, z1 = section.bounds
    x, z = np.meshgrid(np.arange(x0, x1, .48), np.arange(z0, z1, .48))
    take = sh.contains_xy(section, x, z)
    uv = np.column_stack([x[take], z[take]])
    dem = _ground(root, key)
    if dem is None or len(uv) < 30:
        raise Reject('missing data')
    cells = np.unique(np.floor(uv).astype('i4'), axis=0)
    u, v = cells.T
    grades = np.stack([dem[v, u+1], dem[v, u-1], dem[v-1,u], dem[v+1,u]], 1).astype('i4')
    # 20 mm elevations, one-metre centres. A single kerb-height return
    # can be present at the edge of an otherwise quite level opening.
    delta = np.abs(grades - dem[v, u, None]) * .02
    if np.percentile(delta, 95) > .12 or np.max(delta) > .22:
        raise Reject('grade')
    colours = np.zeros((len(uv), 3), 'u1')
    a, b = (uv + np.array(key) * SPAN).T
    for layer, tile, left, top, w, h in catalog(root)[key]:
        if layer != 'urban':
            continue
        sel = (a >= left) & (a < left+w) & (b >= top) & (b < top+h)
        if not sel.any():
            continue
        photo = image(root/'ortho60'/(tile+'.webp'))
        if photo is not None:
            i = ((a[sel]-left) * (photo.shape[1]/w)).astype('i4')
            j = ((b[sel]-top) * (photo.shape[0]/h)).astype('i4')
            colours[sel] = photo[j,i]
    b, g, r = colours.astype('f4').T
    green = (g > r * 1.046) & (g > b * 1.091)
    neutral = (colours.max(1) - colours.min(1) < .132*g + 9) & (g >= 47) & (g < 202)
    if green.mean() > .043 or neutral.mean() < .52 or (g < 26).mean() > .116:
        raise Reject('photo')
    return uv, g


def paint(root, key, q, basis, uv, light):
    # In a deep row, long parallel intensity changes across the parked
    # vehicles support head-in dividers. Reject angled or unclear rows.
    # Estimate the pitch inside the common length of the two long edges;
    # an unmarked parallel lay-by needs the dropped pavement alone.
    a, b, c, d = q
    (left, l), (right, r) = (np.array([d,c]) - a) @ basis
    depth = (l + r) * .5
    if not 4.19 <= depth <= 5.9 or max(l,r)-min(l,r) > .81:
        return 0
    start, end = max(0, left), min(np.linalg.norm(b-a), right)
    if end - start < 12.3:
        return 0
    u, v = ((uv - a) @ basis).T
    keep = (u > start+1) & (u < end-1) & (v > .45) & (v < depth-.38)
    brightness = light[keep]
    if len(brightness) < 92:
        return 0
    along, across = u[keep], v[keep] - depth*.5

    # Use the coherence of light/dark bands over multiple depths. A
    # diagonal stripe or shadow has stronger contrast after shifting.
    def spread(slope):
        at = (along - slope * across - start - 1.66) / .515
        n = int((end-start-3.32) / .515)
        i = np.floor(at).astype(int)
        j = np.clip(i, 0, n-2)
        w = at-i
        w = np.where((i >= 0) & (i < n-1), w, 0.)
        z = ((i >= 0) & (i < n-1)) - w
        sections = lambda a: np.bincount(j, a*z, minlength=n) + np.bincount(j+1, a*w, minlength=n)
        y = sections(brightness) / np.maximum(.1,sections(1.))
        return np.std(np.diff(y))
    directions = np.linspace(-.96,.96,17)
    contrast = np.array([spread(k) for k in directions])
    if (contrast.max() < 13.8 or contrast.max() < 1.32 * np.median(contrast) or
            abs(directions[np.argmax(contrast)]) > .13):
        return 0
    # Estimate the recurrence and phase of occluding roofs. A strong
    # individual dark/light edge is insufficient: require repeated
    # spacing compatible with a row of ordinary car-width spaces.
    periods = np.arange(2.35, 3.01, .01)
    centred = brightness - np.mean(brightness)
    wave = np.exp((-2j * np.pi) * along / periods[:,None]) @ centred
    k = np.argmax(abs(wave))
    if not 2 <= k <= len(periods)-3 or abs(wave[k]) < .211 * abs(centred).sum():
        return 0
    pitch = periods[k]
    phase = (-np.angle(wave[k]) / (2*np.pi) - .5) * pitch
    origin = phase + math.ceil((start-.28-phase)/pitch)*pitch
    origin = max(start+.36, origin)
    count = int((end-origin-.35)/pitch)
    if count < 4:
        return 0

    # Save only aggregate height and paint class for likely occupied
    # spaces. No vehicle identity, photography or raw heights ship.
    along = origin + (np.arange(count)+.5) * pitch
    across = .5*(l + (r-l)*(along-left)/(right-left))
    u = along[:,None,None] + np.arange(-2,3)[None,None,:]*.32
    v = across[:,None,None] + np.arange(-4,5)[None,:,None]*.367
    loc = a + np.array(key)*SPAN + u[...,None]*basis[:,0] + v[...,None]*basis[:,1]
    rgb, height = sample(root, key, *np.moveaxis(loc,-1,0))
    roof = np.percentile(height, 85, axis=(1,2))
    cover = ((height >= .72) & (height <= 2.43)).mean(axis=(1,2))
    tone = rgb.mean(axis=-1)
    mid = np.median(tone[:,2:-2],axis=(1,2))
    high = np.percentile(tone, 87, axis=(1,2))
    low = np.percentile(tone, 14, axis=(1,2))
    bright = (high > 191) & (mid > 148) & (high-low > 46)
    present = ((cover > .56) & (roof > 1.) | bright) & (roof < 2.5)
    # Specular windscreen highlights can identify a car, but do not
    # reliably distinguish polished steel from white enamel. Require
    # the whole centre band to be bright, and leave uncertain colours
    # to the normal fleet distribution.
    b, g, r = np.median(rgb[:,2:-2], axis=(1,2)).T
    red = (r > b+34) & (r > g+33)
    blue = (b > r+28) & (b > g+15)
    white = (mid > 215) & (high > 232)
    silver = (mid > 177) & (high > 209)
    dark = (mid < 95) & (high < 175)
    colour = np.select([red, blue, white, silver, dark], [5, 4, 1, 2, 3], default=0)
    stalls = [[i, int(colour[i]), round(float(roof[i])*10)]
              for i in range(count) if present[i]]
    return [round(float(origin)*1000), round(float(pitch)*1000), count, stalls]


def prepare(sheet, key, rows, root):
    lines = paths(sheet)
    edges = sheet_edges(sheet)
    changes = defaultdict(list)
    occupied = []
    summary = []
    for fid, points in rows:
        record = {'id':fid, 'key':tag(key)}
        try:
            q, basis, nearby, road = near(lines, points)
            record['road'] = road
            record['points'] = np.round(q + np.array(key) * SPAN,2).tolist()
            match = facing(edges, q, basis)
            insert = splice(q, basis, match)
            section = shell(sheet['c'], q, match, insert)
            clear(sheet, q, nearby, section)
            uv, light = evidence(root, key, section)
            stripe = paint(root, key, q, basis, uv, light)
            index, first, last, *_ = match
            lo,hi = section.bounds[:2], section.bounds[2:]
            for ix, (a,b,edge) in edges.items():
                if ix != index and (b+.55 >= lo).all() and (a-.55 <= hi).all():
                    if sh.distance(section,sh.LineString(edge)) < .55:
                        raise Reject('other kerb')
            if any(sh.distance(earlier,section)<.88 for earlier in occupied):
                raise Reject('adjacent')
            if any(first < i+n and last > i-1 for i,n,*_ in changes[index]):
                raise Reject('same segment')
            occupied.append(section)
            frame = np.rint(q * 20).astype('i4').ravel().tolist()
            changes[index].append([first+1,last-first-1,insert.reshape(-1).tolist(),frame,stripe,fid])
            record['area'] = round(section.area,1)
            record['slots'] = stripe and stripe[2]
            record['insert'] = insert.reshape(-1).tolist()
            record['range'] = [list(index),first,last]
            outcome = 'accepted'
        except Reject as error:
            outcome = str(error)
        record['result'] = outcome
        summary.append(record)
    plan = []
    for (pi,ri), edits in sorted(changes.items()):
        ring = sheet['c'][pi][ri]
        digest = 0
        for value in ring:
            digest = ((digest ^ value) * 16777619) & 0xffffffff
        plan.append([pi, ri, len(ring), digest, sorted(edits,reverse=True)])
    return plan, summary


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('root', type=Path)
    parser.add_argument('output', type=Path)
    parser.add_argument('--report', type=Path)
    args = parser.parse_args()
    by_sheet = defaultdict(list)
    for key, fid, q in meetings(args.root):
        by_sheet[key].append((fid,q))
    summary, payload = [], {}
    for key, rows in sorted(by_sheet.items()):
        data = objects(tiles / (tag(key) + '.js'))
        edits, report = prepare(data, key, rows, args.root)
        if edits:
            payload[tag(key)] = edits
        summary.extend(report)
    print(Counter(q['result'] for q in summary))
    args.output.write_text(json.dumps(payload, separators=(',',':')))
    if args.report:
        args.report.write_text(json.dumps(summary))

if __name__=='__main__':
    main()
