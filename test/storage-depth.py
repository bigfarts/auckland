"""A continuing roof or missing back wall measurement cannot prove a short bay."""
from pathlib import Path
import sys
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'scripts' / 'auckland'))
from shed_surveys import rear_edge


j, i = np.mgrid[0:40, 0:40]
for nx, nz in ((0, 1), (1, 0), (-1, 0), (0, -1), (.6, -.8)):
    q = dict(front=0, wall=[[20, 20, nx, nz, 5]], garage=[20, 20], evidence=[3.00])
    inner = -((i-19.5)*nx + (j-19.5)*nz)
    full = np.full(i.shape, 37.2)
    step = np.where(inner <= 3.00, full, full-2.4)
    missing = np.where(inner <= 3.00, full, -9999)
    assert rear_edge('0_0', q, step)[2] == 2.4
    assert rear_edge('0_0', q, full)[1] == 0
    assert rear_edge('0_0', q, missing) is None
print('Storage depth controls passed')
