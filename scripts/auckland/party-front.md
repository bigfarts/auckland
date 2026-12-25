# Graham Street, Auckland Central

LINZ 3919001 in 0_-1 includes multiple street buildings. The outline atlas keeps the common ID. The stepped front is modelled within that aggregate. The road-facing 47 m contains the three-storey white office, a lower dark building with a raised monitor and vehicle recess, and two more gables. The old merged extrusion placed a single high level across several of those roofs.

## Evidence and limits

- [Auckland 2024 laser returns, BA32 3602](https://opentopography.s3.sdsc.edu/pc-bulk/NZ24_Auckland/CL2_BA32_2024_1000_3602.laz) via OpenTopography, and [2024–25 Auckland urban 7.5 cm imagery](https://nz-imagery.s3.ap-southeast-2.amazonaws.com/auckland/auckland_2024_0.075m/rgb/2193/BA32_1000_3602.tiff) via LINZ, CC BY 4.0. NZ Building Outlines © LINZ. Roof planes, monitor heights, projections, courtyard paint, canopy positions and lamp were checked against the returns and overhead image.
- Building and street alignments © OpenStreetMap contributors, including ways 1082248190, 1082248189, 1082248188 and 292660661. Derived plan data under ODbL 1.0. The photographed doorway number is used where labels differ.
- [OneRoof, Part Level 2](https://www.oneroof.co.nz/property/auckland/auckland-central/part-level-2-21-graham-street/unhBi) and [21 Graham Street](https://www.oneroof.co.nz/property/auckland/auckland-central/21-graham-street/G3H7P) show the pale masonry, inset glazing, sunshades, sign tray, gate, corner café and raised sill. [OneRoof](https://www.oneroof.co.nz/news/central-auckland-asset-with-potential-46364) and [Colliers](https://www.colliers.co.nz/en-nz/real-estate-news/central-city-auckland-asset-with-potential) show the dark gable, entrance, drive and monitor at 19. The viewer uses geometric observations only. No photographs or business art are distributed.
- The two eastern fronts are less visible in those photos. Glazing there is an estimate. The nominal 3.8 m depth of the covered drive and its termination are approximate. No through access is inferred. Rear volumes, service fittings, occluded light wells and interior appearances remain simplified. Six parked cars illustrate the measured parking arrangement. They do not record individual vehicles or current occupancy.

## Inside the corner panes

Two room photographs in the 21 Graham Street listing above tie the west window bar and stools to the glazed corner, dark piers, pendant lighting, pale floor, timber counter, pedestal tables, potted plants and timber rear wall. At close range one room occupies the skewed strip between the wraparound windows and the neighbouring entry. These fixtures represent the observed arrangement. Their precise dimensions, colours and counts are estimates. The glass uses the same reflection treatment as other continuous shopfronts. The coarser views use the standard café and distant glass shaders. The premises remain closed to walking.

The test casts through both front bays and the long west side. The west ray checks the far room wall, one front ray sees through the return pane, and the other lands on rear joinery. Additional downward rays check floor, table, bar and counter heights. Sampled terrain at the room stays below the finished floor.

## Frame and audit

U runs east along the front. V runs inward. With c and s the cosine and sine of −0.021 radians, NZTM easting is 1756860 + cU + sV and northing is 5920679.92 − sU + cV. Heights are metres NZVD2016. The office roof is near 31.77 m. The monitor rises from about 30.69 m at 0.05 m per metre of depth. The paired eastern gable crests are near 28.34 m. Bright road-surface returns locate the diagonal parking stripes at a pitch near 2.79 m along the frontage.

Run the normal geometry, signature, parking support, clearance and circulation checks with Node. To add measured rays, provide the above LAZ file and Python with NumPy, laspy and lazrs.

```sh
node test/party-front.mjs
python3 scripts/auckland/party-front.py CL2_BA32_2024_1000_3602.laz > graham.json
node test/party-front.mjs graham.json
```

The script refits nine roof patches on alternating half-metre depth strips. The intervening strips supply 8,570 class 6 first returns to compare against mesh triangles. The whole survey was inspected during development. This is a same-acquisition cross-check, not an independent survey. Near absolute mean height error fell from 3.289 to 0.231 m and the 90th percentile from 4.323 to 0.177 m. Packed skyline mean fell from 3.192 to 0.233 m and its 90th percentile from 4.249 to 0.183 m. One missing hit in the old skyline is excluded from its errors. No hits are missing in the revised meshes. Large remaining errors include occluded wells and rooftop equipment.
