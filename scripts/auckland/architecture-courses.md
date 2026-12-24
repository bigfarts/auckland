# Additional measured roof courses

These records extend the [native imagery survey](architecture-native.md)
using 2024–25 LINZ Auckland urban aerial imagery (121752),
Auckland Council 2024 LiDAR via LINZ and NZ Building Outlines, CC BY 4.0.
The plans also include © OpenStreetMap contributors, ODbL. Each match
describes a visible repeat across sheet ribs or down tile courses. A
surface pattern cannot establish the manufacturer's profile, age or the
material beneath it. The [tile relief comparison](architecture-tile-relief.md)
uses native windows from this survey to calibrate the shared material.

## Inputs and workflow

Use the existing `Auckland-data` archive, both 1 m elevation layers in the
[shared survey cache](street-surveys.json), and the RGB GeoTIFFs under
[the LINZ imagery collection](https://nz-imagery.s3.ap-southeast-2.amazonaws.com/auckland/auckland_2024_0.075m/rgb/2193/collection.json).
Each source is `KEY.tiff`. Either use complete TIFFs or cache the first
16,384 bytes and the specified blocks as `KEY-OFFSET.bin` in `RGB`.
[The 7.5 cm manifest](architecture-courses.json) contains 971 additional
native 512-pixel blocks on page zero, indexed from zero in row-major
order with 13 across. [The 15 cm manifest](architecture-overview.json)
contains 13,249 blocks from page one, with seven across. Other than
the header, cache exact TIFF tile offsets and byte counts. The
[density supplement](architecture-density.md) adds a third manifest of
overview blocks. The same cache can be reused for different surveys.
Additional cache directories can follow `RGB`.

Run from the repository root with Node, Python, NumPy, SciPy, Shapely,
OpenCV, rasterio, tifffile and requests. The processing commands do not
download imagery or require a browser.

```sh
python3 -B scripts/auckland/architecture-courses.py "$SURVEY" "$OUT"/native.json "$RGB"
python3 -B scripts/auckland/architecture-overview.py "$SURVEY" "$OUT"/overview.json "$RGB"
python3 -B scripts/auckland/architecture-overview.py "$SURVEY" "$OUT"/density.json "$RGB" \
  --manifest scripts/auckland/architecture-density.json
node scripts/auckland/architecture-native.mjs "$OUT"/native.json "$OUT"/courses.js \
  "$OUT"/courses.json --courses --overview "$OUT"/overview.json --density "$OUT"/density.json
cmp "$OUT"/courses.js src/auckland/architecture-courses-data.js
python3 -B test/architecture-courses.py
python3 -B test/architecture-native.py
node test/architecture-native.mjs "$OUT"/courses.json --courses
```

The independent check below covers the original overview selection.
Use the [additional check](architecture-density.md) for the density sample.
Both select previously unused 7.5 cm chips after packing.
The first command emits the required `[KEY, OFFSET, BYTES]` ranges.
Populate those in `RGB` before running the second command.

```sh
python3 -B scripts/auckland/architecture-course-control.py "$SURVEY" \
  "$OUT"/courses.json "$RGB" --ranges "$OUT"/controls.json
python3 -B scripts/auckland/architecture-course-control.py "$SURVEY" \
  "$OUT"/courses.json "$RGB"
```

## First two manifests and limitations

The native path uses separate ground and surface grids at their actual
centres and retains the previous spectral gates. The 15 cm path considers
tile courses only. The same 4.8 m Hann window now spans 32 pixels. Reject
near-Nyquist components and replicated 2D spectra compatible with either
a different longitudinal course or transverse rib widths, including tight
corrugations. Require a coherent sloping laser plane, two independent
estimates separated by 5.7 m and support on the actual roof axes.
A candidate also has to match the existing colour, plan, skyline and
walking mesh. At least 80% of the observations must agree in direction
to within 10 degrees in both meshes. Existing material evidence and
independent colour surveys take precedence. No colour is changed.

Of 75 native proposals, 49 passed both mesh checks. They add 31 tiled
and 18 ribbed roofs. Of 868 overview proposals, three already had native
proposals and 588 passed all checks. This adds 637 matches on 218 pages.
Before the change, 256 of those used a different seeded covering. In 386
matches a blind estimate was possible at both ends of the roof. All 386
agreed on type. Those ends still share the same imagery and plane survey.

For a higher-resolution check, shuffle the accepted overview cases with a
fixed seed and exclude roofs touching native blocks in the fitting set.
Use only sheets in the input catalogue, up to 47.5 MB of additional blocks.
The resulting sample covers 88 roofs on 151 blocks. The stricter native
detector could resolve 65, all as tile courses. The median absolute spacing
difference was 2 mm, the 90th percentile 8.6 mm and the maximum 29 mm.
The other 23 were unresolved. Considering spectral clusters alone, without
the full quality checks, 79 showed tile evidence only, six showed both,
two showed rib evidence only and one showed neither. The two potential
disagreements remain in the report. The sample did not decide which
matches to publish. Both resolutions derive from the same image flight.
These checks measure internal consistency and cannot establish the
accuracy of unsampled roofs.
