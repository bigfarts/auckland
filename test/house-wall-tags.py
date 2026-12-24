"""Synthetic controls for the whole-building join. No archive or network required."""
from pathlib import Path
from runpy import run_path
from shapely import box

lookup = run_path(str(Path(__file__).resolve().parents[1] / "scripts/auckland/house-wall-tags.py"))
match, register = lookup["match"], lookup["registered"]
p = box(0, 0, 10, 12)
ring = [0, 0, 100, 0, 100, 120, 0, 120]
header = [1, 12345, 2, 2, None, None, 0, 0, 15, "modern"]
site = (p, ring, header)
assert match(p, [site]) == (header, ring)
assert not match(box(3, 0, 13, 12), [site])
assert not match(p, [site, (box(8, 0, 12, 2), [], None)])
assert not match(p, [(p, ring, None)])
source = (p, None, "block", "residential", "2")
assert register({1: source}, {1: [site]})[0][4] == "archBlock"
assert not register({1: source[:-1]+("3",)}, {1: [site]})
assert not register({1: source, 2: source}, {1: [site], 2: [site]})
assert not register({1: (p, None, "wood", "storage_tank", "2")}, {1: [site]})
assert not register({1: (p, None, "brick", "yes", None)}, {1: [site]})
assert register({1: (p, 0x445566, None, "yes", "2")}, {1: [site]})[0][5] == 0x445566
