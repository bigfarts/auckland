# Parking decks projecting beyond high-rise outlines

Fort Street at Gore Street, central Auckland, has a split-level street frontage. LINZ building 3973360 describes the Vero Centre office building, including its tower and upper roof plate. Its lower car park has a separate bent wall about 67.55 m long facing Fort Street. The 2024 bare-earth grid interpolates across this enclosed volume, rising from 3.3 m on the street to 13.6 m beneath the building. Without the lower deck this produces a conspicuous triangular mound between the offices.

The outline atlas continues to show the registered tower footprint and its original courtyard rings. The supplementary deck marks a stepped building and shares the tower's identity in the walking and skyline meshes. It has no separate LINZ ID. The plan is guarded by the original ring, holes, base, height, use and upper contours. A changed survey suspends the projection. The near mesh adds collisions along the walls and recessed jambs. Neither the mapped driveways nor the pedestrian entrance has been extended through the building.

## Evidence and fit

* [Auckland 2024 point survey BA32 3604](https://opentopography.s3.sdsc.edu/pc-bulk/NZ24_Auckland/CL2_BA32_2024_1000_3604.laz). In NZTM metres use X = easting − 1756000, Z = 5919600 − northing and NZVD2016 elevations. The west face runs from (1626.48, −1119.17) to (1661.57, −1108.62), the east face to (1692.27, −1112.20). Fit the two traces through repeated returns at several heights. The rails are partly classified as high vegetation. Use recurring lines and sill spacing across levels, excluding high and low noise classes, to separate the screen from nearby tree crowns.
* The 2024–25 Auckland orthophoto shows the junction and neighbouring roofs. The tall buildings cast heavy shadow. [Paora's photograph from Galway and Gore Streets, 13 December 2025](https://commons.wikimedia.org/wiki/File:Vero_Centre_Auckland_PA01.jpg) shows pale piers, alternating screened openings, a taller upper opening, silver and warm-coloured rail faces and a continuous beam above the open top deck. [Ministry for the Environment, Urban Design Case Studies, pp. 90–93](https://www.boprc.govt.nz/media/90696/urban-design-case-studies-colour.pdf#page=93) describes the two street frontages. The solid piers, bands and opening widths are estimates from that evidence. No photograph, artwork or lettering was reproduced.
* The laser resolves the main car park slab at 18.65 m, beam at 22.10 m, intermediate edges near 10.14 and 13.14 m and a projecting canopy at 7.56 m. The street-side screens alternate with solid piers where the intermediate edge returns stop. The side and rear junctions close against adjacent measured outlines. The covered interior, ground panels, finish colours, jamb depths and door widths are approximate. Two driveway centres and a pedestrian opening follow OpenStreetMap ways 1208961443, 1208961442 and 778708902.
* At the east wall the interpolated surface rose to 4.36 m beside a footway around 3.34 m. Cap the excess at a gentle grade through the class-2 pavement returns and taper it within 3.5 m either side of the wall. This changes 195 native posts, all between X 1658–1693 and Z −1115 to −1105. The mesh correction requires the building and all four signed approaches, including path 1191569429. The interior ramp itself remains under the slab. The alteration does not propagate to neighbouring sheets or the upper street.

## Pavement below the street trees

Beyond a narrow mapped walkway the earlier surface exposed grass beneath the awning. Compare ground returns across the walkway and adjacent strips, avoiding the garages. Use the first 25 m along the west face and 24–31 m along the east face. The laser replay prints ground counts, low vegetation counts, median return intensity and 75th percentile vertical difference from a fitted plane in each strip.

The area 5.95–6.96 m from the west wall has 130 ground returns, no low or medium vegetation returns and 54 mm vertical spread. Its median intensity of 1164.5 is close to the adjacent mapped walk at 1147. The roadway beyond is darker at 871. East of the garage, 2–4 m from the wall, 58 ground returns have 34 mm vertical spread and median intensity 1188 versus 1161 on the adjacent walk. Relative intensities help compare surfaces in the same capture. They cannot resolve the finish or establish whether a narrow seam is planted.

Extend the existing paving finish from the wall to the measured kerb. The extent uses the signed deck, four approach ways and 17 consecutive kerb vertices, sampled in 2 cm units. The walking and distant masks share this area, underneath the paths, vehicle crossings, shared street and road paint. Paving below the awning remains an inference where the roof or trees intercept the laser.

## Street canopy

Six OpenStreetMap tree points continue the street planting between the two shared paving runs. The laser places three previous vegetation peaks inside the parking enclosure. These peaks are suppressed by key. The replacement trees are registered to the signed deck. The gate screen has dark backing because the enclosed volume has no surveyed interior.

* Use a kerb-aligned window about each point. Exclude the horizontal awning within 26 cm of its measured surface, building and noise classes. Keep vegetation classes 4 and 5. The second crown has mostly unclassified returns, so narrow that window around its mapped root. At the last root keep the eastern group clear of the garage crossing. Evidence for a second tree there is ambiguous.
* From west to east the six groups contain 272, 22, 103, 175, 329 and 60 usable returns. Their 98th percentile elevations are 13.06, 6.35, 10.82, 11.85, 13.58 and 8.64 m. Use half the 2nd to 98th percentile span in each direction for initial crown radii. The final radii differ from those spans by up to 24 cm after fitting to the street and projecting awning.
* Roots at the west end are within 23 cm of their mapped points. At the east end the three estimated roots move up to 2.05 m towards the observed crowns on the kerb side of the footway. Species, branching, planting pits and these obscured roots remain estimates. The final tip heights across three detail meshes differ from surveyed crown elevations by 18 cm on average. This is a fit to the same point survey.
* The tree test also checks the parking screen, awning, nearby buildings, walking and traffic clearances and tree collisions along all four signed approaches. Use the optional point replay below to repeat the size and elevation comparison.

## Reproduction and scope

Use the local 1 m surface tiles described in the Auckland survey scripts. The first command checks sheet 1_-1. Omit the sheet argument for the region. No command requests data from a server.

```sh
python3 scripts/auckland/lower-deck-screen.py /path/to/dsm --sheet 1_-1
python3 scripts/auckland/lower-decks.py /path/to/CL2_BA32_2024_1000_3604.laz /tmp/lower-returns.json
node test/architecture-lower-deck.mjs /tmp/lower-returns.json
node test/architecture-deck-trees.mjs /tmp/lower-returns.json
node test/vegetation-promenades.mjs
node test/terrain-parking.mjs
```

The broad scan read 4,223 sheets. It considered 2,090,665 interior road stations up to 2 m apart on named surface streets, sampling both sides 10, 17 and 21 m beyond the kerb. Of 160,037 steep unobstructed profiles, the local DSM covered 159,980. A 5 × 7 m window must show an elevated surface and at least ten sample positions in one 16 cm band. This retained 3,293 profiles to investigate, including six at Fort Street. Each output line lists sheet, road name, way, side, distance, kerb XZ relative to the sheet, unit normal, road height, ground rise, regional target XZ and median surface height.

The screen is a search aid. Recheck current footprints on adjoining sheets, motorway decks, walls, trees, vertical returns, aerials and access before registering a missing structure. In the centre, St Peter's College was already represented from the next page. The apparent slabs at Boston Road and Claremont Street were the motorway. Kitchener Street and Bowen Avenue samples were tree canopies. The screen omits outer margins of sheets, unnamed roads and narrow structures and is not an exhaustive inventory. Only the confirmed Vero extension is enabled here.

## Checks

The laser replay divides the two face fits into alternate millimetre point groups, refits each and checks the other. Median horizontal residuals were 0.142 m west and 0.131 m east on 508 and 487 wall returns respectively. Both groups give the same 10.14, 13.14 and 22.10 m levels within 3 cm. All groups come from the same inspected capture. The height checks select returns near the identified surfaces and describe geometric agreement there, not independent survey accuracy.

* Across 367 class-2 pavement returns, mean absolute error dropped from 0.060 m to 0.044 m.
* Across the three walking levels and skyline the highest visible surface averaged 0.042 m absolute error at 950 slab returns and 0.122 m at 653 canopy returns. Five near-edge canopy rays encounter the higher projecting lip.
* From (1594.9, −1143) at elevation 5.45 m facing east, all seven rays through the former exposed slope encounter the new wall or canopy before that terrain in all four meshes. The tests traverse the approaches, check wall collision and reject a changed outline or approach.

## Credits

[2024 Auckland Part 1](https://doi.org/10.5069/G9HH6H8T) and [Part 2](https://doi.org/10.5069/G9M906V9) were captured by Woolpert and supplied by the Ministry for the Environment, Regional Software Holdings Ltd, Auckland Council and Toitū Te Whenua Land Information New Zealand via LINZ and OpenTopography. Elevations © RSHL for Part 1 and Auckland Council for Part 2. NZ Building Outlines © LINZ. Auckland urban aerial imagery 2024–25 © Auckland Council via LINZ. Those sources are [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Street, tree and access data © OpenStreetMap contributors. Derived site records are offered under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Paora's photograph is CC0.
