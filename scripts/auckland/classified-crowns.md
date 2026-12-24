# Small surveyed crowns

Crown estimates from the [Auckland Part 1, New Zealand 2024 point cloud](https://doi.org/10.5069/G9HH6H8T),
Ministry for the Environment, Regional Software Holdings Limited and Toitū Te Whenua Land Information New Zealand,
captured by Woolpert, distributed via OpenTopography and LINZ, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
Checked against the [Auckland 7.5 cm urban aerial photos 2024–2025](https://data.linz.govt.nz/layer/121752-auckland-0075m-urban-aerial-photos-2024-2025/),
© Auckland Council, Aerial Surveys via LINZ, CC BY 4.0. The older
[Onekiritea street views](https://kartaview.org/details/3595337/15) by KartaView
contributor 40982 and Grab, 17 May 2020, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/),
were a visual comparison only. The crown measurements come from the point cloud.

## Reproduce

Use Python with laspy, lazrs, NumPy and SciPy. In a working directory
name the original [Onekiritea](https://opentopography.s3.sdsc.edu/pc-bulk/NZ24_Auckland/CL2_BA31_2024_1000_2735.laz)
and [Te Rito](https://opentopography.s3.sdsc.edu/pc-bulk/NZ24_Auckland/CL2_BA31_2024_1000_2832.laz)
tiles BA31_2735.laz and BA31_2832.laz.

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
night-light tools. The current review touches -7_-7 and -8_-6.
