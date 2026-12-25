# Domus, 4–8 Rose Road

Three two-storey plans in the source archive cover 413.4 m² here. Their
LINZ source, 1014, has a 2017 capture date. After construction the
footprint at the street measures about 777 m² and the main deck about
826 m². Keep the historical addresses and neighbours. Replace the three
old shells together, leaving the lobby recess and the concrete ramp open.

## Evidence

* [OpenStreetMap way 948842806](https://www.openstreetmap.org/way/948842806)
  identifies Domus and six above-ground storeys. Its simple perimeter
  omits the two rear returns. The model traces these from the later
  survey. Rose Road ways 4343238 and 1121144292 and footway 1214700505
  stay in place. Site records in `src/auckland/architecture-domus-plan.js`
  are available under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/),
  © OpenStreetMap contributors.
* Auckland laser survey BA31_1000_3750, 18 May 2024 local time, strip
  22039. Survey by Woolpert © RSHL and Auckland Council via LINZ and
  OpenTopography [Part 1](https://doi.org/10.5069/G9HH6H8T) and
  [Part 2](https://doi.org/10.5069/G9M906V9). The local overview of
  Auckland Council 2024–25 urban aerial imagery shows the projecting
  wings and light roof. NZ Building Outlines © Toitū Te Whenua LINZ.
  [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
* [Herriot Melhuish O’Neill Architects](https://www.hmoa.net.nz/commercial/rose-road-apartments/)
  reports a commercial ground floor, five residential levels with a
  recessed top floor and two parking basements. David Straight’s
  photographs establish the precast grid, eight groups of glazing,
  louvres, corner panes, clear guards, signage, awning, open approach
  and bollards. The eastern front wing is largely solid at the side.
  The narrow opening groups there belong to the rear return. On the
  west the slots lie near the street.
* [Design Engineers](https://www.designengineers.co.nz/rose-road-apartments-ponsonby)
  gives the street address and approximate envelope. A
  [Bayleys property history](https://www.bayleys.co.nz/listings/residential/auckland/auckland/210/4-8-rose-road-ponsonby-2156854)
  reports completion in November 2023. No photographs are redistributed.

## Registration and limits

The local origin is E 1755749, N 5919418.19 in NZTM2000. U follows
Rose Road east, 4.12° north of east. V points into the site. Heights are
NZVD2016. Medians of four rows of laser shelf returns at the street are
59.162, 62.188, 65.186 and 68.192 m. Twelve returns near the foot of the
top-storey wall centre at V 3.03 m. The front roof edge is at about
V 1.94 m, projecting 1.09 m beyond that wall. At pavement height the
lower parapet hides much of the top storey.

Three patches of class 5 foliage west of the site have 89, 67 and 100
returns. Their estimated roots sit between the public path and kerb.
Exact trunks, species, hidden windows and planting, the depth of each
reveal, interiors and service equipment remain estimates. The ramp ends
at a shutter. Neither below-ground storey is modelled. Only the building
name and number appear on the wall, without speculative tenant names.

The registration checks sheet inventory, signatures of all three source
rows (3977199, 3977201, 3977203) and three public routes. Packed distant
geometry has independent checks on the three vertex spans. It removes
the old triangles and builds the same terraces and folded roof as the
walk. Adjacent surveyed plans remain at least 0.19 m from the replacement
ground outline.

## Replay from the project root

The first two checks work without an external survey. The optional replay
uses NumPy, Shapely 2, SciPy, Rasterio, Laspy and Lazrs. A cache of class 6
single returns accepted by `slab-coverage.py` can replace the LAZ for
roof checks. Only the full LAZ includes the canopy and flight data.

```sh
node test/architecture-clearance.mjs
node test/domus.mjs
python3 scripts/auckland/domus.py BA31_1000_3750.laz /tmp/domus.json
node test/domus.mjs /tmp/domus.json
```

The five plane fits withhold complete 2 m cells. The 309 withheld points
have per-plane 90th percentile errors of 0.023–0.029 m. The mesh checks
use the highest class 6 single return per 0.5 m cell at least 0.63 m
inside the deck, retaining roof edges, equipment and the step down to
the terrace. Of 2,960 samples, 1,535 lie beyond all three earlier plans
and 2,943 are above elevation 70 m. Median vertical errors are 0.021 m
in the walking and packed meshes. The 95th percentiles are 0.382 and
0.404 m. Large residuals remain at roof edges, the plant enclosure
and lower slab returns. These checks describe fit to the roof survey.
They cannot establish the accuracy of a window or interior.

The geometry replay checks the lobby landing and soffit, driveway,
three tree roots and absence of parked cars across the kerb opening.
It samples 1,449 positions on the public street and footway plus 606
on the two approaches and compares the near and distant paving traces.
