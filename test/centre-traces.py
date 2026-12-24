"""Exercise observed collector profiles with synthetic 15 cm scans."""
import sys
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts/auckland"))
from centre_trace_fit import measured, hatches

asphalt = np.full((800, 45), 95, "u1")
assert measured(asphalt) == ([], [])
shadow = asphalt.copy()
shadow[110:510] = 45
shadow[150:170] = 211
shadow[565:574, 22] = 216
assert measured(shadow) == ([], [])

solid = asphalt.copy()
solid[20:560, 25] = 179
solid[88:94] = 74
lines, pairs = measured(solid)
assert not pairs and len(lines) == 1
stripe = lines[0]
assert not stripe.dash and stripe.start <= 24 and stripe.end > 552
assert np.max(abs(stripe.offset - 0.45)) < 0.02

broken = asphalt.copy()
for s in [6, 73, 140, 207, 274, 484]:
    broken[s : s + 20, 19] = 194
lines, pairs = measured(broken)
assert not pairs and len(lines) == 5
assert all(p.dash and abs(p.offset.mean() + 0.45) < 0.02 for p in lines)
assert lines[-1].end < 300

median = asphalt.copy()
median[10:760, [16, 28]] = 193
for x in range(56, 722, 67):
    for j in range(16, 29):
        m = x + (j - 22) * 2
        median[m - 4 : m + 5, j] = 193
lines, pairs = measured(median)
assert len(pairs) == 1
a, b, left, right = pairs[0]
assert abs(np.median(right - left) - 1.8) < 0.05
quads = hatches(median.astype("f4"), a, b, left, right)
assert len(quads) == 10
for i, q in enumerate(quads):
    assert abs(q[:, 0].mean() - (56 + 67 * i)) < 1.25
    assert np.max(abs(abs(q[:, 1]) - 0.9)) < 0.08
# A shoulder beside the dashed median can satisfy an apparent pair
# even when it sits across a whole traffic lane. Retain the actual
# dashes after excluding the separately measured side stripe.
channel = asphalt.copy()
channel[10:420, 37] = 198
for s in [40, 104, 168, 232, 296]:
    channel[s:s+22, 16] = 201
assert measured(channel)[1]
lines, pairs = measured(channel, lambda rows, offset: offset > 2)
assert not pairs and len(lines) == 5
assert all(p.dash and abs(p.offset.mean() + 0.9) < 0.02 for p in lines)

print("Collector paint respects blank asphalt, short interruptions, dashes and paired rails.")
