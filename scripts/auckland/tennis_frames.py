"""Register native pitch surveys after settling coincident OSM ways."""

from pathlib import Path
import json
import math
import struct


rows = json.loads(Path(__file__).with_name("tennis-pitches.json").read_text())
record = struct.Struct("<I5H2BH")


def frame(key, court):
    i, j = map(int, key.split("_"))
    x, z, length, width, angle = court["frame"]
    assert x // 1200 == i and z // 1200 == j
    turn = round(angle * 32768 / math.pi)
    margins = court["margin"]
    assert len(margins) == 4 and all(1 <= v <= 15 for v in margins)
    edge = sum(v << (4 * side) for side, v in enumerate(margins))
    colour = court["colour"]
    assert 0 <= colour <= 10
    kind = 1
    if court.get("netball"):
        # Both sets of markings are white. No fixed net or poles.
        kind |= 2 | 128
        shift = court["shiftCm"]
        assert 0 <= shift <= 225 and shift % 15 == 0
        colour |= (shift // 15) << 4
    return (court["way"], round((x - i * 1200) * 40), round((z - j * 1200) * 40),
            length, width, turn, kind, colour, edge)


def register(pages):
    for row in rows:
        key = row["key"]
        cell = tuple(map(int, key.split("_")))
        page = pages[cell]
        for court in row["courts"]:
            old = (court["way"], *court["prior"])
            indices = [n for n, entry in enumerate(record.iter_unpack(page)) if entry == old]
            assert len(indices) == 1, old[0]
            record.pack_into(page, indices[0] * record.size, *frame(key, court))
