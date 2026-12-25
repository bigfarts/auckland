# Small occupied homes

The original area rules can classify a dwelling as a shed when its ground
floor is under 48 m². Even some residential tags can fall below a second
32 m² threshold. The archive then caps the wall at 5.2 m and may centre
a large roller shutter on the only street face.

This pass restores **16 small homes in 12 sheets**. Thirteen receive two
storeys, three receive three. The previous layouts had 15 provisional
shutters and eight inferred vehicle approaches. All eight now have a
pedestrian connection. Two further frontages also get a path. At two
sites the ordinary house builder retains space for parking alongside
the house. The other six have a clear landing, with no new route to the
street drawn across intervening plots.

## Evidence and omissions

The first pass searched the current shed inventory for mapped residential
buildings, small individually addressed plots and high roofs next to
addressed homes. It omitted known garage and storage registrations, named
sites, multi-part structures and active replacement sites. A generic
residential land-use polygon alone frequently covers genuine garden sheds.

Every selected plan has a single LINZ address point at least 0.3 m inside
its ring. The centre is in residential land use. Each has separate support.

* Eleven occupy small individual parcels with one address and at least
  95% of their footprint inside the cadastral boundary. No other surveyed
  plan occupies more than 8 m² of the parcel.
* Three further homes occupy explicit residential OpenStreetMap ways with
  at least 98% intersection over union. The number of storeys is estimated
  from the height above terrain and the adjacent roof profiles.
* Two share long party walls with a separately addressed dwelling on
  each side. Both neighbours face the same street and have similar heights.

The survey replay checks for green vegetation in the interior roof sample
and rejects large continuations of tall surfaces outside the ring after
accounting for adjoining buildings. This last screen dropped 12 plausible
but ambiguous candidates. A small dated footprint can fall inside a very
different recent building. Other omissions include possible garage entries
with vehicular access, incomplete coverage, conflicting walls and
approaches obstructed by neighbouring plans, fences or measured trees.

Median DSM minus terrain is 5.78–7.09 m for the two-storey group and
8.65–8.73 m for the three-storey group. All 451 valid metre centres at
least 0.42 m inside the selected rings contribute to the error measurements.
Combined roof profile mean absolute error changes from 0.159 m to 0.124 m.
These are in-sample checks wherever the archived roof already used the
same surface model.

| Roof change | Validation |
| --- | --- |
| Single slope at Geordie Street | Twelve unused checkerboard cells give 0.110 m mean absolute error. |
| Transverse gable at Matipo Road | The crest offset, bearing, pitch and end stations come from the adjoining repeated unit. The 21 target cells improve from 0.381 m to 0.169 m. One low cell near the rear corner differs by 1.889 m. |
| Two party-wall eaves at Rowena Crescent | Restoring wall levels at 5.8 m and 5.9 m leaves the ridge planes in place. On alternate cells withheld from the wall fit, mean absolute error improves from 0.162 m to 0.117 m and 0.186 m to 0.130 m. |

The existing residential builder estimates doors, window positions,
materials, colours and gardens. Roof samples and address points cannot
confirm these details, the internal layout or the precise floor count.
A separate garage or a car under a structure can be obscured in aerial
imagery. The walking and collision footprints and terrain are unchanged.

## Replay

From the repository root, use the building ways extract from
[building_ways.py](building_ways.py), the indexed geometry cache from
[property_lines.py](property_lines.py) and the terrain and surface sheets
from [street-surveys.py](street-surveys.py). The Python check uses NumPy,
Shapely 2, Rasterio, Pillow and Node. The mesh check only needs the
distributed viewer and Node.

```sh
python3 scripts/auckland/small-homes.py CACHE/ways.gz CACHE/parcel-rings SURVEY
node test/small-homes.mjs
node test/compact-terraces.mjs
node test/counted-floors.mjs
```

The runtime table uses the full signed source row and a separately
registered AKV2 span, including the page dimensions and coordinate digest.
A changed row or occupied span cannot inherit this correction. Tests cover
mismatched source data, all three street levels, the packed skyline, the
direct distant builder, opening clearances and the independent overview
unpack. The test casts 2,255 rays across those five meshes.

## Sources

NZ Building Outlines, NZ Addresses and NZ Primary Parcels © Toitū Te
Whenua Land Information New Zealand. Auckland 2024 elevation data ©
Regional Software Holdings Limited, 2024–25 urban aerial imagery ©
Auckland Council, CC BY 4.0. Building classes, outlines and land use
© OpenStreetMap contributors, Geofabrik New Zealand extract of 23 December
2026. The derived table in
[architecture-small-homes.js](../../src/auckland/architecture-small-homes.js)
is available under ODbL 1.0. See [credits](../../public/credits.txt) for
source URLs. No address text, parcel rings or aerial imagery are added
to the runtime table.
