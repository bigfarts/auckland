"""Rebuild the measured wings of the village in village-wings.md."""
from importlib import import_module

import numpy as np
import shapely as sh

common = import_module('abbotts-roof')
least, greatest = common.least, common.greatest
bounds = sh.box(-80, -185, 280, 145)
origin = np.array([958.1, 307.5])


def axis(x, z):
    return np.asarray([[x, -z], [z, x]])/np.hypot(x, z)


axes = axis(.858, -.5137)


class Frame:
    def __init__(self, x, z, dx, dz):
        self.o = np.asarray([x, z])
        self.b = axis(dx, dz)

    def uv(self, points):
        return (np.asarray(points) @ self.b.T+self.o-origin) @ axes

    def plane(self, du, dv, h):
        q = self.b @ [du, dv]
        return [(bounds, np.r_[q @ axes, h+q @ (origin-self.o)])]


centre = Frame(*origin, .858, -.5137)
north = Frame(1090.6, 109.6, .9743, .225)
west = Frame(934.6, 321.1, .70186917, -.71230588)
court = Frame(956., 369.4, .97203924, .23481847)
lobby = Frame(959.5, 280.6, 10.5, 1.8)
p = centre.plane


def horizontal(h):
    return [(bounds, np.array([0., 0., h]))]


def capped(lo, hi, roof):
    return greatest(horizontal(lo), least(horizontal(hi), roof))


bays = [
    (0., 1.49, [19.64]*3, [4.25, 17.125, 23.625]),
    (-5.5, 1.87, [19.28, 19.28, 19.54, 19.54], [32.875, 38.375, 50.75, 57.5]),
    (-11.6, 2.26, [19.24]*4, [70.625, 77.25, 101.375, 107.875]),
    (-17., .97, [19.18]*4, [121.125, 127.75, 140.625, 147.375]),
]


def tower():
    n = north.plane
    hips = []
    # Successive setbacks along the golf course. The long shallow
    # pitches continue around the corner towards the entrance.
    for a, b, k, t, l, m in [
            (-2., 35., 17.29, 20.82, .005, -.004),
            (27., 69., 18.71, 19.69, 0., -.008),
            (60., 120., 19.67, 18.13, .005, -.004),
            (112., 165., 21.24, 17.01, .004, -.006)]:
        hips.append(least(n(.264, l, k), n(-.263, m, t),
                          n(0, .264, 17.23-.264*a), n(0, -.264, 17.23+.264*b)))
    hips.append(least(p(.002, -.264, 20.25), p(.003, .262, 17.32),
                      p(.26, 0, 3.74), p(-.26, 0, 43.16)))
    roof = capped(17.33, 19.06, greatest(*hips))
    # Separate transverse gables. Their ridges and vertical fronts step
    # back from a shallow outer skirt at the ends of each paired bay.
    pieces, cuts = [], []
    for left, setback, level, centres in bays:
        for j, v in enumerate(centres):
            ls = max(v-3.23, (v+centres[j-1])/2) if j else v-3.23
            rs = min(v+3.23, (v+centres[j+1])/2) if j+1 < len(centres) else v+3.23
            a, b = left+setback, left+6.56
            gable = sh.Polygon(north.uv([[a, ls], [b, ls], [b, rs], [a, rs]]))
            cuts.append(gable)
            peak = level[j]
            shape = least(n(0, .525, peak-.525*v), n(0, -.525, peak+.525*v),
                          n(-.525, 0, 18.86+.525*b))
            base = []
            common.cover(base, gable, roof)
            pieces.extend(greatest(base, shape))
    common.cover(pieces, bounds.difference(sh.union_all(cuts)), roof)
    return common.grouped(pieces)


def central():
    west = greatest(p(.558, 0, 5.59), p(.299, 0, 7.29))
    outer = least(west, p(-.564, .005, 40.61),
                  p(-.003, .550, 11.85), p(-.007, -.556, 27.30))
    inner = greatest(p(-.558, 0, 17.72), p(.555, .002, -16.77),
                     p(-.007, -.547, 12.07), p(-.003, .562, -3.96))
    atrium = least(p(-.004, .170, 8.58), p(-.004, -.158, 13.27))
    # The two cross-bars at the front and on the eastern return.
    wing = least(west, p(-.558, 0, 17.72), p(0, -.55, 31.6))
    east = least(p(.555, .002, -16.77), p(-.564, .005, 40.61),
                 p(0, .55, 16.32), p(0, -.55, 30.2))
    main = greatest(least(outer, greatest(inner, atrium)), wing, east)
    return capped(8.54, 12., main)


def west_roof():
    t = west.plane
    outer = least(t(.538, -.004, 7.60), t(-.555, .008, 28.30),
                  t(.002, .548, 40.40), t(-.005, -.537, 7.91))
    inner = greatest(t(-.557, .009, 13.95), t(.545, -.004, -6.70),
                     t(-.008, -.568, -16.61), t(.009, .568, 14.05))
    skylight = least(t(.155, 0, 7.97), t(-.167, .001, 13.98))
    # Short high cross-pitches at both outer corners.
    rear = least(t(.003, .309, 25.32), t(-.008, -.53, -13.71),
                 t(.452, 0, 10.55), t(-.452, 0, 13.74))
    side = least(t(-.008, .289, 24.74), t(-.011, -.541, -15.26),
                 t(-.45, 0, 27.16), t(.45, 0, -3.71))
    end = least(t(.002, .456, 13.99), t(.446, -.005, -1.75),
                t(-.004, -.406, 8.70), t(-.46, 0, 26.85))
    return capped(9.12, 11.8, greatest(least(outer, greatest(inner, skylight)), rear, side, end))


def low_court():
    t = court.plane
    # Shallow return around the open court, clipped at the diagonal corners.
    outer = least(t(.264, .003, 9.0), t(-.264, 0, 17.1),
                  t(-.002, .266, 14.13), t(.001, -.265, 5.93),
                  t(.191, -.185, 5.94), t(-.186, -.189, 11.70),
                  t(.18, .18, 12.75))
    inner = greatest(t(-.264, 0, 6.48), t(.264, 0, -1.97),
                     t(0, -.261, .58), t(-.003, .269, 9.66),
                     t(-.185, .191, 9.64), t(.18, .18, 3.66))
    return capped(5.98, 7.39, least(outer, inner))


def eastern():
    # The roof steps down behind the diagonal hip into a narrow dark deck.
    deck = capped(14.28, 15.24, least(p(-.262, -.040, 28.84), p(.115, .03, 8.64)))
    high = least(p(-.384, -.385, 52.69), p(.395, .394, -20.12),
                 p(0, .37, 2.2), p(-.34, 0, 34.55), p(0, -.33, 32.96))
    return capped(14.28, 16.7, greatest(deck, high))


def sections(r):
    def uv(ring):
        return (np.asarray(ring).reshape(-1, 2)*.1-origin) @ axes

    path = uv(r[1])
    outline = sh.Polygon(path, list(map(uv, r[11])))
    left = outline
    parts = []

    def apply(section, roof):
        nonlocal left
        common.cover(parts, left.intersection(section), roof)
        left = left.difference(section)

    def block(i, j):
        return sh.Polygon(path[i:j+1])

    # The open drop-off, the higher foyer and the surrounding wings meet
    # at measured breaks. Preserve the original inner garden completely.
    t = lobby.plane
    cover = least(t(.264, 0, 4.04), t(-.262, -.007, 6.78),
                  t(-.020, .276, 7.60))
    apply(block(65, 72), capped(4.045, 5.40, cover))
    hall = sh.Polygon([*path[63:66], *path[72:75], *lobby.uv([[12., 15.], [6., 20.], [0., 21.]])])
    front = least(t(-.465, -.026, 16.06), t(-.036, .462, 9.55),
                  t(.382, .262, 9.19), t(0, -.45, 19.9))
    apply(hall, capped(9.99, 11.86, front))
    apply(block(78, 101).union(sh.box(53.3, 2.11, 62., 11.4)), tower())
    apply(block(107, 131).union(sh.box(43.66, 33.94, 61.87, 36.)),
          eastern())
    apply(sh.Polygon([*path[133:], *path[:7]]), low_court())
    apply(block(12, 63), west_roof())
    apply(sh.box(64.15, 23., 72., 33.8), horizontal(5.97))
    apply(sh.box(-3., -6.11, 2.65, 13.), horizontal(6.02))
    apply(left, central())
    vertices, faces = common.pack(common.grouped(parts), outline, axes, origin, 35.9)
    # Package the observed bay positions with the facets. The transverse
    # ridges are in the northern frame, with the origin of each wall
    # subtracted to give stations in metres along the edge.
    raised = {}
    for j, (_, _, _, centres) in enumerate(bays):
        start = (path[86-2*j] @ axes.T+origin-north.o) @ north.b[:, 1]
        raised[str(54+2*j)] = [round(v-start, 2) for v in centres]
    port = dict(o=lobby.o.tolist(), axis=lobby.b[:, 0].tolist(),
                posts=[[1., -11.54], [9.65, -11.54], [1., -1.29], [9.65, -1.29]])
    village = dict(vertices=vertices, faces=faces, origin=origin.tolist(),
                   axis=axes[:, 0].tolist(), raised=raised, port=port)
    return dict(kind=7, levels=3, wall=93, peak=196, tiers=[], village=village)
