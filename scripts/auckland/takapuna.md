# Takapuna towers and parking structures

## The Sentinel, 3 Northcroft Street

The survey resolves one tower, a low structure reaching back to Huron
Street, an elevated swimming terrace and four shelters. The previous
tower base covered a different portion of Northcroft Street. The high
plan now follows the observed slab edges. The low plan carries the
walk and blocks only the enclosed part of the structure. The pool and
pavilions are on a private deck. The model does not imply public access.

### Identity and dating

* [The Sentinel](https://thesentinel.co.nz/) identifies the development
  and pool. [Walker](https://walker.co.nz/projects/sentinel-apartment-tower)
  shows the four bays, pale piers, recessed balconies, glass canopies
  and raised seams of the metal crown. [PERI](https://www.peri.nz/projects/sentinel-apartments-takapuna-new-zealand.html)
  and [Omega Construction](https://www.omega-construction.co.nz/projects/the-sentinel-takapuna)
  provide additional project context. No source photographs are included.
* [Way 238804933](https://www.openstreetmap.org/way/238804933) supplies
  the apartment identity and the mapped 29 levels. Its polygon encloses
  the tower and part of the podium. [Way 298972806](https://www.openstreetmap.org/way/298972806)
  covers essentially all of the podium and a little of its canopies.
  The routes and swimming areas are also © OpenStreetMap contributors,
  [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). The
  registered composite uses –238804933. It replaces plan 3789284,
  pavilions 3789291, 3789283, 3789286, 3789288 and the inferred enclosed
  structures –165243272279 and –165243244228. The four elevated shelters
  retain individual contours as upper tiers. These are corrections of
  the height assignment and coverage of a completed building.
* [Auckland 2024 laser survey, Part 1](https://doi.org/10.5069/G9HH6H8T)
  © RSHL and Auckland Council via Toitū Te Whenua LINZ and OpenTopography.
  [BA32_1000_2705 LAZ](https://opentopography.s3.sdsc.edu/pc-bulk/NZ24_Auckland/CL2_BA32_2024_1000_2705.laz),
  [2024 aerial tile metadata](https://nz-imagery.s3.ap-southeast-2.amazonaws.com/auckland/auckland_2024_0.075m/rgb/2193/BA32_1000_2705.json),
  Auckland Council 7.5 cm ortho and NZ Building Outlines © Toitū Te Whenua
  LINZ, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
  The points on this block were collected on 18 May 2024, flights
  2243 and 2244. The aerial image is useful for the pool, grass strips
  and shelters. The apparent top of the tower leans relative to its
  lower floors, so the laser governs the tower alignment.

### Measurements and estimates

Rotate the viewer's east and south axes by −30.96 degrees around NZTM
1758044.345, 5927016.968. The median offsets of substantial vertical
strips range from 12.12 to 12.24 m. The square tower uses a 12.195 m
half-width. Opposite flight lines give 3.5961 and 3.5964 m spacing for
the repeated slab bands. The model uses 25 high glazed rows above the
parking and pool levels. Published heights and ways of counting levels
differ. The surveyed metal top is near NZVD2016 140.64 m, about 124 m
above the street. Forty-five unclassified returns, excluding survey
noise, support a mast up to 153.0 m. The mast stays separate from the
roof height. Its fittings are illustrative.

The arch consists of two diagonal pairs of cylindrical surfaces. In the
local plane the longitudinal position is `min(-u,v)`. The inner radius
is 30.974 m around (22.88, 110.505). The outer radius is 32.98 m
around (21.93, 109.004). The visible standing seams and the widths of
the piers follow the appearance of the project photographs. The canopy
elevations, upper equipment steps, deck levels and pavilion extents are
estimated from the returns. The exact retail doors, number of louvres,
shop displays, interior lighting, finishes and unphotographed window
divisions are illustrative. The street-facing lobby and Huron shutter
are estimates. The model does not identify tenants.

The seven old records covered 1,203.9 m². The revised ground extent is
2,978.5 m², of which 2,977.9 m² is inside way 298972806. The closest
retained wall is 0.52 m away. The paths, addresses, parcels and mapped
pool outlines in the original archive are unchanged. Eight apparent
ground trees inside the new site are signed by position and height.
Within 1.1 m of each, the lower decile of the non-noise returns is
above 20 m. At the apparent 47.4 m tree, all 33 returns fall between
26.66 and 27.49 m. The planting follows the photographed raised beds.
Species and the number of shrubs are illustrative.

### Replay

Use Python with laspy, lazrs, NumPy and Shapely, plus Node. From the
project root run

```sh
python3 scripts/auckland/takapuna.py BA32_2705.laz /tmp/takapuna.json
node test/takapuna.mjs /tmp/takapuna.json
node test/apartment-glass.mjs
node test/architecture-clearance.mjs
```

The Node checks also work without the optional laser JSON. They test
the complete source record, skyline identity, every retired vertex span,
signed triangle jumps, all three walking tiers, both distant views,
paired ground and terrace levels, 4,890 walking samples and the building
inspector. The laser checks retain the highest point in each occupied
half-metre cell within the independent OSM sampling domains. Both fits
and checks use the 2024 flights, so this measures agreement with the
source. It is not a separate field survey.

The upper control covers class 6 single returns above 115 m within the
mapped tower, including rooftop plant. All 2,155 controls intersect on
each tier. The median absolute vertical error is 0.067 m, P90 0.53 m
and P95 1.53 m. There are also 7,418 returns over the outer structure
beyond a 1.5 m buffer, including foliage, ground seen through glass,
and furniture. At walking detail, 7,372 intersect the architectural
mesh with a median error of 0.203 m counting misses as infinite.
P90 is 3.68 m. The largest residuals are on the planted strips, rear
edge, glass canopies and small equipment. Plants use a separate renderer.
These figures do not validate every window or small fitting.

## The Northcroft–Huron pedestrian court

[Way 625058995](https://www.openstreetmap.org/way/625058995) maps the
eastern connection as a lit concrete pedestrian area. Two previously
inferred solid houses –165243322648 and –165243298821 in this space
keep their identities but now have open-sided glazed roofs. The
Northcroft outline had a front garden, slat fence and drive assignment.
These clear automatically when it becomes a shelter. The neighbouring
walls, larger trees and fencing along the east service alley remain.

The two 2024 strips yield 273 and 266 ground points respectively inside
the 7.3 × 13.8 m rectangles. Both flight lines see through each roof.
There are 510 and 601 overhead returns and no non-noise returns between
18.0 and 20.4 m within either rectangle. The aerial resolves the six
longitudinal rails over each walk. Their median elevations range from
21.94 m at the centre to 22.10 m at the sides. A continuous central
strip at 21.42–21.45 m and three raised arms at about 22.4 m line up
with the aerial. The number and positions of the thin supporting
columns are inferred from those arms. Their below-roof details, glass
tint, box finishes, shrub types and hedge density are estimates.

The three square planted structures between the shelters each have
190–256 elevated returns. Median clipped tops vary from 18.64 to
18.69 m. See the promenade check in takapuna.py for the intervals.
Run the following in addition to the tower checks.

```sh
node test/public-pavilions.mjs
node test/northcroft.mjs
```

The first checks all four glazed corners of both roofs in the walking
and packed meshes, as well as the earlier pavilions in the city centre.
The second follows three test courses totalling 217.53 m over the court
in each direction, checks the observed planted areas and samples the
former slat fence line. In 2,866 simulated walk probes the largest step
was 3.46 cm. These are synthetic test paths within the area, separate
from actual mapped routes.

## Spencer on Byron, 9 Byron Avenue

### Shared controls, distinct registration

The second building uses the same BA32 survey tile and licences above.
The near, distant and inspection plans retain LINZ 3820210. The
rectangular pool and court podium and the diamond tower belong to the
same original plan. [OSM way 319666781](https://www.openstreetmap.org/way/319666781)
identifies the tower, name and 22 levels.
[Way 625074867](https://www.openstreetmap.org/way/625074867)
extends around it. Both are © OpenStreetMap contributors under ODbL 1.0.
The mapped tower centre is over 6 m from the centre of its surveyed
walls. The old ground area was 2,132.4 m² and the fit is 2,083.8 m²,
including 1,996.9 m² of the former plan. It clears every retained plan
by at least 1.50 m. This change replaces a direct skyline row. There
are no lower packed triangles to remove.

The two flights give independent estimates from 1,867 and 1,885 single
building returns at the slab edges. Their starting elevations are
36.664 and 36.675 m, with 2.8972 and 2.8971 m spacing. The central
balconies begin one storey below those at the corners. The lower wings
end in sharp corners. Above the first high parapets, the slab edges
turn across them at a median radius of 16.86 m. A transverse section
through the window piers and the lower corner walls places the two
planes at 14.98 and 14.10 m from the central axes. The upper glazing
starts over a broader slab at 80.55 m. The roof finish is near 87.70 m,
its parapet near 89.28 m, the plant roof at 91.3 m and its ridge around
91.6 m. The inspection height excludes the narrow aerial seen in seven
returns reaching 97.27 m. The model omits ambiguous projecting equipment
beyond the recess. The 2024 aerial tile shows a recessed pair of six-fan
banks, pool edges, tennis lines, paving and vehicle lanes. These are
aligned to their respective roof levels to account for image lean.

[Symonite](https://www.symonite.co.nz/project/spencer-on-byron/)
and [UNEX](https://unex.co.nz/blog/2023/02/23/unexs-balustrade-transformation-in-the-extensive-remediation-of-the-spencer-on-byron-hotel/)
project images show the reclad faces, paired openings, lower punched
windows, projecting piers, balcony divisions, glass guards, upper
apartments and recreational decks. The less visible returns use the same
spacing. The south lobby, loading shutter, interior decoration, colours,
net and fence details are estimates. The deck is private. The model
retains the routes, addresses and recorded swimming and play areas. The
west drive passes a sharp corner about 1.14 m from its centreline.
Each approach is probed at the centre and both sides at 0.875 m offset
with 0.189 m walk clearance. This checks travel through the lane and
does not establish a full-width traffic envelope at the corner.

### Replay and residuals

The same replay above tests both sites. At Spencer the control sets
sample the highest single building returns per half-metre cell inside
the archived plan and the union of the two mapped outlines, each
inset 0.63 m. Sampling is independent of the fitted wall positions.
The optional test compares against the old direct skyline row and
includes missed intersections as infinite error.

|Domain|Controls|Old hits|New hits|Median absolute error, before → after|90th percentile, before → after|
|---|---:|---:|---:|---:|---:|
|Archived plan|7,464|7,464|7,370|0.434 → 0.072 m|3.624 → 2.871 m|
|Mapped extent|7,256|6,866|7,174|0.428 → 0.071 m|3.742 → 2.905 m|

The narrower corrected north edge and changed overhangs leave some
former-plan samples uncovered. Fences, raised trims, plant, aerial
equipment and shadowed balcony edges contribute to the remaining error.
The counts describe vertical roof intersections on this 2024 survey.
They do not establish the exact subdivision of every window or the
current interior. No photographs or original survey tiles are included.

### Approach and façade checks

The south elevation is constrained by five raised returns centred
roughly at 4.9, 12.8, 20.8, 28.9 and 35.2 m along the site coordinate
axis. Their tops are at 31.18–31.22 m. Between them, 147 returns
place the lower parapet at 29.38 m and 108 place the belt below at
24.15 m. A second short projection, median elevation 23.24 m from
22 samples, coincides with the terminus of way 1058445561. The
four lower bays follow this spacing. Shutter type, doors and window
divisions under the projections are estimates.

Two low islands flanking this opening have 244 and 208 returns at
median elevations 20.64 and 20.65 m, including multiple returns.
The dark, round-ended areas in the aerial image and their height
spread are represented as low hedges. The planter finish and species
are illustrative. By the pool wing, the raised centre of the strip
dividing the parking rows has 69 points with a 20.84 m median, with
both ends appreciably lower. Its material and function are uncertain.
Eleven spaces follow painted dividers or the centres of adjacent
parked vehicles seen on the aerial tile. The recognisable groups
are three west of the strip, two and three east of the strip and
three beyond the court wall. The eastern divider edges at −2.75,
−0.225, 2.32 and 4.75 m lie along the site axis. The long white lines
centre near 40.84 m transversely. The gaps and the angled drop-off area
stay unmarked. Car types, occupancy and wheel stops use the existing
parking model.

Four crowns absent in the stem inventory span the street approach.
The fitted regions have 1,257, 197, 88 and 2,839 multiple vegetation
returns in the upper 59.5 percent of the estimated height. Both
flights contribute to each. Heights above NZVD2016 at the 98.7th
percentile are 29.09, 26.35, 23.97 and 34.11 m. The roots are estimates
inside the matching planting islands. The two broader crowns can
include foliage from neighbouring stems. Species and seasonality
are inferred. `node test/byron-verge.mjs --bake` verifies that the
walking view and both original and refreshed skyline packets have
one clear stem at each root. The optional Takapuna laser replay
rechecks the wall bands, low planting, parking strip and crowns.
