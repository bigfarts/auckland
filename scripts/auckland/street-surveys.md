# Shared street survey rasters

Several offline measurements use the same Auckland 2024 LiDAR surface
and ground models. The viewer reads the resulting compact measurements.
It never downloads these rasters. They are unnecessary for serving the
app or publishing the repository to Pages.

The [manifest](street-surveys.json) covers 198 NZTM2000 sheets. It keeps
13 complete pilot sheets and adds selected 512 m blocks from 185 sheets.
Selection starts with the [primary roof blocks](roof-primary-blocks.json)
and includes blocks with at least three additional candidate dwellings
in the planning survey. The manifest is the frozen list used for replay.
Coverage has gaps, especially in rural areas. A blank cell cannot verify
an empty plot.

Install NumPy, Rasterio and Requests in a Python 3 environment. Use an
empty local directory outside version control. Allow several GB per
layer. The first run needs internet access to the public LINZ collections
credited in [the viewer](../../public/credits.txt).

```sh
python3 scripts/auckland/street-surveys.py "$SURVEY" --jobs 2
python3 test/street-surveys.py "$SURVEY"
```

* `--layers dsm` retrieves only surface heights. Use `--layers dem` for
  the terrain. Files are `dsm/<sheet>.tiff` and `dem/<sheet>.tiff`.
* `--only BA31_10000_0504 BA32_10000_0301` restricts a run to named sheets.
  Rerunning skips completed files. Use a new directory if the manifest
  changes or if local files were altered.
* Pass `--prior` with the directory populated by
  [roof_primary_blocks.py](roof_primary_blocks.py) to reuse overlapping
  DSM byte ranges. The test accepts the same switch for a pixel comparison.
  Without a directory the test checks the manifest and earlier coverage.

Each sheet has 4,800 columns and 7,200 rows of 1 m float32 elevations
in NZVD2016. The local origin is 1,756,000 m east, 5,919,600 m north.
The positive z axis points south. Use the pixel centre for sample
locations. The internal TIFF grid has 10 columns and 15 rows of blocks,
numbered from zero across each row. The outer blocks can be partial.
For selected blocks, the script retains the compressed native pixels
without resampling. Where both survey parts occur on one sheet it fills
Part 1 gaps with Part 2, writes a lossless mosaic and verifies the
decoded cells. Unrequested cells and holes keep the NoData value
`-9999`. Check both layers before subtracting ground from surface.
