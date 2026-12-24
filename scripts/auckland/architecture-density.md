# More measured tile courses in the Auckland archive

Use the same LINZ 2024–25 Auckland 0.075 m urban orthophotos and 2024
LiDAR, building outlines and archive described in
[the first material supplement](architecture-courses.md). The
[additional manifest](architecture-density.json) contains 6,919 more
blocks at 15 cm, disjoint from the 13,249 earlier overview blocks. The
previous 637 material registrations stay in the table. Earlier proposals
take precedence even when rejected, so a partly overlapping image cannot
override a previous decision on the same plan.

## Selecting imagery

Selection starts from the 345,209 plans in the
[pitched roof refinement](roof-primary.md). Group plan centres by block.
For each fitted plane, estimate the fraction of periods from 275 through
405 mm detectable by a 4.8 m window on that orientation and slope.
Downweight narrow footprints and centres near a block boundary. This is a
way to prioritise images. It assigns no material to a building.

Reserve a high-scoring block in each eligible 4.8 by 7.2 km grid cell,
then one in each populated 1.2 km sheet with a promising block. The first
pass reserves 1,146 blocks. Rank the rest by combined score, mildly
penalising expensive ranges, and fill a 518 MB image budget. The final
blocks cover 37,418 pitched plan centres after the initial size filters,
including 30,681 with a potentially resolvable orientation. Actual image
processing also considers smaller buildings or other uses near those
centres and ignores missing elevation data.

For reproduction the checked-in manifest is sufficient. To repeat
selection from the archive, first keep the original refinement plans.
The first command below emits the header ranges as
`[KEY, OFFSET, BYTES]`. Populate the cache in the format described in
[the input notes](architecture-courses.md) before the second command.
The optional range list then identifies exact TIFF blocks to cache.

```sh
python3 -B scripts/auckland/architecture-density.py "$OUT"/plans.jsonl "$OUT"/headers.json
python3 -B scripts/auckland/architecture-density.py "$OUT"/plans.jsonl \
  "$OUT"/selection.json "$RGB" --limit 518000000 --ranges "$OUT"/ranges.json
cmp "$OUT"/selection.json scripts/auckland/architecture-density.json
```

Run the [complete material workflow](architecture-courses.md) with the new
blocks in `RGB`. The plane estimator, alias checks, separate confirmations,
colour comparison and final walking and skyline registration checks are
unchanged. Only detected tile courses can pass this 15 cm path. Narrow
sheet ribs require higher-resolution evidence.

## Validation

The second sample uses a different fixed seed. It excludes every original
native input and all native blocks touched by the earlier validation set.
Cache the listed native-resolution ranges after the first command below.
The selection of published estimates is independent of this check.

```sh
python3 -B scripts/auckland/architecture-course-control.py "$SURVEY" \
  "$OUT"/courses.json "$RGB" --density --ranges "$OUT"/density-controls.json
python3 -B scripts/auckland/architecture-course-control.py "$SURVEY" \
  "$OUT"/courses.json "$RGB" --density
```

The 6,919 selected blocks provided 3,472 additional proposals on 407
sheets. The combined verification accepted 2,482 of these on 381 sheets,
including 2,478 dwellings. A previously seeded sheet finish changed to a
tile pattern at 1,017 buildings. Another 1,465 retained tile shading with a
measured course spacing. Median spacing was 359 mm. In the 1,498 cases
with independent labels at both ends, both indicated tile courses. The
previous 637 registrations were unchanged.

The image cache supplied 1,195 of the 2,324 candidate TIFF headers and
358 selected overview blocks. Fetching the rest required 509,138,254
bytes, including intervening TIFF padding in adjacent ranges. The
native-resolution check added 58,983,818 bytes on 189 blocks. The
106-roof native sample yielded 76 high-confidence labels, all matching
the tile estimate. The other 30 were unresolved. With only the spectral
clusters, 99 showed tile evidence alone, five showed both kinds of
repeat and two showed neither. In the 76 confirmed cases, the median
absolute spacing difference was 2 mm. The 90th percentile was 9.5 mm
and the largest discrepancy was 49 mm. The two resolutions share the
same underlying image acquisition. These checks do not represent
independent field inspection or establish the exact installed product.
