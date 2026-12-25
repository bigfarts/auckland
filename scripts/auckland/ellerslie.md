# Wilkinson Road and the SH1 merge

An archived motorway ramp curved through NZ Building Outlines 3917149.
The normal overlap check removed a real, occupied roof. The mapped
road axis and the 2024 aerial both pass outside the loading bay. The
two halls, their covered yard and the raised platform are now separate
surfaces over one unchanged plan with a projected area of 3,837.5 m².

The [2024 laser survey](roof-primary.md#inputs) covers both the road
and the building. Tile BA32_4512 includes two strips (2390 and 2490).
Within the outline inset 2 m, 61,920 echoes have building class and
two have ground class. The remaining 275 are low or high noise.
The [2024–25 aerial](https://data.linz.govt.nz/layer/121752-auckland-0075m-urban-aerial-photos-2024-2025/)
on BA32_1000_4512 supplies the markings, roof edges, plant spacing,
edge of paving and canopy position. Both surveys come via LINZ
under CC BY 4.0. See [credits](../../public/credits.txt).

## Fit

The origin is NZTM E 1761558, N 5914182.9. The unit vector along
the frontage is proportional to (72.7, −53.3) in easting and northing.
The second axis points toward the ramp. Elevations are NZVD2016 metres.

* The 39.79 m western section rises to an outer parapet at 37.64 m.
  Three rows of five projections stand above the membrane. A 47 mm
  concealed overlap prevents cracks between the two roof heights
  after independent coordinate rounding on the skyline.
* Beyond the step, two shallow pitches meet at roughly 40.12 m.
  The southern fascia rises above the front sheet to 40.33 m.
  Three large raised vents sit near the ridge. A canopy over the
  yard falls from about 34.84 to 34.39 m. The floor beneath it
  interpolates between the exposed approaches. A second, short
  cover is over a platform about 1.1 m above the yard.
* The ramp and main carriageway share a transverse axis through
  the final 14 spans. Each carries the measured crossfall to the
  common seam and continues through the same two outside edges
  of the four-lane road. The retaining face holds the approach
  across the full terrain cut. The last centimetres of terrain
  clearance below the prior shoulder are for interpolation.
* The loading plant, roller doors and wall joints are inferred.
  Neither the number of doors nor the exact finishes can be read
  from the shaded aerial. The two long housings beside the low hall
  have unclassified returns. Their use and permanence are unknown.

The adjustments require a match to the stored outline, two road records,
three archived motorway spans or the complete signed skyline position
block as appropriate. A new export needs a fresh check.

## Replay

Run from the repository root. The first two tests use the shipped
data. For a full replay, put BA32_4512.laz in a local working
directory and use Python with NumPy, Shapely 2, laspy and lazrs.

```sh
node test/motorway-banks.mjs
node test/ellerslie.mjs
python3 scripts/auckland/ellerslie.py "$LAS/BA32_4512.laz" "$WORK/lot.json"
node test/ellerslie.mjs "$WORK/lot.json"
```

The comparisons below use measurements from the survey that guided
the fit. They include the canopy, parapets, equipment and first
returns on wall faces. The roof sample has a 64 cm inset from the
broad outline. The road samples include only ground-class strikes
in narrow bands around the painted lanes. The archived road baseline
uses the stored station data without the corrections.

| Surface | Samples | Within 15 cm | Median absolute vertical error |
|---|---:|---:|---:|
| Ramp before | 3,742 | 1,827 | 15.4 cm |
| Ramp after | 3,742 | 3,739 | 2.4 cm |
| Through lanes before | 12,386 | 12,145 | 5.3 cm |
| Through lanes after | 12,386 | 12,345 | 3.0 cm |
| Exposed apron | 2,946 | 2,926 | 2.4 cm |
| Walking roof | 68,290 | 65,552 | 2.0 cm |
| Packed roof | 68,290 | 65,549 | 2.0 cm |

The geometry test also casts vertical rays through the lanes, checks
the opening from below and tests the walk in both directions. It
samples the built terrain behind the wall at both mesh spacings,
the 22 collision shapes and representative blocking points, plus the shadow volume under the canopy.
