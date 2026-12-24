# Market Square paving at Viaduct Harbour

The [2024–25 Auckland Council aerial](https://nz-imagery.s3.ap-southeast-2.amazonaws.com/auckland/auckland_2024_0.075m/rgb/2193/collection.json), BA32_1000_3503, shows pale squares with dark bands, a red margin and a striped terrace cover. See [pavilion survey](pavilion-survey.md) for ground views, the measured canopy and the separate venue. The mapped public area ends about 1.4 m short of the front rail. The surface continues across the terrace to the glazing. The exact pattern below the cover is an estimate.

## Check the fit

Read a 614 × 614 native pixel window starting at the pixel containing NZTM2000 (1757105.3, 5921103.8). Its first pixel centre in the viewer is (1105.3125, −1503.7875). Pixel spacing is 0.075 m east and south. Subtract (1128.3, −1480.8) and project onto axes 19.15° clockwise from east and south to get local coordinates u, v in metres.

To check the bearing, try 18° to 21° at 0.05° intervals. Keep pixels in −12.5 ≤ u < 12.7, −13.7 ≤ v < 5.7 with mean RGB above 69. On each axis group the values by floor((coordinate + 18) × 14), retaining bins with over 70 samples. The sum of squared successive differences in mean brightness across the two profiles peaks at 19.15°. The grid follows the paving, about 0.2° off the canopy.

The first pale field starts at (−11, −11.5). Each measures about 4 × 4 m and repeats at 5 m intervals. In the first four columns and three rows the median mean RGB in each square ranges from 204 to 222. The metre-wide bands immediately west range from 129 to 151. After folding these squares together, small brightness dips near each whole metre suggest finer joints. The exact widths of those joints, the rendered colours and the extent of the shaded border are estimates. The fifth row is largely behind the rail.

Two grey strips cross the red margin on the harbour side. Between v = −18 and −12.5, the median red minus green drops from around 30 to less than 10 units near u = −6.9 and 8.1. The transition width suggests strips about 0.9 m wide.

The inferred lawn also extended across the east return of the restaurant. In the [canopy frame](pavilion-survey.md), 7.5 ≤ u < 11.9 and 14.5 ≤ v < 18, only 0.3% of 2,737 pixels have green above red and more than ten above blue. Median RGB is (129, 134, 131). Most of this strip appears grey in the aerial, with a covered walkway to its east. The model extends the hard paving to the wing, including the narrow gap between the wing and walkway. Its finish is an estimate. The trees obscure the opposite return.

## Access

The unmeasured parcel segment from (1112.7, −1472.1) to (1127.2, −1467.05) crosses the terrace at v ≈ 13.36, between the back posts and the glazing. The earlier inferred 1.73 m timber fence and seven collision boxes divided the covered space. Omit only this segment when the original area, canopy and adjoining building still agree with the survey. A revised endpoint or measured height restores the normal boundary treatment. The pavement uses the existing terrain surface and leaves ground heights unchanged.

Run `node test/market-paving.mjs` and `node test/public-pavilions.mjs` to check the guards, masks and walking route. No source imagery is distributed. See [credits](../../public/credits.txt) for attribution.
