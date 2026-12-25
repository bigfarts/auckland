"""Write the short, page-local survey from accepted dual slopes."""

from collections import defaultdict
from pathlib import Path
import sys
import json

pages = defaultdict(list)
seen = set()
for tile, key, fid, stamp, profiles, checks in map(json.loads, Path(sys.argv[1]).open()):
    if fid in seen or not profiles or len(profiles) != len(checks):
        raise ValueError("Invalid profile group")
    seen.add(fid)
    for profile in profiles:
        x, z, angle, width, peak, pitch, grade, foot = profile
        if not all(isinstance(n, int) for n in profile) or width <= 0 or grade <= 0 or pitch <= 0:
            raise ValueError(profile)
        if peak - width * pitch * 0.01 < foot + 67:
            raise ValueError(profile)
    pages[key].append([fid, stamp, profiles])
output = Path(sys.argv[2])
with output.open("w") as target:
    print("// Twin-pitched projections from LINZ Auckland 2024 LiDAR, CC BY 4.0.", file=target)
    print("export const dormerPages={", file=target)
    for key, records in sorted(pages.items()):
        print(
            "  " + json.dumps(key) + ":" + json.dumps(sorted(records), separators=(",", ":")) + ",",
            file=target,
        )
    print("}", file=target)
