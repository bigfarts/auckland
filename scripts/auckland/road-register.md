# Confirmed street name continuations

The road shape, traffic graph, location of houses and numbered
address index remain unchanged. Corrections supply the registered
name to the road, guide, map selection and address matching.

Start with unnumbered directory entries sharing a base name and an
endpoint with a numbered street of a different suffix. There are 31
such pairs. Bridges, roundabouts, private lanes and unrelated turns
can all qualify. Inspect each potential extension on its own.

Compare the existing five-centimetre centreline vertices with
[LINZ NZ Addresses Roads](https://services.arcgis.com/xdsHIIxuCWByZiCB/arcgis/rest/services/LINZ_NZ_Addresses_Roads/FeatureServer)
and [Auckland Transport Road Centrelines](https://services2.arcgis.com/JkPEgZJGxhSjYOo0/ArcGIS/rest/services/RoadingService/FeatureServer/3).
Use the ArcGIS query endpoints with NZTM (2193) output, two decimal
places and geometry. Match the base names against `road_name_body`
in LINZ and the upper-case `road_name` prefix at AT. For each source,
join the parts of the corresponding name and sample the distance
from the existing way to the nearest point on that geometry at both
ends and at regular intervals no greater than half a metre. Use
the ceiling of twice the plan length in metres as the interval count.

The following public continuations exceed 30 m. Both registers agree
with the adjacent numbered road throughout the segment. Each has an
average lateral distance below 1.2 m on both comparisons. At the
curved eastern end of Wesleyan Street the AT line follows the curve
more closely than the LINZ address line. Retain the viewer geometry.

| Registered street | Earlier label | LINZ road ID | AT object IDs | Length (m) | Maximum distance to LINZ (m) | Maximum distance to AT (m) |
| --- | --- | ---: | --- | ---: | ---: | ---: |
| Tawera Road, Greenlane | Tawera Avenue | 1825571 | 36831, 36832 | 194.7 | 3.15 | 0.99 |
| Broadhurst Road, Flat Bush | Broadhurst Drive | 1832717 | 4831–4834 | 134.1 | 1.08 | 2.32 |
| Wesleyan Street, Paerata | Wesleyan Road | 3077843 | 41069 | 34.8 | 4.38 | 0.96 |

Coordinates in LINZ addresses serve naming and location. They do
not establish legal access. The registers were checked on 25 December
2026. © Toitū Te Whenua LINZ and Auckland Transport, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
The existing way references are © OpenStreetMap contributors, ODbL.

Avon Lane in Parnell retains its own name in both registers. Other
candidates include offsets near junctions and features shorter than
the reviewed set. None inherit a name from a neighbouring street
automatically. Every accepted way requires the expected signed sheet
path, prior label and matching local address evidence. The overview
map separately checks the old line and both name codes. Each directory
omits only its unnumbered duplicate and preserves every numbered ID.

Run `node test/road-register.mjs`, `node test/visitor-map.mjs` and
`node test/survey-additions.mjs`. The last test requires all ten
verified Flat Bush frontages to recover the correct house number.
