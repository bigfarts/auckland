# Northbridge apartments, Akoranga Drive, Northcote

Endeavour and Fernlea form a three-storey pair. Gardenia and Hauraki
form a five-storey return. Older house and outbuilding outlines run
into the new buildings and leave a large part of their ground area open.
The fourteen former records cover 2,186.7 m². Their common area with
the new 2,713.5 m² ground plan is 1,245.4 m². The nearest retained
outline is 13.05 m away.

One former plan, 3868745, occupied 49.03 m² next to the northern
façade. There are 359 ground points, no classified building points
and one class 18 noise return among 447 returns within that plan.
The 1 m surface and elevation grids differ by a median 7 mm and a
maximum 1.70 m over its 48 cell centres. The higher returns cluster
in low planting. The archived 5 m house would stand over this garden.

## Sources and interpretation

* [Klein](https://www.klein.co.nz/projects/northbridge-gardenia-hauraki-fernlea-and-endeavour-apartments)
  gives the development stages, arrangement, elevations, materials and
  planting. Endeavour and Fernlea were completed in 2020, Gardenia and
  Hauraki in 2022. Ricky Lam’s photographs show white walls, upper suites,
  red-brown screens, paired windows and balconies, a mixed wall and
  railing boundary and garden-facing glazed shafts.
  [Watts & Hughes](https://www.whconstruction.co.nz/northbridge-retirement-village-stage-3)
  shows the pitched roofs, solar arrays, lift positions, below-grade
  access and garden paths. The interpretation uses photographs as
  references. No image data are distributed.
* [Auckland 2024 survey BA32_1000_2802](https://opentopography.s3.sdsc.edu/pc-bulk/NZ24_Auckland/CL2_BA32_2024_1000_2802.laz)
  resolves the changes of pitch and orientation, the higher end
  plates and the projecting stair and lift roofs. The four OSM outlines
  together contain 27,199 single class 6 returns, all from strip
  2242, 18 May 2024 at 10:08 NZST. Woolpert © RSHL and Auckland Council,
  via LINZ and OpenTopography [Part 1](https://doi.org/10.5069/G9HH6H8T)
  and [Part 2](https://doi.org/10.5069/G9M906V9). Checked against
  Auckland Council 7.5 cm [aerial imagery](https://nz-imagery.s3.ap-southeast-2.amazonaws.com/auckland/auckland_2024_0.075m/rgb/2193/BA32_1000_2802.json).
  The thirteen old positive IDs match NZ Building Outlines source 1014,
  2017 capture. NZ Building Outlines © Toitū Te Whenua LINZ.
  [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
* [Endeavour](https://www.openstreetmap.org/way/832516648),
  [Fernlea](https://www.openstreetmap.org/way/1088754398),
  [Gardenia](https://www.openstreetmap.org/way/1088754399) and
  [Hauraki](https://www.openstreetmap.org/way/1088754400) are separate
  named apartment ways with 3, 3, 5 and 5 levels. Their projected
  outlines span 3,347.1 m² including high decks. Paths include Garden
  Walk 1132349748, passage 1422605488 and lift approach 1416702674.
  © OpenStreetMap contributors, [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/).
  The projected control ways are in `northbridge.py`. Derived plans are
  in `src/auckland/architecture-northbridge-plan.js`. The local origin
  is NZTM2000 E 1756700.6, N 5925984.75. The principal U axis turns
  −35.71° from east in the east/south plane, with further rotations of
  −7.8° at Endeavour and −6.5° at Hauraki. Heights use NZVD2016.

The outlines follow the building at walking height, with a separate
raised roof and balcony plan. Hauraki stands over a pedestrian passage.
The signed footways keep their own geometry, with paving brought to
the entrances. All surveyed boundary vertices remain in place. The
fence material changes along the street, individual doors, level
spacing, louvre positions, reveals, solar panel divisions, screen
colours, planting and supporting piers are estimated from the visible
pattern. The work does not reconstruct the private interior or the
underground car park.

## Replay

Run from the repository root. The optional laser check uses laspy,
lazrs, NumPy, SciPy, Shapely 2 and Rasterio.

```sh
node test/apartment-survey.mjs
node test/northbridge.mjs
python3 scripts/auckland/northbridge.py BA32_1000_2802.laz /tmp/northbridge.json
node test/northbridge.mjs /tmp/northbridge.json
```

The Python replay checks the overlap and flight dates. It holds out
whole 2 m cells in ten plane checks. The solar arrays interrupt some
slopes. A separate mesh comparison keeps the highest single building
return per 0.5 m cell at least 0.63 m inside each OSM reference way.
It keeps equipment and outliers. Of 11,714 controls, 11,635 hit each
walking mesh and 11,631 hit the distant mesh. Median absolute vertical
residuals are 22–23 mm and the 95th percentiles 250–254 mm. Both
statistics count misses as infinite error. Mean absolute error for
hits is 73 mm. Between 399 and 418 comparisons miss or differ by
more than 0.3 m. These are in-sample roof checks. They cannot measure
horizontal accuracy or confirm individual window dimensions.

The JavaScript checks change each of the fourteen former rows,
including inference −164245067651, the twenty mapped routes and
the packed jumps in turn. A mismatch retains the old group in that
stream. Controls also cover the 13 pavement joins, 16,569 route
positions, 909 approach positions, five pier and screen barriers,
259 small plantings and 10 roof probes at three walking levels and
in the distant mesh. Inspector checks use the active evidence packets,
including the separate derived southern wing of The Loxley.
