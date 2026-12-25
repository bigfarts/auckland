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

## Verification

The road vector and driveway anchors use 5 cm local coordinates. Both edges of the seal and the island use 2 cm local coordinates. The guide uses integer world metres. Every changed group carries checks of its source paths and complete affected rings. Later mismatches leave the existing geometry untouched. The terrain and tree commands below rebuild only the named survey sheets while retaining adjoining records.

```sh
cells=-2_-14
node scripts/auckland/terrain-footways.mjs --keys="$cells"
node scripts/auckland/canopy-changes.mjs --cells="$cells"
node scripts/auckland/night-lamps.mjs --cells="$cells"
node test/street-axes.mjs
node test/vegetation-outlook.mjs
node test/night-lamps.mjs
```

No browser imagery fetch, per-frame fitting or changes to the source archive are needed.
