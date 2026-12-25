"""Bind building metadata to the physical plan that supplied it."""

import shapely as shp


def plan_kind(kind, floors, area):
    """Retain an explicit two- or three-storey home in a small envelope."""
    if area >= 32 or kind in (8, 11):
        return kind
    if area >= 24 and kind in (1, 2) and floors in (2, 3):
        return kind
    return 9


class BuildingIndex:
    """Index one Vector's OSM polygons in the same coordinate system as LINZ."""

    def __init__(self, blocks):
        self.blocks = blocks
        self.by_id = {b[-1]: i for i, b in enumerate(blocks)}
        self.plans = [shp.Polygon(b[0]) for b in blocks]
        self.index = shp.STRtree(self.plans)

    def lookup(self, fid, rings):
        # gaps() keeps an original way unchanged, with the negative ID.
        # Its bbox centre can sit in the next building or a courtyard.
        if -90_000_000_000 < fid < 0:
            i = self.by_id.get(-fid)
            if i is not None and self.blocks[i][0] is rings[0]:
                return self.blocks[i]
            if i is None:
                return
            p = shp.Polygon(rings[0], rings[1:])
            if p.is_valid and self.plans[i].is_valid and p.equals(self.plans[i]):
                return self.blocks[i]
            return

        # LINZ plans and laser infill have no such relationship. A name,
        # storey count or entire height should only cross layers when the
        # same building accounts for most of the area in *both* plans.
        p = shp.Polygon(rings[0], rings[1:])
        area = p.area
        if not p.is_valid or area <= 0:
            return
        matches = []
        for i in self.index.query(p):
            other = self.plans[i]
            size = other.area
            if min(area, size) < max(area, size) * .60 or not other.is_valid:
                continue
            common = p.intersection(other).area
            if common >= max(area, size) * .60:
                matches.append((common / (area + size - common), i))
        matches.sort(reverse=True)
        if matches and (len(matches) == 1 or matches[0][0] - matches[1][0] >= .12):
            return self.blocks[matches[0][1]]
