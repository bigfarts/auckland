# Open parking beneath surveyed roofs

The street survey can include an attached carport in a house footprint. Filling the whole ring puts a room across the driveway. Separate small outbuildings can have the same problem.

## Extent

The building ways extract has 710 valid, closed carports between 7.5 and 325 m². In the reviewed atlas, 129 matched the earlier detached carport layer. A further 307 overlapped just part of a dwelling and 136 closely matched a small outbuilding. The other 138 had a different or ambiguous relationship to the atlas. Each overlap is a candidate for review. Independent OSM labels for rooms below a taller roof are sparse. A shallow surface alone cannot establish whether the sides are open.

The screen uses the best overlap by fraction of the labelled carport. Count a dwelling only when more than 72% of the carport lies within the house and the overlap covers less than 43% of the house. For outbuildings require intersection over union above 74%. Use the existing carport registrations first. The inventory counts ways. Multiple carports can share a house. Its input uses the viewer’s filtered building ways, rounded to 5 cm.

## Four reviewed openings

| Site | Map label and approach | Overlap with fitted bay | Offset to lane at entrance midpoint | Check cells | Largest check error |
| --- | --- | ---: | ---: | ---: | ---: |
| Seabreeze Road | [carport](https://www.openstreetmap.org/way/1355936950) and [drive](https://www.openstreetmap.org/way/1229631842) | 83.5% | 0.18 m | 5 | 0.161 m |
| Chivalry Road | [carport](https://www.openstreetmap.org/way/1409704469) and [drive](https://www.openstreetmap.org/way/1409704470) | 76.3% | 1.09 m | 2 | 0.032 m |
| Blenheim Street | [carport](https://www.openstreetmap.org/way/1421081936) and [drive](https://www.openstreetmap.org/way/1421081937) | 76.5% | 0.21 m | 2 | 0.010 m |
| Valdale Road | [carport](https://www.openstreetmap.org/way/1545056661) and [drive](https://www.openstreetmap.org/way/1545056659) | 98.3% | 0.80 m | 5 | 0.119 m |

Seabreeze and Chivalry have a distinct low roof joined to a house. Take the carport edge facing the house and intersect its extension with the two flanks of the projecting wing. The measured fractions cut a seam across the original outline. The main roof keeps its pitch coordinates and clips to the enclosed part. The existing front door and the separate shutter at Chivalry remain on their original walls. Blenheim and Valdale use the complete four-corner outline. All four use the existing mapped driveway. The viewer adds pavement only beneath the carport.

The [review records](open-bays.json) store building ID, sheet, carport way, driveway way and stamp, entrance edge in the bay ring and an optional seam. A seam starts with the first of two adjacent outer corners on the clockwise ring. Two offsets in ten-thousandths give the distance back along each flank. The ring starts at the first inset, runs around the outer corners and ends against the house. A detached bay keeps the original starting corner. Use only active one-storey plans with no courtyards, named structures, conflicting surveys or address points in or immediately beside the cut. Exclude assigned service uses, obstructed lanes, unresolved roof steps and steep or low approaches. Two apparently suitable freestanding outlines contained address points. Two other roofs left less than 1.8 m above the rendered slope at one corner. Those cases retain their previous geometry.

The [replay](open-bays.py) fits a plane to 2024 surface cells at least 0.435 m inside each cut. It withholds the cells where `(column + 2 * row) % 4 == 2` for a separate fit check. All 61 cells contribute to the final height. At these same cells the mean absolute height difference against the surface drops from 0.169 m to 0.059 m. The 14 checks test local shape and participate in review. They cannot predict citywide error. A plane is height above the original datum at the first corner in millimetres, followed by the east and south gradients in millimetres per metre. The exterior tone uses median RGB at an inset of 0.53 m on the 60 cm aerial layer, with the viewer's daylight correction. The aerial and mapped approach help distinguish the canopy from an unconnected awning. Post placement, frame construction, surface beneath the roof and exact shade are estimates. No vehicle, gate or additional entrance was inferred.

## Sources and replay

© [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL 1.0, Geofabrik New Zealand extract. [Auckland Part 1 surface](https://nz-elevation.s3.ap-southeast-2.amazonaws.com/auckland/auckland-part-1_2024/dsm_1m/2193/collection.json) and [terrain](https://nz-elevation.s3.ap-southeast-2.amazonaws.com/auckland/auckland-part-1_2024/dem_1m/2193/collection.json), Regional Software Holdings Limited via LINZ, CC BY 4.0. The required 1 m tiles are BA31_10000_0305, BA31_10000_0403 and BA32_10000_0401. [Urban aerials 2024–25](https://data.linz.govt.nz/layer/121752-auckland-0075m-urban-aerial-photos-2024-2025/) © Auckland Council via LINZ and NZ Building Outlines © LINZ, CC BY 4.0. See [credits](../../public/credits.txt).

Run from the project root with the existing survey cache containing `dsm/` and `dem/` and the output of [building_ways.py](building_ways.py). The optional inventory takes the JSON lines from [outline-rows.mjs](outline-rows.mjs).

```sh
python3 scripts/auckland/open-bays.py /local/survey /local/ways.gz /tmp/measurements.json --inventory /local/pages.jsonl
node test/open-bays.mjs /tmp/measurements.json
```

Pass a pre-change checkout as a second argument to the test to compare the old mesh with the fitted heights. Without arguments the test exercises all three walking levels, the immediate skyline and the archived AKV2 mesh, daylight, paving, posts, room boundaries and 2,904 walk samples. It requires no downloads.

The panorama ranges were obtained with [architecture-registration.mjs](architecture-registration.mjs) against the pre-change archive, with an empty changes object and the reviewed IDs grouped by sheet in `--roof`. Only exact, previously unclaimed spans qualify. The old position digest and the original plan and pitch stamps are independent. Existing building paths, roads, door assignments and sheet data remain unchanged.
