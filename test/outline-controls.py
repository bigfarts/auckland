"""Synthetic controls for the shape and elevation checks, including a courtyard."""
from importlib import import_module
from pathlib import Path
from tempfile import TemporaryDirectory
import sys

import numpy as np
import shapely as sh

sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'/'auckland'))
match = import_module('outline-match')
grid = import_module('outline-laser')
report = import_module('outline-report')

outer = [[4,4],[4,18],[19,18],[19,4]]
hole = [[8,9],[12,9],[12,14],[8,14]]
shape = sh.Polygon(outer,[hole])
ground = np.zeros((24,24),dtype='f4')+44
surface = ground.copy()
surface[4:18,4:19] += 6
surface[9:14,8:12] -= 6
flat = lambda p:(np.array(p)*10).ravel().tolist()
r = [10,11,2,440,40,60,1,0,flat(outer),[flat(hole)]]
with TemporaryDirectory() as tmp:
    reader = grid.compile_kernel(tmp)
    def probe(dsm):
        result = grid.measure(reader,dsm,ground,0,0,[r])[0].tolist()
        return [10,11,*result]
    a = probe(surface)
    assert a[2:6]==[190]*4 and a[12]==600 and a[7]==a[8]>=12
    assert report.support(a)=='edges'
    assert report.support(probe(ground))=='low'
    assert report.support(probe(ground+5))=='volume'
    assert report.support(probe(ground-9999))=='sparse'
    test = surface.copy()
    test[:,12:]=ground[:,12:]
    assert report.support(probe(test))=='mixed'

def nz(ring):
    return [[1756000+x,5919600-z] for x,z in ring+[ring[0]]]
esri = match.source([nz(outer[::-1]),nz(hole[::-1])])
same,filled,bad = match.measure([(shape,esri),(shape,sh.Polygon(outer)),(shape,None)])
assert same == [19000,19000,0,0,10000]
assert filled[:3]==[19000,21000,2000] and filled[3]>100
assert bad == [-1]*5
crossed = sh.Polygon([[0,0],[2,2],[2,0],[0,2]])
assert match.measure([(shape,crossed)]) == [bad]
for broken in (crossed, None):
    try:
        match.measure([(broken,esri)], [[12345]])
    except ValueError as error:
        assert 'Invalid viewer outline 12345' in str(error)
    else:
        raise AssertionError('A viewer fault was classified as a source fault')
row = [10,11,2,2017,2026]
assert report.compare(row+same)=='close'
assert report.compare(row+filled)=='different'
assert report.compare(row+bad)=='invalid'
assert report.compare(None)=='unknown'
assert len(report.encode(r,a,row+same))==37
print('Footprint boundaries, courtyard area, terrain grid, support and packed size passed')
