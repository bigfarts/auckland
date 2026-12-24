# Wooded banks

Blue skylight can give evergreen foliage in deep shade a stronger blue than green channel. The original woodland mask rejected 27 dark cells on the steep bank behind the Ngāpipi Road boatsheds. The new mask recovers 24 of them using the existing elevation and canopy grids. In mapped parkland it requires both a steep face and a nearby group of tall returns. Clear ground, a flat lawn under trees and a shadow falling across a garden do not meet the same test.

## Check against the survey

Use the [Auckland Part 1 2024 point cloud](https://doi.org/10.5069/G9HH6H8T), [tile BA32_3711](https://opentopography.s3.sdsc.edu/pc-bulk/NZ24_Auckland/CL2_BA32_2024_1000_3711.laz), and the [LINZ 1 m ground model](https://nz-elevation.s3.ap-southeast-2.amazonaws.com/auckland/auckland-part-1_2024/dem_1m/2193/collection.json), tile BA32_10000_0402, EPSG 2193 and NZVD2016. Source Māori and English place names follow the [boatshed survey](boatsheds.md), which also lists the aerial and ground views used for comparison. The point cloud is from the Ministry for the Environment, Regional Software Holdings Limited and Toitū Te Whenua Land Information New Zealand, captured by Woolpert and distributed via OpenTopography and LINZ, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

In viewer coordinates on page 4_-1, inspect the 4 m cells centred strictly inside x 4988–5035 m and z −242 to −170 m. Select slopes of at least 0.579 m/m from opposite edge elevations, with archived cover at least 5.6 m. Of the 91 selected cells, 27 have original woodland density below 0.42. On these 27 cells, exclude withheld returns and subtract the bilinearly sampled ground at each point. There are 492 vegetation returns in the 0.45–4.8 m interval, 523 in the 4.8–9.6 m interval and 4,892 above that. None are classified as roofs. Several levels of vegetation are evident in the ground photographs as well.

These observations support dense vegetation near soil level on this bank. They cannot identify the species or count individual plants under a contiguous canopy. The viewer estimates the lower growth from the mapped slope and canopy. The same rule applies to comparable parkland and forest on other pages. The high canopy uses the ordinary woodland infill and clearance process.

## Verification

Run `node test/vegetation-wooded-banks.mjs` and `node test/vegetation-changes.mjs --all`. After changing the woodland mask, regenerate the regional canopy and calendar with `node scripts/auckland/canopy-changes.mjs`. The lower layer itself uses the walking bank material and its existing visibility range.
