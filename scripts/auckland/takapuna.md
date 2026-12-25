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
