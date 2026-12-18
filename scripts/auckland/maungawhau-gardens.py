"""Resolve the planted bands on Maungawhau's upper approach.

Use the public LINZ Auckland 2024 RGB tile BA32_1000_4003.tiff with the
7.5 cm grid intact. For each 2024 measured cross-section in
maungawhau-ascent.js, resample a narrow strip around the top of the road.
The eastern saplings are small isolated dark clumps in pale woodchip.
The western rock garden alternates crop-green foliage with low-chroma
light stone, including blocks previously used in the old prison.

Produces geometry anchors and contrast estimates only. The same ground
frames are used by the worker to fit assets to terrain. Heights, plant
varieties and the individual stone bevels are illustrative.
"""
import argparse
import json
from pathlib import Path
import re

import cv2
import numpy as np
import rasterio
from rasterio.windows import Window
from scipy.ndimage import gaussian_filter, maximum_filter


APP = Path(__file__).resolve().parents[2] / 'src' / 'auckland'
FRAME = APP / 'maungawhau-ascent.js'


def rows(name):
    text = FRAME.read_text(encoding='utf8')
    data = re.search(r'export const ' + name + r'=(\[.*?\n\])', text, re.S)
    return np.asarray(json.loads(data[1]))


def strip(image, axis, lateral, x, z, pitch):
    centres = rows('ascent')

    def at(index):
        return np.interp(axis, centres[:, 0], centres[:, index])

    east = (at(1) + at(3) * lateral[:, None] - x) / pitch - .5
    south = (at(2) + at(4) * lateral[:, None] - z) / pitch - .5
    return cv2.remap(image, east.astype('f4'), south.astype('f4'), cv2.INTER_LINEAR), at


def peaks(axis, lateral, response, valid):
    j, i = np.where(valid & (maximum_filter(response, 11) == response))
    return [(round(20 * axis[x]), round(20 * lateral[y]), round(response[y, x]))
            for y, x in zip(j, i)]


def saplings(tile):
    # The well-separated eastern beds use the 15 cm overview.
    patch = Window(round((1150 - 960) / .075), round((2290 - 1680) / .075),
                   1066, 1466)
    image = tile.read([3, 2, 1], window=patch, out_shape=(3, 733, 533)).transpose(1, 2, 0)
    u, v = np.arange(304, 426, .0625), np.arange(0, 12, .0625)
    band, at = strip(image, u, v, 1150, 2290, .15)
    light = cv2.cvtColor(band, cv2.COLOR_BGR2GRAY).astype('f4')
    response = gaussian_filter(light, 7.) - gaussian_filter(light, 2.1)
    valid = (v[:, None] > at(6) + .36) & (v[:, None] < at(8) - .22)
    return peaks(u, v, response, valid & (response > 12.1))


def masonry(band, u, v, valid):
    luminance = band.mean(axis=2)
    neutral = np.ptp(band, axis=2) < 42
    rocks = []
    # A higher threshold separates neighbouring stones. Reject duplicate
    # pieces inside a previously resolved head and long strips of kerb.
    for threshold in (147, 154, 166, 176, 188):
        mask = valid & neutral & (luminance > threshold)
        mask = cv2.morphologyEx(mask.astype('uint8'), cv2.MORPH_OPEN, np.ones((2, 2), 'uint8'))
        contours, _ = cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
        for shape in contours:
            (x, y), (length, width), angle = cv2.minAreaRect(shape)
            if length < width:
                length, width = width, length
                angle += 90
            if width < 1.7 or length > width * 5.9:
                continue
            length *= .05
            width *= .05
            if length < (.39 if threshold < 160 else .25) or length > 1.25 or width > .731:
                continue
            a, b = u[round(x)], v[round(y)]
            gap = .46 * (length + width) * .33
            if all(np.hypot(i-a, j-b) > gap + .24 * (p+q) for i, j, p, q, _ in rocks):
                rocks.append((a, b, length, width, (angle + 90) % 180 - 90))
    return [(round(a*20), round(b*20), round(p*100), round(q*100), round(r))
            for a, b, p, q, r in rocks]


def rock_garden(tile):
    image = tile.read([3, 2, 1], window=Window(2560, 8192, 512, 1408)).transpose(1, 2, 0)
    u, v = np.arange(305, 390, .05), np.arange(-9.3, 1.75, .05)
    band, at = strip(image, u, v, 1152, 2294.4, .075)
    wall = rows('pongaWall')
    toe = np.interp(u, wall[:, 0], wall[:, 2])
    valid = (v[:, None] <= at(5) - .22) & (v[:, None] >= toe + .012) & (u < 388.1)
    blue, green, red = band.transpose(2, 0, 1).astype('f4')
    tint = (green-red) * 1.4 + (green-blue) * .58 + np.clip(130-green, 0, 50) * .276
    score = gaussian_filter(tint, 3.91)
    return peaks(u, v, score, valid & (score > 16.5)), masonry(band, u, v, valid)


def table(name, points):
    values = [json.dumps(p, separators=(',', ':')) for p in sorted(points)]
    lines = [','.join(values[s:s+6]) for s in range(0, len(values), 6)]
    return 'export const ' + name + '=[\n  ' + ',\n  '.join(lines) + '\n]\n'


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('tile', type=Path)
    parser.add_argument('--output', type=Path, default=APP / 'maungawhau-beds.js')
    args = parser.parse_args()
    with rasterio.open(args.tile) as tile:
        if (tile.width, tile.height) != (6400, 9600) or tile.bounds.left != 1756960 or tile.bounds.top != 5917920:
            parser.error('Expected a full-size BA32_1000_4003 RGB tile')
        east = saplings(tile)
        west, rocks = rock_garden(tile)
    if not east or not west or not rocks:
        parser.error('No planting returned. Check source imagery and resolution.')
    args.output.write_text(
        '// Generated by scripts/auckland/maungawhau-gardens.py from LINZ Auckland 2024.\n'
        '// [chainage, offset] in steps of 5 cm, then foliage response or\n'
        '// rock length and width (cm) and bearing in the road frame (degrees).\n'
        + table('bedPlants', east + west) + '\n' + table('gardenRocks', rocks),
        encoding='utf8')
    print(len(east), 'east plants,', len(west), 'west plants,', len(rocks), 'rock heads')


if __name__ == '__main__':
    main()
