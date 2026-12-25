# Freestanding memorials

## Inventory

Run from the project root with Python, osmium, pyproj and shapely.

```sh
OSMIUM_POOL_THREADS=1 python3 scripts/auckland/monument_inventory.py /path/to/nz.osm.pbf inventory.csv
```

The review list is geographic data © OpenStreetMap contributors under the [Open Database License 1.0](https://www.openstreetmap.org/copyright). It uses [Geofabrik New Zealand](https://download.geofabrik.de/australia-oceania/new-zealand.html) and the actual hosted sheet keys. The 2026-12-23 21:21 UTC snapshot yielded 1,078 candidates. Overlapping tags include 215 historic memorials, 32 monuments, 716 artworks (305 sculptures, 83 statues, 41 pouwhenua), and fountains. Several rows may identify a single place. The Grammar memorial, for instance, is both node 2671082107 and way 1339700876.

Use the list to locate candidates for review. A tag can describe a plaque, a mural, a historic site, indoor art or an entire building. A way centre may be metres away from the actual shaft. Restrict geometry to items with a distinct surveyed footprint, a verified form in ground photographs, an elevation check, no existing model and a supported walk plan. The six sites below meet those tests. No runtime code scatters models from open-ended point tags.

## Survey

Auckland 2024, NZTM2000, NZVD2016. The model uses x = easting − 1756000 and z = 5919600 − northing in metres. OpenTopography distributes the [Part 1](https://doi.org/10.5069/G9HH6H8T) and [Part 2](https://doi.org/10.5069/G9M906V9) point clouds under CC BY 4.0. See public/credits.txt for rights holders. Use the following source patterns with the grid and tile columns below. Clevedon uses NZ24_Auckland2. The other five use NZ24_Auckland.

```
https://opentopography.s3.sdsc.edu/pc-bulk/NZ24_Auckland/CL2_{grid}_2024_1000_{tile}.laz
https://nz-imagery.s3.ap-southeast-2.amazonaws.com/auckland/auckland_2024_0.075m/rgb/2193/{grid}_1000_{tile}.tiff
```

Single-worker section check with NumPy and laspy[lazrs], followed by the viewer test.

```sh
python3 scripts/auckland/measure_monuments.py /path/to/laz
node test/street-monuments.mjs
```

| Site | Grid | Tile | OSM n=node, w=way | Highest central return above local ground (m) | Fitted top above local pavement (m) |
|---|---|---|---|---:|---:|
| Quay Street beacon | BA32 | 3504 | n8886497250 | 5.805 | 5.87 |
| Howick, Stockade Hill | BA32 | 4333 | n7286960255 | 5.912 flagged | 6.04 |
| Manurewa | BB32 | 1327 | w809880082 | 4.648 | 4.78 |
| Clevedon | BB33 | 0903 | n6313709579, n7821482188 | 5.274 | 5.34 |
| Drury-Runciman | BB32 | 2637 | n10129314308 | 3.560 | 3.602 |
| Waiuku | BB31 | 4945 | n7189931349 | 5.635 | 5.775 |

Orient the local frame along the outer steps in the Auckland Council 7.5 cm ortho and check that the high returns cluster above the shaft. Infer the step sequence from changes in median height and ground views. Compare the maximum central return to the median class 2 ground elevation within four metres. Small tips often lie between laser samples. At Howick the last ordinary return is 2.753 m. Three isolated high returns just over the shaft were classified as noise. Their grouping, the aerial shadow and the photographed proportions support an approximate 6 m obelisk. These fitted heights and interpolated mouldings are visual estimates, especially at Howick. The pavement datums include small local adjustments to match the viewer's triangulated street surface.

The stepped slabs, octagonal faces and elliptical-ended platform share their plan with the collision and stair sampler. The high blocks at Manurewa and Clevedon are solid obstacles. Clevedon's smaller stone has an independent position and collision. Each 60 m cell owns its complete object when it loads. The same profile is appended to the corresponding packed AKV2 panorama page, without changing source data. The test casts rays through each walking mesh, checks clearance at the perimeter and verifies the indexed, quantised distant silhouettes.

## Ground views

[Manatū Taonga](https://nzhistory.govt.nz/memorials) and the contemporary photographs linked below establish the appearance. The viewer contains hand-modelled architectural shapes and omits inscriptions, relief artwork and portraits. Geometry and finishes are estimates. No photographs are redistributed.

* [Auckland Harbour Board](https://nzhistory.govt.nz/memorial/auckland-harbour-board-war-memorial), [DPA Architects](https://dpaarchitects.co.nz/projects/ww1-memorial-beacon), [restored beacon](https://commons.wikimedia.org/wiki/File:NZ_AK_First_World_War_Memorial_Beacon.jpg). The [Council account](https://ourauckland.aucklandcouncil.govt.nz/news/2022/11/glorious-1915-orb-returns-to-quay-street-a-beacon-for-safe-journeys-home/) confirms the 500 mm red orb and replacement ironwork.
* [Howick and Pakuranga](https://nzhistory.govt.nz/memorial/howick-first-world-war-memorial), [east elevation](https://commons.wikimedia.org/wiki/File:Howick_and_Pakuranga_WWI_Memorial_from_ENE.jpg), [west elevation](https://commons.wikimedia.org/wiki/File:Howick_and_Pakuranga_WWI_Memorial_from_WSW.jpg).
* [Manurewa](https://nzhistory.govt.nz/memorial/manurewa-war-memorial), [front view](https://commons.wikimedia.org/wiki/File:Manurewa_First_World_War_memorial_340.JPG).
* [Clevedon](https://nzhistory.govt.nz/memorial/clevedon-war-memorial), [shaft and urn](https://commons.wikimedia.org/wiki/File:Clevedon_War_Memorial_from_N.jpg), [basalt plinth](https://commons.wikimedia.org/wiki/File:Clevedon_War_Memorial_from_NE.jpg).
* [Drury-Runciman](https://nzhistory.govt.nz/memorial/drury-first-world-war-memorial), [corner columns and stone ball](https://commons.wikimedia.org/wiki/File:Drury-Runciman_War_Memorial_from_SE.jpg). A simple obelisk would miss the distinctive silhouette here.
* [Waiuku](https://nzhistory.govt.nz/memorial/waiuku-first-world-war-memorial), [stepped base and shaft](https://commons.wikimedia.org/wiki/File:Waiuku_War_Memorial_from_W.jpg).

## Ponsonby, Three Lamps

The junction standard is a separate architectural light. [OSM node 630951303](https://www.openstreetmap.org/node/630951303) already contributes a street light at this point. Its generic outreach arm is suppressed, preserving local spacing for infill. The [ground view](https://commons.wikimedia.org/wiki/File:Three_Lamps_in_Ponsonby.jpg) and [close view of the brackets](https://www.holidify.com/places/auckland/ponsonby-sightseeing-1255073.html) show three suspended tapered lanterns, a high finial and curled stays. The model approximates the scrolls. No photographs are bundled.

The 7.5 cm BA31_1000_3649 aerial resolves the footprint. In CL2_BA31_2024_1000_3649.laz use the ground within four metres of the mapped point (53.831 m) and isolate returns within two metres horizontally and 8 to 10 m above that datum. Four class 18 points form two pairs near (−504.89, −1032.61) and (−502.99, −1032.58) at 8.84–9.16 m above ground. A regular three-arm plan gives an arm radius of 1.90 / √3 m and a mast just south of their midpoint. The aerial and the low returns at the shaft agree with this solution. The third head, lens height and 10.93 m tip are inferred from that spacing and the photographed proportions. No isolated return is interpreted as a post elsewhere.

```sh
node scripts/auckland/night-lamps.mjs --cells=-1_-1
node test/street-monuments.mjs
node test/night-lamps.mjs
```

This removes the former generic arterial head from the packed table. Three permanent lantern sources share the positions used for the geometry.

## West Auckland and Rodney

Use the same Auckland 2024 LiDAR workflow above. Waikumete is in NZ24_Auckland, the other three in NZ24_Auckland2. The 7.5 cm orthophotos cover the first three. No high-resolution aerial was used for Port Albert. All four sites have both walkable and packed geometry. The nearby cube at Waikumete and the separate brick gates at Port Albert are excluded.

| Site | Grid | Tile | Nearby OSM feature | Central height above the median ground within 4 m | Model height |
|---|---|---|---|---:|---:|
| Waikumete Cenotaph | BA31 | 4433 | w1210444132 | 8.136 m flagged | 8.212 m |
| Warkworth | AZ31 | 1736 | n10200937355 | 5.286 m | 5.391 m |
| Port Albert | AY30 | 4850 | n12728429107 | 3.065 m | 3.247 m |
| Wellsford | AZ31 | 0110 | n12728532044 | 2.135 and 1.972 m, pier medians | 2.134 and 1.967 m |

* [Waikumete Cenotaph](https://corfe.co.nz/portfolio/memorial-parks/cenotaph-waikumete-cemetery). The landscape architect confirms the two separate granite seats around the obelisk. The OSM way carries the name of the [Auckland Provincial Memorial](https://www.nzwargraves.org.nz/cemeteries/auckland-provincial-memorial). That is the nearby white cube in this [wide view](https://commons.wikimedia.org/wiki/File:Auckland_Provincial_Memorial_20230319_102428.jpg). The [closer view](https://commons.wikimedia.org/wiki/File:Auckland_Provincial_Memorial_20230319_102359.jpg) shows the light veneer, stepped base and older granite. Five isolated class 18 returns cluster within 0.3 m of the shaft between 7.768 and 8.136 m. Their position and the tower proportions support a tip above the 6.942 m ordinary return. Both seat walls have a median top 0.618 m above the datum. Each runs roughly 140 degrees between radii of 5 and 6.2 m, keeping the lateral approaches open.
* [Warkworth](https://nzhistory.govt.nz/memorial/warkworth-war-memorial). [Views from ENE](https://commons.wikimedia.org/wiki/File:Warkworth_War_Memorial_from_ENE.jpg) and [SSE](https://commons.wikimedia.org/wiki/File:Warkworth_War_Memorial_from_SSE.jpg) show the sloping concrete plinth and granite shaft on Church Hill. The laser labels the upper stone as vegetation. A tight 0.24 m axis retains the group around 5.2 m and excludes offset branches at 8 m.
* [Port Albert](https://nzhistory.govt.nz/memorial/port-albert-war-memorial). [Front](https://commons.wikimedia.org/wiki/File:Obelisk,_Port_Albert_War_Memorial.jpg) and [corner](https://commons.wikimedia.org/wiki/File:Obelisk_from_SE,_Port_Albert_War_Memorial.jpg) views show the square concrete surround, iron fence and two levels of the plinth. Their laser footprint puts the centre approximately a metre east of the OSM node. Only two returns above 2.5 m lie within 0.24 m of the axis below the canopy. The apex and orientation are less certain here. The viewer uses a plain railing in place of the detailed ironwork.
* [Wellsford](https://nzhistory.govt.nz/memorial/wellsford-war-memorial). The [present gate](https://commons.wikimedia.org/wiki/File:Wellsford_War_Memorial.jpg) has two relocated bluestone pillars without the original arch. Follow the two independent coping lines in the aerial to the western and northern end posts. The pillar tops lie about 6 m apart and have a 0.16 m difference in elevation. Each pier and each bend of the low return walls has collision. The centre stays open to the library.

## Northcote War Memorial

[Manatū Taonga](https://nzhistory.govt.nz/memorial/northcote-war-memorial) describes a shelter with three open arches and an enclosed rear apse. Current [front and side](https://commons.wikimedia.org/wiki/File:Northcote_War_Memorial_%28corner_view%29_from_across_Lake_Rd.jpg), [side](https://commons.wikimedia.org/wiki/File:Northcote_War_Memorial_from_NE.jpg), [rear](https://commons.wikimedia.org/wiki/File:Northcote_War_Memorial_from_NW.jpg) and [pergola](https://commons.wikimedia.org/wiki/File:NE_part_of_pergola,_Northcote_War_Memorial.jpg) views guide the opening widths, springing line, materials and relative arch details. The loggia retains its original survey path and ID from [OSM way 1347029538](https://www.openstreetmap.org/way/1347029538). Its record becomes an open shelter. The packed page correction requires matching both counts and all 30 old vertices before ignoring any triangles.

Use BA31_1000_3049, NZ24_Auckland Part 1 and the matching Council 7.5 cm aerial. In local axes u across the front and v towards the intersection, the fitted hipped roof has elevation 35.909 − 0.5847 × max(|u|, |v| − 0.641) metres NZVD2016. A robust fit to class 6 elevations from 34.569 to 36.029 m within 4.4 m of the roof centre gives a 22 mm median absolute vertical residual across 486 points. Run the measurement script with `--site northcote` to check this plane. The rendered slab, roof and pergola are raised slightly to meet the viewer pavement. The timber rows are centred at setbacks 3.15 and 5.93 m, with the top returns near 3 m above the local ground.

The eastern landing retains the nearly level band of returns at u = 3–5 m under the pergola where the coarser ground grid drops away. Two planar triangles grade the exposed end to the viewer footway. The walkway test follows all three arch openings, crosses this landing, and checks the occupied rear grille and posts. Screen bars and stone courses are simplified. Inscriptions, artwork, interior dedication and floor decoration are omitted.

## Ōtāhuhu, Onehunga and Epsom

All three sites use the Auckland 2024 Part 1 point cloud and corresponding
7.5 cm Auckland Council aerials. Use the source patterns above. The
controls below refer to elevations relative to the median class 2
ground within four metres of each fitted centre. The arch measures are
95th percentiles of the roof samples in the central strip. The spire
measure is the highest ordinary return close to its axis.

| Site | Grid | Tile | OSM | Ground (m NZVD2016) | Measured (m) | Fitted above viewer grade (m) |
|---|---|---|---|---:|---:|---:|
| Nixon Monument, Ōtāhuhu | BB32 | 0218 | n2133445495 | 23.373 | 12.501 | 12.642 |
| Arch of Remembrance, Onehunga | BA32 | 4706 | w1278403702 | 48.744 | 5.051 | 5.037 |
| Epsom War Memorial Arch | BA32 | 4205 | n12576740015 | 78.708 | 3.380 | 3.376 |

Run from the project root with the same Python dependencies as above.

```sh
for name in nixon onehunga epsom
do
  python3 scripts/auckland/measure_monuments.py /path/to/laz --site "$name"
done
node test/street-monuments.mjs
node test/monument-passages.mjs
node test/signposts.mjs
```

* [Ōtāhuhu](https://nzhistory.govt.nz/memorial/nixon-memorial-otahuhu).
  [NE](https://commons.wikimedia.org/wiki/File:Nixon_Monument_from_NE.jpg)
  and [NNW](https://commons.wikimedia.org/wiki/File:Nixon_Monument_from_NNW.jpg)
  views from July 2026 show the three steps, angled foot tablet, recessed
  arched panels, four open columns and dark courses of the tapering spire.
  The upper 2024 returns include ordinary points at 12.501 m and a point
  flagged as noise at 12.535 m. The model allows another 11 cm above
  the latter for the tip. The foot tablet stands on the north side.
  It blocks that narrow portion of the steps. The adjacent First World
  War figure is outside this architectural reconstruction.
* [Onehunga](https://nzhistory.govt.nz/memorial/onehunga-war-memorial).
  The [2025 street view](https://commons.wikimedia.org/wiki/File:Onehunga_Arch_of_Remembrance.jpg)
  shows three openings, two central bollards, a small low tablet on
  the left and darker scoria at the base. The oblique plan is important.
  Fit the front and rear edges to the roof points and align the passage
  axes with the oblique ends of the footprint. There is a 2.68 m offset
  along the wall from one end of a passage to the other. The central
  roof has 385 samples and the side wings have a 3.291 m median.
  The archive also interprets two groups of roof returns as trees.
  The correction checks their grid positions and original heights
  before excluding them from the near and packed tree passes.
* [Epsom](https://nzhistory.govt.nz/memorial/epsom-war-memorial).
  The [front view](https://commons.wikimedia.org/wiki/File:Epsom_War_Memorial_Arch.jpg)
  from June 2025 shows the single low arch, two plaque panels, centre
  tablet, low returns and two wire guards. The 348 roof samples below
  the surrounding tree canopy give a 3.258 m median height and 2.51 m
  depth between the outer percentiles. Keep the entrance apron clear
  of the junction sign that a kerb fit would place 5.30 m off the
  recorded sign location.

The arch profiles, individual rubble faces, weathering, grille details,
metalwork, tablet dimensions and joinery are estimates from the ground
views. The aerial survey cannot resolve openings under solid masonry.
The paintings, portraits, dedications and lists of names are omitted.
The geometry and approach masks share one survey frame. Walking tests
pass through all four openings on the centre and on both sides, verify
the Epsom apron and climb the three unobstructed sides of the spire.
The same pier geometry controls collisions through the skew passages.
The three walking meshes and packed page share the same opening spans.

### Fan palms at the two southern memorials

Run `python3 scripts/auckland/measure_park_fans.py /path/to/tiles` with
BA32 4706 and BB32 0218. Compare the rows with `vegetation-park-fans.js`
and run `node test/monument-fans.mjs`. The same ground views and aerials
cited above show fan crowns at both sites. The model uses a crown form,
with no species attribution.

At Onehunga the one-metre extraction merged three distinct trunks into a
single peak 20.6 m high. The laser profiles resolve three divergent shafts
behind the arch and twelve more along the walks, including one palm that
the old sheet gave a height of 1.6 m. For the three touching crowns, fit
the centres of the bare shafts below 13.55 m and extrapolate to the local
ground. For the other twelve stems use the median horizontal position of
the isolated returns 0.85 to 10 m above ground. Each shaft has 16 to 36
such points. At Ōtāhuhu two crowns are distinct at 13–14 m but lower trees
obscure the shafts. The two trunk positions there are estimates checked
against the photograph from the north-northwest.

For each tree use the 98.5th percentile height inside a 1 m core to avoid
adjacent frond tips. Keep the 95th percentile radius and limit lean to
the walking mesh’s range. The old regional page and near survey each
lose only the 14 matching cell and height pairs. All 17 placements use
the same crown profile and seed at walking and skyline distances.

### Tiered conifers in the Onehunga skyline

The same [street photograph](https://commons.wikimedia.org/wiki/File:Onehunga_Arch_of_Remembrance.jpg)
shows the horizontal tiers behind the arch. On BA32 4706, inspect the 2024
class 5 returns within 9.4 m of the three survey cells in the table. Use
median class 2 ground within 8 m and the 99.9th percentile of the high
vegetation as the reference height. In the band from 90% to 97.5% of that
height, measure the 90th percentile horizontal distance from the cell.
The first tree retains much wider upper tiers. The other two taper to
narrow leaders. The model keeps the original cell heights and uses the
two existing evergreen whorl forms. The species is an inference.

| Survey centre x, z (m) | Model height (m) | Reference (m) | Upper radius (m) | Band samples |
|---|---:|---:|---:|---:|
| 2541.5, 6815.5 | 35.4 | 36.19 | 5.87 | 1240 |
| 2560.5, 6814.5 | 43.8 | 44.99 | 2.19 | 156 |
| 2579.5, 6817.5 | 41.2 | 42.35 | 2.95 | 139 |

The ordinary root clearance pass still keeps the stems clear of the path.
The packed update checks the former resolved x, z, height, bearing and
form before changing any row. A future canopy bake already contains
the new forms. Run `node test/vegetation-norfolk.mjs` to compare the
regional page with the walking instances, including all three trees.

## Auckland War Memorial Museum campaign fountains

Two blind end walls of LINZ building 4015017 face the drives above the Domain.
[Sheet 22, 1924](https://artsandculture.google.com/asset/auckland-war-memorial-museum-building-sheet-22-exterior-details-portion-of-east-facade/zwG6yPTu-IJ3Pg)
shows the east Gallipoli bay in elevation and section. The Museum's
[early exterior view](https://artsandculture.google.com/asset/auckland-war-memorial-museum-exterior/ZQFcAPAQ-K-A9g)
shows the Palestine bay on the west. These two sources control the individual
place names, dates and proportions of the inscription fields, urns and outlets.
The lettering, incised ornament and water appearance are approximations.
The model makes no assumption about live operation. No photo is distributed.

OSM relations 18046578 and 18046579 identify the basins. LINZ Auckland 2024
7.5 cm imagery BA32_1000_3806 and point cloud BA32 3806 locate the wall offsets,
clipped corners and arc. From the original wall midpoint, move along the edge
by +0.432 m west or −0.127 m east to the centre of the recessed panel. The
main piers are about 0.36 m forward of the panel. For a check on levels,
transform returns to the local frame in `architecture-memorial-wings.js`.
Keep v ≥ 0.6 m and heights 76.85–77.8 m NZVD2016. Bin by
`max(|u|,v,(|u|+v)/√2)`. For the rim instead use a radial band with v > 0.7 m
and heights 78–78.53 m. Medians include mixed hits around the step edges.

| Band (m) | West median (n) | East median (n) | Model (m) |
|---|---:|---:|---:|
| 3.25–5.10 | 77.473 (226) | 77.462 (285) | 77.466 |
| 5.43–5.63 | 77.362 (36) | 77.377 (41) | 77.331 |
| 5.87–6.01 | 77.218 (32) | 77.192 (42) | 77.187 |
| Rim 1.61–2.04 | 78.256 (14) | 78.276 (17) | 78.286–78.327 |

`node test/museum-fountains.mjs` checks the four sections, the rounded barriers,
walk clearance under all three mesh spacings and both wing owners in the actual
packed skyline. `node test/museum-court.mjs` includes the adjacent routes and
street objects. Both wings stream with the Museum at cell (41,8).

## Albert Park, flagstaff lawn

A single owner in cell (26, −13) draws the flagstaff, both display carriages
and the fenced South African War Artillery Memorial. The 6.43 m default mast
at (1594.2, −722.8) represented the flagstaff and is suppressed only there.
Each object has its own collision footprint. The park remains open between
the four footprints and the monument is searchable from the Princes Street side.

The controls are LINZ Auckland 2024 BA32 3604, 7.5 cm tile BA32_1000_3604
and OpenStreetMap contributors (including node 2135671125). Convert NZTM to
x = E − 1756000 and z = 5919600 − N. Heights below are NZVD2016.
The orthophoto resolves the flagstaff and east carriage. Tree cover obscures
the drinking fountain.

| Object | x, z (m) | Model top (m) | Check |
|---|---:|---:|---|
| Flagstaff | 1594.414, −723.337 | 73.17 | Centreline returns up to 73.15. The two yardarms are at about 57.8 and 60.8 m. |
| West carriage | 1582.56, −722.08 | 49.423 | Projected axis −2.089 rad, 20 high returns and visible maximum 49.42 m |
| East carriage | 1605.739, −726.914 | 50.054 | Projected axis 2.476 rad, 16 high returns and visible maximum 50.10 m |
| Drinking fountain | 1609.64, −720.16 | 51.54 | Height estimated from a life-size figure on a pedestal reaching about 49.75 m |

To check carriage axes, select within 2.6 m of (1582.44, −722.14) at 49.22–49.57 m
and (1605.74, −726.88) at 49.88–50.23 m. Fit the transverse displacement
against longitudinal distance. The thinner projections at each end face away
from the flagstaff. Dimensions of the cast fittings, rails and wheels are
estimates. The mast has sparse high returns. Reject isolated points away from
the axis and find the upper and lower yardarms from the two bands of horizontal
returns. No flag or claim about its current state is included.

Around the memorial, the low-intensity hard surface gives a roughly 2.6 × 2.7 m
fenced rectangle on a southeast bearing. Only six intermediate returns under
the canopy coincide with the structure. All are classified as noise. They
constrain a plausible centre and pedestal, not a surveyed hat height. Allow
several decimetres for absolute position and height, and about 0.12 rad for
the orientation. [Heritage New Zealand, list 556](https://www.heritage.org.nz/list-details/556/South%20African%20War%20Artillery%20Memorial)
and [the 1902 unveiling report](https://paperspast.natlib.govt.nz/newspapers/NZH19021027.2.66)
describe the plinth and a life-size figure. [The New Zealand Graphic](https://paperspast.natlib.govt.nz/periodicals/NZGRAP19021101.2.64.1)
places the front towards Princes Street. The silhouette is an original,
simplified anonymous figure. Only the upper dedication and date are included.

Daderot's CC0 views of the [fountain and its surroundings](https://commons.wikimedia.org/wiki/File:South_African_War_Artillery_Memorial_-_Albert_Park_-_-_Auckland,_NZ_-_DSC09086.jpg)
and [iron display carriage](https://commons.wikimedia.org/wiki/File:Artillery_-_Albert_Park_-_-_Auckland,_NZ_-_DSC09081-001.jpg)
control details and relative scale. There are no embedded images.

Run `node test/albert-park.mjs`, `node test/street-monuments.mjs` and
`node test/memorial-places.mjs`. They cover the registered approach,
the separate footprints, the 60 m seam through the railing, all three
walking meshes and the quantised faces in the packaged district.

The low hard surfaces need to clear the 0.132 m finish added above each
terrain triangle. The three slab tops are 47.360 m west, 47.923 m east and
48.177 m at the memorial. These are display levels adjusted for the gridded
ground, including the steeper crossfall under the west display. Mast, sculpture
and carriage summits are unchanged. The support rails stay 37 mm above each
pad. Each wheel has a bottom sample at that level in every walkable mesh.

The mapped seat (1608.6, −725.6) lies on grass. In a box of ±1.3 m by ±1.03 m
aligned to the walk at yaw 2.058, BA32 3604 gives 22 bare-ground hits and no
hits at seat height there. At (1609.45, −727.39) the matching low cluster
rises roughly 0.3–0.7 m, with a lower-intensity hard surface beyond it
toward the path. Retain this seat and its connection to the walk. Suppress
only inferred low planting on the display footprints and mown margins.
The two iron carriages share a painted finish, with radial normals and
shading along the joints. Cloth folds and the foliate spout are stylised.
