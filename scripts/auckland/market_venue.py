"""Check Market Square's curved roof against the 1 m surface survey."""
from pathlib import Path
import argparse
import json
import subprocess

import numpy as np
import rasterio as rio


def check(directory):
    source = "import {marketHost} from './src/auckland/architecture-pavilion-data.js';console.log(JSON.stringify(marketHost.r))"
    r = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', source]))
    assert r[0] == 4034183 and r[8] == 1
    # Reverse the archived ring as in roofs.js. Distances below start
    # at the eastern end of its terrace-facing wall.
    plan = np.array(r[1]).reshape(-1, 2)[::-1] * .1 + [0, -2400]
    dx, dz = plan[3] - plan[2]
    basis = np.array([[dx, dz], [dz, -dx]]) / np.hypot(dx, dz)
    origin = np.floor(plan.min(axis=0))
    width, height = (np.ceil(plan.max(axis=0)) - origin).astype(int)
    with rio.open(directory / 'dsm' / 'BA32_10000_0401.tiff') as src:
        assert src.crs.to_epsg() == 2193 and src.res == (1, 1)
        j, i = src.index(1756000.5 + origin[0], 5919599.5 - origin[1])
        dsm = src.read(1, window=rio.windows.Window(i, j, width, height), masked=True)
        assert not dsm.mask.any()
    z, x = np.indices(dsm.shape)
    x, z = x + origin[0] + .5, z + origin[1] + .5
    u, d = ((np.stack([x, z], -1) - plan[2]) @ basis).transpose(2, 0, 1)
    # The western trees visibly overhang this strip. Include the service
    # plant in the comparison, even where it exceeds the lowest deck.
    sample = (u >= .05) & (u < 16.35) & (d >= .15) & (d < 11.47)
    hold = (x + 3 * z) % 5 == 2
    y = dsm.data
    # Compare the prior four planes with the actual tessellation of the
    # barrel. Use the least detailed (eight-segment) profile.
    a, b = ((plan - plan[2]) @ basis).T
    slope = np.minimum.reduce([u - a.min(), a.max() - u, d - b.min(), b.max() - d])
    old = .1 * (r[2] + r[3]) + .2 * (r[4] - r[3]) * slope / np.ptp(b)
    k = np.linspace(-1, 1, 9)
    model = np.interp(u, 9.25 + k * 3.16, 8.21 + 1.01 * (1 - k * k), left=8.21, right=8.21)
    # Refit on four fifths of the cells with a fixed elevation tolerance.
    # This checks consistency of the manually interpreted profile.
    fit = sample & ~hold
    best = (float('inf'),)
    for centre in np.arange(8.8, 9.7, .05):
        for span in np.arange(2.6, 3.71, .05):
            for peak in np.arange(9.05, 9.41, .01):
                shape = np.maximum(0, 1 - ((u[fit] - centre) / span) ** 2)
                levels = 8.21 + (peak - 8.21) * shape
                loss = np.mean(np.minimum((y[fit] - levels) ** 2, .2 ** 2))
                if loss < best[0]:
                    best = loss, centre, span, peak
    _, centre, span, peak = best
    refit = 8.21 + (peak - 8.21) * np.maximum(0, 1 - ((u - centre) / span) ** 2)
    print('Refitted centre, half span and peak', np.round(best[1:], 3).tolist())
    assert abs(centre - 9.25) < .1 and abs(span - 3.16) < .19 and abs(peak - 9.22) < .06
    for mask in [sample, sample & hold]:
        print('Surface cells', int(mask.sum()))
        for name, profile in [('prior hip', old), ('eight chords', model), ('refit', refit)]:
            error = abs(y[mask] - profile[mask])
            print(name, 'median, p90, maximum', np.round(np.quantile(error, [.5, .9, 1]), 3).tolist())
        assert np.median(abs(y[mask] - old[mask])) > .7
        assert np.median(abs(y[mask] - model[mask])) < .075


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('survey', type=Path)
    check(parser.parse_args().survey)
