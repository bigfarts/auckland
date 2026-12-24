"""Offline controls for parallel gables. No regional data required."""

from collections import Counter
from pathlib import Path
import math
import runpy

import numpy as np

source = Path(__file__).resolve().parents[1] / 'scripts/auckland/row-pitch.py'
module = runpy.run_path(str(source))
# Isolate the DSM gates from aerial coverage in these synthetic examples.
# The archive replay exercises the full aerial and survey pipeline.
candidate = module['candidate']
candidate.__globals__['evidence'] = lambda *args: (21.0, 37.0, 176.0, 0.0)


def fit(n, a, shape, holdout=0, invalid=False, pitch=13.0, steep=0.18):
    w, d = pitch * n * 0.5, 11.0
    c, s = math.cos(a), math.sin(a)
    ring = np.array([[-w, -d], [w, -d], [w, d], [-w, d]]) @ [[c, s], [-s, c]]
    ring = np.rint((ring + 48) * 10).astype(int).ravel().tolist()
    old = [[c / w, s / w, 1 - 48 * (c + s) / w], [-c / w, -s / w, 1 + 48 * (c + s) / w]]
    row = [13, ring, 150, 60, 78, 6, 1, 2, 0, 0, 960, 960, old, 2, 0]
    z, x = np.indices((96, 96)) + 0.5
    u, v = (x - 48) * c + (z - 48) * s, (z - 48) * c - (x - 48) * s
    t = (u + w) / pitch
    q = t % 1
    gable = np.minimum(q, 1 - q) * 2
    wave = {
        'gable': gable,
        'monitor': np.minimum(q / (1 - steep), (1 - q) / steep),
        'opposite': np.minimum(q / steep, (1 - q) / (1 - steep)),
        'barrel': np.sqrt(4 * q * (1 - q)),
        'tilted': (u + w) / (2 * w),
        'hip': 1 - np.maximum(abs(u) / w, abs(v) / d),
        'one': 1 - abs(v) / d,
        'broken': np.where(t < 1, 0.5, gable),
        'dormer': np.where(v > 3, gable, 0.5),
        'stepped': np.where(t < 1, 0.2, 0.9),
    }[shape]
    dsm = 21 + 1.8 * wave + 0.018 * np.sin(17 * x + 13 * z)
    dsm[module['reserve'](x, z)] += holdout
    if invalid:
        dsm[48, 48] = -9999
    stats = Counter()
    section = module['section'](row, dsm, np.full_like(dsm, 15.0), 0, 0, stats)
    if section:
        match = candidate('0_0', row, section, stats)
        if match:
            return match[0]


def controls():
    accepted = Counter()
    for a in (0.119, 0.84, -0.378, 1.55):
        for pitch, steep in ((13.0, 0.18), (9.0, 0.14)):
            for n, shape in ((2, 'gable'), (5, 'gable'), (3, 'monitor'), (4, 'opposite')):
                model = fit(n, a, shape, pitch=pitch, steep=steep)
                disturbed = fit(n, a, shape, holdout=14.0, pitch=pitch, steep=steep)
                assert model == disturbed
                # Sparse, narrow clerestories are sometimes unresolved.
                # Preserve the abstention instead of loosening the fit.
                if model is None:
                    assert pitch == 9 and shape != 'gable'
                    continue
                eave, peak, (_, spacing, _, turn, kind) = model
                assert abs(eave - 2100) <= 3 and abs(peak - 2280) <= 3
                assert abs(spacing - 1000 * pitch) <= 40
                assert kind == (0 if shape == 'gable' else 3)
                assert abs(turn - (500 if shape == 'gable' else 1000 * steep)) <= 5
                accepted[shape] += 1
            for shape in ('one', 'hip', 'tilted', 'broken', 'stepped', 'barrel', 'dormer'):
                assert fit(3, a, shape, pitch=pitch) is None, (shape, a)
            assert fit(3, a, 'gable', invalid=True, pitch=pitch) is None
    print(sum(accepted.values()), 'of 32 synthetic arrays recovered,', accepted)
    print('64 negative and missing-data controls rejected')


if __name__ == '__main__':
    controls()
