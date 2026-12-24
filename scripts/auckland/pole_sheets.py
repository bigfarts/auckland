"""Read local vector data from an Auckland survey sheet."""
import base64
import gzip
import json
from pathlib import Path
import struct


def page(i, j):
    path = Path(__file__).resolve().parents[2] / 'Auckland-data/sheets' / f'{i}_{j}.js'
    body = gzip.decompress(base64.b64decode(path.read_bytes().split(b'"')[3]))
    return json.loads(body[-struct.unpack_from('<I', body, 16)[0]:])
