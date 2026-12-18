"""Identify canopy peaks in untitled, inferred Auckland rectangles.

    python scripts/auckland/tree_recovery.py CITY_CACHE WORK [--native CACHE]
    node scripts/auckland/tree-recovery.mjs --baseline=BEFORE --work=WORK

Run at project root. CITY_CACHE holds the LiDAR terrain/surface pages and
the 60 cm orthophotos used in frontage_samples.py. WORK/native uses the
same 2024 LINZ 7.5 cm TIFF ranges as architecture-appearance.py. Supply
additional cache directories with repeated --native, or use --fetch BYTES
to allow bounded downloads. Default is offline.

Use --scan to inspect the wider inventory. Scan output is diagnostic only.
Publication requires the reviewed source ID, plan, datum and native core
pixels to match, plus a separate current-sheet and archived AKV2 audit.
"""

import os

os.environ.setdefault("OPENBLAS_NUM_THREADS", "1")
from importlib import import_module
from argparse import ArgumentParser
from pathlib import Path
from functools import lru_cache
from hashlib import sha256
import json, math
import cv2
import numpy as np

from infill_fit import objects
from frontage_profiles import sample
from frontage_samples import sheets

cv2.setNumThreads(1)
ROOT = Path("Auckland-data")
api = import_module("architecture-appearance")
REVIEWED = Path(__file__).with_name("tree-recovery-reviewed.json")


def keyed():
    return sorted(
        [tuple(map(int, p.stem.split("_"))) for p in (ROOT / "sheets").glob("*.js")],
        key=lambda q: (q[0] // 4, q[1] // 6, *q),
    )


def scan(keys):
    for key in keys:
        for r in objects(key)["b"]:
            if r[0] >= -100_000_000_000 or r[6] not in [1, 2, 3, 4, 6, 7, 9] or any(r[9:]):
                continue
            p = np.asarray(r[1]).reshape(-1, 2) * 0.1
            w, h = np.ptp(p, axis=0)
            if min(w, h) < 3 or max(w, h) > 39:
                continue
            size = cv2.contourArea(p.astype("f"))
            if not 15 <= size <= 380:
                continue
            yield [key, r]


@lru_cache(maxsize=3)
def surfaces(path):
    with np.load(path) as src:
        return src["terrain"], src["surface"]


def fields(root, key, row):
    """Join native one-metre returns at tile seams before measuring the DSM."""
    plan = np.array(row[1], dtype="f4").reshape(-1, 2) * 0.1
    lo = np.floor(plan.min(0) / 3).astype("i4") * 3 - 12
    hi = np.ceil(plan.max(0) / 3).astype("i4") * 3 + 12
    h, w = (hi - lo)[::-1]
    ground = np.full((h, w), -1000, "f4")
    height = np.zeros_like(ground)
    for path, x, z, sw, sh in sheets(root, key, False):
        if x >= hi[0] or z >= hi[1] or x + sw <= lo[0] or z + sh <= lo[1]:
            continue
        dem, returns = surfaces(path)
        u, v = np.meshgrid(np.arange(w) + lo[0] - x, np.arange(h) + lo[1] - z)
        inside = (u >= 0) & (u < sw) & (v >= 0) & (v < sh)
        y = (
            cv2.remap(
                dem,
                (u * 0.5 - 0.25).astype("f4"),
                (v * 0.5 - 0.25).astype("f4"),
                cv2.INTER_LINEAR,
                borderMode=cv2.BORDER_REPLICATE,
            ).astype("f4")
            * 0.02
        )
        r = returns[np.clip(v, 0, sh - 1), np.clip(u, 0, sw - 1)].astype("f4") ** 2 / 128
        use = inside & (y > -15) & (r >= height)
        height[use], ground[use] = r[use], y[use]
    width, height_px = hi - lo
    zz, xx = np.indices((height_px * 5 // 3, width * 5 // 3))
    image = sample(root, key, (np.stack([xx, zz], axis=-1) + 0.5) * 0.6 + lo, True)
    return plan - lo, lo, ground, height, image


def masks(path, shape, step):
    core = np.zeros(shape, np.uint8)
    cv2.fillPoly(core, [np.rint((path / step - 0.5) * 256).astype("i4")], 1, shift=8)
    inside = cv2.erode(core, np.ones((3, 3), "u1")) > 0
    return core, inside


def measure(data):
    path, lo, ground, rgbh, image = data
    mask, core = masks(path, ground.shape, 1)
    inside = mask > 0
    if core.sum() < 9 or np.min(ground[inside]) < -15 or np.median(rgbh[core]) < 2.3:
        return
    s = ground + rgbh
    z, x = np.where(core)
    x = x - x.mean()
    z = z - z.mean()
    y = s[core]
    plane = np.stack([np.ones(len(x)), x, z], 1)
    curve = np.stack([np.ones(len(x)), x, z, x * x, z * z, x * z], 1)
    fit = np.linalg.lstsq(curve, y, rcond=None)[0]
    bend = np.linalg.eigvalsh(np.array([[fit[3], fit[5] * 0.5], [fit[5] * 0.5, fit[4]]]))
    rough = np.std(y - plane @ np.linalg.lstsq(plane, y, rcond=None)[0])
    residue = np.std(y - curve @ fit)
    lap = abs(cv2.Laplacian(s, cv2.CV_32F))
    dxx = abs(cv2.filter2D(s, -1, np.array([[1, -2, 1]], "f4")))
    dzz = abs(cv2.filter2D(s, -1, np.array([[1], [-2], [1]], "f4")))
    on = (dxx < 0.27) & (dzz < 0.27) & (lap < 0.43) & core
    areas = cv2.connectedComponentsWithStats(on.astype("u1"), connectivity=4)[2]
    flat = areas[1:, 4].max(initial=0)
    if (image == 0).all():
        return
    _, photo = masks(path, image.shape[:2], 0.6)
    blue, green, red = cv2.split(image.astype("f4") + 1)
    lum = red * 0.298 + green * 0.587 + blue * 0.115
    diff = abs(lum - cv2.GaussianBlur(lum, (5, 5), 1.05))
    yellow = (green > blue * 1.125) & (green > red * 0.827) & (green - blue > 9)
    iron = (abs(blue - green) < 8) & (abs(red - green) < 9)
    grad = cv2.Sobel(lum, cv2.CV_32F, 1, 0)[photo] + 1j * cv2.Sobel(lum, cv2.CV_32F, 0, 1)[photo]
    orient = abs(np.sum(grad**4)) / max(1, np.sum(abs(grad) ** 4))
    return dict(
        lap=np.median(lap[core]),
        smooth=np.mean(lap[core] < 0.23),
        flatfrac=flat / len(x),
        rough=rough,
        resid=residue,
        dome=-bend[1],
        bend=-bend[0],
        bright=np.median(lum[photo]),
        texture=np.mean(diff[photo]),
        chop=np.mean(diff[photo] >= 6),
        autumn=np.mean(yellow[photo]),
        neutral=np.mean(iron[photo]),
        direction=orient,
        peak=np.percentile(rgbh[core], 95),
        n=len(x),
    )


def candidate(r, v):
    # A pitched roof can have negative curvature across the ridge. Require
    # curvature along BOTH fitted principal axes, roughness *after* removing
    # curvature, few smooth pixels and no long connected planar facet.
    if not (
        r[6] == 1
        and v["rough"] > 0.267
        and v["resid"] > 0.148
        and v["lap"] > 0.47
        and v["smooth"] < 0.335
        and v["flatfrac"] < 0.211
        and v["texture"] > 6.84
        and v["chop"] > 0.37
        and v["neutral"] < 0.345
        and v["n"] >= 14
        and v["peak"] > 3
        and 46 < v["bright"] < 185
        and v["dome"] > 0.011
        and v["bend"] > 0.024
    ):
        return False
    red, green, blue = r[5] >> 16, (r[5] >> 8) & 255, r[5] & 255
    warm = v["autumn"] > 0.37 and green - blue > 8 and red - green < 22
    shadow = (
        v["texture"] > 8.21
        and v["chop"] > 0.456
        and v["dome"] > 0.029
        and v["lap"] > 0.73
        and green - blue >= -1
        and green - red >= 3
        and v["peak"] > 7.03
        and v["direction"] < 0.56
    )
    return warm or shadow


class Cached(api.Native):
    def __init__(self, args):
        super().__init__(args.work / "native", args.fetch)
        self.extra = args.native

    def read(self, key, i, n):
        for folder in self.extra:
            path = folder / f"{key}-{i}-{n}.bin"
            if path.is_file() and path.stat().st_size == n:
                return path.read_bytes()
        return super().read(key, i, n)


def boxes(k, r, margin=1.8):
    path = np.array(r[1]).reshape(-1, 2) * 0.1 + np.array(k) * 1200
    lo = path.min(0) - margin
    hi = path.max(0) + margin
    for name, x, z in sorted({api.tile(a, c) for a in [lo[0], hi[0]] for c in [lo[1], hi[1]]}):
        for j in range(max(0, math.floor((lo[1] - z) / 38.4)), min(19, math.ceil((hi[1] - z) / 38.4))):
            for i in range(max(0, math.floor((lo[0] - x) / 38.4)), min(13, math.ceil((hi[0] - x) / 38.4))):
                yield name, i, j


def area(k, r, source, margin=1.65):
    path = np.array(r[1], dtype=float).reshape(-1, 2) * 0.1 + np.array(k) * 1200
    lo = np.floor((path.min(0) - margin) / 0.075).astype(int)
    hi = np.ceil((path.max(0) + margin) / 0.075).astype(int)
    image = np.zeros((hi[1] - lo[1], hi[0] - lo[0], 3), dtype="u1")
    for name, c, w in boxes(k, r, margin + 0.08):
        a, t = api.corner(name, c, w)
        u, z = np.round(np.array([a, t]) / 0.075).astype(int) - lo
        x0 = max(0, u)
        z0 = max(0, z)
        x1 = min(image.shape[1], u + 512)
        z1 = min(image.shape[0], z + 512)
        if x0 >= x1 or z0 >= z1:
            continue
        try:
            chip = source.chip(name, c, w)
        except FileNotFoundError:
            continue
        image[z0:z1, x0:x1] = chip[z0 - z : z1 - z, x0 - u : x1 - u]
    return image, path / 0.075 - lo


def metrics(img, p):
    valid = (img > 0).any(2)
    _, where = masks(p, img.shape[:2], 1.0)
    coverage = valid[where].mean()
    if coverage < 1:
        return {"coverage": coverage}
    y = cv2.cvtColor(img, cv2.COLOR_RGB2GRAY).astype("f4")
    dx = cv2.Sobel(y, -1, 1, 0) * 0.125
    dz = cv2.Sobel(y, -1, 0, 1) * 0.125
    q = where & (cv2.boxFilter(valid.astype("f4"), -1, (9, 9)) > 0.999)
    texture = np.abs(y - cv2.GaussianBlur(y, (7, 7), 1.34))[q]
    mag = cv2.boxFilter(np.sqrt(dx * dx + dz * dz), -1, (9, 9))
    # Veto smooth and coherent straight-edged regions, including small
    # patches of metal visible through a predominantly leafy outline.
    flat = q & (mag < 3.2)
    blobs = cv2.connectedComponentsWithStats(flat.astype("u1"))[2][1:, 4]
    grad = dx[q] + 1j * dz[q]
    power = np.maximum(abs(grad), 0.01)
    direction = abs(np.sum((grad / power) ** 4 * power * power)) / max(1, np.sum(power * power))
    low = np.mean(mag[q] < 5.1)
    return {
        k: round(float(v), 4)
        for k, v in dict(
            coverage=coverage,
            grain=np.median(mag[q]),
            quiet=low,
            flat=flat.sum() / q.sum(),
            blob=blobs.max(initial=0) / q.sum(),
            lines=direction,
            detail=texture.mean(),
            chop=np.mean(texture > 6),
        ).items()
    }


def dimensions(k, data):
    """Estimate a centre and two crown radii independently of roof extents."""
    path, lo, ground, h, im = data
    m, core = masks(path, h.shape, 1.0)
    s = h + ground
    z, x = np.indices(h.shape, dtype=float) + 0.5
    centre = np.array([np.mean(x[core]), np.mean(z[core])])
    top = np.percentile(s[core], 97.5)
    outer = np.ptp(path, axis=0) * 0.5
    reach = np.clip(np.min(outer), 2.5, 7.5)
    threshold = max(1.05, np.percentile(h[core], 85) * 0.185)
    weight = np.clip(1 + (s - top) / threshold, 0, 1) * (h > 2.2) * (s <= top + 0.68) * (0.18 + m * 0.82)
    weight *= np.exp(-((x - centre[0]) ** 2 + (z - centre[1]) ** 2) / (reach**2))
    fitted = np.array([np.average(x, weights=weight), np.average(z, weights=weight)])
    centre += np.clip(fitted - centre, -1.42, 1.42)
    a, c = centre
    floor = float(ground[int(c), int(a)])
    height = top - floor
    angle = np.arange(64) * math.pi / 32
    u, v = np.cos(angle), np.sin(angle)
    d = np.arange(0.75, 12, 0.5)[:, None]
    cols = (a + d * u).astype("i4")
    rows = (c + d * v).astype("i4")
    loss = (
        (s[rows, cols] > top + 0.68)
        | (s[rows, cols] < top - np.clip(0.33 * height, 1.82, 4.3))
        | (h[rows, cols] < 1.86)
    )
    behind = loss[1:] & loss[:-1]
    distances = np.where(behind.any(axis=0), behind.argmax(axis=0) * 0.5 + 0.75, 11.5)
    # Bound each ray by the opposite return so a tall neighbour cannot
    # consume the field. Preserve the two measured axes independently.
    pair = np.minimum(distances, np.roll(distances, 32) * 1.43)
    measured = np.array([np.percentile(pair[abs(axis) > 0.793], 51) for axis in (u, v)])
    # Avoid absorbing adjacent crowns at the same height.
    radius = np.maximum(1.82, np.minimum(measured, np.minimum(outer * 1.21 + 0.76, height * 0.999)))
    return [round(float(r), 2) for r in [*(centre + lo + np.array(k) * 1200), height, *radius, floor]]


def credible(metrics):
    return (
        metrics["coverage"] == 1
        and metrics["grain"] >= 6.65
        and metrics["quiet"] < 0.176
        and metrics["blob"] < 0.049
        and metrics["lines"] < 0.102
        and metrics["detail"] > 4.83
        and metrics["chop"] > 0.313
    )


def fingerprint(row, native, ring):
    # Only the complete inner image is required. Missing pixels outside
    # the plan are allowed, as neighbouring TIFF blocks may not be cached.
    _, mask = masks(ring, native.shape[:2], 1)
    h = sha256(json.dumps(row, separators=(",", ":")).encode())
    h.update(native[mask].tobytes())
    return h.hexdigest()[:32]


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("city", type=Path)
    parser.add_argument("work", type=Path)
    parser.add_argument("--native", type=Path, action="append", default=[])
    parser.add_argument("--fetch", type=int, default=0, help="Maximum additional bytes of native imagery")
    parser.add_argument(
        "--scan", action="store_true", help="Audit all synthetic inferences. Does not certify any new removal."
    )
    args = parser.parse_args()
    source = Cached(args)
    manifest = json.loads(REVIEWED.read_text())
    allowed = {((i, j), fid): code for i, j, fid, code in manifest}
    keys = keyed() if args.scan else sorted({k for k, _ in allowed})
    hits = []
    audit = []
    for key, r in scan(keys):
        owner = (key, r[0])
        if not args.scan and owner not in allowed:
            continue
        data = fields(args.city, key, r)
        values = measure(data)
        if values is None:
            continue
        v = {k: round(float(x), 4) for k, x in values.items()}
        if not candidate(r, v):
            continue
        rgb, ring = area(key, r, source)
        photo = metrics(rgb, ring)
        passed = credible(photo)
        code = fingerprint(r, rgb, ring) if passed else None
        verified = passed and code == allowed.get(owner)
        audit.append([key, r[0], v, photo, verified])
        if args.scan:
            cv2.polylines(rgb, [np.rint(ring).astype("i4")], True, (255, 96, 0), 1, cv2.LINE_AA)
            cv2.imwrite(str(args.work / f"{r[0]}.png"), rgb[:, :, ::-1])
        elif verified:
            hits.append([key, r, dimensions(key, data)])
            del allowed[owner]
    print(
        len(audit),
        "coarse candidates,",
        sum(credible(q[3]) for q in audit),
        "native passes,",
        source.used,
        "bytes fetched",
    )
    (args.work / "tree-audit.json").write_text(json.dumps(audit, separators=(",", ":")))
    if args.scan:
        return
    if allowed or len(hits) != len(manifest):
        raise ValueError(f"Missing or changed source. Inspect: {list(allowed)[:12]}")
    (args.work / "crowns.json").write_text(json.dumps(hits, separators=(",", ":")))


if __name__ == "__main__":
    main()
