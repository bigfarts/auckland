# Older plans in fields and parking areas

The review of 19,239 [low-return plans](outline-audit.md) found 78 unchanged
2017 outlines covering open ground on 49 sheets. The walking model had
32 houses and 46 sheds there. Of these plans, 57 sit on mapped grass,
park or garden land, three on recreation grounds, six on paved areas
and 12 across through routes. They include the mown playing field on Taniwha Street in
Glen Innes, a track infield at Clover Park, grass beside a park path
in Mount Albert, a marked car park in Epsom and the open apron on
Oruarangi Road in Māngere.

The raw archive and the original NZ Building Outlines are unchanged. The
atlas [omission audit](outline-omissions.py) keeps each source ring,
survey comparison and the `field` reason. An old address in a clear-looking
field, possible construction, a shelter, an overlapping plan or a changed
roof can leave an adjacent footprint active. These observations describe
the survey dates. They cannot establish the day of removal or occupancy today.

## Checks

* Start with the 19,140 positive IDs from the low-return inventory. Match
  an unchanged unlabelled default and a single 2017 LINZ ring within 75 mm.
  Require complete interior coverage, no cell 1.6 m above the terrain and
  no address, other active building or closed mapped building way within
  1.25 m. The neighbouring-page check uses the actual bounds of each plan.
* Require more than 85% overlap with a matching mapped open area including
  the plan centre, or a surface route continuing through the inset by
  over 2 m with both ends clear. Route and area checks bind to the exact
  archived vertices. Neither a zoning tag nor the absence of a newer
  building way establishes clearance on its own.
* Compare the Auckland 2024 one-metre ground and surface grids. Check for
  missing data within 7 m, low terrain, steep edges, inverted returns,
  planting and roof remnants. All 4,805 former footprint cells are within
  248 mm of ground. The 83 cm outer strip stays within 411 mm. Of the
  inset cells, 731 lie in the `(x + 3z) mod 5 = 0` check set. These are
  spatial checks in the same survey. The full footprint threshold of
  350 mm also applies to them.
* Check a separate, standing building within 60 m on a continuous strip
  of valid survey data. At least 90% of 17 or more inset cells must rise
  over 2.25 m. The walking inventory retains all 62 distinct controls.
* Inspect the 2024–25 Auckland Council photographs in the viewer's
  60 cm archive across and beyond each outline. Check grass or track
  continuity, markings, paved access and kerbs. Where cached, finer
  [source imagery](https://data.linz.govt.nz/layer/121752-auckland-0075m-urban-aerial-photos-2024-2025/)
  also shows the field edge, concrete paths and changes in mowing.
  The 138 geometric candidates include low returns under visible roofs.
  For example 4231603 in Rosehill and 4121646 in Māngere stay. Reject
  uncertain sites or an unmatched historical mesh, including 4145858.
* Register after existing passage checks so the neighbourhood inventory
  used to protect those developments stays intact. Verify the plan,
  route or area and standing neighbour on load. A new name, roof, height,
  use, address in the footprint or revised ring prevents this edit.
  Only exact unclaimed historical mesh spans are removed at a distance.

## Reproduction

Use the immediately preceding checkout as `BASELINE`. Build `ATLAS` with
the [active pages and laser report](outline-audit.md) in that checkout.
`SNAPSHOT` is its full 18 November 2026 LINZ outline snapshot, `SURVEY` the
[one-metre TIFF cache](street-surveys.md) and `WAYS` the
[December building ways](renewed-sites.md#replay). The local aerial pages
are under `Auckland-data/detail`. The Python check also requires Pillow.
The candidate list has no visual verdict. Only the reviewed rows in
[open-fields.json](open-fields.json) are registered.

```sh
work=$(mktemp -d)
python3 scripts/auckland/open_fields.py "$ATLAS" "$SNAPSHOT" "$SURVEY" "$WAYS" --candidates "$work/candidates.json"
python3 scripts/auckland/open_fields.py "$ATLAS" "$SNAPSHOT" "$SURVEY" "$WAYS"
node scripts/auckland/register-open-paving.mjs "$BASELINE" "$work/mesh" --fields
node test/open-fields.mjs
node test/architecture-clearance.mjs
node test/architecture-renewed.mjs
node test/architecture-residual.mjs
node test/open-paving.mjs
node test/street-openings.mjs
node test/estate-grounds.mjs
```

Each row gives sheet, ID, plan stamp, class, route ID or zero, context
stamp, source change date, outline error in mm, elevation tile, SHA-256 of
the archived aerial page, footprint and inset counts (all footprint,
fit inset, check inset), high neighbour cells, maximum interior height
difference in mm, image observation, area class or zero, maximum expanded
height difference in mm, standing neighbour ID and plan stamp, neighbour
samples, plan separation in cm and maximum check-set difference in mm.

The worker test crosses all 12 routes in both directions, on the centreline
and at 38 cm either side. On the bend at Greenway Lane in Westgate one
lateral trace meets the 13.1 cm kerb. Interior probes also test building
collision, garden boundaries, fixtures, access paths and foundation shade.
A control temporarily reinserts the source geometry to verify that the
old obstruction affected both walking and the light grid.
