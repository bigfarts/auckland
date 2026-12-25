# Symonds Street waiting shelter

[OpenStreetMap way 372927268](https://www.openstreetmap.org/way/372927268)
is the **1910 former tram shelter and public conveniences** beside Grafton
Bridge. The viewer used to show a weatherboard house, garden and solid
front wall. The replacement shows the open daytime waiting bay, bench,
return entrances, privacy walls and bowed canopy following the
[2022 Auckland Council restoration](https://ourauckland.aucklandcouncil.govt.nz/news/2022/08/auckland-s-first-ever-women-s-public-toilets-are-open-again/).

## Geometry controls

* [Auckland 2024 Part 1 LiDAR](https://doi.org/10.5069/G9HH6H8T),
  Regional Software Holdings Ltd, Ministry for the Environment and LINZ,
  surveyed by Woolpert, CC BY 4.0. Run
  `python3 scripts/auckland/measure_tram_shelter.py BA32_1000_3703.laz`
  on the original point cloud with NumPy and laspy with LAZ support.
  Origin E 1757239.295, N 5919393.709, heights NZVD2016 metres.
  In the viewer the u axis turns 2.045 radians from east toward south.
  Positive v points toward Symonds Street. Median front and rear wall
  returns are at v 2.398 and −2.636 m. Axis positions near −4.78 and
  +4.86 m describe the outside walls with projecting plaster piers.
* The longitudinal ridge is at 76.519 m. Both adjacent roofs drain
  inwards to valleys at 74.968 m. Across 730 points behind the
  pediment the folded profile has 28 mm median absolute error and
  117 mm at the 95th percentile. The canopy spans 5.88 m with its
  leading edge about 2.50 m beyond the wall. A quadratic fitted to
  alternate 16 cm bands along v predicts the 81 withheld samples to
  38 mm median absolute error and 111 mm at the 95th percentile.
  The tallest central return is 77.58 m. The 77.88 m top of the ball
  is a photographic estimate beyond the sampled stem.
* The [2024–25 7.5 cm urban aerial](https://data.linz.govt.nz/layer/121752-auckland-0075m-urban-aerial-photos-2024-2025/)
  from Auckland Council and LINZ, CC BY 4.0, confirms the canopy and
  eaves, paved footpath, bowed end walls and side entrances. The two
  mapped wall lines keep their own nodes. Only the stamped lines with
  unspecified finish transfer to the building. Both curves include
  collision, backing and extended returns to the building. The sign
  clearance check includes both low canopy corners. It retains the AT
  sign records, including boards absent from the older photographs.

## Appearance and access

[Patrick Reynolds' photographs for Salmond Reed](https://www.salmondreed.co.nz/projects/symonds-st-conveniences-and-former-tram-shelter)
show the restored cast date, fanlights, dark red brick, light plaster,
rain pipes and cast-in-place floor. The nearly frontal view scales to
roughly 60 pixels per metre at 824 px width using the measured outer
piers. The principal opening spans approximately 3.08 m, with the
outer window centres about 3.73 m each side. The inside view establishes
a long timber bench and three visible legs. The monogram and wall mural
are omitted. The gate remains folded back as in the daylight view.

* [Mike Donald, 24 January 2024, CC BY 2.0](https://commons.wikimedia.org/wiki/File:Symonds_Street_Bus_Shelter_and_Toilets_53564809943.jpg)
  shows the open shelter, side access, canopy stays and pavement edge.
* [Itineris55, 9 December 2022, CC BY-SA 4.0](https://commons.wikimedia.org/wiki/Category:Symonds_Street_Public_Conveniences_and_Former_Tram_Shelter)
  shows the closed grille, pier panels and outside fixtures. Pictograms
  are simple original geometry. No source image is included.

The waiting bay depth, vent details, bench setback, cast profiles,
materials and colours are approximations. The outer approaches and
waiting area are walkable. The actual rooms are closed at their
thresholds. Recorded terrain and street routes are unchanged. The raised
slabs meet the pavement with a maximum 13.3 cm step on the tested walks.

Run `node test/tram-shelter.mjs` to check the archive guards, approach
and collision geometry with adjacent street objects, laser sections,
three detail levels and both far meshes. The Domain pavilion shares this
historical page and keeps its own independent signature. Check the
neighbouring models with `node test/bandstands.mjs` and
`node test/pergola.mjs`.
