"""Reproduce street-facing cladding observations using local, processed KartaView frames.

The checked-in controls are numerical observations under CC BY-SA 4.0.
See street-cladding.md for the field layout, attribution and manual review.
"""
import argparse
from functools import lru_cache
import json
import math
from pathlib import Path

import cv2
import numpy as np


here = Path(__file__).resolve().parent
release = here.parents[1] / 'src/auckland/architecture-street-cladding-data.js'


@lru_cache(maxsize=4)
def photograph(file):
    image = cv2.imread(str(file), cv2.IMREAD_COLOR)
    if image is None:
        raise FileNotFoundError(file)
    return image


def view(frame, points, photos):
    number, x, z, h, yaw, pitch, roll, focal, radial, cy = frame
    image = photograph(next((f / f'{number}.jpg' for f in photos if (f / f'{number}.jpg').is_file()),
                            photos[0] / f'{number}.jpg'))
    c, s = math.cos(yaw), math.sin(yaw)
    a, b = math.cos(pitch), math.sin(pitch)
    r, k = math.cos(roll), math.sin(roll)
    right, down, forward = np.array([[c, s, 0], [s*b, -c*b, -a], [s*a, -c*a, b]])
    camera = (points - [x, z, h]) @ np.stack([right*r-down*k, right*k+down*r, forward]).T
    if np.min(camera[..., 2]) < 3:
        raise ValueError('Sample behind or too close to the camera')
    uv = camera[..., :2] / camera[..., 2:]
    uv = ([.5, cy] + focal * uv * (1 + radial * (uv * uv).sum(axis=-1, keepdims=True))) * image.shape[1]
    if np.any(uv < 1) or np.any(uv > np.array(image.shape[1::-1]) - 2):
        raise ValueError('Off-frame sample')
    return cv2.remap(image, uv.astype('f4'), None, cv2.INTER_LINEAR)[:, :, ::-1]


def plane(wall, box, scale):
    x, z, u, v, base = np.array(wall[6:11]) * .1
    # An oblique roof outline can be displaced along a terrace. Keep the
    # image-plane registration separate from the oriented survey edge.
    offset = wall[11]
    inset, along = offset if isinstance(offset, list) else (offset, 0)
    width = math.hypot(u-x, v-z)
    left, right, low, high = box
    if not (0 <= left < right <= width and 0 <= low < high):
        raise ValueError('Invalid wall sample')
    s, t = np.meshgrid(np.arange(left, right, 1 / scale), np.arange(high, low, -1 / scale))
    s += along
    return np.stack([x + ((u-x)*s + (v-z)*inset) / width,
                     z + ((v-z)*s - (u-x)*inset) / width, base+t], -1)


def cycle(swatch, kind, scale):
    # Take the median across the panel to suppress vertical mortar joints.
    # A bevel-back shadow and its bright lip often strengthen the second
    # harmonic. Pick the fundamental only when present in its own right.
    grey = swatch @ [.299, .587, .114]
    strip = np.median(grey, axis=1)
    if len(strip) < .42 * scale:
        return
    low = cv2.GaussianBlur(strip[:, None], (1, 0), 4.8).ravel()
    signal = strip - low
    if np.std(signal) < .65:
        return
    weight = np.hanning(len(signal))
    spectrum = np.abs(np.fft.rfft(signal * weight, n=2048))
    f = np.fft.rfftfreq(2048, d=1 / scale)
    bounds = (.076, .182) if kind == 'b' else (.106, .225)
    candidates = np.flatnonzero((f >= 1 / bounds[1]) & (f <= 1 / bounds[0]))
    k = candidates[spectrum[candidates].argmax()]
    half = round(k * .5)
    if half in candidates and spectrum[half] > spectrum[k] * .52:
        k = half
    strength = spectrum[k] / np.sqrt((weight * signal**2).sum() * weight.sum() * .5)
    if strength >= .45 and f[k] * len(strip) >= 4 * scale:
        return 1 / f[k]


def reflectance(wall, source, photos, frames, colours):
    reference = wall[13]
    if isinstance(reference, list):
        # On shaded streets with changing exposure, use a second rectangle
        # containing pale trim on this same plane. A high percentile finds
        # narrow painted bars without relying on a single bright pixel.
        points = plane(wall, reference, 100)
        whites = np.stack([np.percentile(view(source['frames'][str(f)], points, photos),
                                         98, axis=(0, 1)) for f in frames])
        if np.min(whites) < 48 or np.max(whites) > 250:
            raise ValueError('Unusable trim exposure')
        samples = colours * [233, 232, 226] / whites
        if np.ptp(samples, axis=0).max() > 18:
            raise ValueError(f'Inconsistent trim balance on {wall[0]}, edge {wall[5]}')
        return np.median(samples, axis=0)
    return np.median(colours, axis=0) * [233, 232, 226] / source['white'][reference]


def measure(wall, source, photos, kind, box):
    frames = wall[12]
    if len(set(frames)) < 2:
        raise ValueError('A second observation is required')
    scale = 100
    points = plane(wall, box, scale)
    samples = [view(source['frames'][str(f)], points, photos) for f in frames]
    colours = np.array([np.median(s, axis=(0, 1)) for s in samples])
    if np.ptp(colours, axis=0).max() > 12:
        raise ValueError(f'Inconsistent colours on {wall[0]}, edge {wall[5]}')
    # Approximate reflectance from a local neutral of comparable orientation.
    # This cannot recover the camera tone curve or resolve an unknown paint.
    rgb = reflectance(wall, source, photos, frames, colours)
    rgb = np.rint(rgb.clip(16, 242)).astype(int)
    body = int(rgb @ [65536, 256, 1])
    # A smooth rendered wall has no courses. Branch shadows or a nearby
    # window can otherwise imprint false horizontal lines.
    if kind == 'p':
        return body, 0
    if kind not in ('b', 'w', 'g', 'v'):
        raise ValueError(f'Unknown material code {kind}')
    if kind == 'v':
        samples = [s.transpose(1, 0, 2) for s in samples]
    pitch = [cycle(s, kind, scale) for s in samples]
    mm = 0
    if all(pitch) and np.ptp(pitch) <= .009:
        mm = 5 * round(200 * np.median(pitch))
    return body, mm


def verify_split(wall, source, photos, panel):
    """Measure both sides of a storey transition and check the joint in each image."""
    height, eave, start, stop, kind, *box = panel[6]
    if not (panel[5] < height < box[2] and .5 < height < eave-.5 and stop-start >= .45):
        raise ValueError('Unseparated cladding samples')
    points = plane(wall, [start, stop, height-.14, height+.14], 100)
    shifts = []
    for frame in wall[12]:
        grey = view(source['frames'][str(frame)], points, photos) @ [.299, .587, .114]
        gradient = np.median(grey[:-6] - grey[6:], axis=1)
        offset = int(np.abs(gradient).argmax())
        if abs(gradient[offset]) < 12 or abs(offset-11) > 7:
            raise ValueError(f'Unconfirmed storey joint on {wall[0]}, edge {wall[5]}')
        shifts.append((offset, np.sign(gradient[offset])))
    if np.ptp(shifts, axis=0)[0] > 8 or np.ptp(shifts, axis=0)[1]:
        raise ValueError('Inconsistent joint position or colour order')
    tint, pitch = measure(wall, source, photos, kind, box)
    return [round(height * 100), round(eave * 100), kind, tint, pitch]


def warm_jamb(reference, source, photos, frames, x, sill, head):
    # Blue glass can match the brightness of the adjoining warm brick.
    # Find a sustained colour step across eight centimetres, then check
    # a wider strip independently for the change from blue to red.
    points = plane(reference, [x-.16, x+.16, sill+.1, head-.1], 100)
    positions = []
    for f in frames:
        rgb = view(source['frames'][str(f)], points, photos).astype(float)
        d = np.median(rgb[:, 14:27] - rgb[:, 6:19], axis=0)
        strength = np.linalg.norm(d, axis=1)
        k = int(strength.argmax())
        red, _, blue = np.median(rgb[:, 28] - rgb[:, 4], axis=0)
        if strength[k] < 9 or abs(k-6) > 4 or red-blue < 5:
            raise ValueError('Unconfirmed warm return')
        positions.append(k)
    if np.ptp(positions) > 5:
        raise ValueError('Inconsistent warm return')


def verify_windows(row, source, photos, frames, boxes, registered=False, visible=False,
                   jamb=None, jamb_channels=None, narrow=False, edge_views=None, sill_pane=None):
    """Check both views of the traced frame and each internal bar."""
    if len(set(frames)) < 2 or not boxes:
        raise ValueError('Incomplete window observations')
    if jamb_channels is not None and (not registered or not visible or len(boxes) != 1
                                          or len(jamb_channels) != 2 or jamb is not None):
        raise ValueError('Invalid coloured jamb controls')
    # A pole can mask opposite jambs in successive frames. In that case
    # require one unobscured view and independent confirmation of every
    # edge, including the same contrast direction. Order is left, right,
    # posts, sill, rails, head. No single-view or inferred bars.
    if edge_views is not None:
        if (not registered or visible or len(boxes) != 1 or len(boxes[0]) != 6
                or len(set(frames)) < 3 or len(frames) != len(set(frames))
                or len(edge_views) != 4+len(boxes[0][4])+len(boxes[0][5])
                or not set.intersection(*map(set, edge_views))
                or any(len(set(v)) < 2 or len(v) != len(set(v)) or not set(v) <= set(frames)
                       for v in edge_views)
                or any(sum(f in v for v in edge_views) < 2 for f in frames)):
            raise ValueError('Incomplete paired edge coverage')
        masks = iter([[frames.index(f) for f in v] for v in edge_views])
    result = []
    last = -.12
    for box in boxes:
        left, right, sill, head, posts = box[:5]
        rails = box[5] if len(box) > 5 else []
        # A broad white divider can show opposite edges in the two views.
        # When measured, verify both sides independently. The published
        # centre is halfway between them.
        half, panes = box[6:8] if registered and len(box) > 6 else (0, [])
        side = box[8] if registered and len(box) > 8 else None
        if not 0 <= half <= .105:
            raise ValueError('Invalid post half-width')
        if min(np.diff([sill, *rails, head])) < .20:
            raise ValueError('Horizontal bars cross or approach the frame')
        # A wide, undivided light above a garage can be less than
        # half a metre high. Keep the ordinary cutoff for divided frames.
        high_light = not posts and not rails and right-left >= 2.5*(head-sill)
        # A repeat can be checked against one visible light. It does
        # not enter the inventory of complete windows.
        minimum = .36 if visible else (.42 if high_light else .55)
        # A tall narrow sidelight can retain a legible clear area, even
        # with little daylight between the two bands of reveal. Require
        # three separate observations and the full outside jambs. This
        # opt-in is unavailable to inferred, divided or partial checks.
        if narrow:
            if (not registered or not visible or len(boxes) != 1 or len(set(frames)) < 3
                    or jamb is not None or jamb_channels is not None or len(box) != 6
                    or posts or rails or not .36 <= right-left < .48 or head-sill < .8):
                raise ValueError('Insufficient narrow-window observations')
        if (left-last < .28 or head-sill < minimum
                or (right-left < .48 and not narrow) or min(np.diff([left, *posts, right])) < .25):
            raise ValueError('Invalid or overlapping apertures')
        last = right
        reference = row
        if not registered and len(box) > 8:
            raise ValueError('Invalid window controls')
        warm = not registered and len(box) == 8
        if warm and (box[7] != 'warmRight' or jamb is not None or
                     not any(t[0] is not None and abs(t[0]-right) <= .12 for t in row[14])):
            raise ValueError('No adjoining colour transition')
        if not registered and len(box) >= 7:
            # A small return can put two openings on slightly different
            # planes. Move the sampling plane along the same normal.
            shift = box[6]
            if not math.isfinite(shift) or abs(shift) > 1:
                raise ValueError('Window too far from the recorded panel')
            inset, along = row[11] if isinstance(row[11], list) else (row[11], 0)
            reference = [*row[:11], [inset + shift, along]]
        points = plane(reference, [left-.1, right+.1, sill-.1, head+.1], 100)
        colour = np.stack([view(source['frames'][str(f)], points, photos) for f in frames])
        grey = colour @ [.299, .587, .114]

        def edge(strip, x):
            # Compare 4 cm apart, omitting corners. Prefer the nearest
            # sustained edge to reject reflections and curtains.
            offsets = np.arange(-7, 8)
            q = 10 + round(100*x) + offsets
            if edge_views is not None:
                strip = strip[next(masks)]
            a = strip[:, 20:-20, :]
            delta = np.median(a[:, :, q+2] - a[:, :, q-2], axis=1)
            score = abs(delta)
            k = (score*np.exp(-.5*(offsets/5)**2)).argmax(1)
            if score[np.arange(len(k)), k].min() < 6 or np.ptp(offsets[k]) > 8:
                raise ValueError(f'Unconfirmed frame on {row[0]}, edge {row[5]}')

            strength = delta[np.arange(len(k)), k]
            if (visible or edge_views is not None) and np.ptp(np.sign(strength)):
                raise ValueError('Inconsistent edge polarity on a proposed repeat')
            return q[k], strength

        sides = []
        for x in ([left, right] if jamb is None else [[left, right][jamb]]):
            if warm and x == right:
                warm_jamb(reference, source, photos, frames, right, sill, head)
            else:
                # A brick jamb can have the same luminance as the glass.
                # A preselected colour channel must clear the same edge
                # threshold with matching contrast direction in both views.
                band = jamb_channels[int(x == right)] if jamb_channels else None
                if band not in (None, 0, 1, 2):
                    raise ValueError('Invalid jamb channel')
                sides.append(edge(grey if band is None else colour[..., band].astype(float), x-left))
        if narrow:
            (a, da), (b, db) = sides
            widths = b-a
            if (np.min(abs(da)) < 18 or np.min(abs(db)) < 18 or np.max(da*db) >= 0
                    or np.ptp(widths) > 5 or np.min(widths) < 35
                    or np.max(abs(widths-100*(right-left))) > 5):
                raise ValueError('Narrow jambs disagree')
        for x in posts:
            if not half:
                edge(grey, x-left)
                continue
            a, da = edge(grey, x-left-half)
            b, db = edge(grey, x-left+half)
            if min(b-a) < 7 or max(da*db) >= 0:
                raise ValueError('The two sides of a post do not agree')
        vertical = grey.transpose(0, 2, 1)
        if sill_pane is None:
            edge(vertical, head-sill)
        else:
            # A continuous sill can be exposed below only one outer
            # pane. Require the paired, vertically repeated bays below.
            if not (registered and visible and len(posts) == 2 and not rails and sill_pane in (0, 2)):
                raise ValueError('Invalid partial sill')
            x, z = [left, *posts, right][sill_pane:sill_pane+2]
            if z-x < max(.45, .20*(right-left)):
                raise ValueError('Insufficient sill length')
            start = round(100*(x-left))
            _, trend = edge(vertical[:, start:round(100*(z-left))+20], head-sill)
            if min(trend) < 24:
                raise ValueError('Weak sill above foreground')
        for y in rails:
            edge(vertical, head-y)
        if side:
            height, span = side
            if (len(posts) != 2 or rails or span not in (0, 2)
                    or not sill+.2 <= height <= head-.2):
                raise ValueError('Invalid picture window rail')
            bars = [left, *posts, right]
            start, end = [round(100*(x-left)) for x in bars[span:span+2]]
            edge(vertical[:, start:end+20], head-height)
        if not panes:
            edge(vertical, 0)
        else:
            # A deep eave can leave the head legible above only some
            # lights. Require the same preselected lights in both views.
            bars = [left, *posts, right]
            length = 0
            for i in set(panes):
                if not 0 <= i < len(bars)-1:
                    raise ValueError('Invalid light index')
                a, b = bars[i:i+2]
                length += b-a
                edge(vertical[:, round(100*(a-left)):round(100*(b-left))+20], 0)
            if length < max(.55, .3*(right-left)):
                raise ValueError('Insufficient visible head')
        result.append([round(100*v) for v in (left, right, sill, head)] +
                      [[round(100*v) for v in offsets] for offsets in (posts, rails)])
    return result


def upper_runs(row, source, photos, frames, record):
    """Use intersecting camera pairs when a nearby wall hides successive bays."""
    units = []
    runs = record['runs']
    # A single run supports an eave-shadowed head only where at
    # least two independent pane spans show the upper frame.
    partial = len(runs) == 1
    if (not runs or (partial and 'double' in record)
            or set().union(*(set(v) for v, _, _ in runs)) != set(frames)
            or not set.intersection(*(set(v) for v, _, _ in runs))):
        raise ValueError('Incomplete coverage of upper bays')
    width = math.dist(row[6:8], row[8:10])*.1
    last = -.1
    for views, depth, box in runs:
        if (len(box) != (8 if partial else 6)
                or partial and (box[6] or len(set(box[7])) < 2)
                or box[0]-last < .28 or box[1] > width-.17
                or len(depth) != 2 or max(map(abs, depth)) > 1.6):
            raise ValueError('Invalid upper bay')
        last = box[1]
        slot, = verify_windows([*row[:11], depth], source, photos, views, [box],
                               registered=True, visible=True)
        units.append(slot)
    if 'double' not in record:
        return units, None
    # A second opening repeats the neighbouring single light. Verify
    # its exposed jamb, head and sill in both views. The far jamb is
    # masked even in the clearer view, so neither pane is counted.
    x, bottom, top, frame = record['double']
    l, r, a, c, posts, rails = box
    u, end = x+r-l, x+2*(r-l)
    if (posts or rails or not .62 <= r-l <= 1.25 or x < r+.28 or end > width-.17
            or frame not in views or max(abs(a-bottom), abs(c-top)) > .05):
        raise ValueError('No adjacent control for a paired light')
    read = strip_reader(row, source, photos, views)
    read(depth, [x-.14, x+.14, bottom+.15, top-.16], -1, minimum=16)
    for y, sign in [(bottom, -1), (top, 1)]:
        read(depth, [x+.02, x+.13, y-.14, y+.14], sign, True, 10)

    def contrast(box, axis):
        points = plane([*row[:11], depth], box, 100)
        image = view(source['frames'][str(frame)], points, photos) @ [.299, .587, .114]
        strip = np.median(image, axis=axis)
        return strip[4:]-strip[:-4]

    # Check the illuminated side of the post and the continuation
    # of both horizontal members on either side of the post.
    if max(contrast([u-.14, u+.14, bottom+.16, top-.16], 0)[6:19]) < 16:
        raise ValueError('Unconfirmed centre post')
    for lo, hi in [(x+.15, u-.13), (u+.17, end-.31)]:
        for y, sign in [(bottom, -1), (top, 1)]:
            if max(sign*contrast([lo, hi, y-.14, y+.14], 1)[6:19]) < 14:
                raise ValueError('Incomplete second light')
    estimate = [round(100*v) for v in (x, end, bottom, top)]+[[round(100*u)], []]
    return units, estimate


def aligned_windows(row, source, photos, upper, frames, line, boxes):
    # A hedge hides part of the lower sill. A second pair of views sees
    # the end, and must also reproduce the original upper opening.
    if (not upper or set(line) != {'aligned', 'sill'} or len(boxes) != 1
            or len(upper[1]) != 1 or len(set(frames)) != 2
            or len(set(frames) & set(upper[0])) != 1):
        raise ValueError('Missing upper controls for aligned windows')
    inset, along = line['aligned']
    if abs(inset) > 1.6 or abs(along) > 1.6:
        raise ValueError('Invalid glazing registration')
    plane_row = [*row[:11], line['aligned']]
    high, = verify_windows(plane_row, source, photos, frames, upper[1], visible=True)
    low, = verify_windows(plane_row, source, photos, frames, boxes, registered=True,
                          visible=True, sill_pane=line['sill'])
    if (len(high[4]) != 2 or high[5] or high[2] < low[3]+30
            or max(abs(a-b) for a, b in zip(high[:2]+high[4], low[:2]+low[4])) > 6
            or abs((high[3]-high[2])-(low[3]-low[2])) > 12):
        raise ValueError('Unconfirmed common mullions')
    return [low]


def ground_windows(row, source, photos, frames, line, boxes, edge_views=None):
    # An archive segment can join two slightly offset weatherboard
    # planes. Register each sash against its own camera set, keeping
    # all existing edge checks and checking spacing on the final wall.
    if isinstance(line, dict):
        runs = line['runs']
        if (edge_views is not None or not 2 <= len(runs) == len(boxes)
                or sorted(set().union(*(v for v, d, m in runs))) != sorted(frames)
                or not set.intersection(*(set(v) for v, d, m in runs))
                or not all(len(set(v)) == len(v) >= 3 and isinstance(d, (int, float))
                           and abs(d) <= .9 for v, d, m in runs)
                or np.ptp([d for v, d, m in runs]) > .35):
            raise ValueError('Incomplete views of adjoining panels')
        result = []
        for (views, inset, mask), box in zip(runs, boxes):
            slot, = ground_windows(row, source, photos, views, inset, [box], mask)
            if result and slot[0]-result[-1][1] < 28:
                raise ValueError('Overlapping ground windows on adjoining panels')
            result.append(slot)
        return result
    # The wall inferred under a roof overhang can have a different
    # origin and bearing to the archived outline. Project in metres,
    # retaining the opening width even when the archive includes a wing.
    if line is None:
        if edge_views is not None:
            raise ValueError('Occluded frames require a measured ground plane')
        return verify_windows(row, source, photos, frames, boxes)
    archive = np.array(row[6:10], float).reshape(2, 2) * .1
    axis = archive[1] - archive[0]
    length = np.linalg.norm(axis)
    axis /= length
    if isinstance(line, (float, int)):
        observed = archive + np.array([axis[1], -axis[0]]) * line
    else:
        observed = np.array(line, float).reshape(2, 2) * .1
    span = observed[1] - observed[0]
    span_length = np.linalg.norm(span)
    if (span_length < 1 or np.dot(span, axis) < .99*span_length
            or np.max(np.linalg.norm(observed-archive, axis=1)) > 1.6):
        raise ValueError('Observation on a different wall')
    controls = [*row[:6], *(10*observed.ravel()), row[10], 0]
    cameras = source['frames'].copy()
    for f in frames:
        key = str(f)
        if key in source.get('windowCameras', {}):
            cameras[key] = [cameras[key][0], *source['windowCameras'][key]]
    slots = verify_windows(controls, {'frames': cameras}, photos, frames, boxes, True,
                           edge_views=edge_views)
    start = np.dot(observed.mean(axis=0)-archive[0], axis) - span_length*.5
    raw = round(start*100)
    # Up to ten centimetres of uncertainty at the end of the fitted
    # wall. Move the complete row together, never trim a pane or bar.
    shift = max(18-slots[0][0], min(raw, round(length*100)-slots[-1][1]-18))
    if abs(raw-shift) > 10 or shift+slots[-1][1] > round(length*100)-18:
        raise ValueError('The ground openings no longer fit')
    result = []
    for (l, r, a, c, posts, rails), box in zip(slots, boxes):
        unit = [l+shift, r+shift, a, c, [x+shift for x in posts], rails,
                round(box[6]*100) if len(box) > 6 else 0]
        if len(box) > 8:
            unit.append(round(box[8][0]*100))
        result.append(unit)
    return result


def estimated_repeat(row, source, photos, frames, repeat, slots):
    """Check a visible part of an otherwise obscured matching window."""
    level, index, dx, dy, inset, light, views = repeat
    if (not set(views).issubset(frames) or level not in ('upper', 'ground')
            or not 0 <= index < len(slots.get(level) or []) or abs(inset) > 1.6):
        raise ValueError('Invalid repeat registration')
    dx, dy = round(dx*100), round(dy*100)
    l, r, a, c, bars, rails, *extra = slots[level][index]
    l, r, a, c = l+dx, r+dx, a+dy, c+dy
    bars, rails = [x+dx for x in bars], [t+dy for t in rails]
    out = [l, r, a, c, bars, rails]
    if light == 'top' and not bars and rails:
        visible = [l, r, rails[-1], c]
        cross = []
    elif light in ('left', 'right') and len(extra) == 2 and len(bars) == 2:
        half, side = extra
        cross = [side+dy]
        out.extend([half, side+dy])
        x, z = (l, bars[0]-half) if light == 'left' else (bars[1]+half, r)
        visible = [x, z, a, c]
    else:
        raise ValueError('Missing controls for a repeat')
    if any(not (r+28 <= x or l >= z+28) for x, z, *_ in slots.get('ground', [])):
        raise ValueError('Repeat overlaps a measured window')
    check = [v*.01 for v in visible] + [[], [t*.01 for t in cross]]
    verify_windows([*row[:11], inset], source, photos, views, [check], visible=True)
    # Leave these estimates out of the measured opening inventory.
    return out


def window_trim(row, source, photos, frames, samples):
    """Estimate the common finish on thin, separately observed frame members."""
    if len(set(frames)) < 2 or len(samples) < 2:
        raise ValueError('Insufficient joinery observations')
    values = []
    for offset, *box in samples:
        points = plane([*row[:11], offset], box, 100)
        colours = np.stack([np.median(view(source['frames'][str(f)], points, photos),
                                      axis=(0, 1)) for f in frames])
        if np.ptp(colours, axis=0).max() > 12:
            raise ValueError('Inconsistent joinery across views')
        values.append(reflectance(row, source, photos, frames, colours))
    if np.ptp(values, axis=0).max() > 36:
        raise ValueError('Inconsistent joinery across members')
    colour = np.median(values, axis=0).clip(16, 242)
    return int(np.rint(colour) @ [65536, 256, 1])


def pale_sash(row, source, photos, samples, windows, lower, interval):
    """Check two light frame members against a third, all on one measured opening."""
    frames, boxes = (row[12], interval[1]) if interval else windows
    if len(boxes) != 1 or len(set(frames)) < 2 or len(boxes[0]) > 6:
        raise ValueError('Incomplete sash observations')
    openings = [(row, frames, boxes[0])] * 3
    if windows and lower:
        # Both floors use one finish. Check the lower member in the
        # same pair of views used for that opening.
        low, views = row, lower[0]
        if isinstance(lower[1], dict) and 'aligned' in lower[1]:
            low = [*row[:11], lower[1]['aligned']]
        elif views != frames or lower[1] is not None:
            raise ValueError('Incompatible frame observations across floors')
        unit, = lower[2]
        openings.append((low, views, unit))
    if len(samples) != len(openings):
        raise ValueError('Missing independent frame check')
    members = set()
    values = []
    for (panel, frames, box), (direction, lo, hi) in zip(openings, samples):
        l, r, a, h, posts, *rest = box
        rails = rest[0] if rest else []
        # The sign selects a glass-side control, 11 cm away. Omit the
        # corners and match every sample to a different physical member.
        vertical = abs(direction) == 1
        bars = [l, *posts, r] if vertical else [a, *rails, h]
        mid = (lo + hi) * .5
        axis = min(bars, key=lambda t: abs(t-mid))
        shift = math.copysign(.11, direction)
        if (abs(direction) not in (1, 2) or not .029 <= hi-lo <= .051
                or abs(axis-mid) > .071 or (a, vertical, axis) in members
                or not bars[0] < lo+shift < hi+shift < bars[-1]):
            raise ValueError('Invalid sash member')
        members.add((a, vertical, axis))

        def read(delta):
            x, z = round(lo+delta, 4), round(hi+delta, 4)
            strip = [x, z, a+.13, h-.13] if vertical else [l+.13, r-.13, x, z]
            points = plane(panel, [round(t, 4) for t in strip], 100)
            return np.stack([np.median(view(source['frames'][str(f)], points, photos),
                                       axis=(0, 1)) for f in frames])

        colours = read(0)
        contrast = (colours - read(shift)) @ [.299, .587, .114]
        if np.min(contrast) < 14 or np.ptp(colours, axis=0).max() > 12:
            raise ValueError('Unconfirmed pale frame or glass contrast')
        values.append(reflectance(row, source, photos, frames, colours))

    first, second, *checks = values
    tone = .5 * (first + second)
    if (np.min(tone) < 150 or np.max(abs(first-second)) > 36
            or np.max(abs(tone-checks)) > 32):
        raise ValueError('Inconsistent pale joinery')
    return int(np.rint(tone.clip(16, 242)) @ [65536, 256, 1])


def strip_reader(row, source, photos, frames):
    if len(set(frames)) < 2:
        raise ValueError('Incomplete edge observations')

    def strip(inset, box, orientation, horizontal=False, minimum=9):
        points = plane([*row[:11], inset], box, 100)
        views = np.stack([view(source['frames'][str(f)], points, photos) for f in frames])
        grey = views @ [.299, .587, .114]
        if horizontal:
            grey = grey.transpose(0, 2, 1)
        # Read the strongest nearby transition of the same polarity in
        # every frame. This ignores a foreground fence below the strip.
        score = orientation * np.median(grey[:, :, 4:] - grey[:, :, :-4], axis=1)
        offsets = np.arange(score.shape[1]) - 12
        k = (score * np.exp(-.5 * (offsets / 6)**2)).argmax(axis=1)
        if (max(abs(offsets[k])) > 7 or np.ptp(k) > 8
                or score[np.arange(len(k)), k].min() < minimum):
            raise ValueError(f'Unconfirmed feature on {row[0]}, edge {row[5]}')
    return strip


def recessed_light(row, source, photos, frames, record):
    """Check the visible part of an inner transom behind a paired door recess."""
    (left, inset), (right, other) = record['jambs']
    frame, stop, low, high = record['fanlight']
    if (frame not in set(frames + row[12]) or inset != other or 'head' not in record or
            any(k in record for k in ('garage', 'reveal', 'canopy', 'platform')) or
            not (.92 <= right-left <= 1.18 and left+.14 <= stop <= right-.10 and
                 .12 <= high-low <= .25)):
        raise ValueError('Incomplete fanlight registration')
    pose = source['frames'][str(frame)]
    box = [stop-.14, right+.13, low-.18, high+.18]
    patch = plane([*row[:11], inset], box, 100)
    grey = view(pose, patch, photos) @ [.299, .587, .114]
    h, r = round((high-low)*100), 14+round((right-stop)*100)
    # A vertical dark stop and two opposite transitions. Follow the
    # visible gap only. The outer jamb hides most of the lower leaf.
    span = grey[23:18+h-3]
    edge = np.median(span[:, :-4]-span[:, 4:], axis=0)
    light = np.median(grey[:, 18:r-2], axis=1)
    delta = light[4:]-light[:-4]
    if min(max(edge[9:16]), -min(delta[13:20]), max(delta[13+h:20+h])) < 15:
        raise ValueError('Unconfirmed fanlight edge')

    # Trace the projected left edge back to a nominal 100 mm frame.
    # This single-view estimate is separate from the measured apertures.
    origin = np.array(row[6:8])*.1
    along = np.array(row[8:10])*.1-origin
    along /= np.linalg.norm(along)
    camera = np.array(pose[1:3])-origin
    run = camera @ along-stop
    distance = camera @ [-along[1], along[0]]+inset
    if min(run, distance) < 5:
        raise ValueError('Insufficient angle for the recess')
    depth = distance*(stop-left-.10)/run
    bottom, top = [y+(y+row[10]*.1-pose[3])*depth/distance for y in (low, high)]
    if not (.30 <= depth <= .76 and 1.90 <= bottom-record['sill'] <= 2.16 and
            .12 <= record['head']-top <= .55):
        raise ValueError('Inconsistent recess depth')
    return [round(100*q) for q in (right-left, depth, bottom, top)]


def sheltered_entry(row, source, photos, frames, record, upper):
    """A pitched canopy over an entrance obscured below the lintel."""
    l, r, front, back, bottom, lip, top = record['hood']
    x = (l+r)*.5
    y = record['sill']
    width = math.hypot(row[8]-row[6], row[9]-row[7])*.1
    if (set(record) != {'hood', 'sill'} or not (0 < l < r < width and 1.3 < r-l < 2.8)
            or not (.38 < back-front < 1.45 and .09 < lip-bottom < .28 and .12 < top-lip < .55)
            or not (2.15 < bottom-y < 2.68 and 0 <= y < .65)
            or not any(abs((s[0]+s[1])*.005-x) < .33 and s[1]-s[0] < 120 and s[2]*.01 > top+.16
                       for s in upper or [])):
        raise ValueError('Incomplete pitched entrance canopy')
    # Follow the light and dark edges of the projecting lip and the
    # high, wall-side flashing at their own depths, in both views.
    strip = strip_reader(row, source, photos, frames)
    for level, sign in ((bottom, 1), (lip, -1)):
        strip(front, [x-.54, x+.02, level-.14, level+.14], sign, True, 15)
    strip(back, [x-.37, x+.20, top-.14, top+.14], -1, True, 30)
    strip(back, [r-.14, r+.14, top-.18, top-.08], 1, False, 20)
    # This locates the shelter, not a measured leaf or a transom.
    return {'u': round(100*x), 'sill': round(100*y), 'pitched': round(100*lip),
            'canopy': [round(100*v) for v in (l, r, back-front, bottom, top)]}


def screened_entry(row, source, photos, frames, record, upper):
    """An opening can be behind a hedge even when its hood is visible."""
    frame, inset, left, right, low, high = record['screened']
    x = (left+right)*.5
    y = record['sill']
    l, r, d, a, c = record['canopy']
    if (frame not in frames or set(record) != {'screened', 'sill', 'canopy'} or
            not (l < x-.54 and x+.54 < r and .31 < d < 1.33 and high+.19 < a < c) or
            not (.46 <= right-left <= .78 and .12 <= high-low <= .24 and 1.90 <= low-y <= 2.15) or
            not any(abs((slot[0]+slot[1])*.005-x) < .12 for slot in upper or [])):
        raise ValueError('Incomplete screened entry')
    # The paired canopy edges and the fully registered upper window
    # select a bay, then a single view shows all four edges of the light.
    strip = strip_reader(row, source, photos, frames)
    for level in (a, c):
        strip(inset-d, [x-.44, x+.44, level-.14, level+.14], -1, True, 15)
    box = [left-.12, right+.12, low-.12, high+.12]
    patch = plane([*row[:11], inset], box, 100)
    grey = view(source['frames'][str(frame)], patch, photos) @ [.299, .587, .114]
    for line, width in ((grey, right-left), (grey.T, high-low)):
        # Both opposite strips must darken towards the centre.
        core = line[15:-15]
        score = np.median(core[:, 4:]-core[:, :-4], axis=0)
        far = round(width*100)+10
        if -min(score[7:14]) < 20 or max(score[far-3:far+4]) < 20:
            raise ValueError('Unconfirmed top light')
    # The outer jambs, sill, recess and the hidden leaf are estimates.
    return {'u': round(100*x), 'sill': round(100*y), 'head': round(100*high)+9,
            'screened': True, 'fanlight': [105, 12, round(100*low), round(100*high),
                                           round(100*(right-left))],
            'canopy': [round(100*v) for v in (l, r, d, a, c)]}


def shaded_windows(row, source, photos, frames, record, slots):
    """Reconstruct only the visible parts of two hedge-obscured lights."""
    pair = record['shaded']
    top = slots.get('upper')
    side = slots.get('companion')
    if (not side or not top or len(top) != 1 or slots.get('ground') or
            'fanlight' not in record or 'repeat' in record):
        raise ValueError('Missing upper controls for hidden sills')
    left, right, depth, low, high = pair['box']
    edge, jamb, start, end, post, head = pair['wide']
    x, rail, h, clear = pair['narrow']
    (first, back), (last, other) = record['jambs']
    span = (top[0][1]-top[0][0])*.01
    l = jamb if edge == 'left' else jamb-span
    r = l+span
    v = x+(side[1]-side[0])*.01
    if (back != other or not 0 < left < l < post-.25 < post+.25 < r < right < first-.20 or
            not .23 < depth < .85 or not .15 < high-low < .45 or low < head+.093 or
            high+.24 > top[0][2]*.01 or clear not in frames or edge not in ('left', 'right') or
            not last+.43 < x or abs(side[0]*.01-x) > .13 or end-start < .20 or
            abs(h-head) > .15 or not .22 < h-rail < .46):
        raise ValueError('Inconsistent lower window estimates')
    # At the near corner the fascia becomes darker, at the far
    # corner lighter. Test the horizontal edges on the nearer plane.
    strip = strip_reader(row, source, photos, frames)
    front = back-depth
    for inset, sign in ((front, -1), (back, 1)):
        strip(inset, [right-.14, right+.14, low+.08, high-.04], sign, minimum=12)
    for level in (low, high):
        strip(front, [right-.40, right-.12, level-.14, level+.14], -1, True, 12)
    sample = plane([*row[:11], front], [right-.83, right-.17, low+.08, high-.08], 100)
    colours = np.stack([np.median(view(source['frames'][str(f)], sample, photos),
                                  axis=(0, 1)) for f in frames])
    if np.ptp(colours, axis=0).max() > 12:
        raise ValueError('Inconsistent fascia colour')
    rgb = reflectance(row, source, photos, frames, colours)
    tint = int(np.rint(rgb.clip(16, 242)) @ [65536, 256, 1])

    # Use the clearer jamb, then check both sides of the upright and
    # the head of the pane next to the door. The other jamb is inferred.
    strip(back, [jamb-.14, jamb+.14, start, end], -1 if edge == 'left' else 1)
    for sign in (-1, 1):
        u = post+sign*.04
        strip(back, [u-.14, u+.14, head-.46, head-.10], sign)
    strip(back, [post+.13, r-.11, head-.14, head+.14], 1, True)
    # A vehicle can hide the horizontal bar below the upper light.
    # Check its exposed jamb and head twice and the bar in a clear view.
    strip(back, [x-.09, x+.19, rail+.08, h-.06], 1)
    strip(back, [x+.11, v-.05, h-.14, h+.14], 1, True)
    patch = plane([*row[:11], back], [x+.11, v-.05, rail-.15, rail+.15], 100)
    tone = np.median(view(source['frames'][str(clear)], patch, photos) @ [.299, .587, .114], axis=1)
    contrast = tone[4:]-tone[:-4]
    if max(contrast[6:13]) < 15 or min(contrast[14:22]) > -15:
        raise ValueError('Unresolved rail on the side light')
    # Widths and the approximate sill transfer from the upper pair.
    sill = round(100*head)-(top[0][3]-top[0][2])
    return {'box': [round(100*t) for t in (left, right, depth, low, high)]+[tint],
            'slots': [[round(100*l), round(100*r), sill, round(100*head), [round(100*post)], []],
                      [round(100*x), round(100*v), sill, round(100*h), [], [round(100*rail)]]]}


def clipped_shutter(row, source, photos, frames, record):
    """An adjoining building cuts across the shutter at a different place in each view."""
    left, right, inset, low, high, head = record['garage']
    ends = record['visibleEnds']
    width = math.dist(row[6:8], row[8:10])*.1
    # The far jamb is unseen. Accept only a dark double-width run
    # where its longest verified extent leaves little room before
    # the end pier. Do not snap to the nearer building's vertical edge.
    if (len(ends) != len(frames) or np.ptp(ends) < .72 or min(ends)-left < 2.4
            or abs(max(ends)-right) > .06 or not .22 <= width-right <= .55
            or not 4 <= right-left <= 5.4 or not .21 <= high-low <= .55
            or not high < head < high+.15):
        raise ValueError('Uncertain shutter extent')
    a, b = record['jambs']
    lo, hi = record['strip']
    if (a[1] != b[1] or b[0] >= left-.55 or not .74 <= b[0]-a[0] <= .96
            or not lo < hi < record['head'] or hi-lo < .20):
        raise ValueError('Incomplete adjacent leaf')
    strip = strip_reader(row, source, photos, frames)
    for (x, d), sign in [(a, -1), (b, 1)]:
        strip(d, [x-.14, x+.14, lo, hi], sign, minimum=23)
    strip(inset, [left-.14, left+.14, low, high], -1, minimum=20)
    strip(inset, [left+.20, min(ends)-.23, head-.14, head+.14], -1, True, 32)
    for f, u in zip(frames, ends):
        points = plane([*row[:11], inset], [left+.18, u+.1, low, high], 100)
        grey = view(source['frames'][str(f)], points, photos) @ [.299, .587, .114]
        across = np.median(grey, axis=0)
        if max(across[:-16]) > 32 or min(across[-5:])-max(across[:-16]) < 18:
            raise ValueError('Discontinuous shutter before obstruction')


def verify_entry(row, source, photos, frames, record):
    """The two edges of a dark entrance can lie on different returns."""
    strip = strip_reader(row, source, photos, frames)

    def jambs(left, right, lo, hi):
        if hi-lo < .15:
            raise ValueError('Incomplete jamb')
        for (x, d), sign in [(left, -1), (right, 1)]:
            strip(d, [x-.14, x+.14, lo, hi], sign)

    a, b = record['jambs']
    jambs(a, b, *record['strip'])
    minimum = .92 if 'fanlight' in record else 1.02
    if 'visibleEnds' in record:
        # The leaf itself can be traced even when the side light
        # beside it is masked by the projecting wall.
        clipped_shutter(row, source, photos, frames, record)
    elif not minimum <= b[0]-a[0] <= 1.82:
        raise ValueError('Implausible door span')
    x = (a[0]+b[0]) * .5
    sill = record['sill']
    result = {'u': round(100*x), 'sill': round(100*sill)}
    if 'reveal' in record:
        # The inner stop is visible over the gate even where the leaf
        # is in shadow. Check its darkening edge at the proposed depth.
        u, back, wall, lo, hi, views = record['reveal']
        if not (x+.28 <= u <= b[0] and abs(a[1]-wall) <= .18 and
                .16 <= back-wall <= .76 and hi-lo >= .2 and len(set(views)) >= 3):
            raise ValueError('Invalid entrance reveal')
        read = strip_reader(row, source, photos, views)
        read(back, [u-.14, u+.14, lo, hi], -1, minimum=15)
        # Require enough parallax to distinguish this from trim mounted
        # on the front wall. Project the same rays at that wall plane.
        start, end, z = np.array(row[6:8])*.1, np.array(row[8:10])*.1, []
        along = (end-start) / np.linalg.norm(end-start)
        inward = np.array([along[1], -along[0]])
        for i in views:
            camera = np.array(source['frames'][str(i)][1:3]) - start
            ray = (u-camera @ along) / (back-camera @ inward)
            z.append(u-ray*(back-wall))
        if np.ptp(z) < .2:
            raise ValueError('Insufficient parallax for entrance reveal')
        result['reveal'] = round(100*(back-wall))
    if 'head' in record:
        head = record['head']
        if head-sill < 1.88:
            raise ValueError('Insufficient entry height')
        strip(b[1], [x-.42, x+.42, head-.14, head+.14], -1, True)
        result['head'] = round(100*head)
    if 'fanlight' in record:
        result['fanlight'] = recessed_light(row, source, photos, frames, record)
    if 'platform' in record:
        l, r, depth = record['platform']
        if not (0 < l < x-.75 and r > x+.75 and .63 <= depth <= 4):
            raise ValueError('Invalid entrance platform')
        result['platform'] = [round(100*n) for n in (l, r, depth)]
    if 'canopy' in record:
        l, r, depth, y, top = record['canopy']
        if not (l < x-.56 and r > x+.56 and .35 < depth < 2 and sill+2.1 < y < top):
            raise ValueError('Invalid entrance canopy')
        strip(b[1], [x-.30, x+.43, y-.14, y+.14], -1, True)
        result['canopy'] = [round(100*n) for n in (l, r, depth, y, top)]
    if 'sheet' in record:
        band, face, back, seam, level = record['sheet']
        panels = row[-1]
        if not (0 < band < len(panels)-1 and 'canopy' in record and 0 < back-face < .9):
            raise ValueError('Invalid projecting sheet')
        left, right = panels[band-1][0], panels[band][0]
        start = record['canopy'][4]
        if not left+.15 < seam < right-.15 or level <= start+.15:
            raise ValueError('Sheet seam outside the panel')
        strip(face, [left+.26, right-.21, level-.14, level+.14], -1, True)
        # The vertical butt joint is much finer than the horizontal
        # flashing. Require the same narrow line in three views.
        if len(set(frames)) < 3:
            raise ValueError('Unconfirmed vertical seam')
        strip(face, [seam-.14, seam+.14, level+.17, level+1.37], 1, minimum=4)
        result['sheet'] = [band, round(100*(back-face)), round(100*seam), round(100*level)]
    if 'spots' in record:
        u, y, inset = record['spots']
        strip(inset, [u-.14, u+.14, y-.11, y+.17], -1, True)
        strip(inset, [u-.05, u+.23, y-.07, y+.07], -1)
        result['spots'] = [round(100*u), round(100*y)]
    if 'garage' in record:
        left, right, inset, low, high, head = record['garage']
        if right-left < 2.3 or left-.85 < x < right+.85:
            raise ValueError('Invalid garage or overlapping doorway')
        if 'visibleEnds' not in record:
            jambs((left, inset), (right, inset), low, high)
            strip(inset, [left+.23, right-.30, head-.14, head+.14], 1, True)
        # The comparison strip stays on the wall, even when the shutter
        # lies back from it. Check exposure against that original plane.
        samples = plane([*row[:11], inset], record['finish'], 100)
        colours = np.stack([np.median(view(source['frames'][str(f)], samples, photos),
                                      axis=(0, 1)) for f in frames])
        if np.ptp(colours, axis=0).max() > 12:
            raise ValueError('Inconsistent garage colour')
        rgb = reflectance(row, source, photos, frames, colours)
        tint = int(np.rint(rgb.clip(16, 242)) @ [65536, 256, 1])
        result['garage'] = [round(100*n) for n in (left, right, head)] + [tint]
    return result


def verify_display(row, source, photos, frames, record):
    """Check the observed glass, awning and entrance against the same wall."""
    width = math.hypot(row[8]-row[6], row[9]-row[7])*.1
    read = strip_reader(row, source, photos, frames)
    plane_depth = row[11]
    last = 0
    for l, r, sill, head, left, right, step, rail, inset in record['run']:
        if not (last <= l <= left < right <= r <= width and .7 <= right-left <= 1.5
                and 0 < sill-step < .9 and 1.82 < rail-step < 2.5 and
                .16 < head-rail < .75 and .02 <= inset <= .95):
            raise ValueError('Invalid display opening')
        last = r
        # Compare above the step and below the transom. Also verify a
        # sill, an upper light and the recess within a larger unit.
        for u, direction in [(l, -1), (r, 1)]:
            read(plane_depth, [u-.14, u+.14, sill+.42, rail-.34], direction, minimum=7)
        if left > l+.5:
            for u in (left, right):
                read(plane_depth, [u-.14, u+.14, sill+.42, rail-.34], -1)
        a, b = (l+.2, left-.2) if left > l+.8 else (right+.4, r-.2)
        read(plane_depth, [a, b, sill-.14, sill+.14], 1, True, minimum=12)
        read(plane_depth, [l+.17, right-.15, head-.14, head+.14], -1, True)
    end = 0
    for l, r, projection, cap, low, *ties in record['covers']:
        if not (end <= l < r <= width and 0 < projection <= 3.6
                and 2.45 <= low < cap and .12 <= cap-low <= .61):
            raise ValueError('Invalid awning profile')
        end = r
        if ties:
            high, supports = ties
            if high < cap+.24 or any(x <= l or x >= r for x in supports):
                raise ValueError('Invalid awning ties')
        for y, sense in [(low, -1), (cap, -1)]:
            read(plane_depth-projection, [l+.4, r-.4, y-.14, y+.14], sense, True)
    end = 0
    for u, top in record['profile']:
        if not (end < u <= width+.02 and 2.5 <= top <= 6.5):
            raise ValueError('Invalid parapet profile')
        end = u
    if abs(end-width) > .02:
        raise ValueError('Incomplete display profile')
    l, r, step = record['run'][record['primary']][4:7]
    return {'u': round(50*(l+r)), 'sill': round(step*100), 'display': record}


def verify_return(row, source, photos, frames, record):
    """A partly visible wall can retain its ordinary unseen openings."""
    left, right = record['extent']
    depth = record['inset']
    length = math.hypot(row[8]-row[6], row[9]-row[7]) * .1
    if not (0 <= left < right <= length and abs(depth) <= 1.6):
        raise ValueError('Invalid visible portion of side wall')
    reference = [*row[:11], depth]
    units = []
    used = set()
    last = left-.28
    for box, views, *other in record['upper']:
        l, r, a, c, posts, rails = box
        if l-last < .28 or r > right:
            raise ValueError('Overlapping or off-wall side opening')
        last = r
        used.update(views)
        if 'picture' in record:
            # Only the outside panes have transoms. Check each one
            # independently along with both jambs, posts, sill and head.
            if other or len(record['upper']) != 1 or 'repeat' in record or 'below' in record:
                raise ValueError('Conflicting picture window observations')
            y = record['picture']['sideRail']
            for pane in (0, 2):
                unit, = verify_windows(reference, source, photos, views,
                                       [[*box, 0, [], [y, pane]]], registered=True, visible=True)
            units.append([*unit, 0, round(y*100)])
            continue
        if not other:
            units.extend(verify_windows(reference, source, photos, views, [box]))
            continue
        # A tree obscuring a different jamb in each view. One complete
        # view must overlap both pairs. Independently verify each jamb
        # with the adjacent half of the head and sill.
        if (posts or rails or len(other) != 1 or not set(views).intersection(other[0])):
            raise ValueError('Missing shared view of an undivided light')
        used.update(other[0])
        mid = (l+r)*.5
        for j, (x, z, group) in enumerate([(l, mid, views), (mid, r, other[0])]):
            verify_windows(reference, source, photos, group, [[x, z, a, c, [], []]], jamb=j)
        units.append([round(100*v) for v in box[:4]]+[[], []])
    part = {'extent': [round(100*v) for v in (left, right)]}
    if 'picture' in record:
        # Cars, reflections and a foreground pole obscure the lower
        # jambs and sill. Only carry the width and mullions down if the
        # same two posts, the head and a low crossbar can be located.
        sill, rail, head, side = record['picture']['below']
        (box, views), = record['upper']
        l, r, a, c, posts, _ = box
        if (not set(side).intersection(views) or len(set(side+views)) < 3
                or not 0 < sill <= rail-.20 or not rail+.76 < head < a-.36):
            raise ValueError('Incomplete lower picture window')
        used.update(side)
        read = strip_reader(row, source, photos, views)
        for u in posts:
            read(depth, [u-.14, u+.14, rail+.33, head-.27], -1, minimum=16)
        for group in [views, side]:
            strip_reader(row, source, photos, group)(
                depth, [l+.15, r-.17, head-.14, head+.14], -1, True)
        strip_reader(row, source, photos, side)(
            depth, [l+.15, r-.17, rail-.14, rail+.14], -1, True)
        part['repeat'] = [*units[0][:2], round(100*sill), round(100*head),
                          units[0][4], [round(100*rail)]]
    if 'below' in record:
        # A gate conceals the lower sill. Transfer the upper sash size
        # only when both jambs, both post edges and the exposed head
        # repeat in the same views. Keep the estimate out of the atlas.
        head, half = record['below']
        if 'repeat' in record or len(units) != 1 or used != set(frames):
            raise ValueError('Missing upper control for a lower repeat')
        l, r, a, c, posts, rails = record['upper'][0][0]
        if (rails or len(posts) != 1 or not .04 <= half <= .08
                or not 1.82 < head < a-.36 or head-(c-a) < .45):
            raise ValueError('Invalid lower repeat')
        read = strip_reader(row, source, photos, frames)
        for u, sign in [(l, -1), (r, 1)]:
            read(depth, [u-.14, u+.14, head-.53, head-.13], sign, minimum=14)
        for lo, hi in [(a+.16, c-.16), (head-.53, head-.13)]:
            for sign in (-1, 1):
                u = posts[0]+half*sign
                read(depth, [u-.14, u+.14, lo, hi], sign, minimum=14)
        read(depth, [l+.25, r-.25, head-.14, head+.14], -1, True, 22)
        units[0].append(round(100*half))
        low = units[0].copy()
        low[2:4] = [round(100*(head-(c-a))), round(100*head)]
        part['repeat'] = low
    if 'repeat' in record:
        # A fence masks the sill. Retain the upper width and height as
        # estimates only after checking the exposed head and right jamb.
        index, dx, dy, group = record['repeat']
        used.update(group)
        l, r, a, c, posts, rails = record['upper'][index][0]
        l, r, a, c = l+dx, r+dx, a+dy, c+dy
        if posts or rails or not (left <= l < r <= right and a > 0 and
                                   all(c+.25 < unit[2]*.01 for unit in units)):
            raise ValueError('Invalid repeat on side wall')
        strip = strip_reader(row, source, photos, group)
        strip(depth, [r-.57, r-.13, c-.14, c+.14], 1, True)
        strip(depth, [r-.14, r+.14, c-.26, c-.12], -1)
        part['repeat'] = [round(100*v) for v in (l, r, a, c)]+[[], []]
    if 'cap' in record:
        u, y, group = record['cap']
        if not left < u < right or y < .6:
            raise ValueError('Invalid fitting position')
        used.update(group)
        strip = strip_reader(row, source, photos, group)
        for x, sign in [(u-.06, 1), (u+.06, -1)]:
            strip(depth, [x-.14, x+.14, y-.045, y+.045], sign)
        strip(depth, [u-.038, u+.038, y-.07, y+.21], 1, True)
        part['cap'] = [round(100*v) for v in (u, y)]
    if used != set(frames) or not units:
        raise ValueError('Invalid side views')
    return {'upper': units, 'visible': part}


def audit(data, photos, entries):
    """Compare separately sampled views against both unlit palettes."""
    def rgb(t):
        return np.array([t >> 16, (t >> 8) & 255, t & 255])

    errors = []
    for source in data['sequences'].values():
        walls = {(q[0], q[5]): q for q in source['walls']}
        for fid, edge, kind, frame, prior in source.get('checks', []):
            row = walls[fid, edge]
            if frame in row[12]:
                raise ValueError('The comparison view was used for fitting colour')
            marks = next(m for line, m, _ in entries[tuple(row[:5])] if line == row[6:10])
            for part, mark in zip(row[-1], marks):
                if part[1] == kind:
                    box, tint = part[2:6], mark[2]
                    break
                if len(part) == 7 and part[6][4] == kind:
                    box, tint = part[6][5:], mark[4][3]
                    break
            else:
                raise ValueError('No corresponding sample')
            obs = view(source['frames'][str(frame)], plane(row, box, 100), photos)
            target = reflectance(row, source, photos, [frame], np.median(obs, axis=(0, 1))[None])
            target = target.clip(16, 242)
            errors.append([np.mean(abs(target - rgb(t))) for t in (prior, tint)])
    if errors:
        errors = np.array(errors)
        print('Sample comparisons', len(errors), 'improved', sum(errors[:, 1] < errors[:, 0]))
        print('Absolute RGB difference, original and measured')
        print('Mean', errors.mean(axis=0).round(2), 'median', np.median(errors, axis=0).round(2))


def paired_lights(source, traced, photos):
    # Some neighbouring units repeat the same light against a projecting
    # party wall. Require paired views of the left jamb, head and sill.
    # Allow one hidden right jamb only among repeated, checked units.
    out = {}
    walls = {(w[0], w[5]): w for w in source['walls']}
    for group in source.get('pairedLights', []):
        if len({item[0] for item in group}) < 2:
            raise ValueError('A second wall is required')
        size, starts, axes, jambs = [], [], [], []
        hidden = None
        for fid, edge, clear, box in group:
            key = fid, edge
            w = walls[key]
            frames, units = traced[key]
            l, r, sill, head, posts, rails, shift = box
            if (key in out or (clear is not None and clear not in frames) or posts or rails or
                    l-units[-1][1] < .28 or not .48 <= r-l <= 1):
                raise ValueError('Invalid companion light')
            size.append([r-l, head-sill])
            starts.append(w[6:8])
            axis = np.array(w[8:10]) - w[6:8]
            axes.append(axis / np.linalg.norm(axis))
            out[key], = verify_windows(w, source, photos, frames, [box], jamb=0)
            face = [*w[:11], w[11]+shift]
            if clear is None:
                # A sign can hide the right half even in the clearer
                # frame. Recheck all three edges on the exposed side
                # alone and compare the missing width with the group.
                if hidden is not None:
                    raise ValueError('More than one hidden width')
                read = strip_reader(w, source, photos, frames)
                d = face[11]
                read(d, [l-.14, l+.14, sill+.13, head-.13], -1, minimum=15)
                for level, sign in ((sill, 1), (head, -1)):
                    read(d, [l+.01, l+.21, level-.14, level+.14], sign, True, 15)
                hidden = r-l
                continue
            points = plane(face, [r-.14, r+.14, sill+.1, head-.1], 100)
            grey = view(source['frames'][str(clear)], points, photos) @ [.299, .587, .114]
            # The narrow jamb darkens the visible margin of the glass.
            contrast = np.median(grey[:, 8:17]-grey[:, 12:21], axis=0)
            k = int(contrast.argmax())
            if contrast[k] < 12:
                raise ValueError('Missing right jamb')
            jambs.append(k)
        if hidden is not None and (len(jambs) < 2 or np.ptp(size, axis=0)[0] > .02):
            raise ValueError('Insufficient matching widths')
        if (np.ptp(size, axis=0).max() > .06 or np.ptp(jambs) > 5 or
                np.min(np.array(axes) @ axes[0]) < .985 or
                np.linalg.norm(np.ptp(starts, axis=0)) > 600):
            raise ValueError('Inconsistent repeat or unrelated building')
    return out


def local_cameras(sequence, fid, stamp):
    """Local resection of the same frames, valid only on their original footprint."""
    record = sequence.get('localCameras', {}).get(str(fid))
    if not record:
        return sequence
    expected, views = record
    if expected != stamp or len(views) < 2:
        raise ValueError('Changed camera control')
    frames = dict(sequence['frames'])
    for key, pose in views.items():
        original = frames[key]
        if (len(pose) != 9 or not all(map(math.isfinite, pose))
                or np.linalg.norm(np.subtract(pose[:3], original[1:4])) > 6):
            raise ValueError('Invalid local camera')
        frames[key] = [original[0], *pose]
    return {**sequence, 'frames': frames}


def slat_pitch(images, box, scale=160):
    """Estimate the vertical repeat of a fully lowered horizontal blind."""
    left, right, low, high, bars = box[:5]
    short = high-low < .75
    if len(images) < 2 or (short and (bars or high-low < .42 or right-left < 2.5*(high-low))):
        return None
    spectrum = np.fft.rfftfreq(2048, 1/scale)
    search = np.flatnonzero((spectrum >= 1000/64) & (spectrum <= 1000/24))
    pitch, scores = [], []
    for x, end in zip([left]+bars, bars+[right]):
        # Sample the central glass between the two glazing stops. Reject
        # drapes, tree branches and leadlight, which lose phase across it.
        margin = min(.13, .21*(end-x))
        start, stop = np.rint((np.array([x+margin, end-margin])-left)*scale).astype(int)
        if stop-start < .17*scale:
            return None
        for image in images:
            tones = image[:, start:stop] @ [.299, .587, .114]
            stripes = np.stack([np.median(q, axis=1) for q in np.array_split(tones, 3, axis=1)], axis=1)
            # A repeating pattern must survive in both the top and bottom
            # of every pane. Short clerestories have only one span. Require
            # a strong signal across all its glass and at least seven cycles.
            if short:
                trim = round(.056*scale)
                tests = [stripes[trim:-trim]]
            else:
                tests = [edge[round(.094*scale):round(.546*scale)] for edge in (stripes, stripes[::-1])]
            for sample in tests:
                signal = sample - cv2.GaussianBlur(sample, (1,35), 4.2, borderType=cv2.BORDER_REFLECT)
                weight = np.hanning(len(signal))[:, None]
                modes = np.fft.rfft(weight*signal, n=2048, axis=0)[search]
                strength = np.abs(np.mean(modes, axis=1))
                peak = np.argmax(strength)
                amp = strength[peak] * 2/weight.sum()
                energy = np.mean(np.sqrt(2*np.sum(weight*signal**2, axis=0)/weight.sum()))
                score = amp/max(energy, 1e-6)
                if amp < 2 or score < .50:
                    return None
                if short and (amp < 5 or score < .83 or len(sample)*spectrum[search[peak]] < 7*scale):
                    return None
                scores.append(score)
                pitch.append(1000/spectrum[search[peak]])
    if np.median(scores) < .8 or np.ptp(pitch) > (2 if short else 4):
        return None
    return round(float(np.median(pitch)))


def shutter_pitch(image, box, right, scale=160):
    # The narrow opaque screen occupies one end light. Omit the rails
    # and both stiles when measuring the spacing of the blade shadows.
    left, end, a, b, posts = box[:5]
    low, high = (posts[-1], end) if right else (left, posts[0])
    x = round((low-left+.05)*scale)
    u = round((high-left-.05)*scale)
    trim = round(.07*scale)
    if u-x < .15*scale or b-a < 1.15:
        return None
    level = np.median(image[trim:-trim, x:u] @ [.299,.587,.114], axis=1)
    v = level-cv2.GaussianBlur(level[:, None], (1,49), 6.25, borderType=cv2.BORDER_REFLECT)[:, 0]
    weight = np.hanning(len(v))
    spectrum = np.abs(np.fft.rfft(weight*v, n=4096))*2/weight.sum()
    freq = np.fft.rfftfreq(4096, 1/scale)
    peak = np.argmax(np.where((freq >= 8) & (freq <= 20), spectrum, 0))
    amp = spectrum[peak]
    if amp < 3 or amp < np.std(v)*.66:
        return None
    return 1000/freq[peak]


def repeated_opening(row, source, photos, limits, boxes, repeat):
    """Check a single-view companion against the paired opening beside it."""
    frame, shift = repeat
    if len(boxes) != 1 or frame not in row[12]:
        raise ValueError('Missing shared view of repeated light')
    l, r, a, b, posts, rails = boxes[0]
    if (posts or rails or abs(shift) < r-l+.28 or l+shift < limits[0] or r+shift > limits[1]
            or min(r-l, b-a) < .48):
        raise ValueError('Invalid repeated light')
    # Read both rectangular silhouettes in their common photograph. The
    # first opening must already have passed the independent paired check.
    points = np.vstack([plane(row, [l+x-.1, r+x+.1, a-.1, b+.1], 100)
                        for x in (0, shift)])
    grey = view(source['frames'][str(frame)], points, photos) @ [.299, .587, .114]
    images = np.stack(np.vsplit(grey, 2))
    for axis in [images, images.transpose(0, 2, 1)]:
        for strips in (axis, axis[:, :, ::-1]):
            scores = np.median(strips[:, 20:-20, 4:13] - strips[:, 20:-20, 8:17], axis=1)
            pos = np.arange(-4, 5)
            peaks = np.argmax(scores * np.exp(-.5*(pos/4)**2), axis=1)
            if np.ptp(peaks) > 4 or scores[np.arange(2), peaks].min() < 14:
                raise ValueError('Unconfirmed repeated light')
    return [round(100*v) for v in (l+shift, r+shift, a, b)] + [[], []]


def blind_trim(row, source, photos, result, controls, tint):
    """Confirm the same finish on two jambs and a sill above a measured blind."""
    left, right, sill, dx, dy = controls
    frames = row[12]
    (slot,) = result['upper']
    l, r, a, h = [v*.01 for v in slot[:4]]
    if (len(frames) != 2 or len(set(frames)) != 2 or not result.get('slats', [None])[0]
            or max(abs(dx), abs(dy), abs(left-l), abs(right-r), abs(sill-a)) > .05
            or r-l < .58 or h-a < .41):
        raise ValueError('Unregistered blind trim')
    # Apply one rigid residual to all three narrow members in each
    # frame. Sample several slats together to suppress blind phase.
    reference = np.array([(tint >> k) & 255 for k in (16, 8, 0)])
    observed = []
    for column, at, delta, sign in [(True, left, dx, 1), (True, right, dx, -1),
                                     (False, sill, dy, 1)]:
        samples = []
        for frame, offset in zip(frames, (-.5, .5)):
            def read(lo, hi):
                x, y = sorted(round(at+offset*delta+sign*t, 5) for t in (lo, hi))
                rect = [x, y, a+.09, h-.09] if column else [l+.1, r-.1, x, y]
                image = view(source['frames'][str(frame)], plane(row, rect, 100), photos)
                return np.median(image, axis=(0, 1))

            member = read(-.02, .02)
            if (member-read(.07, .20)) @ [.299, .587, .114] < 14:
                raise ValueError('No glass contrast at blind')
            samples.append(member)
        value = reflectance(row, source, photos, frames, np.array(samples))
        if np.ptp(samples, axis=0).max() > 12 or np.max(abs(value-reference)) > 36:
            raise ValueError('Inconsistent blind trim')
        observed.append(value)
    if np.max(abs(np.median(observed, axis=0)-reference)) > 12:
        raise ValueError('Unmatched trim across openings')
    return tint


def stair_pair(row, source, photos, limits, result, record):
    """Register a tall light beside the high sash, with a screened window below."""
    frames, depth = record['frames'], record['inset']
    if len(set(frames)) != 2 or not set(frames).intersection(row[12]) or abs(depth-row[11]) > .85:
        raise ValueError('Missing tie between stair and high window')
    opening = record['opening']
    l, r, a, b, posts, rails = opening
    x, u, post, head = record['below']
    if not (limits[0] <= x < l < r < u <= limits[1] and u+.28 <= result['upper'][0][0]*.01
            and x+.24 < post < u-.24 and abs(post-(l+r)*.5) < .3
            and .45 < r-l < 1.2 and b-a > 1.6 and not posts and len(rails) == 1
            and 1.85 <= head <= a-.32):
        raise ValueError('Inconsistent stair lights')
    stair = verify_windows([*row[:11], depth], source, photos, frames, [opening],
                           registered=True, visible=True)
    # The hedge hides the lower sill. Require the head, both jambs
    # and the central upright independently in the clear strip above it.
    read = strip_reader(row, source, photos, frames)
    for pos, sign in [(x, -1), (post, -1), (u, 1)]:
        read(depth, [pos-.14, pos+.14, head-.66, head-.14], sign, minimum=18)
    read(depth, [x+.17, u-.42, head-.14, head+.14], -1, True, 22)
    tint = window_trim(row, source, photos, frames, [[depth, *s] for s in record['trim']])
    if 'blindTrim' in record:
        result['trim'] = blind_trim(row, source, photos, result, record['blindTrim'], tint)
    result['upper'] = stair + result['upper']
    if 'slats' in result:
        result['slats'] = [None, *result['slats']]
    # The lower unit has no measured sill. Keep it outside the inventory.
    result['under'] = [round(v*100) for v in record['below']] + [tint]


def window_interval(row, source, photos, limits, boxes, fittings=None):
    # Both street cameras must see the complete opening. This establishes
    # no evidence about adjoining rooms or the floor below.
    left, right = limits
    width = math.dist(row[6:8], row[8:10])*.1
    if not (0 <= left < right <= width and .16 <= boxes[0][0] < boxes[-1][1] <= width-.16
            and left <= boxes[0][0] and right >= boxes[-1][1]):
        raise ValueError('Invalid visible window interval')
    slots = verify_windows(row, source, photos, row[12], boxes, registered=True, visible=True)
    result = {'upper': slots, 'interval': [round(100*t) for t in limits]}
    if not fittings:
        return result
    if set(fittings) == {'twin'}:
        result['companion'] = repeated_opening(row, source, photos, limits, boxes, fittings['twin'])
        return result
    if (set(fittings) - {'slats', 'shutter', 'repeat', 'stair'}
            or 'repeat' in fittings and 'shutter' not in fittings
            or 'stair' in fittings and 'shutter' in fittings):
        raise ValueError('Unexpected window fitting')

    def images(index, frames):
        points = plane(row, boxes[index][:4], 160)
        return [view(source['frames'][str(f)], points, photos) for f in frames]

    if 'slats' in fittings:
        observed = fittings['slats']
        if len(observed) != len(boxes):
            raise ValueError('Missing blind reference')
        for i, mm in enumerate(observed):
            if mm is None:
                continue
            if not 24 <= mm <= 63 or slat_pitch(images(i, row[12]), boxes[i]) != mm:
                raise ValueError('Unconfirmed blind repeat')
        result['slats'] = observed
    if 'stair' in fittings:
        stair_pair(row, source, photos, limits, result, fittings['stair'])
    if 'shutter' in fittings:
        i, side, mm = fittings['shutter']
        if not 0 <= i < len(boxes) or side not in (0,1) or not boxes[i][4] or not 60 <= mm <= 105:
            raise ValueError('Invalid shutter position')
        repeat = fittings.get('repeat')
        frames = [repeat[1]] if repeat else row[12]
        if repeat:
            # One view of the detail may only corroborate a complete
            # measurement on another elevation of this same building.
            anchor = next((o for fid, e, _, _, *o in source['windowIntervals']
                           if fid == row[0] and e == repeat[0]), [])
            if (repeat[1] not in row[12] or not anchor or 'repeat' in anchor[0]
                    or anchor[0].get('shutter', [None])[-1] != mm):
                raise ValueError('Missing measured shutter')
        pitches = [shutter_pitch(q, boxes[i], side) for q in images(i, frames)]
        if not all(pitches) or np.ptp(pitches) > 4 or abs(np.median(pitches)-mm) > (3 if repeat else .5):
            raise ValueError('Unconfirmed shutter pitch')
        result['shutter'] = [i, side, mm]
    return result


def compile_walls(data, photos):
    entries = {}
    for source in data['sequences'].values():
        traced = {(fid, k): (frames, boxes) for fid, k, frames, boxes in source.get('windows', [])}
        paired = paired_lights(source, traced, photos)
        measured = source.get('groundWindows', [])
        ground = {(fid, k): record for fid, k, *record in measured}
        trims = source.get('windowTrim', [])
        colours = {(fid, k): (frames, boxes) for fid, k, frames, boxes in trims}
        if len(colours) != len(trims):
            raise ValueError('Duplicate window trim observations')
        sashes = source.get('paleSashes', [])
        pale = {(fid, k): samples for fid, k, *samples in sashes}
        if len(pale) != len(sashes) or pale.keys() & colours.keys():
            raise ValueError('Duplicate sash observations')
        returns = source.get('windowReturns', [])
        sides = {(fid, k): (frames, record) for fid, k, frames, record in returns}
        if len(sides) != len(returns):
            raise ValueError('Duplicate side observation')
        entrances = source.get('entries', [])
        doors = {(fid, k): (frames, record) for fid, k, frames, record in entrances}
        upper = source.get('setbackWindows', [])
        setbacks = {(fid, k): (face, observations) for fid, k, face, observations in upper}
        if len(setbacks) != len(upper):
            raise ValueError('Duplicate setback controls')
        displays = source.get('displays', [])
        fronts = {(fid, k): (frames, record) for fid, k, frames, record in displays}
        if len(fronts) != len(displays):
            raise ValueError('Duplicate displays')
        if len(doors) != len(entrances):
            raise ValueError('Duplicate entries')
        if len(traced) != len(source.get('windows', [])) or len(ground) != len(measured):
            raise ValueError('Duplicate window measurements')
        limits = source.get('windowIntervals', [])
        intervals = {(fid, k): rest for fid, k, *rest in limits}
        if len(intervals) != len(limits):
            raise ValueError('Duplicate upper window interval')
        sequence = source
        for row in sequence['walls']:
            source = local_cameras(sequence, *row[:2])
            key = tuple(row[:5])
            marks = []
            length = math.hypot(row[8]-row[6], row[9]-row[7]) * .1
            for band in row[-1]:
                end = 1000 if band[0] is None else round(1000*band[0]/length)
                if end <= (marks[-1][0] if marks else 0) or end > 1000:
                    raise ValueError('Invalid panel order')
                if len(band) == 2:
                    marks.append([end, *marks[band[1]][1:]])
                    continue
                kind = band[1]
                if len(band) not in (6, 7):
                    raise ValueError('Invalid cladding sample')
                body, mm = measure(row, source, photos, kind, band[2:6])
                marks.append([end, kind, body, mm])
                if len(band) == 7:
                    marks[-1].append(verify_split(row, source, photos, band))
            if marks[-1][0] != 1000:
                raise ValueError('Incomplete panel')
            windows = traced.pop((row[0], row[5]), None)
            companion = paired.pop((row[0], row[5]), None)
            if windows and isinstance(windows[1], dict):
                if companion:
                    raise ValueError('Duplicate companion')
                slots, companion = upper_runs(row, source, photos, *windows)
            else:
                slots = verify_windows(row, source, photos, *windows) if windows else None
            lower = ground.pop((row[0], row[5]), None)
            entry = doors.pop((row[0], row[5]), None)
            tint = colours.pop((row[0], row[5]), None)
            partial = sides.pop((row[0], row[5]), None)
            if partial and (lower or entry or windows):
                raise ValueError('Side observation overlaps a complete wall')
            if partial and companion:
                raise ValueError('Companion on a partially observed wall')
            if lower or entry or tint or partial or companion:
                slots = verify_return(row, source, photos, *partial) if partial else {'upper': slots}
                if companion:
                    slots['companion'] = companion
                if tint:
                    slots['trim'] = window_trim(row, source, photos, *tint)
                if lower and isinstance(lower[1], dict) and 'aligned' in lower[1]:
                    slots['ground'] = aligned_windows(row, source, photos, windows, *lower)
                elif lower:
                    slots['ground'] = ground_windows(row, source, photos, *lower)
                if entry:
                    frames, record = entry
                    if 'hood' in record:
                        slots['entry'] = sheltered_entry(row, source, photos, frames, record, slots.get('upper'))
                    elif 'screened' in record:
                        slots['entry'] = screened_entry(row, source, photos, frames, record, slots.get('upper'))
                    else:
                        slots['entry'] = verify_entry(row, source, photos, *entry)
                    if 'shaded' in record:
                        slots['entry']['shaded'] = shaded_windows(row, source, photos, frames, record, slots)
                    if 'repeat' in record:
                        slots['entry']['repeat'] = estimated_repeat(row, source, photos, frames,
                                                                    record['repeat'], slots)
            setback = setbacks.pop((row[0], row[5]), None)
            if setback:
                if slots or not isinstance(row[11], (int, float)) or not .35 <= row[11] <= 5:
                    raise ValueError('Invalid setback observation')
                # A pole can obscure a different light in each frame.
                # Require a pair of clear views of each complete sash.
                face, observations = setback
                points = np.array(face).reshape(2, 2)*.01
                starts = np.array(row[6:10]).reshape(2, 2)*.1
                along = (starts[1]-starts[0])/length
                inward = [along[1], -along[0]]
                if (np.max(abs((points-starts) @ inward-row[11])) > .34
                        or (points[1]-points[0]) @ along < 2.):
                    raise ValueError('Upper wall outside the calibrated plane')
                units = []
                for frames, box in observations:
                    window, = verify_windows(row, source, photos, frames, [box])
                    if units and units[-1][1]+28 > window[0]:
                        raise ValueError('Overlapping setback apertures')
                    units.append(window)
                slots = {'upper': units, 'inset': row[11], 'returnCm': face}
            display = fronts.pop((row[0], row[5]), None)
            if display:
                if slots or len(marks) != 1:
                    raise ValueError('Conflicting display controls')
                slots = {'entry': verify_display(row, source, photos, *display)}
            interval = intervals.pop((row[0], row[5]), None)
            if interval:
                if slots or marks[0][1] == 'g':
                    raise ValueError('Window interval overlaps other observations')
                slots = window_interval(row, source, photos, *interval)
            samples = pale.pop((row[0], row[5]), None)
            if samples is not None:
                if not (windows or interval) or partial or companion or entry:
                    raise ValueError('Sash outside measured openings')
                if windows and not lower:
                    slots = {'upper': slots}
                if 'shutter' in slots:
                    raise ValueError('Conflicting shutter finish')
                slots['trim'] = pale_sash(row, source, photos, samples, windows, lower, interval)
            entries.setdefault(key, []).append((row[6:10], marks, slots))
        if pale or paired or traced or ground or doors or colours or sides or fronts or setbacks or intervals:
            raise ValueError('Opening without a measured wall')
    return entries


def pack(stop, kind, rgb, pitch, upper=None):
    extra = ''
    if upper:
        height, eave, material, tint, cover = upper
        extra = f",[{height},{eave},'{material}',0x{tint:06x},{cover}]"
    return f"[{stop},'{kind}',0x{rgb:06x},{pitch}{extra}]"


def write(entries):
    lines = [
        '// Generated by scripts/auckland/street-cladding.py. See street-cladding.md.',
        '// Adapted observations © KartaView contributors and Grab, CC BY-SA 4.0.',
        '// https://creativecommons.org/licenses/by-sa/4.0/  Sources in public/credits.txt.',
        'export const streetCladding=['
    ]
    for key, walls in sorted(entries.items()):
        lines.append('  [' + ','.join(map(str, key)) + ',[')
        for edge, marks, slots in walls:
            bands = ','.join(pack(*mark) for mark in marks)
            extra = ',' + json.dumps(slots, separators=(',', ':')) if slots else ''
            lines.append('    [' + ','.join(map(str, edge)) + ',[' + bands + ']' + extra + '],')
        lines.append('  ]],')
    return '\n'.join(lines + [']', ''])


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('photos', type=Path, nargs='+', help='Local processed frame directories')
    parser.add_argument('--check', action='store_true')
    parser.add_argument('--audit', action='store_true', help='Also check additional registered views')
    args = parser.parse_args()
    cv2.setNumThreads(1)
    observations = json.loads((here / 'street-cladding.json').read_text())
    grouped = compile_walls(observations, args.photos)
    if args.audit:
        audit(observations, args.photos, grouped)
    generated = write(grouped)
    if args.check:
        if generated != release.read_text():
            raise SystemExit('Cladding differs from the checked-in observations')
    else:
        release.write_text(generated)
    print(f'{len(grouped)} houses, {sum(map(len, grouped.values()))} observed faces')
