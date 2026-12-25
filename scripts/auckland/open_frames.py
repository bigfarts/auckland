"""Validate open nursery frames and reproduce grouped vegetation from BB32_0415.laz."""
import json
import math
from pathlib import Path
import subprocess
import sys
import laspy
import numpy as np


def points(file):
    parts = []
    with laspy.open(file, laz_backend=laspy.LazBackend.Lazrs) as stream:
        for chunk in stream.chunk_iterator(200000):
            x = np.asarray(chunk.x) - 1756000
            z = 5919600 - np.asarray(chunk.y)
            keep = (x > 7130) & (x < 7201) & (z > 12012) & (z < 12108)
            if keep.any():
                parts.append(np.column_stack([np.asarray(q)[keep] for q in
                                             (x, z, chunk.z, chunk.classification, chunk.point_source_id)]))
    return np.vstack(parts).T


def local(frame, cloud):
    x, z, y, code, strip = cloud
    ax, az, angle = frame["axis"]
    c, s = math.cos(angle), math.sin(angle)
    u, v = (x-ax)*c + (z-az)*s, (z-az)*c - (x-ax)*s
    length, half = frame["pitch"]*frame["count"], frame["half"]
    selected = (u > -.4) & (u < length+.4) & (abs(v) < half+1.5)
    gap = frame["y"] + u*frame["grade"] - abs(v)*frame["slope"] - y
    return length, half, np.stack([q[selected] for q in (u, v, y, code, strip, gap)])


def controls(points, length, half, pitch):
    u, v, _, code, strip, gap = points
    # Flight strip 2390 was withheld from the roof shape fit. An open
    # lattice must have both roof-plane returns and ground directly below.
    inside = (u > .2) & (u < length-.2) & (abs(v) < half-.2)
    test = inside & (strip == 2390)
    ground = test & (code == 2)
    metal = test & (abs(gap) < .18)
    t = u[metal & (abs(v) > .65)]
    strength, spacing = max((abs(np.mean(np.exp(2j*np.pi*t/d))), d)
                            for d in np.arange(.54, .901, .0005))
    residual = np.median(abs(gap[metal]))
    assert abs(spacing-pitch) < .004 and strength > .09
    assert ground.sum() > 750 and metal.sum() > 1400 and residual < .08
    print(f"  validation: {metal.sum()} near-plane, {ground.sum()} ground,"
          f" median inlier {residual:.3f} m, period {spacing:.4f} m, strength {strength:.3f}")


def groups(points, length, half, datum):
    u, v, y, code, strip, gap = points
    h = y - datum
    # Do not classify real members as foliage. Class 4/5 alone is
    # insufficient, because the laser also classifies many bars that way.
    inner = (u > .76) & (u < length-.76) & (abs(v) < half-.47)
    edge = (u > .16) & (u < length-.16) & (abs(v) < half+.92)
    leaves = (code >= 4) & (code <= 5) & (h > .65) & (h < 6.7)
    ok = leaves & ((inner & (gap > .37)) | (edge & (gap < -.28)))
    # A grouped instance describes a patch, not a measured trunk.
    def dm(*fields):
        return [round(q*10) for q in fields]

    out = []
    a, b = 2*half/round(2*half/2.7), length/round(length/2.75)
    for side in np.linspace(-half, half, round(2*half/2.7)+1)[:-1]:
        row = ok & (v >= side-(.92 if side <= -half+.03 else 0))
        row &= v < side+a+(.92 if side+a > half-.03 else 0)
        for start in np.linspace(0, length, round(length/2.75)+1)[:-1]:
            m = row & (u >= start) & (u < start+b)
            if m.sum() < 45:
                continue
            counts = np.unique(strip[m], return_counts=True)[1]
            if len(counts) < 3 or min(counts) < 3:
                continue
            lo, mid, high, top = np.percentile(points[:3, m], [5, 50, 90, 95], axis=1)
            extent = top - lo
            if min(extent[:2]) < .83 or extent[2] < .51:
                continue
            radii = np.clip(.54*extent[:2]+.17, .7, 1.81)
            height = top[2] if np.sum(gap[m] < -.28) > 7 else high[2]
            out.append(dm(*mid[:2], *radii, height-datum))

    # Also check the unmanaged narrow strip outside each gutter. Exclude
    # the line of posts and use only three-flight, multi-height clusters.
    fringe = (code >= 3) & (code <= 5) & (h > .32) & (h < 4.3) & (u > .9) & (u < length-.9)
    fringe &= (abs(v) > half+.42) & (abs(v) < half+1.44)
    extra = []
    ends = np.linspace(0, length, round(length/2.42)+1)
    for side in [-1, 1]:
        for start, end in zip(ends, ends[1:]):
            m = fringe & (u >= start) & (u < end) & (side*v > 0)
            if m.sum() < 25 or len(np.unique(strip[m])) < 3:
                continue
            lo, mid, hi = np.percentile(points[:3, m], [5, 50, 95], axis=1)
            du, dv, dh = hi-lo
            if du < .72 or dv < .41 or dh < .45:
                continue
            if any(math.hypot(mid[0]-x*.1, mid[1]-z*.1) < .74 for x, z, *_ in out):
                continue
            extra.append(dm(*mid[:2], .57*du+.17, .55*dv+.25, hi[2]-datum))
    print(f"  vegetation: {len(out)} interior / elevated groups, {len(extra)} edge groups")
    return out+extra


def fences(cloud):
    x, z, y, code, _ = cloud
    # Compare three archive segments to their two adjoining cross fences.
    line = [(7147.65, 12096.75), (7165.1, 12078.25), (7182.55, 12059.8), (7200, 12041.35)]
    checks = [(line[0], (7159.65, 12104.2)), ((7194.45, 12036.7), (7200, 12041.15))]
    for (ax, az), (bx, bz) in [*zip(line, line[1:]), *checks]:
        length = math.hypot(bx-ax, bz-az)
        c, s = (bx-ax)/length, (bz-az)/length
        u, v = (x-ax)*c + (z-az)*s, (z-az)*c - (x-ax)*s
        near = (u > .35) & (u < length-.35) & (abs(v) < .19)
        dy = y - np.median(y[near & (code == 2)])
        keep = near & (dy > .42) & (dy < 2.2)
        count = np.histogram(u[keep], np.linspace(.35, length-.35, round(length)+1))[0]
        print(f"  {length:.2f} m: {sum(keep)} elevated, {np.count_nonzero(count)}/{len(count)} occupied")
        if length > 20:
            assert np.count_nonzero(count) < .32*len(count)
        else:
            assert np.all(count > 0)


def main(file):
    command = ("import {openFramePages} from './src/auckland/architecture-open-frame-data.js'\n"
               "console.log(JSON.stringify(openFramePages['5_10'].sites))")
    sites = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', command],
                                              cwd=Path(__file__).resolve().parents[2]))
    cloud = points(file)
    for site in sites:
        frame, source = site["frame"], site["source"]
        length, half, pts = local(frame, cloud)
        print(f"{source[0]}: {length:.2f} by {2*half:.2f} m")
        controls(pts, length, half, frame["pitch"])
        assert groups(pts, length, half, source[2]*.1) == frame["growth"]
    fences(cloud)


if __name__ == '__main__':
    main(sys.argv[1])
