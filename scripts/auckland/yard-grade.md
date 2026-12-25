# Outbuildings by steep banks and narrow passages

Some detached sheds inherit a shutter on the side nearest the road,
including walls that face a steep bank or a neighbouring house. This
survey changes 23 inferred openings on 22 sheets. Five face a steep
vegetated bank with just one level garden approach on a different side.
The other 18 face an obstructing house. Their existing wall still has
space for a service door. There are 21 paired storage doors and two
single leaves in the revised layout.

The evidence concerns exterior access. The visible door type, position,
width and swing are estimates. The surveys cannot resolve the precise
hardware or prove the internal use of a building. A compact shed can
have a roller door. No previously mapped door, drive, footpath, kerb
opening or private lane changes.

## Evidence

1. The [layout check](shed-slopes.mjs) tests rectangular, unaddressed,
   single-storey outbuildings near homes. It protects the existing
   [door](shed-doors.md) and [storage](storage-doors.md) surveys, named
   buildings and the [outline audit](outline-audit.md) exclusions.
   On 1,238 sheets it encountered 42,624 inferred or control shutters.
   It retained 5,942 candidates where the present view suggested a
   steep grade, another building close to the aperture, or both.
2. The [terrain check](slope_survey.py) uses Auckland 2024 bare-earth
   and surface grids in NZTM2000, plus the 60 cm Auckland Council
   2024–25 aerial pages and building uses from OpenStreetMap. It
   reserves one fifth of both imagery and height cells before fitting.
   Require consistent roof returns on the old plan, test all three
   alternative walls for paving, and exclude conflicting mapped uses.
   Usable measurements covered 5,920 candidates and 759 controls.
3. For a **steep bank**, test seven vehicle offsets in the viewer.
   At 4.1 m, every offset must be over 88 cm below or above the
   threshold grade. On the bare-earth grid use the centre and the two
   most offset plausible vehicle lines. Require a difference in the
   same direction of over 82 cm between the near and far samples on
   each line. Require strong vegetation colour, little paving and one
   clear alternative with at least 80% near-ground returns and at most
   23 cm of ground variation. The new service door must fit at the
   centre of that wall with a continuous grade in front of it.
4. For an **obstructing house**, check all 24 lateral samples across
   the vehicle corridor against a single, separately stamped house
   footprint. It must obstruct the entire corridor within 2.46 m of
   the old opening. Require elevated returns inside that house and
   at least four aerial samples of the exposed gap. Reject a paved
   passage or a plausible vehicle approach at another wall.
5. The [registration check](register-yard-grade.mjs) verifies visible
   shutters at near and block detail. Test the new door across the
   full opening including the grade, two jambs, vegetation, screens and
   the room to stand on the approach. The worker rechecks the original
   plan, opening and nearby street, later private lanes and either
   the original obstruction or the direction of the steep grade.

## Limits and checks

The alternate garden sides had 12 of 12 reserved height samples near
ground, compared with five of 18 on the former side. All 49 reserved
colour samples at the steep approaches indicated vegetation. Four had
enough withheld terrain cells in both halves to compare the grade.
All four supported its direction by over 38 cm. At obstructed sites,
all 35 reserved cells under the neighbouring plans were elevated.
Two of 58 exposed gap cells resembled paving. All 55 reserved samples
inside the original shutter side of the sheds were elevated. These
checks use different samples from the same surveys.

The geometry and imagery tests alone selected none of 70 tagged
garages, 151 lane cases or 44 road cases. Three of 494 sites with
generated drives passed the steep-bank screen. The access check
protects every one of those drive layouts. Deep shadows, tree cover,
weak roof support, uncertain grades or inaccessible alternatives can
still leave implausible openings. The viewer keeps those layouts.

## Reproduce

Use the Node and Python setup, `WORK`, `OUTLINES`, `SURVEY` and
`ways.gz` from [the earlier shed survey](shed-doors.md#reproduction).
See the [source credits](../../public/credits.txt). The derived
registration data are available under ODbL 1.0.

```sh
node scripts/auckland/shed-slopes.mjs "$OUTLINES" > "$WORK/banks.jsonl"
python3 scripts/auckland/slope_survey.py "$WORK/banks.jsonl" "$WORK/ways.gz" "$SURVEY" "$WORK/terrain.jsonl"
node scripts/auckland/register-yard-grade.mjs "$WORK/terrain.jsonl" "$WORK/yard.js" "$WORK/index.json"
cmp "$WORK/yard.js" src/auckland/architecture-yard-grade-data.js
cmp "$WORK/index.json" test/yard-grade-pages.json
node test/yard-grade.mjs
node test/yard-doors.mjs
node test/storage-doors.mjs
```
