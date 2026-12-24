"""Exercise the dated building test without using the source imagery."""

import importlib
from pathlib import Path
import sys
from tempfile import TemporaryDirectory
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts/auckland"))
study = importlib.import_module("house-history")
ring = np.array([(56.5, 69.5), (86.5, 69.5), (86.5, 113.5), (56.5, 113.5)], "f4")


def read(function, image, xy=ring):
    scores = np.full((1, 6), -1, "f4")
    function(
        1,
        np.array([0, len(xy)], "i4"),
        np.ascontiguousarray(xy, dtype="f4"),
        image,
        image.shape[1],
        image.shape[0],
        0.5,
        scores,
    )
    return scores[0]


def components(lib):
    image = np.full((200, 200), 72, "u1")
    image[70:114, 57:87] = 111
    roof = read(lib.measure, image)
    assert roof[0] > 0.96
    np.testing.assert_allclose(roof, read(lib.measure, image, ring[::-1]), atol=1e-5)
    moved = read(lib.measure, np.roll(image, (-2, 1), axis=(0, 1)))
    assert moved[0] > 0.93
    # On a sharp edge the sub-metre sampling band leaves a one-pixel plateau.
    assert moved[5] < 0
    np.testing.assert_allclose(moved[-2:], [0.5, -1.0], atol=0.5)
    assert read(lib.measure, image, ring - 54)[0] == -1
    assert read(lib.measure, image, ring * 0.125)[0] == -1
    assert read(lib.measure, 255 - image)[0] > 0.96
    image[:100] = 72
    assert read(lib.measure, image)[0] < 0.60
    image[:100] = 0
    assert read(lib.measure, image)[0] == -1
    assert read(lib.context, image)[0] == -1

    def vacant():
        values = read(lib.context, image)
        score = read(lib.measure, image)
        return study.clearing({"q": score[None]}, {"q": values[None]}, "q")[0]

    image[:] = 101
    assert not vacant()
    image[:] = np.random.default_rng(25).integers(29, 191, (200, 200), "u1")
    assert not vacant()
    image[45:140, 38:120] = 101
    assert vacant()
    image[80, 80] = 0
    assert not vacant()
    image[45:140, 38:120] = 252
    assert not vacant()


def chronology():
    e, f, m, l = study.EARLY, study.FIF, study.MID, study.LAST
    names = [*e, f, m, l, "now"]
    scores = {name: np.full((9, 7), -1, "f4") for name in names}
    for name, values in [
        (e[2], [0.9, -1, 0.1, 0.05, 0.08, 0.98, -1, 0.1, 0.08]),
        (f, [0.49, 0.87, 0.1, 0.05, 0.1, 0.95, 0.07, 0.14, 0.34]),
        (m, [0.61, 0.69, 0.76, 0.83, 0.09, 0.76, 0.11, -1, 0.66]),
        (l, [0.71, 0.74, 0.69, 0.70, 0.09, 0.69, 0.08, 0.12, 0.68]),
        ("now", [0.70, 0.69, 0.73, 0.79, 0.88, -1, 0.88, 0.88, 0.72]),
    ]:
        scores[name][:, 0] = values
    windows = {name: np.zeros((9, 6), "f4") for name in (f, l)}
    windows[f][2] = windows[l][4] = windows[l][7] = [107, 5, 36, 18, 17, 850]
    windows[l][6] = [107, 5, 36, 18, 17, 699]
    np.testing.assert_equal(study.classify(scores, windows), [1, 2, 3, 4, 5, 0, 0, 0, 0])
    assert not study.classify(scores, windows, True).any()


with TemporaryDirectory() as folder:
    components(study.build(folder))
chronology()
print("Dated outlines, displacement, masks, open sites and survey gates checked")
