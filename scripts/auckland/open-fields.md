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

## Neighbouring plans on continuous turf

Six fields contained groups of old outlines close to each other. Treating
one as the retained neighbour of another obscured clear patches of mown
grass. On Taniwha Street in Glen Innes the address layer also retains
five points in the middle of this field. The viewer keeps every address
in its original position. These observations establish the surface visible
at the survey dates, without establishing which addresses remain in use.

The [second review](open-infields.json) keeps the original LINZ history,
default model, mapped area and closed building checks. Each group needs
at least two plans in the same open area. Other cohort members can touch.
There must be over 60 cm to any unreviewed plan, and over 1.25 m to
every closed mapped building way. A separate standing control can be up to
120 m away across an open field. The survey strip between it and the
candidate must be continuous. This longer search can reach the nearest
standing building beyond the track.

Each old plan and an 83 cm margin must stay within 75 mm of the terrain.
On the same expanded footprint check at least 18 aerial pixels and require
90% with grass-like colour. The 8-bit green value must be above 67 and
below 188, over 1.14 times blue and over 0.97 times red. Limit the range
of mean RGB intensity to 75 and its standard deviation to 14. The colour
test excludes uncertain patches. A visual review across and beyond the
entire group confirmed the areas of grass. It kept four candidates near
a machine or a works yard in Whenuapai and Drury out of the change.

Of 41 candidates, 37 matched. The group includes 22 modelled houses and
15 sheds in Mount Albert, Hobsonville, Te Atatū Peninsula, Glen Innes,
Ōtara and Clover Park. The 2,503 interior samples differ from the terrain
by at most 50 mm. The 365 spatial checks differ by at most 36 mm.
The four additional columns after the original review fields store the
grass-like pixel count, total pixel count, intensity range and standard
deviation. The archived imagery, survey and address records stay intact.

Run these commands with the same original `ATLAS`, `SNAPSHOT`, `SURVEY`
and `WAYS` as above. For the mesh step, use the checkout containing the
first review of 78 plans before adding the infields.

```sh
python3 scripts/auckland/open_fields.py "$ATLAS" "$SNAPSHOT" "$SURVEY" "$WAYS" --clusters --candidates "$work/infields.json"
python3 scripts/auckland/open_fields.py "$ATLAS" "$SNAPSHOT" "$SURVEY" "$WAYS" --clusters
node scripts/auckland/register-open-paving.mjs "$FIRST_REVIEW" "$work/infield-mesh" --infields
node test/open-fields.mjs
node test/architecture-clearance.mjs
node test/street-replacements.mjs
```

The walking sheet checks every former plan, the open polygon, each
standing control and the enclosing rectangle with a 1.25 m margin. This
last checksum binds the surrounding plans, routes and current address
records. Only the entire group can clear. The skyline independently
requires the full set of matching historical spans. The atlas omission
reason is `infield`. In addition to testing the old interior cells, fence
and lighting checks, the walking test traverses each plan on its longer
axis and to either side.

## Park paths, street margins and parking bays

A further review of 19,125 low-return plans found [19 old models](open-commons.json)
on 13 sheets. Fourteen were generic houses and five were small outbuildings.
Ten plans lie on mapped parks, two on grass, one on a pitch and three in
marked car parks. Three intersect a cycleway, a road edge and an access
road respectively. These uses describe visible ground cover and do not
establish public access. The source footprints and two original address
points inside them are preserved.

The archive still uses 2017 geometry at each site. The largest difference
from the corresponding LINZ outline was 70 mm. Compare the mapped surface or
route on the sheet and the 23 December 2026 OpenStreetMap extract. Require
at least 96% coverage by the mapped area and the same location as the archived
surface. Check routes against the archived centreline signature. Exclude
closed building ways within 1.25 m. Check other active plans within 60 cm
including adjacent pages, allowing reviewed neighbours to meet. Each must
satisfy the same individual source checks. Review the aerials for field
markings, path continuity, traffic islands and parking lines. Reject works
sites, possible replacements and ambiguous shadows or structures. For example,
the blue object beside the athletics track at plan 3994810 stays.

Across 2,176 one-metre footprint samples, 361 are inset checks. On 18 plans,
including their 83 cm margins, the largest surface difference is 88 mm.
Check a separate standing roof within 130 m across continuous survey data.
The 16 distinct controls include roofs up to 95.39 m away. Each signed
neighbourhood covers nearby routes, buildings and addresses within a
three-metre margin around the plan bounds.

On Joshua Carder Drive four parallel former houses extend from park grass
across a concrete cycleway to a landscaped strip and the edge of the road.
At 15 cm resolution the 2024–25 Auckland aerial shows the path and rail,
a planted kerb extension and a lane next to a median. The source is
BA31_1000_2834, overview 1, row 7, columns 3 and 4, counting from zero.
The cycleway crosses 17.74 m of an inset plan. An adjacent plan on the
road edge has three samples over 1.6 m on the planted strip. Its tallest
return is 1.779 m. The road centreline clips 4.72 m of the plan. For this
type of edge require a separate cycleway within 3 m, a lane overlap of
at least 20%, no traffic lane sample over 35 cm and no expanded sample
over 1.8 m. At least 92% of cells and every inset check must stay within
10 cm of the terrain. This ground check alone cannot establish removal.

The walking test checks all 19 archived spans in the skyline, collisions
at 4,200 interior positions, fences, lighting and access geometry. The
worker sampled 8,952 positions in both directions, including 38 cm lateral
offsets. The centre traces covered 220 m with a largest floor change of
22 mm or less. A low surface value alone never changes a model.

Use the immediately preceding atlas, snapshot, survey and building ways
as above. The additional input is the [national OSM extract](renewed-sites.md#replay)
used for those ways. The check needs pyosmium and pyproj. Each observation
adds the mapped way ID, version, last change date, land or route use and
overlap in hundredths of a percent or route intersection in centimetres.
The route measurement uses a 50 cm inset except at the road edge. A way
date is a map revision date. It does not establish when construction occurred.
The omission audit records the reason as `commons`.

```sh
python3 scripts/auckland/open_fields.py "$ATLAS" "$SNAPSHOT" "$SURVEY" "$WAYS" --commons "$PBF"
node scripts/auckland/register-open-paving.mjs "$BASELINE" "$work/commons-mesh" --commons
node test/open-fields.mjs
node test/architecture-clearance.mjs
```
