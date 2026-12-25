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

# A single shell with two explicitly mapped contiguous halves. A gap,
# corner contact, conflict, extra candidate or mismatched use rules it out.
west = (box(0, 0, 5, 12), None, "brick", "residential", "2")
east = (box(5, 0, 10, 12), *west[1:])
pair = {20: east, 10: west}
hosts = {20: [site], 10: [site]}
entry = register(pair, hosts)
assert len(entry) == 1 and entry[0][1] == [10, 20] and entry[0][4] == "archBrick"
assert not register({10: west}, hosts)
for slot, value in [(0, box(5.01, 0, 10, 12)), (0, box(4.98, 0, 10, 12)),
                    (0, box(5, 0, 9, 12)), (1, 0x443422), (2, "wood"),
                    (3, "yes"), (4, "1"), (4, None)]:
    shifted = list(east)
    shifted[slot] = value
    assert not register({20: shifted, 10: west}, hosts)
assert not register({**pair, 30: west}, {**hosts, 30: [site]})
assert not register(pair, {**hosts, 20: [site, (box(9, 5, 11, 8), [], None)]})
