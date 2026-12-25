# Lloyd Elsmore Hockey Stadium

The existing footprint for LINZ 4063808 on 11_4 clips one side of
the double gable. Its industrial shell obscures the frontage. Keep the
source intact in the survey archive. Match that row, its immediate
neighbours and seven OpenStreetMap paths before correcting its placement.
Preserve the source name. In the packed skyline only the original 189
vertices beginning at 4560 may be replaced, after a full position check.

## Evidence

* [Sika NZ's November 2023 project reference](https://nzl.sika.com/dms/getdocument.get/70679f29-af3d-4497-8f39-9b209fe7e017/2023%20-%20Pakuranga%20Hockey%20-%20Project%20Reference%20-%201123.pdf)
  shows the entrance gable, long glazed bays, raised bridge, pale block
  parapets, blue piers, cast sockets and white concrete stair nosings.
* [Poligras](https://poligras.squarespace.com/news/hockey-zero-comes-to-auckland)
  shows the projecting cross gables, aisles and open recess between
  the banks of concrete seating. The [club facilities page](https://akhockey.org.nz/about-auckland-hockey/facilities/)
  identifies the grounds. No photography or logos are distributed.
* LINZ [2024 laser survey](field-frames.md#replay), tile BA32_4528,
  locates the roof, tiers, balcony and two separate elevated approaches.
  [Urban orthophotos, 2024–25](https://data.linz.govt.nz/layer/121752-auckland-0075m-urban-aerial-photos-2024-2025/)
  corroborate the recess, central roof strips, abutments and paved court.
  These are the same survey products used elsewhere in the viewer.

The blue turf's long axis points towards the entrance. Shift its origin
45.966 m towards the other turf. Fit the upper envelope of the three
steep ridges and the shallow porch. The fitted peak heights are 21.993
and 22.001 m NZVD2016, with transverse crests at −7.790 and +7.810 m.
The former small rooftop box falls directly on the unbroken main ridge.
At its old location no return exceeds 22.13 m. The western roof strip
rises above the steep slope. The eastern one follows it. The glazing
divisions, colours, downpipes, trim profiles, vent shape, rear-wall
finish and treatment beneath the steps remain approximations.

The two mapped paths and the sloping spans above them have independent
heights. The 18.72 to 26.14 m entrance span follows OSM 1182155691.
Its exact older bridge packet had a height of 10.47 to 10.53 m,
on the lower path. The public deck now descends from 13.555 to 12.935 m,
then follows the planted ramp down alongside 1182155690. The narrower
opposite span reaches the existing bank. The six concrete seat tiers
rise by about 0.40 m with intermediate stair treads in the aisles.
Keep the east foot of the seating approximately 0.17 m inside its
surveyed extent to preserve the full width of the through path.
The rear handrail and soffit profiles are inferred. The interior is closed.

## Replay

Place `BA32_4528.laz` in `$LAS` as described in [turf lights](turf-lights.md).
The replay uses laspy with lazrs, NumPy, Shapely, SciPy and the existing
survey helpers. It does not fetch data.

```sh
node test/lloyd-stadium.mjs
node test/turf-lights.mjs
node test/team-areas.mjs
node test/dugouts.mjs
node test/architecture-returns.mjs
python3 scripts/auckland/lloyd-stadium.py "$LAS"
```

The JavaScript check rebuilds all three walking levels and the real
packed block. It casts 10,350 vertical rays per level and tests 11,587
walker positions, including both edges of the mapped walks, the lower
crossings, the entrance ramps and the upper deck.

The Python comparison uses the highest intersected model surface at
each 2024 return. Missing intersections count as failures in the
15 cm column. Median errors use intersected samples only. This checks
agreement with the same survey that informed the model. Photographs
independently check the shape and use of the spaces.

| Surface | Within 15 cm before | Within 15 cm now | Median error now |
| --- | ---: | ---: | ---: |
| Roof, walking | 1,600 / 5,259 | 4,888 / 5,259 | 3.2 cm |
| Roof, packed | 1,641 / 5,259 | 4,971 / 5,259 | 3.2 cm |
| Both banks, walking | 0 / 2,233 | 1,774 / 2,233 | 4.8 cm |
| Both banks, packed | 0 / 2,233 | 1,694 / 2,233 | 5.2 cm |
| Entrance, walking | 11 / 529 | 515 / 529 | 5.4 cm |
| Entrance, packed | 0 / 529 | 513 / 529 | 6.3 cm |
| Rear span, both | 0 / 103 | 91 / 103 | 2.5–2.8 cm |

The distant mesh retains the six seat levels and simplifies the
intermediate risers. Unresolved returns around the folded roof edges,
railings and tree canopy are included in the totals.
