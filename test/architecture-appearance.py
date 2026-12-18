"""Synthetic 7.5 cm roof samples. No offline source archive or network needed."""

from pathlib import Path
from runpy import run_path

import numpy as np

survey = run_path(str(Path(__file__).resolve().parents[1] / "scripts/auckland/architecture-appearance.py"))
texture = survey["texture"]
qualifying = survey["qualifying"]
classify = survey["native_choice"]


def windows(spacing, slope, angle, course=False, **options):
    # A square of measured surface on a tilted plane with either parallel
    # sheet ribs, perpendicular roof tile rows, or no periodic texture.
    c, s = np.cos(angle), np.sin(angle)
    z, x = np.indices((512, 512))
    distance = (c * x + s * z) * np.hypot(1, slope) if course else -s * x + c * z
    grey = 135 if not spacing else 135 + 34 * np.cos((0.075 * 2 * np.pi / spacing) * distance)
    rgb = (
        np.broadcast_to(np.asarray(grey, dtype=np.uint8).reshape(-1, 1), (512**2, 3))
        .reshape(512, 512, 3)
        .copy()
    )

    class Source:
        def chip(self, *args):
            return rgb

    def plane(_, x, z):
        v, u = np.indices((52, 52))
        return (80 + slope * (c * (u - 5.5) + s * (v - 5.5)), x - 6, z - 6)

    before = texture.__globals__["slope_field"]
    try:
        texture.__globals__["slope_field"] = plane
        return np.array(list(texture(None, Source(), ("BA32_1000_0101", 0, 0), **options)))
    finally:
        texture.__globals__["slope_field"] = before


if __name__ == "__main__":
    blank = windows(None, 0.43, 0.34)
    assert not qualifying(blank)
    tile = windows(0.329, 0.42, 0.37, True)
    sheet = windows(0.195, 0.061, -0.53)
    for points, cover, spacing in ((tile, "tile", 0.329), (sheet, "iron", 0.195)):
        result = classify(points, qualifying(points))
        assert result["cover"] == cover
        assert abs(result["spacing"] - spacing) < 0.008
        assert not classify(points[:4], qualifying(points[:4]))
    # A transverse axis is credible only where the nearly level surfaces
    # agree. A second flat wing at a right angle invalidates it.
    observed = survey["sheet_axis"](sheet)
    assert abs(np.sin(observed - (np.pi / 2 - 0.53))) < 0.04
    other = windows(0.195, 0.061, np.pi / 2 - 0.53)
    assert survey["sheet_axis"](np.vstack((sheet, other))) is None
    assert survey["sheet_axis"](tile) is None
    mixed = np.vstack((tile, sheet))
    bands = classify(mixed, qualifying(mixed))
    assert 0.10 < bands["pitch"] < 0.35
    assert bands["flat"][0] == "iron" and bands["steep"][0] == "tile"
    assert np.max(np.abs(np.array(bands["intervals"]) - [0.195, 0.329])) < 0.008
    # Even confident optical signatures can overlap in pitch. A render
    # callback cannot separate those materials by slope, so abstain.
    ambiguous = np.vstack((tile, windows(0.195, 0.395, -0.53)))
    assert set(qualifying(ambiguous)) == {"iron", "tile"}
    assert classify(ambiguous, qualifying(ambiguous)) is None
    print("Synthetic tile, rib, empty, sparse and mixed roof checks passed")
