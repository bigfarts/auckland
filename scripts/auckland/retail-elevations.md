# Survey and street elevations at Long Bay

The recovered footprint of 89 Te Oneroa Way meets the west and south sides of a much thinner, separately mapped canopy. See [the original registration and roof check](building-identity.md#covered-paths-and-the-missing-long-bay-building). Both records must still match before the viewer fits photographed walls or suspended signs. Moving the footprint, changing its two ridges or losing the canopy disables the paired treatment.

## What can be seen

The two street views are part of listings for the neighbouring complex. [The northwest view on Realestate.co.nz](https://www.realestate.co.nz/42189985/commercial/lease/c1-83-te-oneroa-way-long-bay) shows the lower end of the street, the corner doorway, pale brick, metal hoods and the change in canopy level. [The southwest view on OneRoof](https://www.oneroof.co.nz/property/auckland/long-bay/4-83-te-oneroa-way/HtOJQ) shows a different strip window, a downpipe below the roof valley, the side window and the canopy return. [OneRoof's aerial view](https://www.oneroof.co.nz/news/templeton-group-sells-long-bay-village-41654) helps distinguish the two ridges from the adjoining shops. [Jetts](https://www.jetts.co.nz/clubs/long-bay/) gives the street number. [Bayleys](https://www.bayleys.co.nz/news/commercial/major-suburban-retail-and-commercial-complex-placed-on-the-market-for-sale) describes the three levels of commercial uses. No photos or logos are included in the viewer.

Measurements run along each wall from its first corner after winding the plan. The 38.52 m street side has three small openings, one long opening, four small openings, an upright panel and three further openings on each upper storey. One broad strip per storey is visible on each end wall. The evidence page counts these 26 upper openings. It excludes ground-floor doors and the screened rear. Subdivisions inside a continuous strip are panes of one opening.

## Calibration and limits

The horizontal calibration uses two corner coordinates and the apparent vertical scale at each end of the same plane. For a pixel fraction t between those corners and endpoint scales a and b, the inferred distance along a wall of length L is L × b × t / ((1−t) × a + t × b). The north view uses a 990 × 661 reference and the south uses an 880 × 586 reference. The replay includes the picked columns and endpoint scales. Adjacent groups with apparently equal spacing share their dimensions. Against these picks the absolute adjustment to the 26 horizontal jamb positions has a median of 1.7 cm and a maximum of 31 cm. This measures regularisation only. Unknown lens correction, camera tilt, deep reveals and shadows all limit absolute accuracy.

The relative sill and head heights use the roof level and paired horizontal courses. Materials, brightness, reveal depth, subdivisions, roof ties, suspended fittings, tenant partitions, door leaves and interiors remain approximate. No measured street view was available for the rear. Generated stock, furniture and lighting are illustrative. A photograph can predate a change of tenant or refurbishment.

## Canopy

A 43 cm inset of way 1585467823 contains 77 one-metre 2024 Auckland surface samples from BA31_10000_0205. Along the outer edge the last low and first high cell centres are 14.54 m and 15.54 m from the northern end. The break is set at 14.972 m. The 22 lower cells have a 19.551 m median and the other 55 a 20.664 m median in NZVD2016. At 19.55 and 20.66 m, mean absolute difference is 3.3 cm compared with 35.8 cm for a continuous 20.60 m slab. This is an in-sample surface comparison. Construction depth and the precise position of the step are estimates.

Run the following from the repository root with the [survey input directories](street-surveys.md). The mesh test casts through the centres of glazing lights and into solid piers on all three walking levels and the packed skyline. It also checks elevations and headroom at 38 positions on each level.

```sh
python3 scripts/auckland/retail-elevations.py "$SURVEY"
node test/retail-elevations.mjs
node test/covered-fronts.mjs
node scripts/auckland/survey-photos.mjs --check
node test/survey-evidence.mjs --all
```
