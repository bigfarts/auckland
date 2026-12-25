# Industrial silos and their loading yards

An outline in the Auckland survey can represent an elevated bin, a common loading building under several bins, or a simple shed. On three sites an 11 m peak had been assigned to almost every bin. Local archive and original skyline checks now recover 23 cylinders on 22 plans, including a pair of drums on one shared base. The new data consist of measured dimensions and a small set of source and skyline checks. Geometry is generated locally. The viewer needs no image or point-cloud downloads.

## Sites and source correspondence

| Sheet and approximate centre | Existing plan IDs | Measurement |
| --- | --- | --- |
| Onehunga Wharf, 2_7, −36.93246, 174.78570 | 3932388, 3932390, 3932392, 3932394 | Two 3.90 m radius stepped bins, one 3.31 m simple bin, two adjoining 4.52–4.53 m drums under the shared machinery house. Roofs at 31.32–43.18 m NZVD2016 above a yard near 3.1 m. |
| Māngere, Te Tiki Road, 0_12, −36.99031, 174.76309 | 4073108–4073118 and the near wall of 4073598 | Five smaller and eight larger bins in three rows. Heights 24.02–29.63 m above datum on a yard near 10.1 m. |
| Albany Highway industrial yard, −4_-10, −36.75465, 174.70105 | 3883013–3883017 | Five 2.21–2.22 m radius bins with steeper conical caps. Crests at 63.73–63.78 m above datum on a yard near 49.1 m. |

The two additional western bins in Māngere have inferred IDs −6000007008301 and −6000007008302. They have separate footprints and no LINZ outline claim. The retained positive IDs identify the prior records. The atlas can compare the active rings to those published by LINZ even where they disagree. No existing ID was removed.

[The historical Onehunga photograph by Ingolfson](https://commons.wikimedia.org/wiki/File:Holcim_Depot_Port_Of_Onehunga.jpg) shows the stepped upper machinery housing, pale finish and steel access equipment. [The view from Ngā Hau Māngere Bridge](https://www.tripideas.nz/place/nga-hau-mangere-bridge) shows the opposing face, raised access, tie between the two small heads and the sloping transfer gallery. [MSC's project description](https://msc.co.nz/project/sistema-plastics/) supports the identification of the Māngere complex. These references provide context and exterior observations. Geometry uses the 2024 survey wherever visible in the returns. Images and company marks are excluded.

## Method and limits

* Screen near-circular unlabelled exterior rings above 4.2 m diameter against the existing 1 m laser height and footprint audit. Review groups of high residuals in the orthophoto. The three selected groups contain repeated round roofs, corresponding wall arcs and a clear relationship to neighbouring industrial premises. A circular plan alone is insufficient. This is a targeted review with manually seeded rings.
* Use [Auckland urban photography](https://data.linz.govt.nz/layer/121752-auckland-0075m-urban-aerial-photos-2024-2025/) at native resolution to distinguish heads, shadows, raised bins and connections. The 512 px source blocks in the 2024 7.5 cm LINZ mosaic are BA32_1000_4907 columns 3–4 and rows 7–8, BB32_1000_0802 columns 10–11 and row 5, and BA31_1000_2142 column 4 and row 15. These are zero-based block coordinates as in [Native.chip](architecture-appearance.py). The larger apron extents use the local 60 cm sheet images. Vertical displacement shifts the apparent centres of tall roofs.
* In the original laser returns, fit the horizontal coordinates of a vertical belt, using a Cauchy loss and progressively smaller tolerances from 42 to 5 cm. Exclude noise classes 7 and 18. The final belts had 101–442 points per bin across 18–24 of 24 angular sectors, with median radial deviations of 2.5–8.5 cm. Fit the cap elevation as a robust line in radius. Two stepped bins have separately fitted inner cap, neck and outer shoulder. Absolute heights and radii are recorded at centimetre resolution. The atlas outlines use the project's decimetre grid.
* For the paired Onehunga drums, use the line through their two centres as the local long axis. The lower storey spans about 17.7 m along that axis, with a 5.58 m lean-to at the south end. The visible shoulders occupy a band near 36.95 m. The upper gables rise to 40.86 and 43.18 m, changing height near a point 1.02 m south of the common midpoint. These levels and the transfer positions are manually read from the fitting returns. Cross-sections of the east gallery connect the bin at about 19.4 m to the edge of the existing east shed at 15.7 m over 31 m. Piers lie near local eastings 49.91 and 60.12 m. The east shed retains its original record. Returns around 3932392 trace the wraparound flight past the conveyor at roughly 18.8 m.
* At Māngere, keeping the old north wall would embed five cylinders up to 2.31 m into the warehouse. A robust straight line fitted to 529 wall returns from 12–20 m intersects the original adjacent edges about 3.0 and 3.6 m from the two old corners. All other vertices, plant, height, business name and way records are retained.
* The native bins use open discharge cones and side-braced supports. The viewer checks the feet and braced planes at walking level and allows passage between them. The common loading building has a solid ground contour. Upper plant stairs and decks are visual geometry. The number and spacing of small seams, pipes, railings, stairs and windows, lower support shapes, tones and partially hidden paving edges are approximations. Yard masks do not create roads or imply public access.
* Match every original plan and pitch on the sheet before applying any part of a site. The combined tall building is also in the direct skyline. For the other 20 original shapes, require exact packed vertex counts, lengths, position digests and unoccupied ranges. Extra rings are linked to the revised warehouse's range as separate buildings. A conflict disables the full site's packed replacement.

## Validation

The original elevation survey and imagery informed selection. For fitting, reserve the points where `(7 × local X mm + 13 × local Z mm) mod 11 = 10`. This is a withheld sample from the same capture. It is not an independent date or a separate source of absolute accuracy. Compare the highest intersection of each vertical ray with real submitted geometry, using points at least 19 cm inside the fitted radius above the wall belt. Include roof fittings and service geometry.

| Mesh | Rays hitting both versions | Old mean absolute error | Revised on the same rays | Revised on all 562 rays |
| --- | ---: | ---: | ---: | ---: |
| Walking level 0 | 445 | 11.137 m | 0.219 m | 0.243 m |
| Walking level 1 | 416 | 10.668 m | 0.229 m | 0.243 m |
| Walking level 2 | 388 | 10.501 m | 0.212 m | 0.235 m |
| Direct and decoded packed skyline | 366 | 9.042 m | 0.201 m | 0.254 m |

All revised meshes intercept all 562 rays. The previous versions miss the remaining rays entirely. For 396 withheld side returns with one-to-one prior rings, mean horizontal distance falls from 1.216 m to 0.085 m. Including the two new cylinders gives 0.087 m across 444 points. The shared rectangular loading building is excluded from that radial comparison. The warehouse wall on 47 checks changes from 3.204 m to 0.200 m. The collision regression samples 7,548 previously clear points along mapped paths and road lanes within 65 m of the three site origins. It also checks each open bin centre, each support row, the shared loading base and clearance from other plans.

## Reproduction

Use Node with the project dependencies, Python, NumPy, SciPy, laspy and lazrs. Supply these public LAZ files in `$WORK`, under their original names. The shorter names BA32_4907.laz, BB32_0802.laz and BA31_2142.laz are also accepted.

* [Onehunga, BA32 4907](https://opentopography.s3.sdsc.edu/pc-bulk/NZ24_Auckland/CL2_BA32_2024_1000_4907.laz)
* [Māngere, BB32 0802](https://opentopography.s3.sdsc.edu/pc-bulk/NZ24_Auckland/CL2_BB32_2024_1000_0802.laz)
* [Albany, BA31 2142](https://opentopography.s3.sdsc.edu/pc-bulk/NZ24_Auckland/CL2_BA31_2024_1000_2142.laz)

```sh
export OPENBLAS_NUM_THREADS=1 VECLIB_MAXIMUM_THREADS=1 OMP_NUM_THREADS=1
python3 -B scripts/auckland/silo-survey.py "$WORK" "$WORK/measure.json" "$WORK/check.json"
node scripts/auckland/silo-register.mjs "$WORK/measure.json" "$WORK/silo-data.js"
cmp "$WORK/silo-data.js" src/auckland/architecture-silo-data.js
node test/architecture-silos.mjs
node test/architecture-silos.mjs "$WORK/check.json"
```

The standalone test works without the laser tiles. [Regenerate the atlas](outline-audit.md) after applying the changes.

## Credits

The [2024 Auckland Part 1](https://doi.org/10.5069/G9HH6H8T) and [Part 2](https://doi.org/10.5069/G9M906V9) laser survey was captured by Woolpert and supplied by the Ministry for the Environment, Regional Software Holdings Ltd (RSHL), Auckland Council and Toitū Te Whenua Land Information New Zealand, via LINZ and OpenTopography. Elevations © RSHL for Part 1 and Auckland Council for Part 2. NZ Building Outlines © LINZ. Auckland urban aerial imagery 2024–25 © Auckland Council via LINZ. Those sources are licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Site context © OpenStreetMap contributors. The derived records are offered under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/).
