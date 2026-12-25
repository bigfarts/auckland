"""Verify multi-return canopy candidates on a registered plan.

A roof and lower return in the same footprint need not be from the
same flight line. Pair on GPS time, scanner channel and point source
before accepting a ray. The echo test alone cannot identify a room,
construction material or public entrance. The plan and ground checks
remain necessary. Inputs are coordinates in the wing's metre frame.
"""
import numpy as np


def paired(sub, u, w, y, roof, margin=.225):
    (l,r,a,d), planes = roof
    rise = np.min([h+x*u+z*w for h,x,z in planes], axis=0)
    inside = (u > l+margin) & (u < r-margin) & (w > a+margin) & (w < d-margin)
    upper = inside & (sub[:,3] == 6) & (abs(y-rise) < .12)
    lower = inside & (y > .45) & (y < rise-.7) & (sub[:,3] != 7)
    starts = {tuple(sub[i,5:8]): i for i in np.flatnonzero(upper)}
    links = {}
    for j in np.flatnonzero(lower):
        i = starts.get(tuple(sub[j,5:8]))
        if i is None or sub[j,4] <= sub[i,4]:
            continue
        # Retain at most one lower echo per shot, even in overlapping tiles.
        if i not in links or sub[j,4] < sub[links[i],4]:
            links[i] = j
    return upper.sum(), np.array(list(links.keys()), dtype=int), np.array(list(links.values()), dtype=int)


def verify(row, sub, u, w, y):
    q = row['patio']
    cover, neighbour = q['cover'], q['compare']
    n, up, low = paired(sub, u, w, y, row['roofs'][cover])
    m, control, _ = paired(sub, u, w, y, row['roofs'][neighbour])
    print(row['id'], 'paired patio shots', len(low), '/', n, 'adjacent', len(control), '/', m)
    assert min(n,m) > 200 and len(up) > .09*n and len(control) < .04*m
    assert len(np.unique(sub[up,7])) >= 2
    # The lower and upper floor planes have independent support,
    # including laser echoes directly under the canopy.
    left, toe, crown, right, front, corner, rear, down, top, count = q['deck']
    flat = (u > crown) & (u < right) & (w > front) & (w < rear)
    base = (u > left) & (u < toe) & (w > front) & (w < corner)
    upper = flat & (abs(y-top) < .071)
    lower = base & (abs(y-down) < .071)
    pair = upper[low]
    print(row['id'], 'deck levels', lower.sum(), upper.sum(), 'of which paired', pair.sum())
    assert upper.sum() >= 19 and lower.sum() >= 12 and pair.sum() >= 10
    assert np.ptp(u[low][pair]) >= 1.3 and np.ptp(w[low][pair]) >= 2.5
    # A rise does not recover individual treads. Check that the estimated
    # flight follows the returns between the directly supported levels.
    stair = (u > toe) & (u < crown) & (w > front) & (w < corner)
    h = down+(top-down)*(u-toe)/(crown-toe)
    rise = stair & (abs(y-h) < .16)
    assert rise.sum() >= 9 and np.ptp(u[rise]) > .8
    # The return screen is visible above deck level on the outside.
    edge = (abs(u-right) < .12) & (w > front) & (w < rear)
    screen = edge & (y > top+.12) & (y < top+1.27)
    assert screen.sum() >= 10 and np.ptp(w[screen]) > 3.6
