"""Rebuild the signed apartment facets in abbotts.md from local measured cuts."""
from collections import defaultdict
from functools import reduce

import numpy as np
import shapely as sh

# Axes and cut coordinates are horizontal metres on local sheet 5_3.
# Vertical coordinates below are above the archived 34.50 m NZVD2016 base.
origin = np.array([755.66615143, 315.50224655])
axes = np.array([[.96227525, -.27207783], [.27207783, .96227525]])
bounds = sh.box(-5, -5, 324, 64)
precision = 1e-6


def grouped(parts):
    bins = defaultdict(list)
    for area, plane in parts:
        for geom in sh.get_parts(area):
            if geom.area > 1e-9:
                bins[tuple(plane)].append(geom)
    return [(sh.union_all(values, grid_size=precision), np.array(key))
            for key, values in bins.items()]


def half(x, y, c):
    """A half plane x*u + y*v + c >= 0 large enough to cut this site."""
    n = np.array([x, y])
    centre = -c*n/(x*x+y*y)
    s = n*(2000/np.linalg.norm(n))
    t = np.array([s[1], -s[0]])
    return sh.Polygon([centre+t, centre-t, centre-t+s, centre+t+s])


def field(u=0., v=0., c=0.):
    return [(bounds, np.array([u, v, c]))]


def pair(a, b, sign):
    """Select the upper or lower envelope, keeping exact planes for packing."""
    parts = []
    for p, left in a:
        for q, right in b:
            if not p.intersects(q):
                continue
            overlap = sh.intersection(p, q, grid_size=precision)
            if overlap.geom_type == 'GeometryCollection':
                overlap = sh.union_all([v for v in sh.get_parts(overlap) if v.area > 1e-9])
            if overlap.area < 1e-9:
                continue
            du, dv, h = (left-right)*sign
            # Nearly parallel pitches can intersect kilometres from
            # the site. A 2 km clipping polygon cannot span that case.
            # Both site frames lie within 500 m of their local origin.
            if abs(du)+abs(dv) < 1e-9 or abs(h) > 500*(abs(du)+abs(dv)):
                parts.append((overlap, left if h >= 0 else right))
                continue
            clip = half(du, dv, h)
            parts.append((sh.intersection(overlap, clip, grid_size=precision), left))
            parts.append((sh.difference(overlap, clip, grid_size=precision), right))
    return grouped(parts)


def least(*parts):
    return reduce(lambda a, b: pair(a, b, -1), parts)


def greatest(*parts):
    return reduce(lambda a, b: pair(a, b, 1), parts)


def cover(parts, area, roof):
    for section, plane in roof:
        region = sh.intersection(section, area, grid_size=precision)
        if region.area > 1e-8:
            parts.append((region, plane))


# Boundaries of groups, eave, plateau, slope, ends of the inclined runs
# across and along each wing, north and south of the spine, diagonal cut
# centre, rear slope datum, edge of the lower triangular deck, deck height.
profiles = [
    (10.88, 69.58, 11.61, 13.92, .505, 24.19, 42.77, 9.43, 47.05, 55.90, 33.15, 46.29, 48.15, 2.23),
    (69.58, 128., 12.58, 14.84, .514, 82.46, 100.76, 9.79, 47.46, 55.99, 91.45, 46.33, 48.35, 3.22),
    (128., 196.1, 12.55, 14.84, .509, 150.58, 169.06, 20.56, 47.54, 56.30, 159.40, 46.80, 48.85, 3.22),
    (196.1, 242., 13.57, 15.87, .509, 208.93, 227.35, 10.25, 47.83, 56.55, 217.65, 47.02, 49.10, 4.16),
]


def plates(outline):
    parts = []
    cover(parts, outline.intersection(sh.box(-2, 0, 10.88, 60)), field(c=3.13))
    for i, profile in enumerate(profiles):
        a, b, e, h, pitch, l, r, tip, north, south, x, back, cut, deck = profile
        area = outline.intersection(sh.box(a, 0, b, 60))
        # Retain the low flat roofs along the rear, beneath each vee.
        well = sh.Polygon([(x, cut), (x-15, cut+15), (x+15, cut+15)])
        cover(parts, area.intersection(well), field(c=deck))
        branch = least(field(1, 0, -l), field(-1, 0, r), field(0, 1, -tip))
        spine = greatest(field(0, 1, -north), branch)
        rear = greatest(field(.7071, -.7071, (back-x)*.7071),
                        field(-.7071, -.7071, (back+x)*.7071))
        d = least(spine, rear, field(0, -1, south))
        if i in (0, 1, 3):
            d = least(d, field(1, 0, -[13.01, 70.24, 0, 196.59][i]))
        if i in (0, 2):
            d = least(d, field(-1, 0, b+1.34))
        steep = [(p, c*pitch+[0, 0, e]) for p, c in d]
        roof = least(field(c=h), greatest(field(c=e-.09), steep))
        cover(parts, area.difference(well), roof)

    # The eastern block has an extra floor and a separate low-pitch cap.
    east = outline.intersection(sh.box(242, 0, 320, 60))
    high = east.intersection(half(1, 0, -257.68)).intersection(half(1, -1, -227.95))
    link = east.intersection(sh.box(240, 15.38, 261, 20.85))
    high = high.union(link)
    setback = greatest(field(-1, 0, 270.24), field(0, 1, -27.6), field(1, 0, -299.9))
    d = least(setback, field(1, 0, -257.68), field(-1, 0, 312.1),
              field(0, 1, -1.24), field(0, -1, 39.6),
              field(-.7071, -.7071, 340.98*.7071), field(.7071, -.7071, -227.95*.7071))
    top = least(field(c=17.03), greatest(field(c=16.46), [(p, c*.251+[0, 0, 16.42]) for p, c in d]))
    cover(parts, high.difference(link), top)
    cover(parts, link, field(c=16.97))
    west = east.difference(high)
    wedge = west.intersection(half(1, 1, -307.98).union(half(1, 0, -259.94)))
    cover(parts, wedge, field(c=3.97))
    branch = least(field(1, 0, -249.75), field(-1, 0, 259.03), field(0, 1, -5.3))
    d = least(greatest(field(0, 1, -47.83), branch), field(0, -1, 56.55),
              field(-.7071, -.7071, 306.14*.7071))
    roof = least(field(c=15.87), greatest(field(c=13.47), [(p, c*.509+[0, 0, 13.57]) for p, c in d]))
    cover(parts, west.difference(wedge), roof)
    return grouped(parts)


def sections(r):
    # The archived square corner extends over a clear triangular forecourt.
    ring = r[1].copy()
    # Three approaches. The outer lines represent the low overhead
    # cover. Move the walls to the first full-height return behind it.
    ring[100:104] = [8122, 3784, 8155, 3794]
    ring[128:132] = [8685, 3932, 8713, 3940]
    ring[156:160] = [9338, 4135, 9370, 4144]
    ring[14:16] = [10482, 4284, 10340, 4362]
    outline = sh.Polygon((np.asarray(ring).reshape(-1, 2)*.1-origin) @ axes)
    parts = plates(outline)
    vertices, faces = pack(parts, outline, axes, origin, 34.5)
    return dict(kind=3, levels=4, wall=125, peak=170, outline=ring,
                courts=dict(vertices=vertices, faces=faces, origin=origin.tolist(),
                            axis=axes[:, 0].tolist(),
                            hoods={'27': [1.74, 3.82], '41': [1.25, 2.86], '55': [1.32, 2.83]}))


def pack(parts, outline, axes, origin, base):
    # Node every intersection before triangulation. Both sides of each step
    # use the same horizontal vertices, including junctions with a ridge.
    lines = sh.union_all([p.boundary for p, c in parts], grid_size=precision)
    regions = sh.get_parts(sh.polygonize(sh.get_parts(lines)))
    heights = {}
    faces = []
    for region in regions:
        q = region.representative_point()
        if region.area < .00001 or not outline.contains(q):
            continue
        fit = next((c for p, c in parts if p.covers(q)), None)
        if fit is None:
            # Parallel clipping operations can leave a strip at grid
            # precision. Require both a tiny area and a sub-grid width.
            if region.area > .0001 or not region.buffer(-2*precision).is_empty:
                raise ValueError('Uncovered roof region')
            continue
        for face in sh.get_parts(sh.constrained_delaunay_triangles(region)):
            uv = np.asarray(face.exterior.coords[:3])
            xz = np.rint((uv @ axes.T+origin)*1000).astype(int)
            y = np.rint((uv @ fit[:2]+fit[2]+base)*100).astype(int)
            xy = xz[1:]-xz[0]
            cross = xy[0, 0]*xy[1, 1]-xy[0, 1]*xy[1, 0]
            if not cross:
                continue
            ids = []
            for (x, z), h in zip(xz, y):
                key = (int(x), int(z), int(h))
                ids.append(heights.setdefault(key, len(heights)))
            faces.extend(ids if cross < 0 else ids[::-1])
    vertices = [n for p in heights for n in p]
    return vertices, faces
