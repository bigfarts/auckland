# Grass in front of the house

The default walk planner reserves a clear route between a front stair and a public footway. Some routes cross uninterrupted lawn. Aerial imagery and surface heights support ending the paving at the foot of the existing stair at 1,009 houses on 272 survey sheets. Their walking lines total 9.22 km. The door, stair, collision, pedestrian opening, planting clearances, driveway and garage positions stay in place. The paint ends at the foot of the stair. Omit both the artificial edging and the regular row of low plants and soil rings that would otherwise follow the missing path. Keep independent beds and surveyed hedges.

The result describes the observed strip. A separate entrance could be under a tree or around a side wall. Imagery alone cannot establish a crossing right, the location of a hidden door, individual stepping stones or changes since the flight. The model retains the inferred gate.

## Evidence

* Start from the same 204,828 alignments as the [private walk survey](entrance-walks.md). Reserve one in five native pixel centres from each 60 cm photo page and 1 m surface grid. Count unique pixels inside the walking line, on each flank and at both ends. Skip the public pavement and the last part under the stair.
* Require grass colour at 91% of the central samples and 82% over a 2.46 m wide strip. Require low surface heights and reject tall obstructions. This yielded 4,310 candidates. At 1,206 sites a local 15 cm overview block covered the central line. For these, require 85% green and at most 5.5% neutral paving colour on a 17 × 23 interior grid. The [frozen control table](entrance-grass.json) gives house ID, tile, block and neutral and green shares per thousand. Where the finer check is unavailable, tighten the 60 cm brightness, colour and height limits to reject bright streaks softened by compression.
* Keep existing observations, mapped paths, shared approaches, drives and garden stair flights. Check every candidate in the live parcel and gate solver. The [current worker](approach-identity.md) reads a ten-byte record per match, with a signed six-byte source building ID and the four-byte approach signature. Any mismatch restores the ordinary rendering. The walk planner continues to reserve the original route through the lawn.
* On the final alignments, 5,151 of 5,205 reserved 60 cm samples had a grass response and one resembled paving. In the 1 m checks, 2,430 of 2,500 reserved points were near ground level. The finer check covered 370 retained routes. The samples share the same acquisitions and neighbouring colours. They test consistency without establishing real-world error rates.

## Reproduction

Reuse the original [approach frames](entrance-walks.md#reproduction) and paired 2024 DSM/DEM cache. Run the following from a scratch checkout. The first registration emits candidates for the live clearance checks. The last registration uses the resulting exclusions.

```sh
python scripts/auckland/entrance_lawns.py frames.jsonl "$CACHE" > lawns.jsonl
file=src/auckland/streetscape-entrance-lawns.js
node scripts/auckland/register-lawns.mjs lawns.jsonl "$file" > first.jsonl
node test/entrance-lawns.mjs --filter > conflicts.jsonl
node scripts/auckland/register-lawns.mjs lawns.jsonl "$file" conflicts.jsonl > admitted.jsonl
node test/entrance-lawns.mjs
node test/entrance-lawn-borders.mjs
node test/entrance-walks.mjs
node test/side-gardens.mjs
```

Recheck locally available [15 cm overview blocks](berm-paths.md) with `python scripts/auckland/entrance-controls.py --lawn lawns.jsonl "$OVERVIEW_CACHE"`. Further cache folders may follow it. Compare rows by house ID. The test checks the paint endpoint against the last tread, traces the reserve through the gate, checks stale addresses and verifies that application leaves the physical path and any adjacent driveway unchanged.

[Auckland urban aerial imagery 2024–2025](https://data.linz.govt.nz/layer/121752-auckland-0075m-urban-aerial-photos-2024-2025/) © Auckland Council, produced by Aerial Surveys and supplied by LINZ. Auckland Parts 1 and 2 DSM and DEM (2024) © Regional Software Holdings Limited, produced by Woolpert and supplied by LINZ. NZ Building Outlines and NZ Primary Parcels via LINZ, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Mapped streets and buildings © OpenStreetMap contributors. The combined table is available under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). See [credits](../../public/credits.txt).
