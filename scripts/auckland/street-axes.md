# Street centrelines and kerbs

A displacement is a candidate only when both visible edges of the carriageway move together. A single bright strip can be a shoulder stripe, a footpath beyond a berm, a bay or a roof. Raw street polygons come from buffered ways and so cannot independently corroborate the original centrelines. Never translate a survey page as a unit.

## Evidence

The initial search used local 60 cm detail pages and the geometry after existing surveys. Sample at one metre spacing, outside controlled junctions, shared street nodes, bridges, tight changes of direction and the image margin. Search both sides across a 24.6 m swath. Use the asphalt, gutter and berm tests in [local roads](local-roads.md), widening the search past the nominal centre. Reserve every third three-metre run to check the opposite-edge positions. Compare 42 m windows at 12 m intervals. Require at least two windows spanning 66 m and at least 42 valid stations. The search is for review only. In particular, two peaks can include a parking bay or a parallel footpath.

Compare the estimated centre against the two drainage hollows on the independently flown bare-earth grid. Inspect the kerbs, active surface rings, adjacent arms, accesses and painted controls against the finer aerial before following either source. Treat the Auckland Transport line as an additional position check. Its projection can depart from the visible seal. The stored survey is the quantized result of reviewing those controls.

* [Auckland 0.075 m urban aerial photos](https://data.linz.govt.nz/layer/121752-auckland-0075m-urban-aerial-photos-2024-2025/), Auckland Council and Toitū Te Whenua LINZ. The tile metadata gives 31 January 2024 to 5 March 2025 UTC across the collection. Individual capture days are unspecified.
* Auckland 2024 one-metre bare-earth elevations from the existing local survey, Auckland Council and LINZ.
* [Auckland Transport road centrelines](https://services2.arcgis.com/JkPEgZJGxhSjYOo0/ArcGIS/rest/services/RoadingService/FeatureServer/3) in NZTM 2000, retrieved 25 December 2026. Query the named object IDs with geometry, output EPSG 2193, two decimal places. Convert easting and northing to viewer metres with `[E - 1756000, 5919600 - N]`.
* The above survey data are used under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Original street and path identities © OpenStreetMap contributors, ODbL.

## Deverell Place

Review sheet `-2_-14`, way 61698830 and the two ways around its island, 832226925 and 832226926. Use BA31_1000_1447, 1547 and 1548, including the full 7.5 cm blocks at the bend and the turning head. The first 110 m retain their alignment. The mapped public path crossed onto the old asphalt for about 76 m. Near viewer coordinates (−1507, −16206) the old axis lay close to the kerb. The 60 cm first estimate was 3.24 m east of the source line over the sampled bend. The bare-earth camber gave 3.25 m in the same direction.

Trace both edges in the clear sections of the finer aerial, omitting parked vehicles and tree shadows. Fit between the paired edge midpoints. The surveyed width of 7.74 m is retained on the main run. Carry both driveway joins with the centre, keeping their sidewalk nodes. The triangular grass island extends about four metres farther towards the bend than its old outline. Preserve the original direction of travel and the two graph connections around it. Replace the extra inferred island footways with the existing mapped outer path, following the turning head and keeping both pedestrian connections.

As a check, sample the original line from station 132 m through 320.5 m in 0.5 m increments. For each station, project onto AT object 9135, then measure that point against both the old and new centrelines. Median separation drops from 1.70 m to 0.20 m. This measures agreement with a reference line. Absolute survey accuracy remains unknown.

## Te Aparangi Crescent and Twin Parks Rise

Use sheet `15_18` and the fine blocks of BB32_1000_1840 and 1841. The two recorded ways 460139113 and 460139116 share a painted junction at viewer metres (19089.05, 22026.30). The source axis of the crescent missed the actual gutter midpoint by about five metres near (19083.67, 22062.82). The displacement increases through the bend, so a rigid translation would have moved the other end off Pakaraka Drive.

Retain both Pakaraka junction nodes on 460139110. On Papaview Road 629450344 move the node shared with Twin Parks to (19016.45, 22018.05), then rejoin its existing approach. Retain the eastern clip of Twin Parks at the boundary with sheet `16_18`. On the western arm between Okawa Avenue and Pakaraka, the surveyed asphalt and gutters span about 6.05 m. Beyond Pakaraka the corresponding width is near 7.96 m. The continuous way keeps its nominal width for route lookup. The rendered edges follow the measured seal and the walks turn onto each adjacent street. Apply the existing clearance and grade checks to a private drive ending short of a measured kerb even when that crossing occurs in the middle of a long straight. Keep the same door, drive direction and surveyed gates.

For a position check against AT, sample every half metre from the start of the previous crescent through station 191.5 m, and from the start of the western Twin Parks clip through 289.5 m. Use the nearest point on each named AT line as above. AT objects 36891, 38845, 38838, 38846 and 38847 give median offsets of 1.49 m and 0.95 m for the two old axes, 0.58 m and 0.43 m for the revisions. AT 27368 confirms the Papaview connection within a metre.

The same orthophoto offers a separate consistency check between fit stations. Centre a 3.1 m strip on each intermediate station and measure opposing colour gradients into the gutters. Allow 0.30 m each side for the channel. Exclude weak or asymmetric responses where the width differs by more than 0.22 m from the corresponding observed section. Across 21 accepted strips on the crescent and 28 on Twin Parks, median distance to the edge midpoint drops from 3.28 and 1.46 m to 0.04 and 0.06 m. These values measure internal agreement in the image. They cannot establish centimetre accuracy on the ground.

The regression tests check both sides of each of the four joins, original and assembled kerbs, guide names, unchanged eastern clip and the existing Papaview court. Within the measured approaches they also exercise floor height, walking clearance and approach contact with the seal. Inferred private paving and structures remain estimates. Crossings at the next streets beyond the measured reach have not been surveyed here.

### Twin Parks priority markings and ramps

Use the same Auckland Council and LINZ images at the four junctions. The last nine metres of the Papaview Road stripe use the 15 cm overview of BB32_1000_1840. Fit each Give Way bar along the bright transverse strip, stopping clear of the channel and tying its other end to the observed white centre stripe. The five bars span about 4.8 to 6.7 m. Trace the triangular outlines separately, using the midpoint of the short edge and the opposite apex. Check those points on the convex hull of the bright pixels at 155, 182 and 210 on the darkest of the three 8-bit colour channels.

Trace only the visible white continuations. Check for bright pixels every five centimetres within a transverse band of ±14 cm. All 24 short dashes were individually visible, including the first one by the tight northwest return at Pakaraka Drive. There the narrow white stripe ran beside the concrete channel. Separate the two edges before tracing the kerb. The resulting curve lies up to 0.74 m west of the earlier fit. Keep the existing recorded line towards the southwest T and join it to the bar. The white widths and triangle borders use the existing marking profiles. No parking restrictions or amber sequences were inferred.

Pair each visible tactile apron with the one across the road, projecting the pads onto the actual kerb returns. These five unmarked crossings can be substantially wider than the route graph, especially at the flared T. Keep subsequent crossing surveys in preference to an inferred point. Both the nearby and distant marking passes require the same centreline and seal checks.

A signed `seal` range identifies the first and last corrected segments, counted from one. Within the range the pedestrian floor also tests the real seal when the traffic width extends onto the verge. Key the range to the accepted source row, since another clip can share its road ID. This retains the traffic graph and the independently surveyed floor of the ramps. The regression test checks both sides of all five crossings, the physical tactile meshes, stale registrations and the unchanged eastern clip.

## Melgran Avenue and eastern Twin Parks Rise

Continue on sheet `16_18` with 7.5 cm blocks and the 15 cm overview of BB32_1000_1741 and BB32_1000_1841 from the same Auckland survey. Preserve the shared western road chords and seal collars with `15_18` on Twin Parks Rise, Melgran Avenue and Captain Rings Drive. A complete 3D sheet has its own registration. The guide includes the earlier correction west of the seam and checks each of seven source paths before fitting the eastern group. The service drives have a separate road class in the guide, including one without a name.

* Follow Twin Parks Rise 460139116 through Captain Rings Drive 634041280 and Arawai Terrace 634041279. The signed road surface is about 8 m wide. Beyond Melgran Avenue 629450345, follow the northern section 629450350 through the turn past Huahua Crescent 629450357. Here it narrows to about 6 m between the kerbs. Restore the walks at the returns. Retain existing junction identities and routing widths.
* The unnamed lane 1009503933 and the public approach at Melgran share a graph junction, but the lane mouth is offset by about 4.5 m. Follow the observed throat into the shared intersection. Trace the continuous pale concrete across that driveway, Arawai and Huahua. Cut the lips on the line of each sidewalk without adding a tactile crossing. The exact apron slope and materials are estimated.
* Use the bright strips, triangles, visible dashes and paired public ramps only on the two painted approaches. The AT Give Way record beside the Arawai entrance remains in place. It had also caused a projected bar across the through road, where the photograph shows bare asphalt. Suppress that paint on the matched arm only. No new sign positions were inferred.

For the AT comparison sample the old local clips at half-metre intervals. Use stations 141.6 to 264.85 m on 460139116, 0 to 65 m on 629450350, 128 to 207 m on 629450345 and 207 to 252.95 m on 634041280, excluding each upper bound. AT objects 38839, 38840, 38848, 23362 and 5781 give median distances to the previous and corrected axes of 3.07 to 0.52 m, 2.90 to 0.08 m, 1.50 to 0.94 m and 0.17 to 0.78 m respectively. On Captain Rings Drive the AT line was closer to the old centreline. Both visible gutters and the painted approach put the road farther south.

Check this discrepancy directly against the image. Sample 3.1 m strips at half-metre intervals along each new clip. Use paired asphalt to gutter gradients, include 0.30 m for each channel and require both sides to have visible contrast. Reject widths more than 0.20 m from the local span. On Captain Rings Drive, stations 205 to 244 m yield 75 accepted strips. Their median midpoint separation is 0.64 m from the previous centreline, 0.54 m from AT and 0.03 m from the fitted line. On the longer, badly shifted Twin Parks section at stations 150 to 260 m, 180 strips yield 3.48 m, 0.48 m and 0.03 m respectively. The strips overlap and use the same imagery as the fit. These numbers measure consistency within that imagery. They do not establish absolute survey precision.


## Verification

The road vector and driveway anchors use 5 cm local coordinates. Both edges of the seal and the island use 2 cm local coordinates. The guide uses integer world metres. Every changed group carries checks of its source paths and complete affected rings. Later mismatches leave the existing geometry untouched. The terrain and tree commands below rebuild only the named survey sheets while retaining adjoining records.

```sh
cells=-2_-14,15_18,16_18
node scripts/auckland/terrain-footways.mjs --keys="$cells"
node scripts/auckland/canopy-changes.mjs --cells="$cells"
node scripts/auckland/night-lamps.mjs --cells="$cells"
node test/street-axes.mjs
node test/street-priority.mjs
node test/melgran.mjs
node test/local-roads.mjs
node test/road-profiles.mjs
node test/vegetation-outlook.mjs
node test/night-lamps.mjs
```

No browser imagery fetch, per-frame fitting or changes to the source archive are needed.
