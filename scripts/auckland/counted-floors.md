# Small homes and stepped apartment roofs

A short floor-count field in an old building archive can describe a shed,
a warehouse or the lowest wing of a multi-level plan. A mapped level count
can include a basement, parking or a level exposed on only one side. The
corrections use several sources together.

The source rows are retained in `architecture-counted-floors.js`. The sheet
reader checks the whole previous record including optional pitches, plant
and colour. Overview packets without the optional roof file must match
their original shorter record. The AKV2 reader separately checks page
sizes, previous coordinate digest and an unoccupied vertex range. The
horizontal outline, collision plan and base elevation are unchanged. The
distant residential swatches are stored separately. No reference photograph
is shipped.

## Evidence

Locations and storey tags come from the 23 December 2026 New Zealand
OpenStreetMap extract, © OpenStreetMap contributors, ODbL 1.0. The seven
OSM outlines overlap their matched plans by 97.8–99.7% intersection over
union. LINZ NZ street addresses and the Auckland 2024 1 m LiDAR DSM and DEM
are CC BY 4.0. See [survey inputs](street-surveys.py) for the grid cache.
All heights below are in metres above each plan's stored datum.

* Ways 1364969204 and 1364969205 at 47 Arawa Street each contain one
  address point. The [EPA-hosted built form survey](https://www.epa.govt.nz/assets/Uploads/Documents/Fast-track-consenting/2-Waihoehoe-Precinct/RFIs/Attachment-7-THAB-Zone-Examples.pdf#page=16)
  shows the detached two-storey pair with grey cladding and a shared
  driveway. The colours are estimates within that family. Both low eaves
  were capped at 5.2 m. The fitted roof planes already descend to 6.4
  and 5.9 m. The wall correction offsets each relative ridge by exactly
  the opposite amount.
* Way 714977551 at 1 Tuaone Court contains one address and abuts a row
  of similar two-storey plans. Its fitted low eave is 5.3 m. The median
  DSM surface is 5.9 m above local ground. Window details, materials and
  entrance positions remain estimates. The test checks doorway clearance.
  The walking route beyond the landing depends on surrounding buildings.
* Ways 739002524 and 797873773 form part of [William Sanders Retirement
  Village](https://www.rymanhealthcare.co.nz/retirement-villages/auckland/william-sanders).
  The [site history and plan](https://www.clough.co.nz/monographs/clough_monograph32.pdf#page=16)
  describe residential and care units. The [Ministry of Health audit](https://www.health.govt.nz/system/files/prms/AuditSummary_PRMS_CommunicatePublish_000015384002.pdf#page=3)
  describes the hillside and basement. Neither six-level tag supports six
  equal rows above the current grade. The first plan has 12.8, 9.5 and
  6.3 m surfaces. Cross sections along the eastern wing from sheet
  coordinates (278.6, 435.6), parallel to (53.8, −19.6), change near
  35.5 and 49.8 m. The two upper contours are inset by 16 and 31 cm
  for the parapets. The second has a broad 15.7 m roof and a 3.2 m
  uphill difference. Five rows there leave approximately four visible
  above the uphill grade.
* Way 961421686 is [The Sands, Browns Bay](https://nzgbc.org.nz/case-studies/the-sands-browns-bay).
  The building is [residential](https://peddlethorp.co.nz/projects/the-sands/).
  Four main rows at 12.9 m and one raised northern wing at 15.7 m fit the
  surveyed levels. Relative to (204, 777.3), parallel to (52.4, 10.1),
  the higher plate spans the first 21–22 m across the building and ends
  40–44 m along this axis. Narrow ledges and returns around the courtyard
  remain approximate. Keep all four rooftop equipment records.
* Explicit rooftop equipment is retained on both stepped sites. A generated
  ventilation housing previously marked a clear patch of the eastern
  William Sanders roof. The two measured stepped plans omit additional
  inferred housings.

## Shared street in Hauraki

Two older unaddressed outlines 3902377 and 3902379 from the 2017–19
source campaign intersect the standing two-storey terrace rows and
the approach to Tuaone Court. The first also crosses 5.1 m² of way
816877009, the home at [10A Purchas Road](https://www.trademe.co.nz/a/property/insights/profile/auckland/hauraki/10a-purchas-road/872ad207-0710-4b2d-8538-153d95aa0a7b).
All 32 cell centres within that home are elevated, with an interior
median of 6.2 m above ground. It has its own address and shares a
party wall with way 908367740. The fitted low eave at 5.5 m allows a
two-storey entrance and window layout while preserving the pitch.

The second old shell crosses 10.75 m of street centreline. The
2024–25 Auckland orthophoto shows the new row and access road. Neither
older shell has a corresponding separate roof. Inside their complete
rings 37 of 55 and 45 of 72 cells have a 2024 surface within 30 cm of
grade. The high returns concentrate on the adjoining dwellings and
margins. The paired removal uses the passage check for both previous
record signatures, OSM street 816877008, nearby building outlines and
address points. A changed or missing neighbour or a revised street
keeps the previous pair intact. The test walks the 45.59 m street in
both directions with cars, obstacles and planting loaded.

## Replay

Use the local metre-grid cache and the way file used by
[the compact terrace audit](compact-terraces.py). No network is needed.

```sh
node test/compact-terraces.mjs
node test/counted-floors.mjs
node test/counted-court.mjs
python3 scripts/auckland/counted-floors.py /path/to/ways.gz /path/to/surveys
```

The replay casts vertical rays against the walking, block and packed
meshes with and without the seven floor registrations, using every 1 m cell
centre at least 57 cm inside the plan. The 106 small-home heights are
unchanged across all three meshes. For 6,657 cells on the three large
buildings, mean absolute height errors are as follows.

| Mesh | Before (m) | After (m) |
| --- | ---: | ---: |
| Walking | 1.371 | 0.559 |
| Block | 1.370 | 0.556 |
| Packed | 1.369 | 0.557 |

These are same-survey fit results. The OSM uses, address coordinates
and published site records independently support the change of building
class. They do not establish every window, basement or ridge. At the
stepped edges a street detail can intercept a ray over the adjacent
lower roof. On each site 99% of the street and packed ray heights agree
within 0.18 m, with larger individual differences near trims and plant.
