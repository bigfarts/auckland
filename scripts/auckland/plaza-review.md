# Public squares and courtyards

The review covers seven walking sheets. It removes 12 houses and 20 sheds generated from 2,381 m² of earlier outlines. Fifteen were in Aotea Square. The red café keeps its outline, measured roof and collision. Its commercial use replaces a residential façade. The reconstruction shows ordinary public space between events. It does not simulate the changing programme of tents, tables and portable stages.

## Evidence

* [LINZ NZ Building Outlines](https://services.arcgis.com/xdsHIIxuCWByZiCB/arcgis/rest/services/LINZ_NZ_Building_Outlines/FeatureServer/0) dates all 33 records to the aerial campaign ending 6 May 2017. The later edit dates are metadata. None carried a name or a known use in that survey. The original decimetre plans match the survey rings within 64 mm Hausdorff distance, except two simplified curves at 135 and 159 mm.
* A first screen of the 23 December 2026 [Geofabrik New Zealand extract](https://download.geofabrik.de/australia-oceania/new-zealand.html) looked at closed square, market and pedestrian ways, named forecourts, square and market points with a 50 m search radius, and exterior rings of pedestrian and public space relations. It found 426 ways, nine points and 205 exterior rings in the viewer area. These can overlap. The 285 distinct candidate records intersected at least 30% of their own footprint, including some private buildings near a point or in relation holes. This served only to locate possible errors. The review is incomplete where public space mapping or survey coverage is sparse.
* For each selected plan, compare the native [Auckland Council 2024–25 photographs](https://nz-imagery.s3.ap-southeast-2.amazonaws.com/auckland/auckland_2024_0.075m/rgb/2193/collection.json) at 7.5 cm and the [Auckland 2024 elevation survey](street-surveys.md). Measure the surface minus terrain at every 1 m cell centre inside the outline and count high returns in a surrounding 2.4–15 m band. Of 2,365 cells under the 32 retired outlines, 2,193 were within 35 cm of terrain. Trees, vehicles and temporary objects also raise the measured surface.
* The 27 ordinary cases require at least 60% near terrain, at most 12% above 1.6 m and at most 10% above 2.25 m. They include the [Ūrunga Plaza](https://www.audo.co.nz/news/urunga-plaza-opens-to-the-public/) promenade, the Wesley circular pavement mosaic and the patterned visitor court at Auckland Botanic Gardens. The photographs show continuous paving or grass. Each record retains a link to the exact public area or neighbouring footway. All retired plans are clear of address points and distinct mapped buildings. Two walkways approach separate mapped canopies at 49 and 56 cm. Those canopies remain.
* Five Aotea Square records have additional visual evidence. A [2017 programme](https://2017.aaf.co.nz/events/march/22.1.html) locates the Spiegeltent here. The [2025 festival account](https://www.aaf.co.nz/about/news/artistic-director-bernie-haldane-reflects-on-18-incredible-days-at-the-festival) describes packing it away. The aerial shows the circular tent and service units over the paving. Of 595 elevation cells inside plan 3972584, none exceeded 2.25 m. Compare the [open forecourt](https://akpf01s1archive2023.blob.core.windows.net/cache/5/e/5/6/5/3/5e5653e91373e807a5be73e7fdbfb63c53b377ff.jpeg), [Auckland Conventions photograph](https://cdn.aucklandunlimited.com/conventions/assets/media/aotea-square.jpg) and [2025 lawn view](https://donovanimages.co.nz/media/then-and-now/heritage-images/Market-Square-1907/Market-Square-1907-2025.html). The north service area, tree beside the northern benches and two lawn corners appear as paving, grass, trees and movable objects. Trees explain higher returns at 3972582, 3972586 and 3972592. These three require exact archived heights, colour, class, storeys and shape as well as the plan and public surface.
* At the café, 59 of 68 cells at 3972604 exceeded 2.25 m. The measured shape intersects 31.67 m² of [OSM way 1089409204](https://www.openstreetmap.org/way/1089409204), identified by [Auckland Live](https://www.aucklandlive.co.nz/container-in-the-square-cafe-and-bar) as a café. Its source roof, base, outer ring and nearest and distant ownership remain intact. The model estimates its shopfront.
* The review left named and ambiguous structures in place, including the mapped CAB display suite and sites that may be shelters. Aerial imagery alone cannot establish whether a business has closed or an address is publicly accessible.

## Replay

Rows in [plaza-review.json](plaza-review.json) give the sheet, LINZ building ID, plan signature, archived values at positions 3–8, footway ID or zero, reference geometry signature, area class or zero, LINZ edit date, maximum plan difference in mm, elevation and centre photograph keys, cell totals (inside, near ground, above 1.6 m, above 2.25 m, surrounding above 2.25 m), review category, observation and optional occupied way ID. These are derived records under the licences in [credits](../../public/credits.txt). No source photographs are distributed.

Use the [elevation cache](street-surveys.md), [closed building ways](building_ways.py) and a pre-review checkout such as `90c2d5e4` for `BASELINE`. The Python check downloads LINZ records into `work`. The optional `--images` flag retrieves native crops for comparison. Only the registration command writes the compact runtime table. A plan smaller than 18 m² by bounding box, 3972576, had no original distant mesh. All other changed records match exact, previously unclaimed mesh spans.

```sh
work=$(mktemp -d)
python3 scripts/auckland/plaza_survey.py "$work" "$SURVEY" "$WAYS" --images
node scripts/auckland/register-plazas.mjs "$BASELINE" "$work/spans"
node test/plaza-review.mjs
node test/architecture-clearance.mjs
node test/open-paving.mjs
node test/architecture-renewed.mjs
node test/architecture-residual.mjs
```

The tests mutate the source plans and area signatures, check archived range ownership, inspect interior collisions and traverse three sites in both directions. A public courtyard in the model confers no right of entry.
