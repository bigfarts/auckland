"""Replay the height observations under the northern span from the original LAZ.

Run with laspy, lazrs and NumPy. Use CL2_BA31_2024_1000_3350.laz (see
public/credits.txt). Pipe stdout into node test/harbour-footings.mjs --survey.
The partial under-deck returns are measurements used to model the footings,
not an independent accuracy sample or a complete bathymetric survey.
"""
import json
import sys

import laspy
import numpy as np

p = laspy.read(sys.argv[1])
x = np.asarray(p.x) - 1756000
z = 5919600 - np.asarray(p.y)
height = np.asarray(p.z)
# Match crossing.js. The OSM way supplies the search window. The actual
# surfaces are offset from its rectangle by up to a metre.
s = (x + 633) * .48467862 - (z + 2343.25) * .87469231 - 999.5
r = (x + 633) * .87469231 + (z + 2343.25) * .48467862 - 1.23
mask = ((p.classification == 1) & (np.abs(s) < 6.5) & (np.abs(r) < 23)
        & (height > .19) & (height < 2))
rows = np.column_stack([x[mask], z[mask], height[mask]])
print(json.dumps(rows.round(3).tolist()))
