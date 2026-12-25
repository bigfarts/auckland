"""Compare both sculptures in the three street meshes to 2024 laser returns."""

import argparse
from importlib import import_module
import json
from pathlib import Path
import subprocess

import numpy as np

apron = import_module("domain-apron")


def check(path):
    u, v, height, label = apron.cloud(path)
    x = apron.origin[0] + u*.075
    z = apron.origin[1] + v*.075
    samples = {}
    for name, a, b in (("ram", 26031.6, -6037.7), ("pod", 26056.6, -6029.4)):
        distance = np.hypot(x-a, z-b)
        ground = height[(distance < 2.475) & (label == 2)]
        assert len(ground) >= 30
        y = height - np.median(ground)
        keep = (distance < 2.1) & (y > .3) & (label <= 6)
        print(name, "ground", np.median(ground), "peak", y[keep].max(), flush=True)
        samples[name] = np.column_stack([x[keep], y[keep], z[keep]]).tolist()
    # Check the sparse low returns associated with the photographed
    # planting. Keep class 18 separate from all profile comparisons.
    near = (np.hypot(x-26032.01, z+6037.84) < 1.1) & np.isin(label, [4, 18])
    low = height - np.median(height[(np.hypot(x-26031.6, z+6037.7) < 2.475) & (label == 2)])
    keep = near & (low > .10) & (low < .35)
    samples["edge"] = np.column_stack([x[keep], low[keep], z[keep], label[keep]]).tolist()
    root = Path(__file__).resolve().parents[2]
    subprocess.run(["node", "test/domain-art.mjs", "--laser"], cwd=root,
                   input=json.dumps(samples), text=True, check=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("laser", type=Path, help="BA33_2905.laz")
    check(parser.parse_args().laser)
