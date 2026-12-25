"""Recover white rails and yellow dashes around reviewed priority panels."""
import json
import sys
from importlib import import_module
from pathlib import Path

import numpy as np
import shapely as sh
from scipy import ndimage as ndi

kerbs = import_module("shared-kerbs")

# A panel records the start and end, inner and outer edges, centre of the
# middle word, text axis, words in driving order and optional taper end.
# Distances are in metres along the archived (pre-fit) road centreline.
panels = [
    [52.48, 63.82, 2.48, 5.32, 58.17, 3.85, ["T3", "HV", "LANE"]],
    [120., 131.38, 2.45, 5.31, 125.74, 3.81, ["T3", "HV", "LANE"]],
    [53.82, 65.12, -3.66, -6.52, 59.49, -5.07, ["T3", "HV", "LANE"]],
    [105.88, 117.17, -3.66, -6.57, 111.52, -5.08, ["T3", "HV", "LANE"], 123.35],
    # The fifth panel extends beyond this way. Keep only visible words.
    [165.57, 173.56, -3.64, -6.52, 172.01, -5.03, ["", "HV", "LANE"]],
]
# AT stop code, transverse ends, inward and outward edges, text centre.
bays = [
    ["2013", 77.74, 94.68, 3.08, 5.24, 88.98, 4.11],
    ["2014", 76.58, 91.52, -4.31, -6.34, 81.91, -5.31],
]
# NZ through and turn glyph mask, tip station, shaft axis and total length.
arrows = [[3, 170.38, 3.45, 6.07]]


def gutter_clearance(page, edits, axis, bands):
    # The mask lies below a raised concrete channel. Keep the measured
    # stations but bring the centre of a hidden dash onto exposed asphalt.
    affected, = {i for i, *_ in edits}
    rings = page["c"][affected]
    for _, j, size, checksum, changes in edits:
        ring = rings[j]
        assert len(ring) == size and kerbs.stamp(ring) == checksum
        for first, count, points in changes:
            ring[2*first:2*(first+count)] = points
    edge = kerbs.sealed(rings).boundary
    for band in bands:
        offset, spans = band
        stations = np.concatenate([np.linspace(a, b, 17)
                                   for a, b in zip(spans[::2], spans[1::2])])

        def clearance(n):
            u, v = kerbs.frame(axis, stations, n)
            return sh.distance(edge, sh.points(u, v)).min()

        # 34.4 cm channel, 3.1 cm toe and 5.5 cm half paint width.
        delta = max(0., .435-clearance(offset))
        if delta > 0:
            shown = round(float(offset-np.sign(offset)*delta), 2)
            assert delta < .42 and clearance(shown) >= .425
            band.append(shown)
            print("at gutter", offset, "displayed", shown, file=sys.stderr)


def measure(root, source):
    page = kerbs.original()
    r, = [q for q in page["r"] if q[0] == kerbs.main]
    assert kerbs.row_stamp(r) == 789352402
    new = Path("src/auckland/streetscape-shared-kerbs.js").read_text()
    key, stamp, width, path, _, rings = json.loads(new.split("export default ")[1])[kerbs.sheet]
    assert key == r[0] and stamp == kerbs.row_stamp(r) and path[::6] == r[7][::2]
    assert path[1::6] == r[7][1::2]
    axis = np.reshape(r[7], (-1, 2))*.05
    r[2], r[7] = width, path
    assert kerbs.row_stamp(r) == 3196436040
    step = .05
    d = np.arange(step*.5, sh.LineString(axis).length, step)
    n = np.arange(-150, 121)*step
    rgb, _ = kerbs.samples(root, source, axis, d, n)
    red, green, blue = np.moveaxis(rgb, -1, 0)
    stripe = (green > 178) & (blue > 157) & (red-blue < 20) & (green-red < 21)
    yellow = (red-blue > 22) & (red-green > 0) & (green-blue > 9) & (green > 137)
    patch = (green-red > 7) & (green-blue > 4) & (green > 127)
    # Alternate a training and held subset along the way. Adjacent
    # stations share original pixels, so this checks internal consistency.
    held = np.arange(len(d)) % 5 == 2

    def ink(mask, a, b, centre, dash=0):
        # Search only the reviewed offset window for each separate rail.
        window = np.flatnonzero(abs(n-centre) <= .17)
        valid = (d >= a) & (d < b)
        line = mask[valid & ~held].mean(axis=0)
        offset = n[window[np.argmax(line[window])]]
        support = np.any(mask[:, abs(n-offset) <= .11], axis=1)
        if dash:
            found = ndi.binary_closing(valid & support & ~held, iterations=2)
            edges = []
            for part, in ndi.find_objects(ndi.label(found)[0]):
                length = step*(part.stop-part.start)
                if not .49*dash < length < 1.45*dash:
                    continue
                # Short interruptions include the withheld stations. Do
                # not extrapolate through a junction or an obscured gap.
                edges.extend([part.start*step, part.stop*step])
            assert len(edges) >= 6
        else:
            edges = [a, b]
        edges = np.round(edges, 2)
        painted = np.searchsorted(edges, d) % 2 == 1
        check = painted & held
        rate = support[check].mean()
        assert rate >= (.76 if dash else .66)
        print("offset", round(offset, 2), "runs", len(edges)//2,
              "held", int(check.sum()), round(rate, 3), file=sys.stderr)
        return [round(float(offset), 2), edges.tolist()]

    # The short white dashes are not on a standard 3 m / 7 m grid.
    white = [
        ink(stripe, 0, 173.56, -.60),
        ink(stripe, 0, 131.37, 2.45),
        ink(stripe, 135., 173.56, 2.45, 3.),
        ink(stripe, 0, 53.45, -3.58, 1.25),
        ink(stripe, 54., 117.57, -3.6),
        ink(stripe, 118., 173.56, -3.62, 1.25),
    ]
    amber = [
        ink(yellow, 0., 77.53, 5.23, 1.),
        ink(yellow, 94.82, 173.56, 5.22, 1.),
        ink(yellow, 12., 76.27, -6.3, 1.),
        ink(yellow, 92., 125., -6.32, 1.),
        ink(yellow, 142., 173.56, -6.32, 1.),
    ]
    gutter_clearance(page, rings, axis, amber)
    # Reviewed polygon and glyph locations are independent of the
    # estimated rail offsets. Require visible infill, both ends of
    # both bus boxes and a legible forward arrow before issuing a row.
    for a, b, inner, outer, *_ in panels:
        middle = (a+b)*.5
        block = patch[np.ix_(abs(d-middle) < (b-a)*.5-.1,
                             abs(n-(inner+outer)*.5) < 1.26)]
        print("green", a, round(block.mean(), 3), file=sys.stderr)
        assert block.mean() > .67
    for ref, a, b, inner, outer, *_ in bays:
        cross = abs(n-(inner+outer)*.5) < .94
        for t in (a, b):
            assert yellow[np.ix_(abs(d-t) < .14, cross)].any(axis=0).mean() > .55, ref
    for _, tip, lateral, length in arrows:
        shaft = (d < tip-.7) & (d > tip-length+.22)
        assert stripe[np.ix_(shaft, abs(n-lateral) < .17)].any(axis=1).mean() > .84
    data = dict(stamp=kerbs.row_stamp(r), lanes=r[3], speed=r[5], spine=[0, 3, 6],
                white=white, amber=amber, panels=panels, bays=bays, arrows=arrows)
    return ("// Auckland 2024-25 aerial, AT stop pairs and © OpenStreetMap contributors.\n"
            "// Measured in metres along retained vertices. See priority-paint.md.\n"
            "export default "+json.dumps({key: data}, separators=(",", ":"))+"\n")


if __name__ == "__main__":
    root, *folders = map(Path, sys.argv[1:])
    print(measure(root, kerbs.aerial.Source(folders)), end="")
