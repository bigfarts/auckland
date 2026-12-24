# Measuring roof courses in the native aerial survey

The optional layer adds observations for buildings outside the original appearance
survey. It uses LINZ Auckland 0.075 m urban aerial imagery (2024, layer 121752),
NZ Building Outlines and Auckland Council LiDAR via LINZ, CC BY 4.0.
Source plans and building-use joins also include © OpenStreetMap contributors,
ODbL. Coordinates are NZTM2000 metres relative to E 1756000, N 5919600, with
positive Z toward the south.

## Reproduce offline

Use the normal Python survey environment and Node from the application root.
The generator reads the existing Auckland-data sheets and outlook pages. The
Python step requires the local `heights` and `ortho60` caches, as well as
the 2024 LINZ native RGB blocks. No browser request or runtime preprocessing
is needed.

```sh
python3 scripts/auckland/architecture-native.py CITY /tmp/measurements.json CACHE1 CACHE2 IMAGE.tiff
node scripts/auckland/architecture-native.mjs /tmp/measurements.json /tmp/native.js /tmp/report.json
cmp /tmp/native.js src/auckland/architecture-native-data.js
python3 test/architecture-native.py
node test/architecture-native.mjs /tmp/report.json
```

Pass any number of cache directories or complete GeoTIFF paths. Directories
can contain the `KEY-OFFSET-BYTES.bin` byte ranges used by
`architecture-appearance.py` or complete `KEY.tiff` files. The native images
are the RGB GeoTIFFs identified by `SOURCE_URL` in that script.
`architecture-native-blocks.json` records the exact input tiles. Indices are
row-major 512-pixel blocks, 13 across, in the highest resolution TIFF page.
`"*"` selects all 247 blocks. For a range cache, each source needs its first
65,536 bytes and the bytes at the recorded tile offsets and counts. Missing
imagery fails the run. The original appearance blocks are deliberately excluded.

When extending the manifest, check the report and compare the generated module
before replacing the checked-in copy. Regenerate after a change to affected
building outlines, roof geometry or AKV2 pages. The generator clears the previous
supplement in its own process, preserving the original appearance table. The
optional report and `measurements.json` are offline diagnostics. The viewer uses
only the small generated JS module.

## Interpreting the evidence

* The existing 64-pixel Hann detector is evaluated every 13 pixels. Overlap
  improves coverage. It does not count as independent confirmation. Candidate
  ends must be separated by 5.7 m, including the high-pass filter support.
* A course has to agree with the local laser gradient and plan axes. A narrow
  sheet can fold across the sampling limit and look like a tile course. Reject
  substantial out-of-band energy and directions compatible with the folded
  61-crest reference scan. The restricted long-run band leaves uncertain rib
  profiles unchanged. The type is a surface pattern, not evidence of substrate,
  manufacturer, age or exact sheet profile.
* A separate blind comparison partitions each outline by the longest supported
  direction before spectral selection. It does not participate in the fit.
  Its two independent labels, angular discrepancy (modulo 90°) and relative
  spacing difference describe internal agreement. They are not ground-truth
  material labels.
* The second pass verifies both live street triangles and the archived roof.
  At least 80% of the detected positions must align to within 10° in each
  representation, now modulo 180°. This catches misaligned hips even when
  the plan is convincing. The archived span also requires exact owners, base,
  wall ring and swatch, complete active roof triangles and plan-area agreement.
* The 60 cm whole-roof colour and its deep core must support the native samples.
  Reject strong shadows, mixed colours and vegetation. Apply the existing
  `roofColour` transform to stable changes. Walking geometry, distant roof
  attributes and the indirect lighting grid read the same result.
* `nativeRoofs` stores signed millimetres and optional cross-rib orientation
  and colour. A reserved U band in `archIron` separates the measured map
  frequency from the panel coordinates. It adds no samplers,
  attributes or shader variants. The generator limits the plan diameter so
  the unscaled U never crosses into an adjacent band. Tiles follow the
  measured slope with a row repeat in metres. Distant tile roofs keep the
  shared aerial shading and skip steel highlights. Packed corrections only
  touch verified roof attribute ranges and require the original XYZ digest.

## Folded steel shading

For measured metal spacing within 5% of 190 mm, the close roof shader
estimates the surface normals from a trapezoidal profile. The dimensional
reference is the [Metalcraft MC760 drawing](https://www.metalcraftgroup.co.nz/media/544146/loadspan-and-fixing-tables-mc760_19sept25.pdf).
A nominal period has a 25 mm flat crest, 65 mm base and a 29 mm rise.
The four repeats per sheet scale together to the observed pitch so that
fasteners and laps stay on the crests. This is an approximation. The imagery
cannot establish the installed product, fastener positions or exact rib shape.
Unmeasured roofs and other pitches retain the scanned corrugated normals.

The normal calculation integrates the sloping faces over a pixel. Run
`node test/folded-iron.mjs` in a WebGPU-capable environment to check the
shader against height differences across the same footprint, from a
quarter of a millimetre up to a whole sheet.

## Scan registration and response

The 61-cycle normal scan has a fundamental crest at phase 0.0217,
including the half-texel offset. Five-rib sheets use the analytic crest
at phase zero. The walking shader registers the side laps and screw
grid to these centres. Use ten scan cycles per nominal 762 mm sheet
on ordinary corrugation and four on measured wide ribs. The 75 mm
imagery cannot resolve the common 76 mm profile. Sheet and fixing
layouts are modelled, including where a rib spacing was measured.

On the 190 mm family the shader averages projected **unit** normals,
retaining the 29/20 slope on a fully resolved web. It also removes
72% of the first colour harmonic inherited from the corrugated scan
while that harmonic remains resolved. The source scan still supplies
paint variation and wear. Reproduce the colour coefficients, crest
phase and calibration with the [native samples and packed report](architecture-tile-relief.md).

```sh
python3 -B scripts/auckland/architecture-sheet-check.py "$OUT"/courses.json "$OUT"/samples.npy
node test/architecture-sheet-finish.mjs
```

At least five stable interior windows with slope above 0.055 were
available on 16 measured roofs inside the folded pitch range, giving
841 photo windows. The model uses the same Fourier bands, headings,
lighting and aggregation as the tile study, with the local scan averaged
over an approximate 75 mm pixel footprint. It compares diffuse shading
on the roof plane. Glare, fasteners, larger weathering fields and camera
post-processing are outside this calculation.

| Median per roof | Rib power | Row / rib ratio | High-pass RMS / grey |
| --- | ---: | ---: | ---: |
| Native imagery | 0.570 | 0.121 | 0.72% |
| Earlier profile | 0.893 | 0.013 | 1.20% |
| Revised profile | 0.832 | 0.033 | 0.72% |

The revised RMS was closer on 11 of 16 roofs. These are calibration
samples. The shared profile remains more strongly directional than the
reference and the model's contrast varies less between roofs.
