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

## Upper approaches

Use the same stadium frame and BA32 4528 returns for both landings.
The aerial pixel centres are in NZTM2000. Subtract 1,756,000 from
easting and subtract northing from 5,919,600 to get the viewer's
horizontal coordinates. Project onto the local stadium axes.

* In the 7.5 cm ortho, trace the rear pad from −37.16 to −29.08 m
  along the centreline and from −2.96 to +3.18 m across it. Its
  short, narrower lip meets the bridge at −28.76 m. The 429 returns
  inside the rectangle have a median elevation of 12.325 m. The
  rear portion is nearly level and the front slopes into the bridge.
  Three round projections have similar highlights and shadows. The
  first two have six and two returns above 12.78 m respectively. Both
  reach about 13.3 m. The third shows no elevated return, so its
  height is an estimate from its appearance. Their use, construction
  and exact trim are unknown.
* At the entrance the surrounding gallery is about 31 cm below the
  central plinth. Two shots under the eave at transverse coordinates
  −2.631 m and +2.565 m read 13.434 and 13.398 m. Neighbouring shots
  2.507 and 2.852 m from the centreline read 13.534 and 13.249 m.
  Use two equal rises with an estimated 28 cm intermediate tread.
  The exact corners are hidden by the eave.
* At the eastern landing, Sika's entrance photo shows two pale
  returns with rails. The independent fits on either side use 16 and
  20 points. Their median offsets along minus absolute across are
  23.43 and 23.36 m. The shared 45° layout starts at 25.13 m and
  meets the outer banks at 28.47 m. The final turn under the
  planting, rear of the parapets, planting bed finish and rail
  brackets are estimates. The lower concourse follows the aerial
  outside the rising banks.
* Keep all three original stems and their crown family. Fit the
  heights and spans without merging the neighbouring crowns. Four
  further local peaks coincide with smaller crowns in the summer
  ortho. Each of the seven centres has 32–67 class 5 samples above
  13.65 m within 1.4 m. The walking tree tops are within 28 cm of
  the local 97th percentiles. Their exact species, shapes and the
  bases hidden beneath foliage are inferred.

## Replay

Place `BA32_4528.laz` in `$LAS` as described in [turf lights](turf-lights.md).
The replay uses laspy with lazrs, NumPy, Shapely, SciPy and the existing
survey helpers. It does not fetch data.

```sh
node test/lloyd-stadium.mjs
node test/lloyd-grove.mjs
node test/turf-lights.mjs
node test/team-areas.mjs
node test/dugouts.mjs
node test/architecture-returns.mjs
python3 scripts/auckland/lloyd-stadium.py "$LAS"
```

The JavaScript check rebuilds all three walking levels and the real
packed block. It casts 10,350 roof rays and 1,423 approach rays per
level. Of 50,033 walker positions, 37,096 cross the whole route
in both directions from the rear pad, past the lounge on either
side and down the long ramp. The other checks cover the mapped
walks, lower crossings, seats and landings. The grove check places
the real foliage vertices above the walk, with at least 2.31 m
clearance over its central 2.38 m at every detail level.

The Python comparison uses the highest intersected model surface at
each 2024 return. Missing intersections count as failures in the
15 cm column. Median errors use intersected samples only. This checks
agreement with the same survey that informed the model. The former upper pad has only a terrain surface,
which falls outside this building-only comparison. Photographs
independently check the shape and use of the spaces.

| Surface | Within 15 cm before | Within 15 cm now | Median error now |
| --- | ---: | ---: | ---: |
| Roof, walking | 1,600 / 5,259 | 4,888 / 5,259 | 3.2 cm |
| Roof, packed | 1,641 / 5,259 | 4,971 / 5,259 | 3.2 cm |
| Both banks, walking | 0 / 2,233 | 1,774 / 2,233 | 4.8 cm |
| Both banks, packed | 0 / 2,233 | 1,694 / 2,233 | 5.2 cm |
| Entrance, walking | 11 / 529 | 515 / 529 | 5.4 cm |
| Entrance, packed | 0 / 529 | 517 / 529 | 5.6 cm |
| Upper pad, walking | 0 / 429 | 423 / 429 | 3.0 cm |
| Upper pad, packed | 0 / 429 | 420 / 429 | 3.5 cm |
| Rear span, both | 0 / 103 | 91 / 103 | 2.5–2.8 cm |

The distant mesh retains the six seat levels and simplifies the
intermediate risers. Unresolved returns around the folded roof edges,
railings and tree canopy are included in the totals.
