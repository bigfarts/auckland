# Small surveyed crowns

Crown estimates from the [Auckland Part 1, New Zealand 2024 point cloud](https://doi.org/10.5069/G9HH6H8T),
Ministry for the Environment, Regional Software Holdings Limited and Toitū Te Whenua Land Information New Zealand,
captured by Woolpert, distributed via OpenTopography and LINZ, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
Checked against the [Auckland 7.5 cm urban aerial photos 2024–2025](https://data.linz.govt.nz/layer/121752-auckland-0075m-urban-aerial-photos-2024-2025/),
© Auckland Council, Aerial Surveys via LINZ, CC BY 4.0. The crown measurements
come from the point cloud. Visual comparisons included KartaView contributor
40982 and Grab, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/),
[Onekiritea and Wallace roads](https://kartaview.org/details/3595337/59),
17 May 2020 and [Flat Bush School Road](https://kartaview.org/details/3587601/40),
6 October 2020.

The wider review adds 92 isolated crowns. Each was inspected on the original
imagery or its 15 cm overview, with at least 27 first returns, 15 penetrating
pulses, and 80% of first returns classified as vegetation. The top estimates
from alternating samples agreed within 37 cm. Adjacent walls, vehicles,
poles, low hedges, possible palms and groups that could not be resolved
into distinct crowns were grounds for exclusion. These checks are local
to the reviewed sites. Gaps are not evidence of treeless ground.

## Reproduce

Use Python with laspy, lazrs, NumPy and SciPy. The keys in
classified-crowns.json identify the required Auckland Part 1 LAZ tiles.
For example, put [the Onekiritea tile](https://opentopography.s3.sdsc.edu/pc-bulk/NZ24_Auckland/CL2_BA31_2024_1000_2735.laz)
in WORK/BA31_2735.laz. Substitute the sheet and tile numbers for the
other keys. The scanner streams each file once and retains only points
near reviewed cells.

```sh
python scripts/auckland/classified-crowns.py WORK WORK/fit.json
node scripts/auckland/classified-crowns.mjs WORK/fit.json WORK/trees.js
diff src/auckland/vegetation-classified.js WORK/trees.js
node test/vegetation-classified.mjs
```

The scanner groups isolated vegetation above 1.7 m. In deep shadow, unclassified
first returns are allowed to define canopy extent only when the pulse also
has a second echo. Each crown requires penetration and vertical relief,
rejects classified roof points and must give similar top elevations on two
interleaved subsets. The fit rows hold the centre in viewer metres, NZVD top,
east and south radii, local ground elevation, first pulse count, multiple
return pulse count, vegetation count and the difference in top estimates.

For a new area use the diagnostic scan command in classified-crowns.py.
Check each localised crown on the native orthophoto and look for parking,
roof edges, poles, boundary hedges, existing trees or crowns truncated by
a tile edge. Omit ambiguous sites. Record the floored centre in the review
list. The publication step matches exactly these one-metre cells and rejects
ground discrepancies over 30 cm and sites obstructed by paving or structures.
The root is estimated directly under the crown. Exact stems, species, age and
leaf retention cannot be identified reliably from these returns.

After updating the table, check walking and skyline placement with the test
above. Refresh the affected 1200 m pages with the existing canopy and
night-light tools. Use `node test/vegetation-classified.mjs --packed`
to check the delivered regional edits. The default test rebuilds the
affected canopy pages in memory and prints their identifiers.

## Low garden crowns

Use the same diagnostic scanner on the tiles below. Select a small window
around each centre and review the height distribution and aerial shadows.

| Auckland 2024 tile | Centre east, south (m) | Top NZVD (m) | First returns | Multiple returns | Vegetation |
| --- | --- | --- | --- | --- | --- |
| BA31_2832 | −8690.33, −6728.98 | 25.45 | 117 | 73 | 65 |
| BA31_3548 | −1091.90, −1738.42 | 22.21 | 46 | 39 | 46 |
| BA32_4301 | 317.24, 3960.95 | 56.92 | 90 | 87 | 90 |

The measured tops stand 2.55 to 2.66 m above local ground. To check
density independently of the crown filter, count all first returns
below 3.2 m above local ground in oriented boxes of 3.40 × 2.32,
2.66 × 2.46 and 2.36 × 2.36 m around the listed centres, with the same
yaw as the planting. Respectively 148 of 164, 59 of 61 and 156 of 183
were above 30 cm. Some returns are unclassified. These counts support
a broad, dense form but do not measure leaf area or identify a species.
Use a single evergreen kāpuka model to represent each crown. Plant
count, species, root and arrangement of leaves are estimates. The radii in
[vegetation-lower-canopy.js](../../src/auckland/vegetation-lower-canopy.js)
fit the rendered geometry against each observed width along the garden.
At Ringa Matau the footprint extends over the [public path](terrace-courts.md).
Bring the planted axis about 73 cm back towards the wall to leave a
clear walking route. Check every detail level with
`node test/vegetation-low-beds.mjs`.
