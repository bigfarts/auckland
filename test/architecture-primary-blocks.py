"""Check sparse and full LINZ 2024 DSM pixels using the same local COG."""
from pathlib import Path
from tempfile import TemporaryDirectory
import argparse
import sys

import numpy as np
import rasterio
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'/'auckland'))
from roof_primary_blocks import surface


def compare(path):
    # The named test sheet contains fully populated urban and coastal
    # blocks. Exercise sparse reads, row boundaries and both cropped edges.
    first=[0,1,9,10,21,33,70,81,97,122,145,149]
    second=[1,6,18,38,46,57,72,78,82,100,138]
    with TemporaryDirectory() as tmp:
        root=Path(tmp)
        for part in ('1','2'):
            (root/f'survey-{part}.tiff').symlink_to(path.resolve())
        x,z,grid=surface(root,'survey',{'1':first,'2':second})
        measured=0
        with rasterio.open(path) as src:
            assert x==src.bounds.left-1756000 and z==5919600-src.bounds.top
            for (j,i),window in src.block_windows(1):
                row=window.toslices()
                if j*10+i in first+second:
                    sample=src.read(1,window=window)
                    np.testing.assert_array_equal(grid[row],sample)
                    measured+=int(np.sum(sample!=src.nodata))
                else:
                    assert np.all(grid[row]==src.nodata)
        assert measured>0
        print('Matching occupied samples',measured)


if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('path',type=Path)
    compare(p.parse_args().path)
