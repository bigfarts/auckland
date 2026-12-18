"""Bake parallax layers for Auckland homes and shops.

    python3 scripts/auckland/architecture-rooms.py

Requires NumPy, Pillow and a C++17 compiler. These illustrative models use
centimetres. Three domestic room backs, two foreground groups and five shop
displays occupy 5.12 by 2.56 m each. Runtime lighting and parallax vary.
"""
from argparse import ArgumentParser
from functools import lru_cache
from pathlib import Path
from random import Random
import math
import os
import subprocess
import tempfile

import numpy as np
from PIL import Image

from architecture_merchandise import shop_scenes

ROOT = Path(__file__).resolve().parents[2]
DEST = ROOT / 'public/assets/detail/room-furnishings.webp'
SOURCE = Path(__file__).with_name('architecture-room-bake.cpp')
rng = Random(70341)
objects = []
u = rng.uniform
choose = rng.choice
oak = 'ae7d50'
timber = '895b40'
cream = 'f1e8d4'
metal = '8e9193'
iron = '292c2d'
colours = ['294352', '79604b', '625051', '344c53', 'a0553c', 'c29b66', '877e68',
           'cfc6b0', 'b65b49', '41382c', 'e2decf', '777e73', 'adbebd', '443739']


@lru_cache(None)
def linear(hex_colour):
    def channel(i):
        c = int(hex_colour[i:i+2], 16) / 255
        return ((c + .055) / 1.055) ** 2.4 if c > .04045 else c / 12.92
    return [channel(i) for i in (0, 2, 4)]


def shape(kind, centre, spans, colour, finish=0, visible=True):
    axes = np.asarray(spans).reshape(3, 3)
    position = np.asarray(centre) - [256, 0, 0]
    params = np.r_[position, axes.ravel()].reshape(4, 3)
    params *= [.01, .01, -.01]
    objects.append([kind, finish, int(visible), *params.ravel(), *linear(colour)])


def component(x, y, z, w, h, d, colour, finish=0, kind=0, yaw=0, roll=0, pitch=0, visible=True):
    a, b, p = map(math.radians, (yaw, roll, pitch))
    ca, sa = math.cos(a), math.sin(a)
    cb, sb = math.cos(b), math.sin(b)
    cp, sp = math.cos(p), math.sin(p)
    pose = np.diag([w*.5, h*.5, d*.5])
    if a:
        pose = pose @ np.array([[ca, 0, sa], [0, 1, 0], [-sa, 0, ca]])
    if b:
        pose = pose @ np.array([[cb, sb, 0], [-sb, cb, 0], [0, 0, 1]])
    if p:
        pose = pose @ np.array([[1, 0, 0], [0, cp, sp], [0, -sp, cp]])
    shape(kind, [x, y, z], pose, colour, finish, visible)


def panel(l, r, a, h, z, d, colour, finish=0, hidden=False):
    component((l+r)/2, (a+h)/2, z-d*.5, r-l, h-a, d, colour, finish, visible=not hidden)


def barrel(x, y, z, radius, height, colour, finish=0):
    component(x, y+height*.5, z, radius*2, height, radius*2, colour, finish, kind=2)


def rod(p, q, r, colour, finish=0):
    p, q = np.array(p), np.array(q)
    axis = (q-p)*.5
    cross = np.cross(axis, [0, 1, 0] if abs(axis[1]) < .968*np.linalg.norm(axis) else [0, 0, 1])
    side = np.cross(axis, cross)
    shape(2, (p+q)*.5, [cross*r/np.linalg.norm(cross), axis, side*r/np.linalg.norm(side)], colour, finish)


def room(tint, foreground=False, door=False):
    panel(-1, 513, -5, 0, 365, 600, '98724c', hidden=True)
    panel(-1, 513, 256, 262, 365, 600, 'e6e0d6', hidden=True)
    for i in [-3, 512]:
        panel(i, i+3, 0, 256, 364, 600, tint, hidden=True)
    if door:
        panel(0, 359, 0, 256, 0, 9, tint)
        panel(443, 512, 0, 256, 0, 9, tint)
        panel(359, 443, 204, 256, 0, 9, tint)
        panel(0, 512, 0, 256, -179, 10, 'b9b197')
        panel(463, 467, 0, 256, -1, 180, 'bdc1b5')
        panel(446, 512, 0, 256, 0, 14, tint)
        panel(349, 453, 202, 212, 2.6, 4, cream)
        for i in [354, 448]:
            component(i, 101.3, 1, 10, 203, 4.3, cream)
            component(i+(-3 if i==354 else 3), 101.3, 3, 1.3, 203, 1.6, cream)
        panel(184, 364, 0, 9, -173, 6, 'eae8d6')
        component(390, 101, -29, 83, 202, 4, 'e9e4d9', yaw=-39)
        component(395, 101, -29, 64, 183, 1, 'c4c1b8', yaw=-39)
        barrel(412, 98, -43.4, 3.7, 6.4, metal, 2)
    else:
        panel(-1, 513, 0, 256, 0, 10, tint, hidden=foreground)
    if not foreground:
        panel(-1, 513, 248, 256, 4.1, 4.1, cream)
        panel(-1, 513, 247, 249, 1.9, 1.9, cream)
        panel(0, 349 if door else 512, 0, 10, 2.6, 2.7, 'e8e4d9')
        if door:
            panel(451, 512, 0, 10, 2.6, 2.7, 'e8e4d9')


def plant(x, y, z, radius, h, clay='aa6d4e'):
    barrel(x, y, z, radius*.88, radius*1.47, clay)
    barrel(x, y+1.31*radius, z, radius, radius*.21, clay)
    barrel(x, y+1.52*radius, z, radius*.86, .36, '392e20')
    start = y+1.53*radius
    palette = ['546739', '415c2d', '61794e', '5c753f', '768e45', '315332']
    count = 33 if h > 75 else 17
    for i in range(count):
        angle = i*2.39996
        rad = i/count
        spread = h*(.08+.21*rad)*u(.77, 1.23)
        j = start+h*(.29+.57*math.sqrt(1-rad))*u(.86, 1.22)
        a = x+math.cos(angle)*spread
        c = z+math.sin(angle)*spread*.873
        rod([x, start, z], [a, j, c], h*.005, '355331')
        leaf = h*u(.142, .241)
        component(a, j+.32*leaf, c, .49*leaf, leaf, .045*leaf, choose(palette), 0, 1,
                  yaw=u(-61, 61), roll=-64*math.cos(angle)+u(-24, 24), pitch=u(-47, 41))


def books(l, r, y, z, height):
    while l+3 < r:
        w = u(1.7, 5.4)
        h = height*u(.713, .992)
        d = u(1, 6)
        colour = choose(colours)
        panel(l, l+w, y, y+h, z-d, 17, colour)
        if rng.random() < .81:
            for i in (h*.26, h*.71):
                panel(l+.21, l+w-.21, y+i, y+i+u(.3, 1.9), z-d+.18, .19, cream)
        l += w+u(.05, .29)


def bowl(x, y, z, w, colour):
    component(x, y+w*.49, z, w*1.644, w, w*1.644, colour, 3, 1)
    barrel(x, y+.57*w, z, .83*w, w*.14, colour, 3)


def cabinet(l, r, a, h, front, panel_colour, finish=0, pull=True):
    panel(l+.14, r-.14, a+.22, h-.22, front, 2.3, panel_colour, finish)
    if pull:
        panel(l+3, l+4.25, h-16, h-4, front+3, 3.2, iron, 2)


def kitchen():
    room('e9e5dc')
    # Painted lower cabinets and stone counter with a tiled splashback.
    panel(-1, 428, 1, 87, 52, 52, '403b35')
    panel(0, 427, 88, 159, 3, 3, 'afa99d')
    ceramics = ['dddfd8', 'c1ceca', 'd4dbd5', 'cbd5cf', 'e4e5dd']
    for j in range(8):
        y = 91+j*8.4
        for i in range(27):
            x = i*16.8-(j%2)*8.4
            panel(x+.16, x+16.68, y+.14, y+8.27, 4.38, 1.54, choose(ceramics), 3)
    panel(-1, 429, 87, 90, 59.1, 59.1, 'ccc9c0')
    for i in range(7):
        x = i*61
        if i == 3:
            panel(x, x+61, 8, 86, 55.2, 8, iron)
            panel(x+4, x+57, 16, 63, 56.6, 2, '15191e', 3)
            panel(x+5, x+56, 64, 67, 60.6, 5.7, metal, 2)
            for j in range(4):
                component(x+9+j*14, 77, 57, 5.8, 5.8, 3.1, metal, 2, 1)
        elif i in (2, 5):
            for j in range(3):
                cabinet(x+.33, x+60.67, 8+j*26, 33.86+j*26, 54.61, oak, 1, False)
                panel(x+18, x+43, 29+j*26, 30.7+j*26, 56.8, 2.4, iron)
        else:
            cabinet(x+.35, x+60.65, 8, 86, 54.56, '788079')
            for l in (x+3, x+56.7):
                panel(l, l+1.4, 11, 83, 54.87, .34, '939b94')
    # Two banks of upper lockers and a brushed steel rangehood.
    for i in (0, 1, 2, 4, 5, 6):
        x = i*61
        panel(x, x+61, 151, 235, 32, 32, '978777')
        cabinet(x+.19, x+60.81, 151, 235, 34, 'f3f0e8', pull=False)
        panel(x+9, x+17, 154, 155.5, 36.2, 2.4, metal, 2)
        panel(x, x+61, 149, 152, 35, 18, 'e7e3da')
    panel(196, 231, 164, 249, 28, 28, metal, 2)
    panel(182, 245, 160, 165, 49, 48, '8f9697', 2)
    panel(184, 243, 90, 91.9, 54, 53, iron)
    barrel(206, 92, 31, 13, 9, metal, 2)
    barrel(206, 101, 31, 13.4, 1.8, iron)
    barrel(206, 102, 31, 2.9, 2.8, iron)
    for x in (189, 220):
        panel(x, x+4, 97, 99.8, 34, 5, iron)
    # Mixer, utensils and a little herb pot.
    rod([100, 90, 16], [100, 121, 16], 1.46, metal, 2)
    rod([100, 121, 16], [100, 121, 36], 1.43, metal, 2)
    rod([100, 121, 36], [100, 114, 36], 1.43, metal, 2)
    panel(73, 129, 90, 91.6, 49, 31, '666969', 2)
    plant(55, 90, 35, 8, 27, 'eeece4')
    for i, tone in enumerate([oak, timber, 'c1965f']):
        x = 268+i*14
        component(x, 106, 19+3*i, 22, 33, 2, tone, 4, pitch=-12)
        barrel(x, 122, 17+3*i, 2.54, 7.8, tone, 4)
    barrel(312, 90, 33, 6.4, 16, '76796e')
    for i in range(5):
        rod([312, 94, 33], [312+u(-10, 10), u(114, 130), 33+u(-3, 4)], 1.02, timber)
    bowl(361, 90, 33, 11.6, '47776d')
    panel(429, 510, 1, 210, 59, 57, iron)
    for a, h in [(5, 71), (72, 209)]:
        panel(430, 509, a, h, 63, 4.2, 'afb1ac', 2)
        panel(434, 436, 14+a, h-15, 66.4, 3.7, '525556', 2)


def living():
    room('ebe5da', door=True)
    # Television and ventilated rimu lowboy. The recessed doorway beside
    # it has a deeper return than the plaster wall.
    panel(28, 312, 9, 62, 41, 39, timber, 1)
    panel(26, 314, 62, 66, 46, 45, oak, 1)
    panel(37, 307, 0, 10, 33, 29, '593b2d')
    for x in (30, 225):
        for j in range(24):
            panel(x+3.37*j, x+3.37*j+2.71, 12, 59, 44, 3.12, oak, 4)
    panel(114, 224, 12, 60, 42, 4, '362e27')
    for i in range(2):
        cabinet(114, 224, 11+i*24, 34+i*24, 44, '875638', 1, False)
        panel(164, 174, 26+i*24, 27.3+i*24, 46, 2.11, iron)
    component(169, 125, 12, 155, 90, 6.5, '1b1d1a')
    component(169, 125, 15.39, 151, 85, .63, '22272b', 3)
    component(169, 81.27, 16.55, 4, .91, .65, metal)
    component(169, 70.7, 29, 101, 9, 8, '353635')
    for i in (44, 273):
        panel(i, i+23, 66, 102, 28, 20, '292524')
        for y, d in [(76, 15), (94, 9)]:
            component(i+11.5, y, 28, d, d, 3.7, '454441', 0, 1)
            component(i+11.5, y, 29, d*.43, d*.43, 3, '242621', 3, 1)
    plant(86, 66, 26, 8.3, 28, 'deb692')
    panel(277, 341, 153, 157, 23, 23, oak, 1)
    panel(277, 341, 187, 191, 23, 23, oak, 1)
    books(282, 319, 157, 23, 28)
    bowl(321, 191, 13, 10, '608685')
    plant(294, 191, 15, 6.77, 26, cream)
    barrel(321, 0, 36, 11, 43, 'cda67c', 4)
    for j in range(6):
        rod([321, 42, 36], [321+u(-11, 13), u(76, 103), 36+u(-8, 7)], 1.01, timber)
    plant(481, 0, 32, 14.6, 113, '848077')


def study():
    room('d5d6cd')
    panel(14, 253, 0, 227, 4.5, 4.5, '624231', 4)
    for x in (12, 91, 172, 252):
        panel(x, x+4, 0, 229, 37, 38, oak, 4)
    for i in range(6):
        y = 61+i*33
        panel(14, 254, y, y+3, 38, 38, oak, 1)
        if i == 5:
            break
        for j, x in enumerate([16, 96, 177]):
            if (i+j) % 4:
                books(x+2, x+70, y+3, 35, 28.7)
            elif j == 1:
                for k in range(3):
                    bowl(x+12+k*21, y+3, 23, 8*(k*.31+.57), choose(colours))
            else:
                for k in range(4):
                    panel(x+4, x+u(25, 34), y+3+k*4, y+6.7+k*4, 30, 16, choose(colours), 1)
                barrel(x+52, y+3, 21, 7, 14, cream, 3)
                barrel(x+52, y+17, 21, 4.8, 5, cream, 3)
    for i in range(6):
        cabinet(13+i*40, 52.7+i*40, 4, 61, 39, '9d6f4c', 4)
    panel(11, 257, 229, 234, 39, 40, oak, 1)
    panel(279, 498, 72, 76, 68, 62, '966748', 1)
    for x in (284, 489):
        panel(x-3, x+3, 0, 73, 61, 8, '443534')
        panel(x-3, x+3, 0, 73, 16, 8, '443534')
    panel(273, 501, 154, 158, 28, 28, oak, 1)
    panel(273, 501, 196, 200, 28, 28, oak, 1)
    books(282, 344, 158, 28, 34)
    books(402, 475, 200, 27, 29)
    books(403, 461, 158, 28, 32)
    plant(468, 158, 12, 6.5, 22, '977550')
    for x in (300, 324, 348):
        component(x, 213, 13, 23, 26, 24, '5f665e', 4)
        component(x, 217, 25.6, 11, 6, .7, 'ebdec0')
    # Pivoting angle lamp, desktop and a second bank of drawers.
    barrel(313, 76, 46, 12, 2.3, '50493c', 2)
    rod([313, 78, 46], [300, 112, 37], 1.19, iron)
    rod([300, 112, 37], [329, 134, 43], 1.49, iron)
    component(332, 129, 45, 17, 12, 17, '877448', 3, 2, roll=42)
    panel(363, 392, 76, 78, 48, 28, iron)
    panel(373, 381, 77, 99, 34, 10, metal)
    panel(340, 414, 92, 138, 40, 7, iron)
    panel(342, 412, 98, 136, 40.51, 1.71, '233644', 3)
    panel(340, 414, 92, 97, 40.73, 1.23, metal)
    panel(351, 402, 76, 78, 66, 17, '303239')
    for i in range(3):
        panel(433, 485, 3+i*22, 24+i*22, 61, 36, '886243', 1)
        panel(451, 467, 18+i*22, 19.67+i*22, 64, 4, '7c7c74', 2)
    plant(454, 76, 23, 9.5, 47, '738992')


def cushion(x, y, z, w, h, d, colour, tilt):
    component(x, y, z, w*.89, h*.89, d*.481, colour, roll=tilt)
    component(x, y, z+1.55, w*1.076, h*1.051, d, colour, kind=1, roll=tilt)


def sofa():
    room('efe5d6', foreground=True)
    # The transparent plane carries contact under the upholstery,
    # leaving the deeper floor and furnishings visible between legs.
    for x in (119, 322):
        for z in (142, 184):
            component(x, 9, z, 7.8, 18, 6.1, timber, 4, roll=-4 if x < 125 else 4)
    component(218, 24, 165, 230, 21, 81, '6e7b72')
    component(218, 55, 135, 222, 65, 19, '636f64')
    for x in (152, 219, 286):
        cushion(x, 38.5, 171, 71, 18, 75, '919c90', 0)
        cushion(x, 69, 148, 71, 53, 30, '95a197', u(-3, 3))
    for x in (104, 335):
        component(x, 45, 165, 18, 57, 86, '738479')
        component(x, 73, 165, 20, 8, 85, '869587', kind=1)
    cushion(133, 64, 164, 42, 42, 21, 'ba8348', 14)
    cushion(169, 60, 171, 37, 36, 19, '454640', -13)
    cushion(301, 61, 161, 46, 41, 22, 'd2c6aa', -21)
    plant(49, 0, 147, 17, 126, 'a38063')
    # Standard lamp, fine brass stem and side table.
    barrel(378, 0, 121, 18, 3.1, '615644', 2)
    barrel(378, 3, 121, 1.7, 181, '967d52', 2)
    barrel(378, 143, 121, 22, 33, 'e9dbc1')
    for y in (143, 175):
        barrel(378, y, 121, 22.26, 1.1, 'baab96')
    barrel(385, 54, 174, 31, 4, '925938', 1)
    for x in (364, 402):
        component(x, 27, 174, 3.71, 55, 5, timber, 4)
    for j, c in enumerate([iron, 'ece2c4', '87524a']):
        panel(373, 401, 58+j*3, 61+j*3, 184, 23, c)
    component(386, 69, 172, 17.4, 5, 13, cream, 3, 1)
    plant(466, 0, 156, 20, 157, '8d9490')


def chair(x, angle, z):
    def place(a, y, depth, w, h, d, colour, pitch=0):
        phi = math.radians(angle)
        component(x+a*math.cos(phi)-depth*math.sin(phi), y,
                  z+a*math.sin(phi)+depth*math.cos(phi), w, h, d,
                  colour, 4, yaw=angle, pitch=pitch)
    for i in (-1, 1):
        place(i*20, 22, 17, 3.4, 43, 4.1, timber, pitch=4)
        place(i*20, 50, -18, 3.2, 98, 4.1, timber, pitch=-4)
    place(0, 47, 0, 46, 5.4, 43, '6e6053')
    place(0, 95, -21, 44, 8, 3.1, oak)
    for i in range(6):
        place(-14.75+i*5.9, 69, -19, 1.98, 49, 2, oak, pitch=-4)


def dining():
    room('ece5d4', foreground=True)
    chair(168, 6, 72)
    chair(260, -14, 81)
    panel(102, 342, 72, 76, 183, 94, oak, 1)
    panel(109, 335, 64, 72, 176, 8, timber, 1)
    for x in (117, 328):
        for depth in (104, 170):
            component(x, 36, depth, 7, 72, 7, timber, 4)
    for i in (145, 287):
        barrel(i, 76, 130, 15.4, 1.93, 'f1e8dc', 3)
        barrel(i+21, 76, 107, 4.36, 10.9, '968573', 3)
    bowl(189, 76, 121, 13.2, '657c85')
    plant(224, 76, 112, 7.81, 35, 'ebe5d7')
    chair(146, -5, 201)
    chair(298, 7, 213)
    plant(43, 0, 115, 19.7, 131, '6e5545')
    plant(425, 0, 127, 26, 161, 'b99572')


def source(width, samples, threads, retail=False):
    yield f'{width} {samples} {threads} {int(retail)}'
    rng.seed(70341)
    scenes = shop_scenes(component, panel, barrel, rod, room) if retail else (kitchen, living, study, sofa, dining)
    for draw in scenes:
        objects.clear()
        draw()
        yield str(len(objects))
        for row in objects:
            yield ' '.join(f'{p:.9g}' for p in row)


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('--stock-samples', type=int, default=256)
    parser.add_argument('--samples', type=int, default=512)
    parser.add_argument('--threads', type=int, default=2)
    parser.add_argument('--width', type=int, default=512)
    parser.add_argument('--output', type=Path, default=DEST)
    args = parser.parse_args()
    if args.width % 2 or not 64 <= args.width <= 3276:
        parser.error('Width must be even and between 64 and 3276')
    if min(args.samples, args.stock_samples) < 1 or not 1 <= args.threads <= 32:
        parser.error('Provide a positive sample count and 1 to 32 threads')
    output = bytearray()
    with tempfile.TemporaryDirectory() as cache:
        path = Path(cache) / 'bake'
        subprocess.run([os.environ.get('CXX', 'c++'), '-std=c++17', '-pthread',
                        '-O3', str(SOURCE), '-o', str(path)], check=True)
        for retail in (False, True):
            samples = args.stock_samples if retail else args.samples
            data = '\n'.join(source(args.width, samples, args.threads, retail))+'\n'
            process = subprocess.run([str(path)], input=data.encode('utf8'),
                                     stdout=subprocess.PIPE, check=True)
            output.extend(process.stdout)
    image = Image.frombytes('RGBA', (args.width, 5*args.width), bytes(output))
    image.save(args.output, quality=90, method=6)
    print(args.output, args.output.stat().st_size, 'bytes')


if __name__ == '__main__':
    main()
