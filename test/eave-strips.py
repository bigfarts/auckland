"""Synthetic checks for the second setback pass. No source clouds required."""

from importlib import import_module
from pathlib import Path
import sys

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts/auckland"))
fit = import_module("eave-strips")
depths = import_module("eave-depths")

assert depths.deeper(12, -22, 8, -16, -28) == 0.343
assert depths.deeper(12, -32, 8, -30, -34) == 0.414
assert depths.deeper(12, -32, 8, -12, -52) == 0.236
assert depths.deeper(5, -32, 8, -30, -34) == 0.236
assert depths.deeper(12, -32, 16, -30, -34) == 0.236

# A beam split by a roof edge remains a useful first return. Below
# the eave, only single returns may establish the wall.
width = 11.6
xs = np.arange(0.57, width - 0.52, 0.16)
stripe = np.r_[-0.72:-0.08:0.12, 0.08]
u = np.r_[np.repeat(xs, len(stripe)), xs]
d = np.r_[np.tile(stripe, len(xs)), np.full_like(xs, -0.39)]
y = np.r_[np.full(len(xs) * len(stripe), 3.2), 0.64 + np.arange(len(xs)) % 5 * 0.34]
top = np.full_like(y, 3.2)
echoes = np.where(d == 0.08, 2, 1)
observed = fit.strip(width, u, d, y, top, echoes)
lip, wall = observed
assert lip[1] == 0.08 and wall[0] == -0.39
assert not fit.strip(width, u, d, y, top, echoes * 2)[1]
kind, depth, projection = depths.direct(observed, 0.209, 0)
assert kind == "pair" and depth == 0.39 and abs(projection - depth - lip[0]) < 0.006
assert depths.direct([lip, None], 0.209, 0.236)[0] == "width"
assert not depths.direct([None, wall], 0.209, 0.236)
assert not depths.direct([lip, [-0.12, *wall[1:]]], 0.209, 0.236)

# A lower return beyond the high line may belong to a different
# projection. Require room for the trim both at the proposed face and
# at any low cluster, even if the wall observation is too sparse to fit.
assert depths.credible_projection([[-0.2], None], 0.4)
assert depths.credible_projection([[-0.2], [-0.38]], 0.4)
assert not depths.credible_projection([[-0.2], [-0.31]], 0.4)
assert not depths.credible_projection([[-0.2], [0.23]], 0.4)
assert not depths.credible_projection([[-0.28], None], 0.4)

# Both usable planes must be present for a wide projection. Unlike a
# roof inferred from a ring, there is no reason to keep a nominal lip
# when a direct observation supports the wall and roof together.
wide_lip = [-0.091, -0.146, 0.037, 0.08, 10, 1, 6, 0.03]
wide_wall = [-0.817, 0.027, 17, 1.96, 5.1, 4, 5, 0.72, 0.018]
assert depths.guarded_strip((wide_lip, wide_wall), 0.366) == ("pair", 0.82, 0.73)
assert not depths.guarded_strip((wide_lip, [-1.03, *wide_wall[1:]]), 0.366)
assert not depths.guarded_strip((wide_lip, [*wide_wall[:7], 0.38, 0.03]), 0.366)
assert depths.guarded_strip((wide_lip, [*wide_wall[:3], 0.44, *wide_wall[4:]]), 0.366) == ("lip", 0.4, None)
assert not depths.guarded_strip(([*wide_lip[:2], 0.174, *wide_lip[3:]], wide_wall), 0.366)
assert not depths.guarded_strip(([0.074, *wide_lip[1:]], [-0.112, 0.045, 5, 0.71, 4, 3, 2, 0.9, 0.04]), 0.392)
assert depths.guarded_strip((wide_lip, None), 0.366) == ("lip", 0.4, None)

# A supported upper line can determine width without moving the hidden
# wall any farther. A noisy outer line retains the protected estimate.
assert depths.measured_projection((wide_lip, None), 0.366) == ("lip", 0.4, 0.31)
assert depths.measured_projection((wide_lip, wide_wall), 0.366) == ("pair", 0.82, 0.73)
assert depths.measured_projection(([*wide_lip[:2], 0.116, *wide_lip[3:]], None), 0.366) == ("lip", 0.4, None)
assert not depths.measured_projection((wide_lip, [*wide_wall[:7], 0.38, 0.03]), 0.366)
assert not depths.measured_projection(([-0.259, *wide_lip[1:]], None), 0.366)

# Alter every return in the reserved third. Re-fitting must give the
# original result even though the validation observations have moved.
n = max(5, int(np.ceil((width - 1.04) / 0.88)))
hold = ((u - 0.52) / (width - 1.04) * n).astype(int) % 3 == 1
check = fit.strip(width, u, d, y, top, echoes, True)
d[hold] += 0.28
assert fit.strip(width, u, d, y, top, echoes) == observed
assert fit.strip(width, u, d, y, top, echoes, True) != check
print("Deeper surface, direct width and held strip tests passed")
