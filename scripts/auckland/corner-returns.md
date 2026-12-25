# Surveyed T junction kerbs

Use the surveyed seal edge for 27 corners at 25 junctions on 19 pages.
The measured arcs cover 382 m of kerb and link about 290 m of public footpath.
The rest of each road retains its original lane and seal. These are individual
observations. They provide no reason to widen every unmeasured corner.

## How the sites were selected

1. Start from the buffered junctions produced by roadbed.py. Keep a
   three-arm T on named urban roads with two lanes, at most 50 km/h,
   a straight through road and an angle within 12.2 degrees of square.
   Exclude bridges, slip lanes, roundabouts, short legs and sheet collars.
   Match the existing 1.64 m return, both tangents and their neighbouring
   vertices to within 23 cm. Other surveys may share the enclosing ring
   only where this local sequence and both road records are unchanged.
2. At the intersection of the two straight **edges**, form 25 rays covering
   the central 78% of the angle. For a half-angle A and a candidate radius R,
   place the centre on the bisector at R / sin(A) and the tangent points
   along the two edges at R / tan(A). Score radii every 10 cm on Auckland
   Council imagery, sampled at 15 cm. Look for neutral asphalt, a rise in
   brightness at the channel, and the change to a greener berm beyond.
   Allow up to 40 cm of local deviation with a quadratic penalty. Require
   support in all three sectors and along both straight legs. Inspect the
   fitted edge on the image. Reject ambiguous profiles and displaced arms.
3. Check 31 normals for a neutral concrete strip inside the corner.
   Compare its centre with both grass shoulders. Keep returns connecting
   two existing tagged walks where the offset is supported. Project both
   tangent stations onto their existing walks. Blend each endpoint offset
   smoothly into the observed centre offset at mid-arc. Use the existing
   widths. This estimates the sidewalk between observations. It does not
   survey every service lid and dropped kerb.
4. Reject mapped accesses on the bend, surveyed pedestrian cuts, conflicting
   structures or trunks, excessive crossfall along the kerb, contradictory
   elevation steps and invalid rings. Check the installed seal and connector
   against signposts, drives, houses and the pedestrian terrain mesh.

## Checks

The aerial radii range from 6.2 to 10.1 m, with a median of 9.3 m.
Where local 2024 LiDAR was available, independently fit the grade break
from classified ground returns in the middle 68% of the angle. Scan from
2.5 m to 12 m in 5 cm steps with a continuous base plane, strip intercepts,
a slope change and a height step. Require at least 26 points each side.
Minimise RMS residual with errors clipped at 8.5 cm. A positive step of
at least 6 cm provides a useful second observation. On seven retained
controls the median absolute difference in **distance along the bisector**
from the fitted step falls from 3.54 m with the default radius to 0.21 m
with the aerial radius. The largest of these seven remaining differences
is 0.46 m. This checks the selected curves against a second measurement
using the same approach lines. It does not establish that accuracy for
the wider region. Tomlin Place gave a 4.8 cm step, below the control cutoff.

Run `node test/corner-returns.mjs`. The test exercises the same packed
sheets as the near, worker and distant renderers, samples the pedestrian
terrain at intervals of at most 12.5 cm and checks the measured height
steps against the installed polygons.

## File layout and evidence

Each page in `streetscape-corner-data.js` contains roads and seal rings.
Each road stores the way ID, source stamp and a list of walk ends. A walk
end stores the signed coordinate index of the second road node (sign selects
the side), a flag for the start of the segment, width in cm and page-local
5 cm coordinates. Both arms trim to their tangent points. One arm also
stores the connecting curve. On two corners where a mapped footway already
supplies the bend, trim the offset legs directly to its nodes. Verify this
footway using its way ID and stamp, without replacing it. Seal rings use the common page-local 2 cm
splice format in `streetscape-road-fit.js`. Verify both the road records
and the complete post-survey rings before applying either part.

An optional third list registers name blades. Two AT signs for Collier Drive
and Gilston Avenue share a point within one metre of the intersection
centre. The BB32 0531 aerial shadow and five laser returns 3.31–3.72 m
above the berm put the support near (14663.5, 12671.4) on the far side
of Collier Drive. Reassign only that complete matching pair. The existing
clearance solver places the post another 27 cm back from the channel.
The plate text and way directions still come from the inventory.

The coordinates below are the aerial midpoints in viewer metres, with
NZTM2000 easting = 1756000 + x, northing = 5919600 − z. The tile column
omits the 1000 scale field. Support counts rays out of 25. The final
column shows independent height controls where available.

| Intersection | Tile | x, z (m) | Radius (m) | Support | LiDAR radius (m) / rise (cm) |
| --- | --- | --- | ---: | ---: | ---: |
| Bernina Place × Sykes Road | BB32 1524 | 11256.0, 20369.4 | 9.4 | 20 | — |
| Brava Place × Finlayson Avenue | BB32 1320 | 9460.9, 18545.5 | 8.9 | 25 | — |
| Chingford Close × Ashgrove Road | BB32 0511 | 4937.1, 12791.2 | 9.9 | 25 | — |
| Corsica Way × Toscana Drive | BB32 2031 | 14771.9, 23387.8 | 9.8 | 25 | — |
| Cramond Drive × Woburn Street | BB32 0615 | 7039.0, 13435.2 | 9.1 | 25 | 9.60 / 11.4 |
| Darion Drive × Multose Drive | BB32 0432 | 14897.5, 12112.2 | 9.3 | 24 | — |
| Gidran Street × Andalusian Way | BB32 2231 | 14621.7, 24853.9 | 10.1 | 23 | 10.15 / 10.3 |
| Gidran Street × Kuhanui Drive | BB32 2231 | 14571.8, 24887.1 | 9.7 | 24 | 10.05 / 7.1 |
| Gidran Street × Kuhanui Drive | BB32 2231 | 14579.1, 24898.3 | 9.8 | 23 | 10.75 / 11.7 |
| Gilston Avenue × Collier Drive | BB32 0531 | 14655.3, 12663.8 | 7.3 | 20 | 8.45 / 7.3 |
| Hallberry Road × Graeme Avenue | BB32 0516 | 7306.3, 12934.7 | 8.9 | 24 | — |
| Hatfield Place × Quail Drive | BA31 1641 | -4610.8, -15519.9 | 8.5 | 23 | — |
| Hedge Row × Stanniland Street | BA32 4427 | 12684.6, 4962.2 | 9.4 | 21 | — |
| Hokianga Street × Raglan Street | BB32 0615 | 6919.8, 13274.5 | 9.4 | 21 | 10.50 / 10.0 |
| Horlicks Place × Hyperion Drive | BB32 1431 | 14780.7, 18988.3 | 10.0 | 21 | — |
| Hywell Place × Swallow Drive | BB32 1324 | 11119.3, 18489.9 | 8.8 | 23 | — |
| Kildare Road × Shandon Street | BB32 0531 | 14615.1, 12971.5 | 10.0 | 25 | 9.90 / 9.6 |
| Kohinoor Avenue × Westney Road | BB32 0608 | 3401.2, 13569.1 | 9.6 | 23 | — |
| Meharg Place × Rising Parade | BA31 1445 | -2429.5, -16361.8 | 9.0 | 21 | — |
| Rush Place × Ashgrove Road | BB32 0511 | 4950.7, 12820.4 | 8.3 | 24 | — |
| Rush Place × Ashgrove Road | BB32 0511 | 4960.2, 12829.6 | 9.0 | 25 | — |
| Solveig Place × Shifnal Drive | BB32 1430 | 14062.0, 19410.8 | 7.9 | 23 | — |
| Summermist Drive × Orangewood Drive | BA32 4732 | 15220.3, 7117.6 | 9.2 | 24 | — |
| Tomlin Place × Cramond Drive | BB32 0615 | 6897.8, 13669.9 | 7.6 | 25 | — |
| Trimmer Terrace × Woolfield Road | BB32 0519 | 8673.0, 12830.2 | 6.2 | 25 | — |
| Ventura Street × Elmdon Street | BB32 0308 | 3722.5, 11572.9 | 9.9 | 25 | — |
| Yang Place × Old Wairoa Road | BB32 1838 | 17885.4, 22120.9 | 9.4 | 22 | — |

## Give Way lines

Four of the eight controlled approaches here have both a measured incoming
kerb and visible transverse paint. On the 15 cm overviews measure the
brightness peak across the road at each station. Fit the axis through the
band, rejecting the longitudinal centre stripe, pale kerb and guide marks.
End the road marking inside the asphalt with extra room for the stroke's
half-width. Keep the existing surveyed centre stripe where available.
Bridge the final fraction of a metre to that stripe. At the Andalusian
Way end the stripe is about half a metre from the apparent midline, so
this also extends the inner end of the bar to meet it. Trace the base
and tip of each triangle separately. The tips are 10 to 19 m upstream
of the bars. The four new bars total 28.81 m, compared with 14.52 m
from nominal half-widths.

The measured overlay is enabled only with the verified arms and seal.
Key each approach by way and junction node. Gidran Street has controls at
both ends of a single way. Use the same mask in the near and distant views.
No traffic stop station changes. Run `node test/corner-bars.mjs` to check
the outlines and both edges of each painted strip across the sealed width.

## Attribution

Auckland Council urban aerial imagery 2024–25 via Toitū Te Whenua LINZ,
7.5 cm source, 15 cm overview. Auckland 2024 LiDAR
[part 1](https://doi.org/10.5069/G9HH6H8T) and
[part 2](https://doi.org/10.5069/G9M906V9), Woolpert, Ministry for the
Environment, Regional Software Holdings Limited, Auckland Council and
Toitū Te Whenua LINZ, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
Sign inventory © Auckland Transport, CC BY 4.0.
Roads and tagged sidewalks © OpenStreetMap contributors, ODbL 1.0.
The derived plans and controls are available under ODbL 1.0.
