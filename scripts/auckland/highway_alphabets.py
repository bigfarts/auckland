"""Generate the vector sign alphabets. Requires fontTools.

python3 scripts/auckland/highway_alphabets.py RG2014-3.10.zip
Source https://github.com/sammdot/roadgeek-fonts/releases/tag/3.1
Roadgeek 2014 by Sammi De Guzman, MIT. See public/licenses/roadgeek/LICENSE.
"""
from hashlib import sha256
from io import BytesIO
import json
from pathlib import Path
import sys
from zipfile import ZipFile

from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parents[2]
DIGEST = 'f532502d94b9d6b9d48b50d362f5b053c9d3f93f1ba4ddd2781f11f6771ad35c'
VOWELS = dict(zip('ĀĒĪŌŪāēīōū', 'AEIOUaeiou'))


def alphabet(payload):
    t = TTFont(BytesIO(payload))
    cmap, metrics = t.getBestCmap(), t['glyf']
    outlines = t.getGlyphSet()
    # All four series use a nominal 1,000-unit capital height.
    assert metrics[cmap[ord('A')]].yMax == 1000
    result = {}
    for char in ' ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789.-/,:()&+\'' + ''.join(VOWELS):
        base = VOWELS.get(char, char)
        if char == 'ī':
            base = 'ı'
        name = cmap[ord(base)]
        g = metrics[name]
        pen = SVGPathPen(outlines)
        outlines[name].draw(pen)
        path = pen.getCommands()
        advance = t['hmtx'][cmap[ord(VOWELS.get(char,char))]][0]
        if char == ' ':
            result[char] = [advance, 0, 0, 0, 0, '']
            continue
        lo, hi = g.xMin, g.xMax
        top = g.yMax
        if char in VOWELS:
            # Draw the tohutō above the bowl, using a dotless i for ī.
            mid = (lo + hi) // 2
            half = max(167, min(323, round(.404 * (hi - lo))))
            y = 1145 if char.isupper() else 886
            thickness = 116 if char.isupper() else 108
            path += f'M{mid-half} {y}v{thickness}h{2*half}v-{thickness}Z'
            lo, hi = min(lo, mid - half), max(hi, mid + half)
            top = y + thickness
        result[char] = [advance, lo, g.yMin, hi, top, path]
    return result


def main(path):
    raw = path.read_bytes()
    if sha256(raw).hexdigest() != DIGEST:
        raise ValueError('Expected the Roadgeek 2014 v3.10 release')
    with ZipFile(BytesIO(raw)) as archive:
        data = {s: alphabet(archive.read('RG2014' + s + '.ttf')) for s in ('C', 'D', 'E', 'EM')}
    out = ROOT / 'src' / 'auckland' / 'highway-alphabets.json'
    out.write_text(json.dumps(data, ensure_ascii=False, separators=(',', ':')) + '\n')


if __name__ == '__main__':
    main(Path(sys.argv[1]))
