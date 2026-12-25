"""Attach unambiguous mapped start years to matching Auckland outlines."""
import argparse
from collections import Counter
from datetime import date
import gzip
import json
from pathlib import Path
import re
from runpy import run_path

house = run_path(str(Path(__file__).with_name("house-wall-tags.py")))


def year(text):
    # Preserve only explicit single years and valid month/day dates.
    if not isinstance(text, str) or not re.fullmatch(r"\d{4}(-\d\d(-\d\d)?)?", text):
        return
    try:
        q = date.fromisoformat(text + {4: "-01-01", 7: "-01", 10: ""}[len(text)])
    except ValueError:
        return
    if 1800 <= q.year <= 2025:
        return q.year


def features(path):
    for line in gzip.open(path, "rb"):
        if b'"start_date"' not in line or b'"building:part"' in line:
            continue
        way, points, tags = json.loads(line)
        if tags.get("building") in ("no", "roof", "construction", "ruins", "gazebo", None):
            continue
        y = year(tags.get("start_date"))
        if not y or len(points) < 4 or points[0] != points[-1]:
            continue
        shape = house["appearance"]["osm_shape"](points)
        if shape.is_valid and shape.area >= 24:
            # Only an explicit residential use can inform the detailing.
            home = tags.get("building") in house["residential"] and not any(
                k in tags for k in ("amenity", "shop", "office", "tourism", "historic", "leisure"))
            yield way, (shape, y, int(home))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("ways", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    sources = dict(features(args.ways))
    sites = house["load_sites"](sources, all_shells=True)
    records = []
    for way, (shape, start, home) in sources.items():
        match = house["match"](shape, sites[way])
        if match:
            records.append([*match[0], way, start, home])
    occurrences = Counter(r[0] for r in records)
    accepted = sorted(r for r in records if occurrences[r[0]] == 1)
    with args.output.open("w") as dst:
        for row in accepted:
            dst.write(json.dumps(row, separators=(",", ":"))+"\n")
    print(len(sources), "tagged", len(accepted), "matches", sum(r[-1] for r in accepted), "residential")


if __name__ == "__main__":
    main()
