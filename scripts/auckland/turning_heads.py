"""Build signed seal and footway edits from reviewed LINZ kerb controls."""

import json
from collections import defaultdict
from difflib import SequenceMatcher
from pathlib import Path

import numpy as np
import shapely as sh
from local_roads import raw_page
from shoulder_kerbs import stamp

here = Path(__file__).parent


def curve(a, b, c, d, n):
    t = np.linspace(0, 1, n + 1)[:, None]
    return (
        (1 - t) ** 3 * a + 3 * (1 - t) ** 2 * t * b + 3 * (1 - t) * t**2 * c + t**3 * d
    )


def arc(centre, r, start, end, steps):
    t = np.linspace(start, end, steps + 1) * np.pi / 180
    return centre + r * np.column_stack((np.cos(t), np.sin(t)))


def frame(direction):
    a = direction / np.linalg.norm(direction)
    return np.array([a, [-a[1], a[0]]])


def unit_path(path, step):
    return np.reshape(path, (-1, 2)) * step


def turning_head(row, path, offset, bank, full):
    """A circular back with two flared, tangent approaches to a straight bank."""
    marker = np.array(row["marker"]) * 0.1
    if np.linalg.norm(path[-1] - marker) < np.linalg.norm(path[0] - marker):
        path = path[::-1]
    assert np.linalg.norm(path[0] - marker) < 0.095
    T = frame(path[1] - path[0])
    x, z, r = row["circle"]
    centre = ([x, z] - offset - path[0]) @ T.T
    assert np.linalg.norm(centre) < 2.4 and 5.5 < r < 11.5
    (train, dev), (test, err) = row["support"]
    assert train >= 25 and test >= 13 and dev <= 0.2 and err <= 0.18
    a, station, neg, pos = row["mouth"]
    q = arc(centre, r, -a, a - 360, round(r * (360 - 2 * a) * np.pi / 180 / 0.86))

    def flare(P, bank):
        V = P - centre
        tangent = np.array([abs(V[1]), -np.sign(bank) * V[0]]) / r
        B = np.array([station, bank])
        d = station - P[0]
        length = min(0.435 * d, abs(P[1] - bank) * 0.91 / abs(tangent[1]))
        assert d > 1 and length > 0.5
        return curve(
            P, P + tangent * length, B - [d * 0.36, 0], B, max(6, round(d / 0.85))
        )

    shape = np.vstack([flare(q[0], -neg)[:0:-1], q, flare(q[-1], pos)[1:]])
    result = path[0] + shape @ T
    # Limit the flare to this surveyed end. Blend back to the existing
    # banks instead of widening an entire long straight through a bend.
    if not full:
        _, _, start, count = row["ring"]
        for i, j in [(0, start - 1), (-1, start + count)]:
            point = bank[start if i == 0 else start + count - 1]
            d = np.linalg.norm(bank[j] - result[i])
            if d < 9:
                continue
            fraction = (station + 6) / np.linalg.norm(bank[j] - point)
            meet = point + min(1, fraction) * (bank[j] - point)
            result = np.vstack([meet, result]) if i == 0 else np.vstack([result, meet])
    return result


def anchors(points):
    out = []
    for p in points:
        if len(p) == 2:
            out.append(p)
        else:
            count, x, z, u, v, tx, tz = p
            out.extend(curve(np.array(out[-1]), [x, z], [u, v], [tx, tz], count)[1:])
    return np.array(out)


def coords(points, step):
    return np.rint(np.asarray(points) / step).astype(int).ravel().tolist()


def polygon(paths):
    outer, *holes = [unit_path(p, 0.02) for p in paths]
    return sh.Polygon(outer, holes)


def source(road):
    return stamp([road[1], road[2], road[4], len(road[7]), *road[7]], 2166136261)


def changes(old, new):
    pairs = lambda p: list(zip(p[::2], p[1::2]))
    seq = SequenceMatcher(None, pairs(old), pairs(new), autojunk=False)
    return [
        [a, b - a, new[2 * c : 2 * d]]
        for kind, a, b, c, d in reversed(seq.get_opcodes())
        if kind != "equal"
    ]


def fit_walks(roads, seal, returns):
    """Keep mapped pavement outside a measured kerb. Shared footway vertices
    move together, with all road and crossing attachments held fixed.
    """
    linked = defaultdict(set)
    for road in roads:
        path = road[7]
        for p in zip(path[::2], path[1::2]):
            linked[p].add(road[1])
    expanded = sh.buffer(returns, 2.2)
    sh.prepare(expanded)
    sh.prepare(seal)
    boundary = seal.boundary

    def place(p, half):
        v = sh.Point(p)
        if not sh.contains(expanded, v):
            return p
        d = sh.distance(v, boundary)
        if d < 0.0001 or d > half + 0.21:
            return p
        near = np.asarray(sh.shortest_line(v, boundary).coords)[1]
        n = (p - near) / d
        if sh.contains(seal, v):
            n = -n
        q = near + n * (half + 0.21)
        if np.linalg.norm(q - p) > 1.68 or sh.contains(seal, sh.Point(q)):
            return p
        return q

    def eligible(road):
        return road[1] == 12 and road[4] & 32 and not road[4] & 14 and road[2] <= 210

    shifts = {}
    active = []
    for road in roads:
        if not eligible(road):
            continue
        old = unit_path(road[7], 0.05)
        if not sh.intersects(expanded, sh.LineString(old)):
            continue
        active.append(road[0])
        for p in zip(road[7][::2], road[7][1::2]):
            if linked[p] == {12}:
                shifts[p] = place(np.array(p) * 0.05, road[2] * 0.005)

    for road in roads:
        if road[1] != 12:
            continue
        old = unit_path(road[7], 0.05)
        points = list(zip(road[7][::2], road[7][1::2]))
        if road[0] not in active and not any(p in shifts for p in points):
            continue
        half = road[2] * 0.005
        target = [shifts.get(points[0], old[0])]
        for i, (p, q) in enumerate(zip(old, old[1:]), 1):
            length = np.linalg.norm(q - p)
            # Interior samples stop long chords cutting inside the bulb
            # even where both original endpoints clear the seal.
            steps = max(1, int(np.ceil(length / 1.6)))
            end = shifts.get(points[i], q)
            if (
                road[0] in active
                and steps > 1
                and sh.intersects(expanded, sh.LineString([p, q]))
            ):
                t = np.linspace(0, length, steps + 1)
                original = p + t[:, None] * (q - p) / length
                delta = np.array([place(v, half) - v for v in original])
                start = target[-1] - p
                delta[0] = start
                delta[-1] = end - q
                # Taper into fixed road nodes and avoid changing direction
                # across a driveway or a branch of the street.
                for j in range(1, steps):
                    if abs(delta[j] @ (q - p)) > 0.47 * length * max(
                        np.linalg.norm(delta[j]), 0.1
                    ):
                        delta[j] = 0
                    u = max(0, 1 - t[j] / 3.3)
                    v = max(0, 1 - (length - t[j]) / 3.3)
                    if u + v >= 1:
                        delta[j] = start * (1 - j / steps) + (end - q) * (j / steps)
                    else:
                        delta[j] = start * u + (end - q) * v + delta[j] * (1 - u - v)
                if steps > 3:
                    delta[1:-1] = 0.26 * (delta[:-2] + delta[2:]) + 0.48 * delta[1:-1]
                reduced = sh.simplify(sh.LineString(original + delta), 0.065)
                target.extend(np.asarray(reduced.coords)[1:-1])
            target.append(end)
        new = coords(target, 0.05)
        if new != road[7]:
            assert not np.any(
                np.linalg.norm(np.diff(unit_path(new, 0.05), axis=0), axis=1) < 0.1
            )
            yield road[0], changes(road[7], new)


def build(key, plan):
    s = raw_page(key)
    offset = np.array(key.split("_"), int) * 1200
    roads = {r[0]: r for r in s["r"]}
    touched = set()
    rings = defaultdict(list)
    returns = []
    markers = []
    islands = []

    def edit(span, path, side=True):
        a, b, start, count = span
        vertices = coords(path, 0.02)
        assert min(vertices) > 850 and max(vertices) < 59150
        rings[a, b].append([start, count, vertices])
        if side:
            returns.append(sh.LineString(unit_path(vertices, 0.02)))

    for row in plan["heads"]:
        road = roads[row["way"]]
        # Explicit walks only. An assumed parallel strip would fold
        # into the bulb. Exclude roundabouts and separated levels.
        assert road[1] in (6, 7) and road[3] == 2 and not road[4] & (95 | 768)
        marker = row["marker"]
        assert any(t[:3] == [8, *marker] for t in s["p"])
        markers.append(marker)
        touched.add(road[0])
        path = unit_path(road[7], 0.05)
        a, b, start, count = row["ring"]
        bank = unit_path(s["c"][a][b], 0.02)
        edit(
            row["ring"],
            turning_head(
                row,
                path,
                offset,
                bank,
                row["way"] in plan.get("junction", {}).get("checks", []),
            ),
        )
    if "junction" in plan:
        j = plan["junction"]
        touched.update(j["checks"])
        x, z, tx, tz = j["axis"]
        for row in j["lines"]:
            path = anchors(row["anchors"]) @ frame(np.array([tx, tz])) + [x, z] - offset
            edit(row["ring"], path)
        island = j["island"]
        x, z, r = island["pavers"]
        edit(island["ring"], arc([x, z] - offset, r, 90, 450, 32), False)
        islands.append(island["pavers"])
    restore = []
    for (a, b), edits in sorted(rings.items()):
        path = s["c"][a][b]
        edits.sort(reverse=True)
        restore.append([a, b, len(path), stamp(path), edits])
        previous = len(path) // 2
        for start, n, new in edits:
            assert start + n <= previous
            if start + n == previous and previous < len(path) // 2:
                returns.append(
                    sh.LineString(
                        unit_path(
                            [*new[-2:], *path[2 * previous : 2 * previous + 2]], 0.02
                        )
                    )
                )
            path[2 * start : 2 * (start + n)] = new
            previous = start
        assert path[:2] == path[-2:]
    surfaces = [polygon(s["c"][i]) for i in sorted({a for a, b in rings})]
    seal = sh.MultiPolygon(surfaces)
    assert sh.is_valid(seal), sh.is_valid_reason(seal)
    lines = sh.MultiLineString(returns)
    # Reject edits crossing a building or displacing a protected way.
    for r in s["b"]:
        p = sh.Polygon(unit_path(r[1], 0.1))
        assert sh.distance(p, lines) > 0.6, r[0]
    for road in s["r"]:
        p = sh.LineString(unit_path(road[7], 0.05))
        if sh.distance(p, lines) < 3.6:
            touched.add(road[0])
    walks = dict(fit_walks(s["r"], seal, lines))
    signed = []
    for i in sorted(touched | walks.keys()):
        r = roads[i]
        assert sum(q[0] == i for q in s["r"]) == 1
        signed.append([i, source(r), *([walks[i]] if i in walks else [])])
    return [signed, restore, markers, islands]


def main():
    data = json.loads((here / "turning-heads.json").read_text())
    out = here.parent.parent / "src" / "auckland" / "streetscape-turn-data.js"
    rows = []
    for key, plan in data.items():
        row = build(key, plan)
        rows.append('  "' + key + '":' + json.dumps(row, separators=(",", ":")))
    comment = "// Generated by scripts/auckland/turning_heads.py. © OpenStreetMap contributors, LINZ CC BY 4.0.\n"
    out.write_text(comment + "export default {\n" + ",\n".join(rows) + "\n}\n")


if __name__ == "__main__":
    main()
