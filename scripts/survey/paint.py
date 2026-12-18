"""Add a non-overlapping second UV set to each vehicle body after FBX import."""
import sys
import gzip
import json
import struct
from pathlib import Path
import numpy as np
import xatlas
from refine import split

path = Path(__file__).resolve().parents[2]/'public/assets/fleet/bodies.bin'
source = Path(sys.argv[1]) if len(sys.argv)>1 else path
binary = gzip.decompress(source.read_bytes())
size, = struct.unpack_from('<I', binary)
headers = json.loads(binary[4:4+size])
base = 4+(size+3)//4*4
output = bytearray()


def take(part, name, columns, dtype='<f4'):
    offset, count = part[name]
    return np.frombuffer(binary, dtype, count, offset+base).reshape(-1, columns)


def store(data):
    aligned = len(output)
    output.extend(data.tobytes())
    output.extend(bytes(-len(output) % 4))
    return [aligned, data.size]


for vehicle in headers:
    for name, part in vehicle['parts'].items():
        arrays = {n: take(part, n, dim) for n, dim in [('pos', 3), ('normal', 3), ('uv', 2)]}
        triangles = take(part, 'index', 3, '<u2')
        if name in ('body','glass','lights') and 'coat' not in part:
            arrays, triangles = split(arrays, triangles)
        if name == 'body':
            if 'coat' in part:
                raise SystemExit('The body is already unwrapped. Run import-fleet.mjs first to replace it.')
            atlas = xatlas.Atlas()
            atlas.add_mesh(arrays['pos'].copy(), triangles.astype('uint32'), normals=arrays['normal'].copy())
            options = xatlas.PackOptions()
            options.resolution = 720
            options.padding = 6
            atlas.generate(pack_options=options)
            remap, faces, uv = atlas[0]
            assert len(remap) < 65535 and np.array_equal(remap[faces], triangles)
            print(vehicle['f'], len(remap), len(faces), 'triangles', atlas.width, atlas.height, flush=True)
            arrays = {n: data[remap] for n, data in arrays.items()}
            triangles = faces.astype('<u2')
            arrays['coat'] = np.rint(uv.clip(0,1)*65535).astype('<u2')
        arrays['index'] = triangles
        for key, data in arrays.items():
            part[key] = store(data)

header = json.dumps(headers,separators=(',',':')).encode()
out = struct.pack('<I',len(header))+header+bytes(-len(header) % 4)+output
path.write_bytes(gzip.compress(out, compresslevel=9, mtime=0))
print('Packed',path.stat().st_size,'bytes')
