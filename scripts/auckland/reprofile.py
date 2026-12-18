"""Rebuild seal edges from an updated network without disturbing other layers.

Run after network.py with the cache path and x_z sheet keys, or --all.
The normal pack.py pipeline already includes these steps for new surveys.
"""
import sys, gzip, json, struct
from pathlib import Path

from common import pack, tag
from pack import DEST, PAD, MAGIC, read_data, save_data
from vectors import Vector
from roadbed import detail, widths, contours, segment_pattern


def update(root, key, sidepaths=False):
    sheet = tag(key)
    path = DEST / 'sheets' / (sheet + '.js')
    data = read_data(path)
    magic, i, j, _, size = struct.unpack_from('<4siiII', data)
    assert magic == MAGIC and (i, j) == key
    obj = json.loads(data[-size:])
    if not obj['r'] and not obj['c']:
        return
    changed = 0
    if sidepaths:
        # Only the two side flags change. The road width, asphalt, kerb,
        # elevation samples and tree records stay byte-for-byte equivalent.
        source = widths(root)
        for r in obj['r']:
            item = source.get(r[0])
            if not item:
                continue
            w, flags = item
            if r[4] == flags:
                continue
            if w != r[2] or (r[4] ^ flags) & ~768:
                raise ValueError('Unrelated road dimension changed on ' + sheet)
            r[4] = flags
            changed += 1
        if not changed:
            return 0
    else:
        v = Vector(root, key, PAD)
        detail(v)
        roads = segment_pattern(v)
        edges = contours(v)
        if roads == obj['r'] and edges == obj['c']:
            return 0
        for old, new in zip(obj['r'], roads, strict=True):
            if old[:2] != new[:2] or old[3:] != new[3:]:
                raise ValueError('Road geometry changed on ' + sheet + '. Rebuild this sheet with pack.py')
            changed += old[2] != new[2]
        obj.update(r=roads, c=edges)
    payload = pack(obj)
    result = data[:16] + struct.pack('<I', len(payload)) + data[20:-size] + payload
    assert result[20:-len(payload)] == data[20:-size]
    assert json.loads(result[-len(payload):]) == obj
    encoded = gzip.compress(result, compresslevel=5, mtime=0)
    assert gzip.decompress(encoded) == result
    save_data(path.parent, sheet, encoded)
    return changed


if __name__ == '__main__':
    root = Path(sys.argv[1])
    sidepaths = '--sidepaths' in sys.argv
    ids = [s for s in sys.argv[2:] if s != '--sidepaths']
    if ids == ['--all']:
        ids = sorted(p.stem for p in (DEST / 'sheets').glob('*.js'))
    files = records = 0
    for name in ids:
        count = update(root, tuple(map(int, name.split('_'))), sidepaths)
        if count:
            files += 1
            records += count
            if files <= 5 or files % 125 == 0:
                print(name, files, records)
    print('Updated', records, 'road records across', files, 'sheets')
