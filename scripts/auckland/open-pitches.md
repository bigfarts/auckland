# Open bowling greens in the outline inventory

Two 2017 LINZ footprints outline pairs of greens and small edge structures.
The archived single-storey, five-metre peaked shells blocked both clubs.
Both footprints match the source by more than 99.8% area IoU. Their
interpretation as solid buildings is contradicted by independent checks.

| LINZ plan | 2024 high / valid cells | Stepped edge pairs | Level pitch samples within 20 cm | Nearby elevated control |
|---|---:|---:|---:|---:|
| 3666112 Hobsonville | 344 / 3,189 | 19 / 199 | 2,151 / 2,151 | 366 / 366 |
| 3947954 Kohimarama | 189 / 2,916 | 48 / 199 | 2,014 / 2,059 | 342 / 342 |

The controls are the two retained clubhouses. Their interiors stand at
least 1.8 m above terrain. This guards against mistaking a missing survey
for open ground. The four pitch samples use a 1.3 m inner margin on
the traced rectangles. The largest cluster of short returns on the
western Kohimarama green occurs near its two ends. Three cells there
exceed 1.5 m. Do not infer permanent structures or people from those
points. More than 99.5% of the cells inside each five-metre margin are
within 20 cm of the ground. The same laser grid supplies the original
weak-volume screen and these sectional measurements.

* The [Hobsonville club history](https://www.sporty.co.nz/hobsonvillebowls/about-us/club-history)
  describes the artificial surfaces. The
  [autumn 2026 club report](https://cdnc.heyzine.com/files/uploaded/0621d2770b0c95cead1e1d0c74be42337a252b59-1.pdf#page=5)
  describes a future cover. No such whole-site roof is assumed here.
* The [2025–26 Bowls Auckland handbook](https://www.bowlsauckland.co.nz/wp-content/uploads/2025/10/2025-2026-BA-CentreHandbook-final-for-website.pdf#page=47)
  and [Bowls New Zealand](https://www.bowlsnewzealand.co.nz/play-bowls/our-clubs/kohimarama-bowling-club)
  identify two artificial greens at 30 Melanesia Road, Kohimarama.
  This matters because an older pitch name refers to Mission Bay.

## Replay

Start from the [outline audit](outline-audit.md) list of low plans
immediately before these edits. Use the same 2024 Auckland surface and
terrain rasters. Join the archived outlines to open OSM pitch polygons
in NZTM2000. The [review](open-pitches.json) retains the LINZ ID, stamp,
survey and modification years, IoU in ten-thousandths, valid and high
cell counts, valid edge pairs and stepped pairs. The remaining signatures
describe class, ground polygon, control roof and the surrounding plans,
accesses and address points. The unaltered source survives in
`Auckland-data/sheets`. Its absence from active sheets is recorded as
`pitch` in the omissions report.

Green rows record the OSM way, regional x and z centre, dimensions in
metres, bearing from east toward south in radians, median RGB, four bank
tones and a texture flag. The four reviewed boundaries use LINZ 7.5 cm
native imagery on BA31_1000_2732 and BA32_1000_3718. Follow the visible
inner banks and the shade lines where the exposed edge disappears.
Keep a small inset at the shadowed ends. The conservative footprints
cover 78.8% and 82.6% of the two old plans. The remaining perimeter,
terrace and shelter strips are outside the turf layer.

At Hobsonville the east green's clubhouse end has a second, greener
strip behind the bank. The original trace followed the bright paving
2.30 m beyond it. With the far edge fixed, all 96 transects spread
across 34 m now encounter a transition from the turf colour within
25 cm of the expected boundary. At one metre beyond the bank the
median RGB is 101, 131, 105 versus 140, 158, 140 on the playing area.
This check uses the same aerial. The site's measured shade roofs have
their own world coordinates, unchanged by the bank revision.

At 60 transects per side the native replay counts a colour jump above
42 within 41 cm either side of the search centre, about four centimetres
outside the trace. At least 36 transects qualify on every side. This
checks the manual trace on the same photograph. Some transitions mark
shadows, overhanging covers or paths. The 60 cm archive replay checks
the central colour, grade and OSM agreement, then tests actual walking
clearance after quantisation. Lightness clips from 214 to 210 on the
lightest surface. The blue difference at Hobsonville clips by two
channel values. The more mottled finish follows the same RGB spread
threshold as other [bowling greens](bowling-greens.md).

Use the dependencies and 23 December 2026 PBF of the bowling greens
replay plus tifffile and requests for the native block cache.
`BASE` points to a complete copy before the correction. `WORK` is a
scratch directory. Use an existing cache or allow up to 8 MB of public
LINZ range requests with `--download 8000000`. No photographs are shipped.

```sh
python scripts/auckland/open-pitches.py "$BASE_AUDIT/empty.json" "$SURVEY" "$NATIVE"
node scripts/auckland/register-open-pitches.mjs "$BASE" "$WORK"
cmp "$WORK/architecture-pitch-data.js" src/auckland/architecture-pitch-data.js
python scripts/auckland/bowling_greens.py "$PBF" "$SURVEY" --output "$WORK/greens.js"
cmp "$WORK/greens.js" src/auckland/streetscape-green-survey.js
node test/open-pitches.mjs
node test/bowling-greens.mjs
```

The registration verifies the full fallback, the untouched neighbour and
the original AKV2 spans. Any change to a bound walking plan, access,
address context or surface cancels that local disposition. A byte-range,
shape or allocation change cancels the corresponding packed edit. No
rule applies to unreviewed pitches. The tests reinsert each original
shell and check 3,364 walking probes, light interception, the two
previously occupied vertex spans and absence of previously registered
roof finishes, age or stack measurements.

The 2024–25 urban aerials, building outlines and 2024 Auckland LiDAR are
from Toitū Te Whenua LINZ, CC BY 4.0. Pitch ways and geography are
© OpenStreetMap contributors, ODbL. See [credits](../../public/credits.txt).
