"""Check two aligned height layers and optionally compare an older DSM cache.

python3 test/street-surveys.py /path/to/grids [--prior /path/to/blocks]
Uses only local data. Checks the manifest alone when no grids are supplied.
"""
import argparse
import json
from pathlib import Path
import sys

import numpy as np
import rasterio
from rasterio.windows import Window

scripts = Path(__file__).resolve().parents[1] / 'scripts' / 'auckland'
sys.path.insert(0, str(scripts))
import roof_primary_blocks as original

cli = argparse.ArgumentParser(description=__doc__)
cli.add_argument('folder', type=Path, nargs='?')
cli.add_argument('--prior', type=Path)
opts = cli.parse_args()
if opts.prior and not opts.folder:
    cli.error('--prior requires a folder')
sheets = json.loads((scripts / 'street-surveys.json').read_text())
earlier = dict(original.groups())
assert len(sheets) >= len(earlier) and earlier.keys() <= sheets.keys()
blocks = compared = shared = 0
controls = set()
for key, parts in sheets.items():
    assert set(parts) <= {'1', '2'} and parts
    ref = list(parts.values())[0]
    selected = list(range(150)) if ref == 'full' else ref
    assert selected and sorted(set(selected)) == selected and 0 <= selected[0] <= selected[-1] < 150
    assert all(v == ref for v in parts.values())
    for src, old in earlier.get(key, {}).items():
        assert src in parts and set(old) <= set(selected)
    blocks += len(selected)
    if not opts.folder:
        continue
    code, scale, rc = key.split('_')
    x = 1756000 + (int(code[2:])-32)*24000 + (int(rc[2:])-1)*4800
    y = 5946000 - (('AY','AZ','BA','BB','BC').index(code[:2])-2)*36000 - (int(rc[:2])-1)*7200
    shape = (len(parts), tuple(sorted(parts)))
    check = opts.prior and key in earlier and (shape not in controls or len(parts) > 1)
    if check:
        controls.add(shape)
        left, top, raster = original.surface(opts.prior, key, earlier[key])
        assert (left, top) == (x-1756000, 5919600-y)
        before = set().union(*earlier[key].values())
    for layer in ['dem', 'dsm']:
        with rasterio.open(opts.folder / layer / (key + '.tiff')) as ds:
            assert ds.crs.to_epsg() == 2193 and ds.res == (1., 1.)
            assert ds.nodata == -9999 and ds.dtypes == ('float32',)
            assert tuple(ds.bounds) == (x, y-7200, x+4800, y), key
            assert ds.block_shapes == [(512, 512)]
            for k in range(150):
                if k not in selected:
                    assert not ds.read_masks(1, window=Window(512*(k%10),512*(k//10),1,1)).any(), key
                elif check and k in before and layer == 'dsm':
                    r, c = 512*(k//10), 512*(k%10)
                    old = raster[r:r+512, c:c+512]
                    new = ds.read(1, window=Window(c,r,512,512))
                    good = old != ds.nodata
                    # Additional Part 1 coverage can replace a Part 2 pixel.
                    if k in earlier[key].get('1', []) or '1' not in parts:
                        assert np.array_equal(new[good], old[good]), (key, k)
                        compared += int(good.sum())
                        shared += int(bool(good.any()) and len(parts) > 1)
    if check:
        del raster
if opts.prior:
    assert compared > 0 and shared > 0
print(f'{len(sheets)} sheets, {blocks} selected blocks, {compared:,} matching DSM cells, {shared} on shared sheets')
