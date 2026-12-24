# Terrace approaches

## Onekiritea Road

[Flat bays](https://kartaview.org/details/3595337/10) and [gable fronts](https://kartaview.org/details/3595337/15) are visible from KartaView sequence 3595337, frames 8–20, 17 May 2020. Contributor 40982 and Grab. The numerical controls in [architecture-entry-courts.js](../../src/auckland/architecture-entry-courts.js) adapted from these photographs are licensed under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). The photographs are excluded.

To inspect the measurements, use the local axes and camera positions from [terrace-bays.json](terrace-bays.json) and [terrace-openings.json](terrace-openings.json). Project the visible landing, wall cap and letter slot onto successive frames, treating setbacks separately from the wall of the house. Check these against the first metre of returns outside the wall and the back of the public pavement in BA31 2735. The five flat entries turn to the right when viewed from the street. The eight gable entries face the path. The last four sit further back from the pavement, leaving room for raised planting. The local U coordinates of the first and last doors are approximately −103.69 m and −24.83 m. The footpath passes through V = −6.56 m.

The table keys match the complete plan and the individual opening in centimetres. Shared dimensions are estimates where plants, parked cars or shadows obscure edges. Tread counts fit the registered door levels to the walking terrain. The front recesses use the measured plan boundary and the visible approach surface. The hidden floor beneath a parked vehicle is interpolated. Individual plants, hardware, rail sections, colours, slot dimensions and joints are illustrative. These observations do not establish address numbers, garage interiors, exact live vegetation or the current appearance of the properties.

## Te Rito Road

[Frontages and gates](https://kartaview.org/details/3315465/12) in sequence 3315465, frames 8 and 10–14, 25 November 2020. Contributor 40982 and Grab. The numerical controls adapted from these images in [architecture-entry-gates.js](../../src/auckland/architecture-entry-gates.js) are licensed under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). The photographs are excluded.

Use [terrace-frontages.json](terrace-frontages.json) for camera poses, roof breaks and wall planes. The 2024 point returns on tile BA31 2832 show five elevated clusters in the strip at V = 1.8 to 2.6 m. Inspect returns near U = 6.25, 10.67, 15.20, 19.66 and 24.71 m, with top levels rising from about 24.25 to 24.44 m NZVD2016. Pale cap positions in the native aerial and the repeated slotted walls in the oblique views corroborate these placements. The four short parcel lines mark low dark dividers. Match each by centre and direction before replacing the taller generic screen. Keep existing rear boundaries.

The two end entrances, turn behind the last letterbox, thresholds, hidden planting, exact heights and panel spacing are estimates. The right-hand approach must go around the window projection. The photographs show parts of the dividers but do not establish gate operation or continuous barriers across the paths.

## Public paths

[Terrace walks](../../src/auckland/streetscape-terrace-walks.js) adjusts interior nodes of the mapped paths while preserving the junctions. Te Rito Road has a separate path at V ≈ 4.82 m measured from (−8708.7, −6757.4), increasing U along (11.3, 27.2) normalised, with V perpendicular towards the street. The apparent second walk lies on the planted verge. Suppress the generated strip on that side only when the surveyed path and the original road still match the input nodes.

On the Ringa Matau Road return, measure perpendicular to the original 24.01 m path chord from (−8700.85, −6727.70) towards (−8676.95, −6730.00). The 2024 aerial shows a concrete strip offset about one metre towards the road. In the shaded section, compare the intensity and level of the ground returns with the more variable verge. Two intermediate points give offsets of 1.13 m and 1.00 m while keeping both shared junctions in place. The line through the junctions alone crossed the planted bed.

Use [Auckland urban aerial photos 2024–2025](https://data.linz.govt.nz/layer/121752-auckland-0075m-urban-aerial-photos-2024-2025/) from LINZ and Auckland Council and [Auckland 2024 Part 1 classified returns](https://doi.org/10.5069/G9HH6H8T) from OpenTopography, tiles CL2_BA31_2024_1000_2735 and CL2_BA31_2024_1000_2832. Copyright in the underlying point dataset from which this work has been derived is owned by Regional Software Holdings Ltd. [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Road and building records © OpenStreetMap contributors, ODbL. See [credits](../../public/credits.txt).

## Checks

Run `node test/architecture-bands.mjs` and `node test/terrace-courts.mjs`. The second test walks each approach from the public pavement in both directions and checks the measured wall locations and recesses. It also checks the Te Rito path and the absence of an overlapping strip. The Te Rito probes cover all five entrances, the turn behind the final letterbox, eleven screen runs and driveway clearance at the three measured street trees.
