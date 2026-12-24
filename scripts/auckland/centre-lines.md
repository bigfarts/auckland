# Local street centre lines

The packed [Auckland Council 2024–25 urban survey via LINZ](https://data.linz.govt.nz/layer/121752-auckland-0075m-urban-aerial-photos-2024-2025/) and OpenStreetMap roads are credited in public/credits.txt. The local pass samples that imagery at 60 cm. No photographs or new requests are needed while walking.

The previous generator used the bright ridge to locate each painted section along its way and followed the mapped road axis across its width. The lateral fit subtracts the local asphalt gradient and uses the weighted centre of the ridge. For a continuous stripe it fits a local line every 7.5 m or less, limiting sudden bends. A short dash gets a single offset. Unstable evidence keeps the map position. Long lines approach the shared axis at sheet cuts.

The same packed vertices feed the projected and distant canvases. There are 12,865 solid sections and 12,288 dashes on 612 sheets. The set of detected strokes is unchanged. The packed module grows by 5,548 bytes. This survey covers local roads classified 6–8. Other collectors have a separate pass. Road geometry, markings under a canopy and imagery dates can all disagree with current conditions.

## Reproduce

Use Python 3.11 with NumPy, OpenCV, Shapely, SciPy, Pillow, requests and tifffile. The model check only needs the existing packed sheets and detail pages. Omit `--check` to write the module. The optional audit writes a local comparison file in the working directory you specify.

```sh
mkdir -p screens/line-review
python3 scripts/auckland/centre-lines.py --check --audit screens/line-review/lines.json
python3 test/centre-line-fit.py
node test/centre-lines.mjs
python3 scripts/auckland/centre-line-audit.py screens/line-review/lines.json screens/line-review/cache --fetch
```

The last command requests the catalogue and approximately 124 MB of public TIFF ranges from LINZ on a cold cache. Drop `--fetch` to require a populated cache. The sampler draws 200 solids and 200 dashes on distinct ways, keeping the complete check window inside a native block. It measures the lateral offset to the brightest consistent peak across 25 profiles at each original stroke midpoint. Sixteen samples had inadequate support. The other 384 gave these absolute lateral differences.

| Stroke | Visible | Original median | Fitted median | Originally over 25 cm | Fitted over 25 cm |
|---|---:|---:|---:|---:|---:|
| Solid | 188 | 20.7 cm | 3.9 cm | 70 | 11 |
| Dash | 196 | 15.8 cm | 3.1 cm | 64 | 3 |

This compares two resolutions of the same capture. It tests the alignment of visible ridges and cannot establish absolute geodetic accuracy, completeness or whether paint has since changed.

## Street-level checks

Viewer coordinates are local NZTM offsets in metres followed by yaw and pitch in radians. Each pose looks ahead at a native audit sample.

| Street | Pose |
|---|---|
| Aintree Avenue | `[2150.4087,13325.8107,-0.3135,-0.135]` |
| Kibblewhite Avenue | `[22656.8394,4861.077,-0.4825,-0.135]` |
| Arimu Road | `[16517.6333,22325.8957,-2.7463,-0.135]` |
| Fratley Avenue | `[12492.5743,4429.4618,-1.0347,-0.135]` |
| Argento Avenue | `[16226.2346,12652.1615,-2.0182,-0.135]` |
| Stapleford Crescent | `[-1018.887,-15690.6971,2.3704,-0.135]` |
