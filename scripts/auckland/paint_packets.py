"""Decode the viewer's packed paint traces in NZTM-local metres."""

import base64
from collections import defaultdict
from pathlib import Path
import re

import numpy as np

directory = Path(__file__).resolve().parents[2] / "src/auckland"


def packets(path):
    for key, encoded in re.findall(r'(?m)^(\d+):"([\w/+=]+)"', path.read_text()):
        words = np.frombuffer(base64.b64decode(encoded), dtype="<i2")
        i = 1 + 6 * int(words[0])
        origin = words[i : i + 2].astype(float) * 100
        i += 3 + int(words[i + 2])
        while i < len(words):
            n = int(words[i])
            i += 1
            points = words[i : i + abs(n) * 2].reshape(-1, 2) * 0.05 + origin
            i += abs(n) * 2
            yield int(key), n, points


def white_shoulders():
    groups = defaultdict(list)
    for fid, n, p in packets(directory / "streetscape-shoulder-data.js"):
        if n > 0:
            groups[fid].append(p)
    return groups
