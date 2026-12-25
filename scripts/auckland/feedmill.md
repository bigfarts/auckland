# Manurewa feedmill

The five bins on [industrial way 962553934](https://www.openstreetmap.org/way/962553934)
follow the 2024 Auckland laser survey. The three larger OSM footprints
were several metres east of their surveyed centres. The two smaller
NZ Building Outlines carried the heights of equipment above them.

## Evidence

* [Classified returns, BB32 1530](https://opentopography.s3.sdsc.edu/pc-bulk/NZ24_Auckland/CL2_BB32_2024_1000_1530.laz)
  by Woolpert, Auckland Council and Regional Software Holdings Ltd, via
  LINZ and OpenTopography. Use NZTM (1770300, 5899670) as origin.
  Offsets run east and south in metres, elevations are NZVD2016.
* [Auckland urban photography, 2024–25](https://data.linz.govt.nz/layer/121752-auckland-0075m-urban-aerial-photos-2024-2025/)
  from Aerial Surveys for Auckland Council, distributed by LINZ.
  In BB32_1000_1530 the 512 px blocks in columns 9–10 and rows 5–7
  show the five caps, metal finishes, west service lane and three
  transfer runs. Tall features lean west in this photography. Use
  the laser survey for placement.
* OpenStreetMap contributors mapped [way 1348139783](https://www.openstreetmap.org/way/1348139783),
  [way 1348139784](https://www.openstreetmap.org/way/1348139784) and
  [way 1348139785](https://www.openstreetmap.org/way/1348139785) as silos.
  The two smaller silo ways [849026126](https://www.openstreetmap.org/way/849026126)
  and [849026127](https://www.openstreetmap.org/way/849026127) support
  the paired use. Their centres are about 5 m east of the survey. Keep
  the existing LINZ identifiers 4237818 and 4237817 in that order.
* The warehouse outline and its roof tiers remain unchanged. No
  business lettering, photos or raw returns ship with the viewer.

The centre, radius, rim and peak in `architecture-feedmill-plan.js`
are rounded to centimetres. Steelwork follows axes rotated −0.2989
radians from east towards south. The conveyor deck is about 38.2 m,
with equipment as high as 40.6 m and rows of supports either side
of the two lower bins. Three cross frames have six ground contacts.
Post sizes, railing offsets, the spacing of ribs, colours and the
details of individual hoists and filling chutes are approximations.

## Old plans and circulation

Two old shed outlines, 4237601 and 4237610, fall entirely inside the
present northeast bin. Of the 4237602 outline, 24 m² lies in the same
drum. In a 36.47 m² test area on the exposed remainder, the 456
returns range from 11.537 to 12.844 m. The old flat roof elevation
was 32.3 m. The three corresponding packed skyline spans are retired
as a unit only if all three vertex ranges still match.

The service alignment on [way 975107557](https://www.openstreetmap.org/way/975107557)
previously ran 1.68 m into the new wall envelopes when accounting for
the 3.81 m lane width. The centre now follows the sealed run about
23.3 m west of the mill axes. Four 10 m sections have median return
intensity 1,243–1,347 along this strip, against 3,492–3,839 in the
berm beyond the west edge. The aerial confirms the direction of the
loop and the hardstand. The centre path is an estimate. The full
width now leaves at least 0.26 m outside the cylinders. Preserve
the approach, loop closure and full width. The geometry is for the
simulation only and gives no assurance of real access or clearance.

Retain all old plans if a walking sheet changes any signed plan,
the surrounding mill, the service route or the vacant address area.
The five records on the separate direct skyline page check all five
source signatures before changing. This preserves original IDs
including the three negative OSM IDs.

## Replay

Use NumPy, SciPy, shapely 2, laspy and lazrs. The optional map check
also uses osmium and pyproj with a local NZ OSM extract. The study
used the December 2026 snapshot. To run without that extract, omit
`--pbf "$PBF"`. Use the project Node dependencies for the mesh checks.

```sh
python3 scripts/auckland/feedmill.py "$LAZ" "$WORK/mill.json" --pbf "$PBF"
node test/architecture-silos.mjs - - "$WORK/mill.json"
node test/architecture-clearance.mjs
```

Withhold a fifth of 2 m cells from all wall and cone fitting. Separately
refit the whole of flight lines 2493 and 2494. No parameter changes
by more than 6.6 cm between the two flight lines. Radial samples come
from a 62 cm belt around each wall. Vertical rays skip the conveyor
corridors by location and stay at least 35 cm inside each rim. No
residual threshold removes test points. Only 29 withheld cap checks
are clear on 4237818. The following means aggregate all five vessels
and do not imply the same confidence on each bin.

| Surface | Old common MAE m | New common MAE m | All new MAE m | Common / all |
| --- | ---: | ---: | ---: | ---: |
| Wall radius | 1.0003 | 0.0743 | 0.0743 | 997 / 997 |
| Walking | 2.0392 | 0.0567 | 0.0560 | 2731 / 3046 |
| Intermediate | 1.9713 | 0.0568 | 0.0560 | 2721 / 3046 |
| Coarse | 1.9710 | 0.0548 | 0.0545 | 2721 / 3046 |
| Direct skyline | 1.9832 | 0.0649 | 0.0667 | 2660 / 3046 |

MAE is mean absolute error. Common samples hit both versions. Every
new sample has a surface. The test also compares 2,862 road samples,
the collision contacts, unchanged addresses and the old packed spans.

NZ Building Outlines © Toitū Te Whenua LINZ, the laser survey and
urban photography are used under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
© OpenStreetMap contributors. Derived records are offered under
[ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/).
