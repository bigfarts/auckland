# Kowhai Pavilion and Quail, Northcote

The 2017 New Zealand Building Outlines plan 3881975 extends from Quail
across the present lawn into part of the pavilion. In a 16 × 5 m garden
strip between them the 2024 laser survey records 606 ground points and
no class 6 building points among 692 returns. The updated plans separate
the two buildings. The model removes two solid enclosures at mapped
porches, carries Garden Walk through the pavilion and keeps the terraces
open at walking height. The walkable route is a simulation. Access to
the retirement village is private.

## Sources and interpretation

* [Klein](https://www.klein.co.nz/projects/northbridge-kowhai-pavilion)
  dates the pavilion to 2021 and describes a 100 m² building with
  timber lattice, shingles and two covered terraces. Ricky Lam’s
  photographs inform the shell, groups of glazing, screens, exposed
  beams, yellow joinery and kitchenette. The modelled shell encloses
  102.7 m². See also [the adjoining apartments](https://www.klein.co.nz/projects/northbridge-gardenia-hauraki-fernlea-and-endeavour-apartments)
  and [Watts & Hughes](https://www.whconstruction.co.nz/northbridge-retirement-village-stage-3)
  for the garden context. No photograph is included.
* [Auckland 2024 laser survey BA32_1000_2802](https://opentopography.s3.sdsc.edu/pc-bulk/NZ24_Auckland/CL2_BA32_2024_1000_2802.laz)
  places the leaf-shaped roof and Quail's three pitched volumes. Both
  buildings have single class 6 returns from strip 2242, 18 May 2024,
  10:08 NZST. Woolpert © RSHL and Auckland Council via LINZ and
  OpenTopography [Part 1](https://doi.org/10.5069/G9HH6H8T) and
  [Part 2](https://doi.org/10.5069/G9M906V9). NZ Building Outlines
  © Toitū Te Whenua LINZ, source 1014 for the old plan.
  [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
* [Kowhai Pavilion](https://www.openstreetmap.org/way/1105388757),
  [Quail](https://www.openstreetmap.org/way/614927766), porches
  1386946267, 1386950341 and 1386953324 and [the path through the
  pavilion](https://www.openstreetmap.org/way/1486420960) with links
  1486420961 and 1353308211 are mapped separately.
  © OpenStreetMap contributors, [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/).
  The projected control ways are in `kowhai.py` and the derived plans
  in `src/auckland/architecture-kowhai-plan.js`. The local origin
  is NZTM2000 E 1756700.6, N 5925984.75. The U axis turns −35.71°
  from east in the east/south plane. The lawn check uses U −37 to −21
  and V 4 to 9. The pavilion centre is U −25.28 and V 18.16 with a
  further rotation of atan2(−15.08, 10.54). Heights use NZVD2016.

The camera fit uses eleven roof tips, canopy ends and posts on Klein’s
high view at 768 × 512 pixels. Median reprojection error is 3.28 pixels
and maximum error 7.85 pixels. Four visible front jambs withheld from
the fit differ by 10.8–13.7 pixels. This limits the precision of wall
placement. The broad sliding front is visible. Its panel widths are
estimates, as are the return opening along the mapped route, interior
layout, Quail's windows and balcony divisions. Both openings are shown
open for the walk. The two planting strips follow the low growth along
the pergolas in the garden views. The species, number of plants and
terrace falls are estimates. The terrace connects the room to the
existing terrain and retains every path vertex. The four tables and
ten chairs suggest the arrangement in the rear terrace photograph.
Their exact number and positions can change.

## Replay

Run from the repository root. The optional survey check uses laspy,
lazrs, NumPy, SciPy, Shapely 2 and Rasterio.

```sh
node test/apartment-survey.mjs
node test/northbridge.mjs
node test/kowhai.mjs
python3 scripts/auckland/kowhai.py BA32_1000_2802.laz /tmp/kowhai.json
node test/kowhai.mjs /tmp/kowhai.json
```

The pavilion's quadratic surface uses 1,327 returns. Median and 95th
percentile absolute residuals are 28 and 92 mm. Six slope checks
at Quail hold out whole 2 m cells and give median errors of 30–43 mm.
A separate mesh check uses the highest single building return per 0.5 m
cell at least 0.63 m inside each reference way. All 478 pavilion and
752 Quail rays hit at every walking level and in the distant mesh.
Median vertical errors are 28–38 mm and 41 mm respectively. The 95th
percentiles are 83–102 mm and 154 mm. All 33 errors above 0.30 m
are retained at Quail. These mesh comparisons are in-sample vertical
checks. They cannot validate horizontal accuracy.

The JavaScript test changes each source record, mapped path and packed
jump in turn. It checks 8,069 walking positions, including 326 inside
and 566 on the terrace. It measures headroom across both openings,
checks 31 plants against the walk and compares the rendered slab
with the walking surface and both terrain grids.
A cross-section through the actual wall and glazing triangles at 1.143 m
above the floor checks both clear widths within 12 mm of the modelled
2.152 m front and 2.062 m return. All walking levels keep 17 glazing
panels in the pavilion and 26 estimated windows at Quail, 10 of them
above the lower floor.
