# Pad width, vehicle crossings and garden returns

These four [aligned OSM outlines](alignment-returns.md) have independent evidence of the access side, the approximate area of paving and the boundary cover. [Two angled views](oblique-fronts.md) locate the first building’s street openings. The others use estimated window layouts. For the first three homes in Red Beach the public KartaView photo API returned no records within 80 m of the individual building centres. The one record in the wider 235 m search was over 125 m away.

## What the photographs and points support

Use the [2024–25 Auckland 7.5 cm aerial photographs](https://data.linz.govt.nz/layer/121752-auckland-0075m-urban-aerial-photos-2024-2025/) AZ31 4941, 4942 and 5033, and [2024 Auckland Part 1 LiDAR](https://doi.org/10.5069/G9HH6H8T). X is NZTM easting minus 1,756,000 and Z is 5,919,600 minus NZTM northing. The following points are local metres. The garage-side coordinates start at the *normalised* wall's first endpoint and increase along the wall. A different second axis points out into the yard. Ground details were read in the original orthophoto frame. Roof lean corrections were used only for elevated features.

| OSM way | Garage wall | Private pad centre along wall | Approx. width | Crossing centre X, Z | Approx. width |
|---|---|---|---|---|---|
| [886342452](https://www.openstreetmap.org/way/886342452) | 4 | 3.70 m | 5.84 m | −4188.80, −27682.80 | 2.96 m |
| [1106729308](https://www.openstreetmap.org/way/1106729308) | 3 | 3.86 m | 4.86 m | −4432.97, −27708.19 | 4.72 m |
| [1106771052](https://www.openstreetmap.org/way/1106771052) | 1 | 2.33 m | 5.00 m | −4393.33, −27625.41 | 4.18 m |
| [1424563938](https://www.openstreetmap.org/way/1424563938) | 17 | 3.06 m | 5.76 m | −8442.03, −26543.15 | 3.12 m |

- The first apron narrows and shifts toward the south near the path. The house casts a deep shadow over the private concrete. The visible door is under a small gabled porch. The private pad widens to the left beyond the garage. Across the house, a light louvred patio cover is visible against the dark roof. Laser returns support its roughly 5.83 × 3.08 m top, at 2.59 m above the building datum. The aerial brightness pattern repeats at about 0.20 m. Two exposed supports, framing dimensions and blade angles are approximations. There is no closed wall under that cover.
- The second driveway meets a low, nearly flat wing. The front of a parked car reaches towards that return. A large uninterrupted lawn and planting strip occupy the other half of the frontage, so the entrance walk joins the drive instead of crossing the lawn. High survey returns on both sides cease before the street.
- At the third, the gutter over the opening, a dark line across the apron and an independent car-sized group of positive height returns all indicate a bay in the shorter wing. The pedestrian approach is separate. A low clipped hedge along the other half of the boundary replaces a guessed timber screen. The side next to the apron steps up from a low divider to about 1.7 m beside the house.
- At the fourth, on Ora Nui Street in Wainui, a bright double pad, a car-sized cluster of low returns and a narrower public leg align with a single-storey wing. Two runs of dense foliage reach roughly 1.2 m, with a wide opening around the pad. The short entrance path and the position of the post beside the crossing are inferred.

An isolated bright cap and its shadow beside the first public crossing correspond to two returns 0.85–0.95 m above terrain. The post is fitted beside the concrete, with clearance for the box and sidewalk. At the second site only the approach is clear. Its inferred post sits at the shoulder of the crossing. At the third it stays beside the pedestrian opening. Placement checks use the rectangular extents of the private and public slabs separately.

The inner limits of shadowed concrete, finishes, number of leaves and short porch links remain estimates. Only the first property has a door location and garage opening measured in two angled photos. The street model retains its own kerb line. Each outer leg extends slightly inside the seal so that its shoulders form a complete crossing. Neither pad nor shade changes the footprint.

For parcel edges, use only the lines with matching 5 cm endpoints, type and flags. Sample the raw heights in 1 m stations within 0.41 m either side of each line. Compare isolated vegetation hits with the photograph before retaining a run. Use repeated positive heights above the local DEM for the screen top and uninterrupted low returns plus the visible lawn for open sections. In particular, a high rear fence does not justify continuing a full-height screen across the front garden.

## Checks and sources

Run `node test/laser-approaches.mjs` in the repository. This checks the apron in both walking meshes, a single exit through the kerb, clear paths, garden returns, pergola post collisions and rejection of stale stamps. The definitions live in `architecture-slab-links.js`, `architecture-terrace-shade.js` and `streetscape-laser-runs.js`.

Auckland Council aerial imagery via Toitū Te Whenua Land Information New Zealand, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Copyright in the underlying laser dataset from which this work has been derived is owned by Regional Software Holdings Ltd (RSHL). Data supplied by the Ministry for the Environment, RSHL and Toitū Te Whenua Land Information New Zealand under CC BY 4.0 via OpenTopography. Parcel lines and DEM via Toitū Te Whenua Land Information New Zealand, CC BY 4.0. Outlines and streets © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL. No raw photographs or point files are distributed.
