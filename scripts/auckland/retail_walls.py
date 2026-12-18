"""Separate indoor room outlines from outdoor barrier runs on the same sheet.

Some mall tenant polygons in OSM have barrier=wall on each lease boundary.
Rendering those as freestanding perimeter fences blocks every retail door.
Require a closed room with a shared party wall or an
independently mapped enclosing retail building and no physical wall properties.
"""

from collections import defaultdict

import shapely as shp

tenants = {
    "restaurant",
    "fast_food",
    "cafe",
    "bank",
    "pharmacy",
    "bureau_de_change",
    "ice_cream",
    "cinema",
    "pub",
    "doctors",
}


def retail_unit(path, tags):
    return (
        tags.get("barrier") == "wall"
        and (tags.get("shop", "") not in ("", "no") or tags.get("amenity") in tenants)
        and not any(attr in tags for attr in ("wall", "material", "height", "fence_type", "building"))
        and len(path) > 3
        and path[0] == path[-1]
    )


def tenancy_walls(ways):
    # A point of contact is insufficient. The outlines must share at
    # least two distinct vertices defining a common wall segment.
    edges = defaultdict(set)
    rooms = {}
    for _, oid, path, tags in ways:
        if not retail_unit(path, tags):
            continue
        rooms[oid] = path
        for a, b in zip(path, path[1:]):
            if a != b:
                edges[tuple(sorted((tuple(a), tuple(b))))].add(oid)
    linked = {oid for refs in edges.values() if len(refs) > 1 for oid in refs}
    # A free-standing kiosk can be wholly inside the mall envelope
    # without sharing a wall. Require an independently recorded larger
    # retail footprint, never just the land-use boundary or parking lot.
    loose = rooms.keys() - linked
    if not loose:
        return linked
    shells = []
    for _, oid, path, tags in ways:
        if tags.get("building") not in ("retail", "mall", "commercial", "yes"):
            continue
        if len(path) < 4 or path[0] != path[-1]:
            continue
        shell = shp.Polygon(path)
        if shell.is_valid and shell.area > 200:
            shells.append(shell)
    index = shp.STRtree(shells)
    for oid in loose:
        room = shp.Polygon(rooms[oid])
        if not room.is_valid or room.area < 3:
            continue
        if any(shells[i].area > room.area * 1.39 and shells[i].covers(room) for i in index.query(room)):
            linked.add(oid)
    return linked
