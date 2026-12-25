"""Export the reserved roof measurements in world metres for test/tint-volumes.mjs.

Usage: python3 scripts/auckland/tint-volume-checks.py out.json /local/path/*.laz
Only pass BB32_0631, BB32_0632 and BA31_2735 from the 2024 Auckland point cloud.
"""
import json
from pathlib import Path
import sys
import laspy
import numpy as np
import shapely as sh


def cells(p):
    u, w = np.floor(p.T / .72).astype(np.int64)
    return (u + w * 2) % 5 == 0


def cloud(path, plans, result):
    with laspy.open(path, laz_backend=laspy.LazBackend.Lazrs) as src:
        for chunk in src.chunk_iterator(200000):
            c = np.asarray(chunk.classification)
            mask = (c == 6) & (np.asarray(chunk.return_number) == 1)
            if not mask.any():
                continue
            xyz = np.column_stack((np.asarray(chunk.x)[mask] - 1756000,
                                   5919600 - np.asarray(chunk.y)[mask],
                                   np.asarray(chunk.z)[mask]))
            for plan in plans:
                x, z, a, b = plan['base']
                near = xyz[np.maximum(abs(xyz[:, 0] - x), abs(xyz[:, 1] - z)) < 32]
                if not len(near):
                    continue
                uv = (near[:, :2] - [x, z]) @ np.array([[a, b], [b, -a]])
                # Reserve a systematic fifth of 72 cm squares from the outset.
                # Stay in the interior to test roof heights instead of eave edges.
                inside = sh.Polygon(plan['path']).buffer(-.38)
                valid = cells(uv) & sh.contains_xy(inside, *uv.T)
                result[plan['id']].extend(near[valid].round(4).tolist())


if __name__ == '__main__':
    plans = json.loads(Path(__file__).with_name('tint-volumes.json').read_text())
    checks = {q['id']: [] for q in plans}
    assert len(sys.argv) == 5, __doc__
    for name in sys.argv[2:]:
        cloud(name, plans, checks)
    print({k: len(v) for k, v in checks.items()})
    Path(sys.argv[1]).write_text(json.dumps(checks))
