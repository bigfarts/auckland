"""Recheck visually reviewed open ground against LINZ records and small COG windows.
Run from the project root as documented in open-paving.md.
"""
from argparse import ArgumentParser
from base64 import b64decode
from datetime import datetime, timezone
from gzip import decompress
from functools import lru_cache
import json
import math
from pathlib import Path
from urllib.parse import urlencode
from urllib.request import urlopen

import numpy as np
import rasterio as rio
import shapely as sh
from PIL import Image

OUTLINES = 'https://services.arcgis.com/xdsHIIxuCWByZiCB/arcgis/rest/services/LINZ_NZ_Building_Outlines/FeatureServer/0/query'
ELEVATION = 'https://nz-elevation.s3.ap-southeast-2.amazonaws.com/auckland/auckland-part-1_2024/'
IMAGERY = 'https://nz-imagery.s3.ap-southeast-2.amazonaws.com/auckland/auckland_2024_0.075m/rgb/2193/'


def iso(stamp):
    return datetime.fromtimestamp(stamp/1000, timezone.utc).date().isoformat()


def outlines(work, rows):
    file = work / 'outlines.json'
    if not file.exists():
        query = urlencode(dict(
            where='building_id in ('+','.join(str(r[1]) for r in rows)+')',
            outFields='building_id,name,use_,capture_source_to,capture_source_name,last_modified',
            returnGeometry='true', outSR=2193, geometryPrecision=2, f='json'))
        with urlopen(OUTLINES+'?'+query, timeout=60) as response:
            result = json.load(response)
        if not result.get('features'):
            raise ValueError('Missing outline data')
        file.write_text(json.dumps(result))
    return {q['attributes']['building_id']:q for q in json.loads(file.read_text())['features']}


@lru_cache(1)
def sheet(key):
    file = Path('Auckland-data/sheets') / (key+'.js')
    raw = decompress(b64decode(file.read_bytes().split(b'"')[3]))
    return json.loads(raw[-int.from_bytes(raw[16:20], 'little'):])


def plan(key, ident, way):
    page = sheet(key)
    r = next(r for r in page['b'] if r[0] == ident)
    assert r[3:] in ([30,30,0,9,1,0], [32,50,0,1,1,1])
    origin = np.array(list(map(int,key.split('_')))) * 1200
    poly = sh.Polygon(np.asarray(r[1]).reshape(-1,2)*.1 + origin)
    assert poly.is_valid and 8 < poly.area < 664
    if way:
        paths = [sh.LineString(np.asarray(p[7]).reshape(-1,2)*.05 + origin)
                 for p in page['r'] if p[0]==way and not p[4]&14]
        assert any(poly.buffer(-.49).intersection(line).length > 1.79
                   and min(poly.distance(sh.Point(line.coords[j])) for j in [0,-1]) > 1.25 for line in paths)
    else:
        pads = (sh.Polygon(np.asarray(a[2]).reshape(-1,2)*.1 + origin)
                for a in page['a'] if a[0]==7 and len(a[2])>=6)
        assert any(pad.is_valid and poly.intersection(pad).area >= .75*poly.area for pad in pads)
    return poly


def windows(work, ident, poly, tile, photo):
    l,t,r,b = poly.bounds
    x,z = math.floor(l)-10, math.floor(t)-10
    w,h = math.ceil(r)-x+11, math.ceil(b)-z+11
    dest = work / str(ident)
    file = dest.with_suffix('.npz')
    if not file.exists():
        data = []
        for layer in ('dem','dsm'):
            url = ELEVATION+layer+'_1m/2193/'+tile+'.tiff'
            with rio.open('/vsicurl/'+url) as src:
                assert src.res == (1,1)
                j,k = src.index(1756000+x+.5,5919600-z-.5)
                window = rio.windows.Window(k,j,w,h)
                data.append(src.read(1,window=window,masked=True).filled(np.nan))
        np.savez_compressed(file,x=x,z=z,ground=data[0],top=data[1])
    with np.load(file) as chip:
        assert int(chip['x']) == x and int(chip['z']) == z
        assert chip['ground'].shape == chip['top'].shape == (h,w)
        above = chip['top']-chip['ground']
        assert np.isfinite(above).all()
    image = dest.with_suffix('.png')
    if not image.exists():
        with rio.open('/vsicurl/'+IMAGERY+photo+'.tiff') as src:
            assert src.res == (.075,.075)
            j,k = src.index(1756000+poly.centroid.x,5919600-poly.centroid.y)
            a = math.ceil(max(16,r-l+8,b-t+8)/.15)
            window = rio.windows.Window(k-a,j-a,2*a,2*a)
            rgb = src.read((1,2,3),window=window).transpose(1,2,0)
            assert rgb.shape == (2*a,2*a,3)
            Image.fromarray(rgb).save(image)
    # Reject missing imagery inside the footprint. The saved description
    # comes from visual inspection, not a colour-based roof classifier.
    rgb = np.asarray(Image.open(image))
    j,i = np.indices(rgb.shape[:2])
    core = sh.contains_xy(poly.buffer(-.49),poly.centroid.x+(i+.5-rgb.shape[1]/2)*.075,
                          poly.centroid.y+(j+.5-rgb.shape[0]/2)*.075)
    assert core.sum() > 640 and rgb[core].max(axis=1).min() >= 8
    dz,dx = np.indices(above.shape)
    return dx+x, dz+z, above


def check(work, record, feature):
    key,ident,_,_,way,_,modified,error,tile,photo,n,fit,test,halo,maximum,label = record
    t = feature['attributes']
    assert not t['name'] and t['use_']=='Unknown'
    assert t['capture_source_name']=='Auckland 0.075m Urban Aerial Photos (2017)'
    assert iso(t['capture_source_to'])=='2017-05-06' and iso(t['last_modified'])==modified
    poly = plan(key,ident,way)
    rings = [(np.array(r)-[1756000,5919600])*[1,-1] for r in feature['geometry']['rings']]
    original = sh.Polygon(rings[0],rings[1:])
    assert round(1000*sh.hausdorff_distance(original,poly)) == error <= 75
    dx,dz,h = windows(work,ident,poly,tile,photo)
    def inside(p):
        return sh.contains_xy(p,dx+.5,dz+.5)
    outline = inside(poly)
    interior = inside(poly.buffer(-.49))
    hold = interior & ((dx+3*dz)%5==0)
    surrounding = inside(poly.buffer(9)) & ~inside(poly.buffer(2.4))
    assert outline.sum()==n and (interior & ~hold).sum()==fit>=5 and hold.sum()==test>=2
    assert (h[surrounding]>2.23).sum()==halo>=14
    assert round(1000*float(abs(h[outline]).max()))==maximum<=350
    print(ident,label,n,maximum)


if __name__=='__main__':
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('work',type=Path)
    work = parser.parse_args().work
    work.mkdir(exist_ok=True,parents=True)
    records = json.loads(Path(__file__).with_name('open-paving.json').read_text())
    historic = outlines(work,records)
    with rio.Env(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR',GDAL_HTTP_TIMEOUT='30',GDAL_HTTP_MAX_RETRY='1'):
        for record in records:
            check(work,record,historic[record[1]])
