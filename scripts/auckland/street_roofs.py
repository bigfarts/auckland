"""Fit a ridge or a pair of stepped roof levels on a newly registered plan.

Use the same quarter-degree axes, quantised slopes and fractional wall
indices as the existing tier survey and both renderer detail levels.
"""
from importlib import import_module

import cv2
import numpy as np

tiers = import_module('architecture-tiers')


def cuts(outline, points, heights, angle):
    # Separate two clusters only when there is a clear gap in elevation.
    # Use whole rows of cells on either side of the proposed dividing wall.
    sorted_heights = np.sort(heights)
    gap = np.diff(sorted_heights)
    i = int(gap.argmax())
    if gap[i] < 1.25 or i < 5 or len(heights) - i < 17:
        return
    raised = heights > (sorted_heights[i] + sorted_heights[i+1]) * .5
    for turn in (angle, angle+360, angle-360, angle+720):
        uv = tiers.axis(turn)
        x = points @ uv[:, 0]
        u, v = (outline @ uv).T
        ordered = np.unique(x)
        offsets = (ordered[:-1] + ordered[1:]) * .5
        offsets = offsets[(offsets >= u.min()+2.08) & (offsets <= u.max()-2.08)]
        errors = ((x[:, None] >= offsets) != raised[:, None]).sum(axis=0)
        for j in np.argsort(errors, kind='stable')[:4]:
            if errors[j] > (i+1)*.45:
                break
            offset = offsets[j]
            span = []
            for k, station in enumerate(u):
                # Find both ends along the proposed wall. The survey's
                # ends() rechecks clearance, size and ordering of each wing.
                if u[k-1] <= offset < station or station <= offset < u[k-1]:
                    t = (offset-u[k-1])/(station-u[k-1])
                    span.append(v[k-1] + t*(v[k]-v[k-1]))
            if len(span) == 2:
                division = tiers.ends(outline, turn, offset, *sorted(span))
                if division:
                    yield turn, uv, division


def measured(path, x, z, top, ground, train):
    ring = np.reshape(path, (-1, 2)) * .1
    base = round(float(ground[train].mean()) * 10)
    heights = top - base*.1
    points = np.column_stack([x, z]) - ring.min(axis=0)
    ring -= ring.min(axis=0)
    if cv2.contourArea(ring.astype('f4'), oriented=True) > 0:
        ring = ring[::-1]
    angle = tiers.orient(ring)
    uv = tiers.axis(angle)
    roof = tiers.model(points[train] @ uv, heights[train], ring @ uv)
    error = abs(tiers.predict(points @ uv, roof) - heights)
    if roof[1] and roof[0] >= 24:
        plane = [angle, roof[1], roof[2] - roof[0], *roof[3:]]
        yield float(error[train].mean()), base, roof[0], roof[2], 2, error, plane
    for turn, uv, division in cuts(ring, points[train], heights[train], angle):
        i, j, a, b, normal, upper, lower = division
        high = (points-a) @ normal >= 0
        xy = points @ uv
        if min(sum(train & high), sum(train & ~high)) < 6:
            continue
        first, second = [tiers.model(xy[use], heights[use], outline @ uv)
                         for use, outline in ((train & high, upper), (train & ~high, lower))]
        seam = (a + np.linspace(0, 1, 13)[:, None]*(b-a)) @ uv
        if (tiers.predict(seam, first)-tiers.predict(seam, second)).min() < 1.1:
            continue
        if not (first[0] >= 48 and 23 <= second[0] <= 41):
            continue
        prediction = np.where(high, tiers.predict(xy, first), tiers.predict(xy, second))
        error = abs(prediction-heights)
        yield float(error[train].mean()), base, first[0], first[2], 2, error, [i, j, turn, first, second]
