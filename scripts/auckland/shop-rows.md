# Shops opening onto a parking aisle

On some corner sites the street in a shop's postal address faces the narrow end of the row. Several businesses may open along a car park instead. Two rows were checked against the LINZ outlines, NZ Addresses, OpenStreetMap business and route points and Auckland 2024 aerial and laser surveys.

In the original body of each plan all four mapped tenants face the same street by address. Project the business points onto the long side facing the observed parking stalls. They form a narrow row in depth and have distinct positions along it. Fit the divisions between adjacent points. Require the same roof and outline, the original public street, a parallel customer aisle, parking at three positions across the span and an accessible entrance in every bay. The street-side glass can return around the corner without creating a duplicate entrance. The wall setbacks control the collidable plan and pavement as well as the visible facade.

## Checks by site

- **6 Wingate Street, Avondale**. LINZ plan 3681610, [street](https://www.openstreetmap.org/way/29175878), [aisle](https://www.openstreetmap.org/way/985100901), [footway](https://www.openstreetmap.org/way/1219398968). The 6A–6D address points run along the 27.65 m side. All four mapped businesses are 4.2–5.6 m behind that edge. The 9.19 m end wall has roof returns at 5.5–5.7 m above ground for the first 12 m inside, dropping to pavement outside. The long side steps down from 5.7–6 m to about 3.9 m near the rim. The aerial image shows the narrow dark roof continuing around the far corner, with parking perpendicular to both runs. The main inset of 2.31 m follows the lower strip. The 1.67 m return is limited by a 1.91 m step in the archived plan.
- **146 Sunnynook Road**. LINZ plan 3821716, [street](https://www.openstreetmap.org/way/147835737), [aisle](https://www.openstreetmap.org/way/517197965), [footway](https://www.openstreetmap.org/way/1261353697). The four business points project 4.2–6.2 m inside the 29 m parking side. The 9.54 m end faces the street. The roof over that end measures 5.0–5.3 m above ground for the first 12 m inside, dropping directly to pavement. On the long side the image shows marked stalls and vehicle noses reaching the roof line. The 1 m surface also shows one continuous roof. The 1.82 m sheltered walk is an estimate to provide clearance behind the marked stalls. The facade height follows the existing eave. The pavement infill connects to the mapped car park without inventing new stalls.

The imagery establishes the parking sides and roof extents. Shop signs come from the existing map inventory. No trading names were added. Hidden wall lines, access widths, doors, stock, sign designs and the boundaries between businesses are inferred.

## Local review

Use the [survey cache](street-surveys.md) for the 1 m sections. Compute DSM minus DEM at native cell centres within the middle 92% of each side. Take medians in one-metre strips normal to the archived edges. The [2024–25 urban orthophoto](https://data.linz.govt.nz/layer/121752-auckland-0075m-urban-aerial-photos-2024-2025/) was inspected using the 15 cm overview. The Wingate tile is BA31_1000_4440, overview window column 4, row 0. Sunnynook is BA31_1000_2249, column 3, row 7. These indices refer to zero-based 512 pixel blocks.

Run `node test/shop-rows.mjs`. The test checks that the active signs and worker door locations agree, verifies stale geometry rejection and walks from the public footway to each entrance with collision surfaces, parked cars, trees and street furniture active.

Urban imagery © Auckland Council. Elevation © Regional Software Holdings Limited. NZ Building Outlines and NZ Addresses © Toitū Te Whenua Land Information New Zealand. These sources use CC BY 4.0. Roads, paths, car parks and business locations © OpenStreetMap contributors, ODbL 1.0. See the [viewer credits](../../public/credits.txt).
