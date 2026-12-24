# Shop fronts in small residential and shed outlines

The ordinary [neighbourhood shops](retail-buildings.py) inventory looks inside the original house polygons for named businesses. This second review starts with the current outline. It can retain a physical shop without attaching a trading name. A point can lie on a door or mark an upstairs service, and a genuine shop can occupy a former house.

## Review

Intersect the active plans with OpenStreetMap ways tagged for retail, commercial buildings, shops and food service. Check possible occupants within a metre of either side of the boundary against the whole building, co-tenants, civic address points, the orientation of the public street or footway and the 2024 surface. Compare using Auckland's local NZTM grid. Exclude uncertain offices in houses, upstairs or private venues, ticket counters in stations, service buildings, sites with custom geometry and weak roof evidence. An explicit retail block can contain multiple LINZ plans. Its constituent widths and roofs stay separate.

The [check](shop-survey.py) records the source features for every accepted building in the 23 December 2026 New Zealand extract. It verifies the current owner and footprint, each public use, the underlying roof and the observed step in front of ten properties. Where a tenant is supported only by a point the check requires separate evidence, such as a matching address, another tenant, a mapped retail shell or a lower street cover.

| Location | Physical evidence |
| --- | --- |
| Dominion Road, 698–704 | Plans 4032730–2 lie on the same [retail parcel](https://www.openstreetmap.org/way/30375131). Two food points, the address at 702 between them, two shared walls longer than 11 m and a continuous low profile support three narrow shop bays. The middle bay has neutral fittings. The [footway](https://www.openstreetmap.org/way/1125508740) passed directly through the old walls. |
| Rosebank Road | Both little plots lie under [one retail building](https://www.openstreetmap.org/way/507531958). Each has a distinct step from the upper roof to the low cover across [the footpath](https://www.openstreetmap.org/way/1527832897). Their tenancy boundary is uncertain. |
| Dominion Road, 224–228 | The mapped [apparel](https://www.openstreetmap.org/node/13715301801) and [jewellery](https://www.openstreetmap.org/node/13715301602) points have matching civic addresses. The survey includes the cover on one side of the party wall and excludes it on the other. Each plot uses its own setback. |
| Rawhiti Road and West Street | The mapped shops have matching street addresses. Only the front at 62 Rawhiti Road and the two West Street bays have a strong lower cover. |
| Station Road | A [convenience shop](https://www.openstreetmap.org/node/4339357968) occupies the corner outline. The entrance is aligned with the low projection on the Station Road side. |
| Central Boulevard | Two mapped shop points sit inside the same active outline. An additional nearby restaurant name is ambiguous. Ground-floor access is inferred. |
| Maki Street and Ocean View Road | Two mapped retail buildings contain takeaway points. The Maki Street counter faces the inner pedestrian passage. |
| Main Road, Sunset Road and the northern convenience store | The mapped florist, café kiosk and convenience shop each follow an explicitly tagged building. No additional street cover is inferred. |

For a street edge with a lower projection, compare surface minus terrain along normal sections. Trace the change from open ground to continuous low cover and from cover to the upper roof. Round the measured wall setback, extension and deck elevation to decimetres. The one-metre surface cannot place an edge to decimetre accuracy. Retain a little clearance at the kerb. The same recessed edge controls walking and the storefront. Keep roof geometry and all original IDs. Materials, opening divisions, stock, hardware, rear entrances, sign panels and lighting are estimates. No new business lettering is generated. The previous title at the Sunset Road kiosk is used only to guard against changed data.

## Recheck

Use the [2024 elevation cache](street-surveys.md) with `dem` and `dsm` folders and the [Geofabrik NZ extract](https://download.geofabrik.de/australia-oceania/new-zealand.html). The check needs PyOsmium, NumPy, Shapely, pyproj and Rasterio. The Node checks use the shipped archive.

```sh
python3 scripts/auckland/shop-survey.py "$PBF" "$SURVEY"
node test/shop-survey.mjs
node test/neighbourhood-shops.mjs
```
