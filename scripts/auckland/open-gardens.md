# Open ground between homes

A shared title edge is a possible location for a garden screen. The original viewer filled unmeasured side and rear divisions with 1.54–1.83 m timber and seeded clipped hedges along some house fronts. The new survey shortens those two kinds of inferred screen where the 2024 surface and 2024–25 aerial agree on open ground. It leaves measured panels, registered screens, mapped fences, street approaches, surveyed gates and measured planting in their existing systems.

## Reproduction

Use the same [198 surface and ground sheet pairs](street-surveys.json) and [orthophotos and point sources](frontage-edges.md) as the frontage survey. The CC BY 4.0 sources and modifications are recorded in [credits](../../public/credits.txt). No new aerial or laser data are shipped to the browser.

BASELINE points to the Auckland viewer at revision 5f794054, including Auckland-data. SURVEY contains the dsm and dem folders from [street-surveys.py](street-surveys.py). OUT is a working directory. Use Node with the viewer dependencies and Python with NumPy, OpenCV, Rasterio and Shapely. For a new survey, omit `--check`. The Node test also runs without the intermediate garden rows.

```sh
node --max-old-space-size=512 scripts/auckland/garden-rows.mjs "$BASELINE" > "$OUT/gardens.jsonl"
python3 scripts/auckland/open-gardens.py "$SURVEY" "$OUT/gardens.jsonl" --check
node test/open-gardens.mjs "$OUT/gardens.jsonl"
node test/frontage-conflicts.mjs
node test/frontage-returns.mjs
node test/yard-survey.mjs
node test/vegetation-frontage.mjs
```

## Measurements

For each unmeasured shared chord, sample every 40 cm or closer. Require a low band across 1.24 m, both shoulders below 41 cm and little crossfall. Reject persistent light or dark photographic seams. These can reveal a fence the metre surface missed. Trim inwards to quarter metres. Retain only at least 3.1 m at an end or 4.25 m in the middle. Reject cuts within 1.25 m of an end unless the evidence continues all the way. A page signature checks each affected ten-byte parcel record. The physical pass subtracts these intervals after the existing crossing and building checks. Plant clearance against the original side line remains conservative.

For each eligible seeded hedge, reproduce the house frame, width and random sequence used by the walking solver. Sample three stations per plant along its expected line. Require at least four adjacent plants with consistently low ground across the centre and no deep shade or dark green crown. Use the same clear band for lower inferred borders and window beds, to avoid filling the released space with more plants. The temporary exclusions end before any subsequent specialist garden passes. A page-local 32-bit key checks the house ID, plant count and both ends rounded to centimetres. No key collides in this source list. A future collision is possible.

The 922 pages cover 23,197 intervals on 22,139 unmeasured divisions, including 4,931 full spans. The combined length before the other cuts is about 204 km. There are 155,678 excluded candidate plant centres across 18,650 inferred rows. Those counts precede building, vehicle, path, stem and fixture clearances. Many candidates would already have been clipped. Neither type of record establishes access rights. Narrow wire, low edging, vegetation under taller growth and later changes can remain unresolved.

## Classified point checks

The optional comparison uses SciPy, laspy and lazrs with native 480 × 720 m [point files](roof-primary.md). Keep the named control tiles separate from the four calibration tiles BA31 3250, 3548, 4931 and BA32 2202. Pass the control files after the other arguments to the Python command above using `--control`. The control set has the following indices.

| Sheet | Tiles |
| --- | --- |
| AZ31 | 4941, 4942 |
| BA31 | 2734, 2735, 2832, 3119, 3631, 3632, 3742, 4238, 4750 |
| BA32 | 4218, 4301, 4303, 4532 |
| BB32 | 0531, 0627, 0631 |

Compare bins of up to one metre along each candidate. A bin is raised if a non-ground return is 0.45–3.25 m above nearby classified ground within 64 cm of the centreline. Of the 18 control files, 17 contained eligible samples.

| Class | Raised bins on source lines | Raised bins in proposed removals | Removed intervals with fewer than 40% raised bins |
| --- | --- | --- | --- |
| Shared divisions | 81,286 / 102,217 | 5 / 1,060 | 145 / 145 |
| Seeded hedge rows | 4,193 / 7,444 | 36 / 1,471 | 226 / 229 |

The grids and points come from the same campaign. These are checks against the underlying returns. The three less consistent hedge intervals and any current planting changes require further evidence.

## Linked street fronts

Curved street fronts use a series of short surveyed chords. A house can use part of a chord or approach it in reverse. A separate pass applies the shared-division test to linked chords up to 31.75 m long. Skip previously measured screens, heights and planted strips. Each accepted opening stops at the bounds of its own chord.

```sh
python3 scripts/auckland/open-gardens.py "$SURVEY" --curves --check
node test/curved-gardens.mjs
```

There are 12,868 clear intervals on 12,561 chords across 786 pages, covering 80.3 km before fitting. The viewer checks both endpoints against the fitted wall plane and applies the opening after driveway, gate and building cuts. The original planting exclusions remain in force, so a cleared screen cannot be replaced by a generated hedge. A letterbox stays at its gate with a freestanding post where needed. The Node checks compare original and updated pedestrian approaches at both walking levels.

The same 18 point files can be passed with `--control`. Sixteen contain relevant samples. Of 12,412 source bins, 7,541 had a raised return. The 73 proposed gaps contained 451 bins with ground coverage in every bin. Two bins had raised returns. Every gap had fewer than 40% raised bins. This measures location and height evidence only.
