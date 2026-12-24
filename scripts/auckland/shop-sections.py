"""Replay 1 m Auckland 2024 surface observations on the three shop sections."""
import argparse
import json
from pathlib import Path
import subprocess

import numpy as np
import rasterio as rio

from garage_chips import key_at


def plans():
    # Work in the normalised winding used for both camera distances.
    source = """
      import {shopSpans,shopSection} from './src/auckland/architecture-shop-sections.js'
      import {corners,edges} from './src/auckland/roofs.js'
      for(const [key,records] of Object.entries(shopSpans)){
        const [x,z]=key.split('_').map(i=>Number(i)*1200)
        for(const [,,,r] of records.slice(2)){
          const q=shopSection(r),outline=edges(corners(r[1],{x,z}))
          console.log(JSON.stringify({id:r[0],...q,wall:outline[q.edge]}))
        }
      }"""
    root = Path(__file__).resolve().parents[2]
    lines = subprocess.check_output(['node', '--single-threaded', '--input-type=module',
                                     '-e', source], cwd=root, text=True)
    return [json.loads(line) for line in lines.splitlines()]


def surface(folder, plan):
    wall = plan['wall']
    normal = np.array([wall['nx'], wall['nz']])
    origin = np.array([wall['cx'], wall['cz']]) - normal * plan['inset']
    x, z = np.floor(origin).astype(int) - 32
    path = folder / (key_at(*origin) + '.tiff')
    with rio.open(path) as src:
        if src.crs.to_epsg() != 2193 or src.res != (1., 1.):
            raise ValueError(f'Expected 1 m NZTM in {path}')
        row, col = src.index(1756000.5 + x, 5919599.5 - z)
        window = rio.windows.Window(col, row, 64, 64)
        image = src.read(1, window=window, masked=True).filled(np.nan)
    v, u = np.indices(image.shape)
    delta = np.stack((u + x + .5, v + z + .5), axis=-1) - origin
    inward = -(delta @ normal)
    across = delta @ np.array([normal[1], -normal[0]])
    h = image - plan['base']
    inside = np.abs(across) < wall['w']*.5 - .58
    return inward, h, inside, (3*u + v) % 5 == 0


def fit(d, h, zone):
    # Keep consistent heights on the principal pitch. Other returns
    # include roof equipment, trees, parapets and lower returns.
    mask = zone.copy()
    for _ in range(4):
        if mask.sum() < 15:
            raise ValueError('Insufficient roof returns')
        slope, y = np.polyfit(d[mask], h[mask], 1)
        mask &= np.abs(h - (slope*d + y)) < .23
    return y, slope, mask


def replay(folder, q, check):
    d, h, inside, sample = surface(folder, q)
    depth = q['depth']
    core = inside & (d > 1.28) & (d < depth-.77) & (h > 4.9)
    tail = inside & (d > -max(q['inset'], 2.35)+.29) & (d < -.44)
    canopy = tail & (h > 1.96) & (h < 5)
    y, slope, primary = fit(d, h, core)
    train_y, train_slope, _ = fit(d, h, core & ~sample)
    test = core & sample
    residual = abs(h[primary] - (y + slope*d[primary]))
    held = abs(h[test] - (train_y + train_slope*d[test]))
    cover = np.median(h[canopy])
    print(f"{q['id']} core {primary.sum()}/{core.sum()} crest {y:.3f} "
          f"eave {y+slope*depth:.3f} pitch {-slope:.4f} "
          f"p90 {np.percentile(residual,90):.3f} "
          f"withheld {test.sum()} median {np.median(held):.3f} "
          f"canopy {cover:.2f} ({canopy.sum()})")
    if check:
        assert abs(y - q['crest']) < .011
        assert abs(y + slope*depth - q['eave']) < .011
        assert abs(slope + q['pitch']) < .002
        assert abs(cover - q['canopy']) < .011
        assert np.percentile(residual, 90) < .071 and np.median(held) < .08
    if q.get('wing'):
        rear = inside & (d > depth+1.18) & (d < 22)
        height = np.median(h[rear])
        print(f"        lower return {height:.2f} ({rear.sum()})")
        if check:
            assert abs(height - q['wing']) < .011


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('dsm', type=Path, help='directory of Auckland 2024 DSM TIFFs')
    parser.add_argument('--check', action='store_true', help='compare to installed geometry')
    args = parser.parse_args()
    for plan in plans():
        replay(args.dsm, plan, args.check)
