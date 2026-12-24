# Dairy and street shop checks

The shop name and type come from the registered OpenStreetMap point. [Street tags](shop-streets.py) apply only to the original point at its original coordinates. A ground-floor civic number also needs a matching [New Zealand Address](https://data.linz.govt.nz/layer/105689-nz-addresses/) inside the active outline, on the same named street and within the same shop bay. Both projections must be within 74 cm of the lateral extent of the bay and between 3 m outside and 22 m behind the wall. The short outside allowance accounts for a canopy or a recessed arcade. An upper-level directory, ambiguous operator, conflicting point, blocked entrance or competing signed shop prevents a new plate. A number on an adjacent **unsigned** bay of the same wall may move to the matching shop.

The citywide test checks the number actually printed near the walking approach. The December 2026 replay covered 4,223 pages. Of 801 visible matches it found 208 additional plates, nine moves, and 52 existing assignments that had been hidden at low transoms. These changes span 232 buildings in 50 suburbs. The check also counted 459 named small convenience bays with readable fascia text. The counts overlap. It leaves 46 candidate routes without a corresponding fascia and four plates without a close mesh match out of the visible results. These counts describe the archived assignments and meshes. They cannot establish current trading status or the exact lettering on a real door.

Physical cases fit entirely between the walking display glass and the original half-metre shop recess. A flat door beneath a short lintel can retain both window displays. A high sill, a coarse tile or a low-detail device keeps the existing virtual interior. Five columns from the grocery image are permuted independently per shop, preserving the direction of the label and continuity through recessed doors. At close range separate row crops fill chilled cabinets or shorter racks. Taped paper prints carry only product categories. Contents, fixtures, tile finishes, wear and trim are illustrative unless documented by a separate observation. The viewer uses the original shared atlas, material batches and quality limits.

## Recheck

```sh
node test/shop-plates.mjs
node --single-threaded test/shop-plates.mjs --all
node test/dairy-windows.mjs
node test/shop-windows.mjs --districts
node test/shop-print.mjs
node test/shop-streets.mjs
```

The door and bay checks need only the shipped survey pages. [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) under ODbL 1.0 provide commercial identities, categories and street tags. NZ Addresses and NZ Building Outlines © Toitū Te Whenua Land Information New Zealand, CC BY 4.0. See the [viewer credits](../../public/credits.txt) for dates and underlying licences.

## Three shops with measured upper storeys

A low projection over the pavement can occupy much of the building outline. That can leave a single-storey shop in the viewer where an older upper storey still stands. These three entries combine an independently registered business point, a civic address, ground photographs and a second, higher roof in the 2024 surface model. The [section table](../../src/auckland/architecture-shop-sections.js) places the shop window behind the low projection. The door, pedestrian clearance, upper walls and long-distance mesh all use that same line. The table checks the source footprint, level data, class, details, roof parameters and historic mesh span. The original signed business point and category must still match to apply dated colours and lettering. Adjacent mapped tenants remain independent.

| Archived building and street address | Setback | Canopy | Front high point → rear eave | Main depth | Retained roof cells | Withheld median error |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 3977988 · 63 Williamson Avenue | 4.65 m | 3.36 m | 6.51 → 5.92 m | 7.30 m | 47/47 | 0.013 m |
| 3967222 · 638 Dominion Road | 0.94 m | 3.77 m | 8.41 → 6.88 m | 14.12 m | 205/237 | 0.027 m |
| 4032728 · 706 Dominion Road | 1.34 m | 3.15 m | 7.54 → 6.75 m | 10.18 m | 29/30 | 0.025 m |

Setback is measured from the published footprint edge. Heights are relative to the archived building base. The canopies on Dominion Road continue beyond the footprint. At Rocklands Avenue the photos show the red corner return and a secondary door below a short canopy. The rear wing has a separate lower roof with a median height of 3.45 m from 133 surface cells.

The [replay](shop-sections.py) uses NZTM cell centres in the Auckland 2024 1 m DSM © Regional Software Holdings Limited via LINZ, CC BY 4.0. Inspect the roof step along the street normal and choose a wall and rear break consistent with the photographs. Inside the higher roof, drop a 0.58 m side strip and the first 1.28 m and last 0.77 m in depth. Fit a straight slope on returns over 4.9 m and remove residuals over 0.23 m between fits. A separate check withholds one in five cells on a fixed grid before fitting and measures the absolute elevation error on all withheld high returns. This checks consistency within the raster. Roof edges, ground levels and wall setbacks are approximate at 1 m sampling. The canopy medians use 35, 33 and five cells respectively. The rear extension and canopy fits have lower confidence than the broad upper planes.

### Street observations

- Williamson Avenue, 9 November 2017. [KartaView 3673537/29](https://kartaview.org/details/3673537/29) and [30](https://kartaview.org/details/3673537/30), contributor 17953 and Grab. Frames 1323643261 and 1323643277 show a pale upper wall, dark ribbon windows, blue name panel, central entrance and red glass strips.
- Dominion Road at Rocklands Avenue, 4 December 2020. [KartaView 3315569/51](https://kartaview.org/details/3315569/51), [56](https://kartaview.org/details/3315569/56) and [63](https://kartaview.org/details/3315569/63), contributor 40982 and Grab. Frames 1200416341, 1200416477 and 1200416657 show two side windows with white divisions, the masonry street row and red return.
- Kensington Dairy, 4 December 2020. [KartaView 3315569/98](https://kartaview.org/details/3315569/98) and [99](https://kartaview.org/details/3315569/99), contributor 40982 and Grab. Frames 1200417485 and 1200417501 show two tall dark windows in a pale wall and a navy two-line fascia.

The [adapted numerical observations](../../src/auckland/architecture-shop-colours.js) are shared under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) with attribution to [KartaView](https://kartaview.org/terms), contributors and Grab above. Positions, paint shades, window dimensions, profiles and sign extents are visual estimates. Only public, processed and blurred frames were used. The viewer contains no photographs, copied graphics or historical sponsor labels. The dated evidence cannot establish today's trading status or paintwork.

Run `node test/shop-sections.mjs` to check the original walking sheets and packed skyline history, current street access and all three walking detail levels. For the optional surface replay place `BA31_10000_0405.tiff` and `BA31_10000_0505.tiff` in one folder and run `python3 scripts/auckland/shop-sections.py PATH_TO_DSM_FOLDER --check` with NumPy, Rasterio and Pillow installed. The replay makes no network requests.
