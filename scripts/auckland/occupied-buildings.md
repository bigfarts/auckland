# Multi-level accommodation in former industrial shells

Some warehouse records are actually flats, motels or retirement housing.
This pass changes 22 one-storey industrial facades to occupied facades in
11 sheets. The source rings, voids, ground, eaves, upper roofs and
registered equipment stay in place. The AKV2 and walking paths use the
same evidence gates as the [counted plans](counted-floors.md). Packed roof
colour uses the original distant swatch. The rooftop renderer preserves
a prior equipment decision only when the two occupancy values and all other
fields except that swatch match. The change of class alone cannot introduce
an estimated service plant.

## Finding cases

The unmodified sheets contain 3,752 industrial records with walls between
6 and 24.5 m in the survey area, excluding 0_-1 and 0_12. Only 50 have at
least six interior address points. The offline tool lists those, plus
plans with three or more repeated street/number labels or a matching
OSM accommodation name or tag. Matches must cover at least 81% of
the union of both polygons. The tag check excludes ways with mapped
floor counts. Address points inside courtyard holes are ignored.

The list is a review queue. Business parks can have numerous units, and
apartment names can outlive a building. Each accepted plan also needs
location and use evidence, clear elevated surfaces in the local survey,
and plausible exposed floor spacing. Roof height, address density and
a nearby named point on their own cannot confirm occupancy. There is no
runtime inference from neighbouring buildings or from dimensions alone.

## Checks by site

Rows below describe exposed bands on the original lower wall. Basement
parking, mezzanines, doors, window bay widths and the number of occupied
units are unresolved. Except where confirmed separately, the count is
an estimate checked against the published use and height above ground.

| Evidence | Signed IDs | Rows |
| --- | --- | --- |
| [Evelyn Page](https://www.rymanhealthcare.co.nz/retirement-villages/auckland/evelyn-page), 30 Ambassador Glade, Ōrewa. Each wing contains 12–31 address points. The first has a 6.5 m eave and the rest range from 9.6 to 10.4 m. | 3779122, 3779124–3779127, 3779130 | 2, then 3 |
| [Keith Park](https://www.rymanhealthcare.co.nz/blog/warbirds-flyover-wows-residents-at-keith-park-village-grand-opening), 3 Scott Road, Hobsonville. Five distinct address groups coincide with two taller and three shorter roof plates. Outlines are still estimates. | -157244424999, -157244349355, -157244314513, -157244289258, -157244319991 | 5, 5, 3, 3, 3 |
| [Aristotles](https://www.aristotles.co.nz/accommodation), 20C Link Drive, Wairau Valley. The two motel levels are also consistent with OSM way 321088288 at 90.5% overlap and the 6 m wall. | 3816718 | 2 |
| [Meadowbank Village](https://oceaniahealthcare.co.nz/find-a-village/auckland/central-auckland/meadowbank-village/) at 154 Meadowbank Road. The existing stepped roof retains its taller portion. | 3924935 | 2 below the step |
| [51 Princes Street](https://www.barfoot.co.nz/property/residential/auckland-city/onehunga/apartment/922176), Onehunga. Nine interior addresses, 12.1 m wall. | 3932432 | 4 |
| [26 Morningside Drive](https://apartmentspecialists.co.nz/26-morningside-drive-apartments-for-sale-auckland-79001/), 30 interior addresses, 14 m wall. | 3935758 | 4 |
| [15](https://www.raywhite.co.nz/auckland/auckland-city/mt-albert/mab20385) and [11](https://www.raywhite.co.nz/auckland/auckland-city/mt-albert/mab20461) Morning Star Place, Mt Albert. Ground and fourth-floor units in these blocks support a five-row scale. | 3944650, 3944655 | 5 |
| [47 Stanhope Road](https://rwbotany.co.nz/properties/sold-residential/auckland-city/mt-wellington-1051/apartment/2875003), Mt Wellington, eight addresses, 11.5 m wall. | 3985754 | 4 |
| [136 Stancombe Road](https://www.raywhite.co.nz/auckland/manukau-city/flat-bush/mku23617), Flat Bush, four interior addresses, 11.3 m wall. | 4144456 | 3 |
| [Hudson Brown](https://www.constructors.co.nz/hudson-brown-apartments/), Quay Park. The project has four and five level sections, OSM way 266493639 overlaps 87.5% and the plan has a 17.2 m wall. | 4985226 | 5 |
| [Murray Halberg](https://www.mvengineers.com/project/murray-halberg-retirement-village/), 11 Commodore Drive. The structural engineer describes a range of heights on the site. This 14.1 m wing fits its lower end. | -161268661065 | 4 |
| [Ivan Ward Centre](https://www.health.govt.nz/system/files/prms/AuditSummary_PRMS_CommunicatePublish_000009764002.pdf#page=1) in Point Chevalier, two levels of care accommodation, OSM way 789140947 overlaps 99.7%. | -789140947 | 2 |

## Replay

Use the [way extract](compact-terraces.py) from 23 December 2026, ©
OpenStreetMap contributors, ODbL. Addresses, Auckland 2024 LiDAR DSM
and DEM and 2024–25 urban aerials are from LINZ, CC BY 4.0. No third-party
photos or listing text are distributed.

```sh
node test/occupied-buildings.mjs
node test/roof-plant-check.mjs
python3 scripts/auckland/occupied-buildings.py /path/to/ways.gz /path/to/surveys --suggest
```

The replay casts paired rays into the three actual meshes at metre-grid
centres at least 57 cm inside each plan, subsampling by integer stride to
at most 3,000 cells per site. Of 32,561 samples, 48 overlap another
structure. Mean absolute error against the same elevation survey over
32,513 common cells was 0.9042 to 0.9038 m walking, 0.9042 to 0.9043 m
at block distance and 0.9039 to 0.9037 m packed. Roof detail changes the
top intersection by more than 25 cm in at least one view at 56 cells.
The use corrections leave some substantial roof errors, including
roughly 2 m mean error at 11 Morning Star Place. The vertical check
guards roof continuity and cannot validate window placement or materials.
