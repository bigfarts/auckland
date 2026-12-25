"""Find tall incidental shrubs with ground returns throughout their core.

Use survey sheets from street-surveys.py. These are prospective records.
The application still has to pass its normal placement and clearance tests.
"""
import argparse
import base64
import gzip
from pathlib import Path

import numpy as np
import rasterio
from rasterio.windows import Window


ROOT = Path(__file__).resolve().parents[2]
OUTPUT = ROOT / "src/auckland/vegetation-bank-shrubs-data.js"
SIZE = 1200


def hash32(x, z, seed):
    # Integer seed positions, including negative coordinates, as in world-math.js.
    h = (x * 53).astype("u4") * 0x1b873593 ^ (z * 53).astype("u4") * 0x85ebca6b ^ seed
    h = (h ^ (h >> 16)) * 0x7feb352d
    h = (h ^ (h >> 15)) * 0x846ca68b
    return h ^ (h >> 16)


def seeds(ox, oz, path):
    """Replay the dry, non-motorway arm of vegetation-understory.js banks()."""
    raw = gzip.decompress(base64.b64decode(path.read_bytes().split(b'"')[3]))
    assert raw[:4] == b'AKL2'
    start = 20 + 2 * 301 * 301
    zone, cover = np.frombuffer(raw, 'u1', 180000, start).reshape(2, 90000)
    # Even the maximum positive jitter cannot reach 1.4 m on a lower cell.
    selected = np.flatnonzero((cover >= 6) & np.isin(zone, [0, 1, 2, 3, 6, 9, 10, 16]))
    i = ox + selected % 300 * 4 + 2
    j = oz + selected // 300 * 4 + 2
    state = hash32(i, j, 82732)
    draws = []
    for _ in range(8):
        state = state * 1664525 + 1013904223
        draws.append(state * (1. / 4294967296))
    random = np.array(draws)
    kind, c = zone[selected], cover[selected] * .4
    park = kind == 3
    ordinary = (kind == 0) | (kind == 16)
    occupied = c > 3.89
    keep = ordinary | (~occupied & (random[0] <= .24))
    keep &= ~park | ((random[0] <= .14) & (random[1] <= .24))
    # Parks have two extra draws before density, other special uses one.
    row = np.where(ordinary, 0, np.where(park, 2, 1))
    column = np.arange(len(i))
    keep &= random[row, column] <= np.where(occupied, .22, .661)
    patch = hash32(i // 13, j // 13, 93746) * (1. / 4294967296)
    for reduced in (0, 1):
        k = row + 1 + reduced
        chance = .649 * patch + .351 * random[k+2, column]
        height = c * .39 + .131 + .409 * random[k+3, column]
        use = keep & (chance >= .399) & (chance < .74) & (height >= 1.4)
        if reduced:
            use &= random[k-1, column] <= .671
        x = i - ox + (-1.72 + 3.44 * random[k, column])
        z = j - oz + (-1.72 + 3.44 * random[k+1, column])
        yield reduced, x[use], z[use]


def observations(ox, oz, path, surface, terrain, window):
    trials = list(seeds(ox, oz, path))
    if not any(len(x) for _, x, _ in trials):
        return
    top = surface.read(1, window=window)
    dem = terrain.read(1, window=window)
    valid = (top != -9999) & (dem != -9999) & np.isfinite(top) & np.isfinite(dem)
    top -= dem
    for reduced, x, z in trials:
        # No inference across a seam, a missing pixel or a deep negative residual.
        interior = (x >= 1) & (x < SIZE-1) & (z >= 1) & (z < SIZE-1)
        x, z = x[interior], z[interior]
        i, j = x.astype(int), z.astype(int)
        centre = top[j, i]
        clear = centre < .25
        votes = np.zeros(len(i), "u1")
        for u in (-1, 0, 1):
            for v in (-1, 0, 1):
                h = top[j+v, i+u]
                low = h < .29
                dist2 = (i + u + .5 - x)**2 + (j + v + .5 - z)**2
                clear &= valid[j+v, i+u] & (h > -.18) & (low | (dist2 > 1))
                votes += low
        clear &= votes >= 5
        # Pixel, reduced-quality phase, centre level rounded to 8 cm.
        level = np.rint(centre / .08).clip(0, 3).astype(int)
        yield from ((i + j * SIZE) * 8 + reduced * 4 + level)[clear]


def generate(folder):
    yield "// Clear cores in LINZ 2024 DSM/DEM. See scripts/auckland/vegetation-bank-shrubs.md."
    yield "export const openShrubs={"
    sheets = sorted((folder / 'dsm').glob('*_10000_*.tiff'))
    assert sheets, folder
    total = 0
    for path in sheets:
        with rasterio.open(path) as s, rasterio.open(folder / 'dem' / path.name) as g:
            assert s.crs.to_epsg() == 2193 and s.res == (1, 1)
            assert s.bounds == g.bounds and s.transform == g.transform and s.crs == g.crs
            left, north = s.bounds.left - 1756000, 5919600 - s.bounds.top
            assert not (left % SIZE or north % SIZE or s.width % SIZE or s.height % SIZE)
            for u in range(0, s.width, SIZE):
                for v in range(0, s.height, SIZE):
                    x, z = int(left + u), int(north + v)
                    key = f'{x // SIZE}_{z // SIZE}'
                    archive = ROOT / 'Auckland-data/sheets' / (key + '.js')
                    if not archive.exists():
                        continue
                    values = sorted(observations(x, z, archive, s, g, Window(u, v, SIZE, SIZE)))
                    if values:
                        assert values[-1] < 2**24
                        raw = b''.join(int(word).to_bytes(3, 'little') for word in values)
                        total += len(values)
                        yield f'  "{key}":"{base64.b64encode(raw).decode()}",'
    print(total, 'possible placements in', len(sheets), 'survey sheets')
    yield "}"


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('survey', type=Path)
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    source = '\n'.join(generate(args.survey)) + '\n'
    if args.check:
        if source != OUTPUT.read_text():
            raise SystemExit('Updated survey controls needed')
    else:
        OUTPUT.write_text(source)
