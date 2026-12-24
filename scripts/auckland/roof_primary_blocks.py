"""Read only the 512 m LINZ DSM blocks used in the second survey.

Use --fetch once to fill a byte range cache or provide full original
TIFFs named SHEET_10000_INDEX-PART.tiff. The fitter is entirely offline.
"""
import json
from pathlib import Path
import re
import struct

import numpy as np
from rasterio.io import MemoryFile

BASE='https://nz-elevation.s3.ap-southeast-2.amazonaws.com/auckland/auckland-part-{}_2024/dsm_1m/2193/'
LIMIT=1_490_000_000


def groups():
    source=Path(__file__).with_name('roof-primary-blocks.json')
    for key,parts in json.loads(source.read_text()).items():
        if not re.fullmatch(r'[A-Z]{2}[0-9]{2}_10000_[0-9]{4}',key):
            raise ValueError(key)
        for part,blocks in parts.items():
            if part not in ('1','2') or any(not 0<=k<150 for k in blocks):
                raise ValueError((part,blocks))
        yield key,parts


def read(root,key,part,start,end,session=None):
    # The listed sheets and IFD offsets are verified again on every run.
    file=root/f'{key}-{part}.tiff'
    if file.is_file():
        with file.open('rb') as f:
            f.seek(start)
            data=f.read(end-start)
    else:
        chunk=root/f'{key}-{part}-{start}-{end}.bin'
        if not chunk.exists() and session is not None:
            if not 0<=start<end<=100_000_000 or end-start>36_000_000:
                raise ValueError('Unexpected COG range')
            session.budget-=end-start
            if session.budget<0:
                raise ValueError('Requested more than the expected COG volume')
            headers={'Range':f'bytes={start}-{end-1}'}
            with session.get(BASE.format(part)+key+'.tiff',stream=True,headers=headers,timeout=45) as r:
                if r.status_code!=206 or int(r.headers.get('Content-Length',0))!=end-start or not (
                        r.headers.get('Content-Range','').startswith(f'bytes {start}-{end-1}/')):
                    raise ValueError('Missing partial response')
                data=r.content
            if len(data)!=end-start:
                raise ValueError('Incomplete block range')
            staging=chunk.with_suffix('.part')
            staging.write_bytes(data)
            staging.replace(chunk)
        data=chunk.read_bytes()
    if len(data)!=end-start:
        raise ValueError((key,part,start,end))
    return data


def regional(root,key,part,blocks,session=None):
    """Create a page-local TIFF in memory. Leave all omitted blocks as NoData."""
    header=bytearray(read(root,key,part,0,4096,session))
    if header[:4]!=b'II*\0':
        raise ValueError('Expected a little-endian classic TIFF')
    ifd=struct.unpack_from('<I',header,4)[0]
    n=struct.unpack_from('<H',header,ifd)[0]
    attrs={}
    for k in range(n):
        tag,kind,count,ptr=struct.unpack_from('<HHII',header,ifd+2+12*k)
        attrs[tag]=(ptr,count,kind)
    if [attrs[k][0] for k in [256,257,322,323]]!=[4800,7200,512,512]:
        raise ValueError('Different LINZ grid')
    if attrs[324][1:]!=(150,4) or attrs[325][1:]!=(150,4):
        raise ValueError('Different LINZ TIFF layout')
    offsets,counts=(attrs[k][0] for k in [324,325])
    pos=struct.unpack_from('<150I',header,offsets)
    size=struct.unpack_from('<150I',header,counts)
    spans=[]
    for k in sorted(blocks,key=pos.__getitem__):
        start,end=pos[k]-4,pos[k]+size[k]+4
        if start<4096 or not size[k]:
            raise ValueError('Missing survey block')
        if spans and start-spans[-1][1]<24000 and end-spans[-1][0]<=36_000_000:
            spans[-1][1]=end
            spans[-1][2].append(k)
        else:
            spans.append([start,end,[k]])
    # Strip COG layout hints and overview links. The native float pixels
    # remain compressed in their original 1 m blocks.
    header[8:ifd]=bytes(ifd-8)
    struct.pack_into('<I',header,ifd+2+12*n,0)
    for ptr in [offsets,counts]:
        header[ptr:ptr+600]=bytes(600)
    for start,end,tiles in spans:
        fragment=read(root,key,part,start,end,session)
        for k in tiles:
            if struct.unpack_from('<I',fragment,pos[k]-4-start)[0]!=size[k]:
                raise ValueError('Unexpected block size')
            struct.pack_into('<I',header,offsets+4*k,len(header)+pos[k]-start)
            struct.pack_into('<I',header,counts+4*k,size[k])
        header.extend(fragment)
    return header


def surface(root,key,parts):
    raster=None
    for part,blocks in sorted(parts.items()):
        with MemoryFile(bytes(regional(root,key,part,blocks))) as tmp,tmp.open() as layer:
            if layer.crs.to_epsg()!=2193 or layer.res!=(1,1) or layer.nodata!=-9999:
                raise ValueError('Expected LINZ 1 m elevation data')
            at=layer.bounds.left-1756000,5919600-layer.bounds.top
            if raster is None:
                origin=at
                raster=layer.read(1,out_dtype='float32')
            else:
                if at!=origin:
                    raise ValueError('Misaligned survey parts')
                patch=layer.read(1,out_dtype='float32')
                np.copyto(raster,patch,where=raster==-9999)
    return origin[0],origin[1],raster


if __name__=='__main__':
    from argparse import ArgumentParser
    import requests
    parser=ArgumentParser()
    parser.add_argument('--fetch',required=True,type=Path)
    folder=parser.parse_args().fetch
    folder.mkdir(parents=True,exist_ok=True)
    with requests.Session() as connection:
        connection.budget=LIMIT
        for name,sources in groups():
            for part,blocks in sources.items():
                regional(folder,name,part,blocks,connection)
            print(name,LIMIT-connection.budget,flush=True)
