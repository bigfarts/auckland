# Testing proposed balconies against open ground

The regular house model can put a shallow landing under a row of sliding
doors. The roof alone is a poor guide to whether that projection exists.
In the Auckland 2024 ground and surface surveys, a cluster of cells at
ground height inside that landing makes a continuous solid slab unlikely.
This test can rule out a particular projection. It cannot recover the
wall finish or window layout.

## Registration and controls

The first pass builds two and three storey candidates in the normal house
planner, using its actual terrain, setback, entry, neighbours and seed.
Only generated cantilevers 1.164 m deep are eligible. The site list clears
the previous exclusions before drawing. A repeat run must recover the
same proposed slabs.

Sample the 1 m LINZ Auckland 2024 DSM and DEM in each wall's own frame.
Keep the profile where the landing would be 2.05 to 4.60 m above the
building base. A strip 45 to 173 cm inside the wall needs at least
three high roof cells compatible with the height of that building.

* Require at least four centres from 14 cm outside the wall to 108 cm.
  Every surface there must lie at least 1.17 m below the proposed landing
  and within −28 to +68 cm of the terrain.
* At least three centres must lie 26 to 89 cm out, at least 29 cm from the
  ends, and span 47% of the length. One must be at least 48 cm out.
* Check two or more cells just beyond the rail. At least 67% must be
  within 88 cm above the terrain and at least 98 cm below the landing.

For ordinary plans these rules retained 369 candidate spans. Replaying the complete building
dispatch excluded the Wintergardens glasshouse, which already has its
own measured enclosure. In the remaining 358 houses on 229 survey sheets,
1,638 inner cells support removing 368 spans. This leaves 277 other
balconies on those buildings unchanged. The register binds each decision
to its sheet, ID, base height, ring, building heights, class, level count
and exact landing position, level, direction and width. Any unmatched
span retains the normal behaviour.

A separate check used individual classified first returns in the same
2024 survey. The point cloud and the height grids are related observations.
The check tests interpolation and roof edges. It cannot establish whether
an owner added or removed a deck after the flight. Of 78 candidates on
38 point cloud tiles, 3,368 first returns reached low surfaces and none
landed in the slab or railing tests. Two higher returns fell outside the
rail test. The glasshouse accounted for 24 of those low returns. The
other 77 checks cover 3,344 low returns. No raw samples are needed at run
time. An earlier looser rule found two ambiguous clusters where fewer
grid cells or a higher surface had been accepted. Both are now excluded.

```
AZ31_1736 AZ31_4941 BA31_1149 BA31_1150 BA31_1645 BA31_1741 BA31_1745
BA31_2050 BA31_2340 BA31_2725 BA31_2735 BA31_2832 BA31_3224 BA31_3742
BA31_4128 BA31_4536 BA31_4638 BA31_4645 BA32_3606 BA32_3805 BA32_3806
BA32_4218 BA32_4248 BA32_4249 BA32_4435 BA32_4727 BB32_0108 BB32_0209
BB32_0530 BB32_0531 BB32_0630 BB32_0631 BB32_0632 BB32_0731 BB32_0829
BB32_1633 BB32_1941 BB32_2036
```

## Replay

Use the local DSM and DEM folders described in [roof-cell-max.md](roof-cell-max.md).
The individual return check also needs laspy, lazrs, SciPy and the tiles
above. Run it on any subset to see just that sample. Omit `--check` from
the packing command to update the register.

```sh
node scripts/auckland/balcony-sites.mjs > proposals.jsonl
python3 scripts/auckland/balcony-ground.py proposals.jsonl SURVEY candidates.json
python3 scripts/auckland/balcony-returns.py candidates.json CLOUD/*.laz
node scripts/auckland/pack-balconies.mjs candidates.json --check
node test/balcony-ground.mjs --all
```

At close and intermediate distances the opening planner converts a
rejected sliding door into a window with a sill. The same entry and
walking clearance stay in place. The coarsest geometry is unchanged.
The mesh test compares all three levels and checks that no unrelated
balcony disappears. The extra burial depth used to hide gaps below a
coarser foundation no longer moves the floor datum.

## Checking the outer edge with denser points

The 1 m raster often supplies too few cell centres under a 1.164 m slab.
An independent pass uses the original classified first echoes from the
Auckland 2024 surveys. Sources are credited in [the viewer](../../public/credits.txt).
The signed records derive from RSHL and Woolpert's laser data provided by
the Ministry for the Environment and Toitū Te Whenua LINZ, CC BY 4.0.
The existing plans and map-derived registration keys include
© OpenStreetMap contributors, ODbL 1.0.

Take the rendered landing frame before any exclusions. Preserve registered
elevations, observed openings and every house in the earlier grid pass.
Exclude later returns and noise classes 7 and 18. Ignore a site within 6 m
of a tile edge so both halves of its profile come from one tile. Measure
horizontally in centimetres from the wall plane and vertically from the
planned landing.

* Behind the wall, at least 14 first returns from a 43–145 cm strip
  must be compatible with the proposed roof height. They must occupy
  65% of the frontage and account for 72% of the returns in the strip.
* Reject a plan if any return from 45 to 128 cm outside the wall lies
  between 88 cm below and 160 cm above the landing. This protects
  plausible slab, rail, post and canopy profiles. Keep a clear margin
  of 18 cm at the ends.
* In the 55–105 cm band require at least 13 low first returns and 81%
  clear coverage. At least three must be 88 cm or more from the wall.
  The echoes must cover 70% of the frontage with evidence in every
  fifth, a median within 72 cm of the building datum, and no extremely
  high or low values. The remaining uncertain cases retain their
  original projection.
* Require further low echoes beyond both margins. At 36–54 cm from
  the wall require one low return and at least 20% of the sample.
  At 106–137 cm require three or more low returns and at least 75%.
  In both cases the low threshold is 90 cm below the landing.

The result is evidence against a continuous solid platform of this size
on that flight date. A smaller balcony, an open railing across a window,
a later addition or a very different wall position may go undetected.
This check cannot establish which sort of window or door is behind the
former balcony. All labels, stair links and nearby unrelated projections
must survive a replay of the actual meshes.

The ordinary pass tested 2,844 positions on 123 of the 148 available tiles.
The roof check rejected 1,236. Another 978 showed possible obstructions
or supported features. The dense strip test accepted 254 candidates.
Of these, 238 additional spans on 215 houses survived prior registrations
and actual building replay.

### Checking narrow aprons

A short span over a continuous driveway can have fewer than 13 echoes
in the central strip. When the dense strip check is inconclusive, look
for a level surface that runs along almost the entire projected edge.
The roof and opening guards still apply. Keep the projection if any
first echo from 35 to 135 cm outside the wall is between 117 cm below
and 168 cm above the proposed landing. The veto includes ambiguous
vegetation and wall echoes.

Count only surfaces more than 145 cm below the landing and within
60 cm of the building datum. Match the following three bands.

* At 43–109 cm, require eight echoes, two per metre of length and at
  least half the samples. Require 72% coverage across the width, a
  height range of at most 55 cm and gaps up to 76 cm including each end.
* At 47–95 cm, require six echoes, 1.5 per metre, 56% width coverage
  and gaps up to 85 cm including each end.
* At 110–139 cm require at least three and 80% of the samples to agree
  with the low surface.

The extra check accepted 35 candidates. Actual building replay retained
33 new exclusions on 26 houses across 13 sheets. These include 643 low
and 1,832 roof echoes. Flight strips can overlap. The check counts
surface coverage and gaps without assuming that a return from a second
scan is a separate confirmation. Open decking, later construction and
a different true wall plane are still unresolved.

### Automatic stepped roofs

A low garage roof can have higher walls on either side. The landing
belongs to the specific upper wall where the opening planner put it.
Replay the actual stepped house at that exact elevation. Preserve
registered entrances, measured sides and custom elevations. Include
the complete roof plan in the signature. Each edge assignment,
return, height, joint, slope and grade must still agree. The mesh test
also checks that an unregistered copy of the ring, or a 1 cm change to
an origin, plate, joint or plane constant invalidates the clearance.

Of 346 stepped projections, 315 pass the floor and height checks and
268 have the required inner roof. The same ground test retains 12
additional exclusions in 12 sheets with 49 inner cells. Two have
cached first echoes. The 35–135 cm outer band at those two walls has
65 and 172 returns below the landing and none in the rail or deck band.

The 148 laser files cover 41 qualifying projections across 17 tiles.
19 fail the dense roof check, 16 have returns near the slab or railing,
and three have too few low points. The remaining three pass the dense
test with 146 low and 367 high samples. On the Hikuawa return, keep
the adjoining projection because a return 54 cm beyond its wall falls
54 cm below the planned landing.

The point tests together yield 274 exclusions on 238 houses across
61 laser tiles and 68 viewer sheets. They include 7,687 low and 22,959
high echoes. Of 45 proposals on the latest detached rows in Flat Bush,
23 are excluded and 22 remain. Across the grid and both point tests,
654 excluded spans were checked at all three walking levels. The mesh
tests retain 375 unrelated projections.

### Repehina corner recheck

The [covered return](survey-additions.md#covered-return-at-the-repehina-bend)
moved one of those walls. Retire its old profile, which contributed 15
low and 47 high echoes. The revised span has no decisive ground test.
Two first echoes are 33 and 45 cm above the proposed floor at 2.13 m
outward, beyond the narrow slab test. Leave the unresolved projection
in place. The point records now cover 273 spans on 237 houses.
Across grid and point records the full mesh test checks 653 exclusions
on 607 houses and retains 375 unrelated spans.

### Tracing first echoes at the actual slab height

Laser pulses can cross a cantilever diagonally. An echo hitting the ground
beside an apparent slab may have passed through its centre. This check
revisits the unresolved outer strips after all prior roof and occupancy
tests. It uses the same LINZ Auckland 2024 tiles and signed landing planes.

* Pair first and last echoes of a split pulse by GPS time. Require the
  same flight, scanner channel, scan angle and return count, and more
  than 1.8 m of vertical separation. Keep pairs within 42 m of the site.
* For each class 2 ground first echo, recover the direction from up to
  12 nearby pairs on the same strip and scanner channel, within 40 ms
  and 130 scan units (0.78 degrees). Require at least five neighbours.
  Reject disagreement above 25 mm per vertical metre at the 82nd
  percentile. Test the prediction independently by hiding each of up to
  40 nearby split pulses in turn. At least 16 must be predictable and
  their 90th percentile direction error must be at most 25 mm/m.
* Project upward from the ground to the centre of the physical slab,
  84 mm below the landing. Count intersections 25–92.5 cm from the
  wall, keeping 20 cm end margins. The low echo itself can lie outside
  this band, including under an eave. Its height must be within 1.05 m
  of the building base and at least 1.5 m below the landing.
* Require ten rays, 2.1 per metre of frontage, and at least three beyond
  65 cm. Require 68% coverage across the width, gaps at most 92.5 cm
  including each end, and no more than 65 cm between ground heights.
  Discard the two extreme outward slopes. The remaining slopes must
  differ by at least 90 mm/m. Two scan directions can share a flight.
* Preserve a possible deck, rail or canopy wherever **any** echo,
  including a later return, lies between 1.17 m below and 1.68 m above
  the landing at 35–137 cm outward. Exclude noise classes 7 and 18 and
  keep 11 cm clear at each end.

Across ten sheets, 391 rays and 932 backing roof echoes rule out 18
more projections on 11 buildings. The 719 held-out direction checks
have a 90th percentile error at most 15 mm/m on each span. These checks
share some neighbours. They test local direction interpolation.
They cannot independently verify the openings.

The point records now cover 291 spans on 244 buildings. Replaying all
671 grid and point exclusions over 614 buildings at three levels of
detail keeps 367 unrelated projections. Walking solids and labels stay
unchanged. As with the vertical tests, this rejects only the generated
solid projection at the recorded plane. A shifted wall or a smaller
platform can still be present.

An approach registered to a shared lane takes priority. The loader
already guards such an approach against an earlier balcony record. The
packing step also reserves those entrances in the opposite order. On
sheet −6_2, 35 low and 201 high returns at 3704802 would otherwise
qualify its projection, move the inferred door to the wrong wall and
remove the signed approach. Keep the unresolved projection here until
the opening and approach can be tested together.

### Ground rays through upper projections

The high and low strips are not two independent surveys. A single scan
line can still disprove a continuous solid slab. This additional test
requires both low first impacts directly under the plan and directions
that put first terrain rays through its interior at the proposed
landing level. A line with inadequate angular diversity alone remains
insufficient.

The existing roof check, stepped plan signatures and occupancy veto
remain active. Reject even a later echo between −1.20 and +1.74 m
relative to the landing, at 0.34–1.38 m from the wall and over 11 cm
from each end. First terrain returns must lie 1.90–5.10 m below the
landing and within 75 cm of the local base.

* In plan, check the area 44–112 cm from the wall, excluding 18 cm at
  the ends. Require at least nine ground hits and 1.8 per metre, 72% of
  first returns, spanning 70% of the width with no gap above 96 cm.
* At the slab, use the same direction estimator from neighbouring
  split returns. Intersect the plane 84 mm below the nominal floor.
  Require 13 rays and 2.65 per metre at 21–102 cm from the wall and
  at least 20 cm inside both ends. They must span 73% of the width
  with a maximum 1.10 m gap. Require five farther than 65 cm and four
  within 55 cm. Bound the transverse drift to 24 cm per metre.
* Height range in either strip cannot exceed 51 cm. Check up to 60
  adjacent pulse pairs in leave-one-out order. Require at least 28
  successful predictions with the 95th percentile direction error
  at most 16 mm per metre.

At 49 and 59 Waka Moana Drive the initial two-angle test was
inconclusive. The complementary checks found 15 and 11 low first
strikes in plan, 17 ground rays intersecting each proposed slab and no
strike at railing, slab or landing height. The 95th percentile errors
on 60 other pulse pairs were bounded by 7 and 10 mm/m. These signed
observations reject a projected landing with those extents. They do
not rule out a much smaller shelf, changed building or transparent
attachment. Use the existing shared-slope commands with
`--ground-rays` alongside `--rays` to include this second check.

### Extending the survey to residential blocks

Repeat the same roof and occupancy checks across 214 unique tiles.
Use one current raw file per tile, skipping aliases and older repeat
surveys. This gives 4,299 proposed cantilevers on 189 occupied source
tiles. Of 397 provisional matches, 374 survive the live opening,
roof and entrance guards. These belong to 325 buildings across 97
viewer sheets.

After registering the seven Waka Moana spans, a further 76
clearances on 74 buildings across 35 sheets have
6,913 backing roof echoes. The counts below separate the four tests.

| Evidence | Spans | Low first echoes or slab intersections |
| --- | ---: | ---: |
| Dense apron | 65 | 2,065 |
| Narrow level apron | 6 | 200 |
| Multiple directions | 3 | 85 |
| Ground and through rays | 2 | 60 |

The last row includes 45 direct terrain strikes at the plan
and 120 held-out slope checks. Their neighbourhoods overlap. The ground
and slab counts may use the same pulses. The fitted window style and
opening dimensions remain estimates.

The replay compares the lowest actual pane on each wall at both
walking levels. Across the 76 new spans, 75 previously had glass
about 6 cm above deck height and one already had window sills.
After the change, all 76 have glass starting 0.592 to 1.003 m
above the former platform. A separate check at the
seven Hobsonville spans uses 84 vertical rays across opaque surfaces at
the original casting height. The walking obstacles and address labels
remain unchanged across all 753 grid and point exclusions on 694
buildings. All 379 unrelated decks on those buildings remain in place.

### Reproduce the point check

The list below identifies the original 1:1000 tiles. Store them in a
single folder as `BA31_1149.laz` and use one copy of each. Only compact
span and building signatures are shipped.

```text
AY30  4850
AZ31  0110 1736 4735 4836 4843 4936 4941 4942 5033
AZ32  4911
BA31  0438 0450 1149 1250 1741 1746 2122 2131 2142 2222 2312 2339
BA31  2446 2734 2735 2832 2839 3030 3049 3119 3232 3250 3350 3424
BA31  3432 3525 3531 3533 3548 3631 3632 3649 3650 3721 3722 3742
BA31  3746 3748 3749 3750 3845 3849 3921 3946 3949 4026 4032 4125
BA31  4128 4131 4141 4148 4237 4238 4247 4326 4343 4346 4347 4349
BA31  4428 4433 4436 4442 4533 4536 4629 4637 4641 4645 4646 4737
BA31  4750 4931
BA32  0303 0304 1401 2202 2302 2401 2705 2750 2802 2805 3007 3111
BA32  3504 3602 3604 3615 3703 3711 3716 3718 3805 3806 4015 4113
BA32  4201 4205 4208 4215 4218 4221 4245 4247 4248 4249 4301 4303
BA32  4308 4314 4315 4330 4331 4332 4333 4335 4336 4404 4406 4407
BA32  4435 4509 4510 4530 4532 4534 4610 4615 4627 4630 4706 4709
BA32  4727 4732 4837 4907 4918 4937 5036 5037
BA33  2905
BB31  0327 0704 3442 4840 4945 4946 4947
BB32  0108 0130 0218 0313 0331 0408 0415 0417 0432 0517 0531 0610
BB32  0615 0625 0627 0630 0631 0632 0633 0720 0721 0726 0729 0802
BB32  0829 1032 1127 1321 1322 1324 1327 1420 1421 1426 1520 1521
BB32  1527 1622 1731 1734 1843 1940 2036 2141 2231 2235 2446 2546
BB32  2637 2927 4024 4532
BB33  0903
```

```sh
work=$(mktemp -d)
python3 -B scripts/auckland/balcony-strips.py "$work/extent.json" "$CLOUDS"/*.laz
node scripts/auckland/balcony-sites.mjs 1 0 "$work/extent.json" > "$work/replay.jsonl"
python3 -B scripts/auckland/balcony-strips.py "$work/matches.json" "$CLOUDS"/*.laz --proposals "$work/replay.jsonl" --rays --ground-rays
node scripts/auckland/pack-balconies.mjs "$work/matches.json" --strips --check
python3 -B test/balcony-strips.py
python3 -B test/balcony-rays.py
node test/shared-slope-glazing.mjs
node test/balcony-ground.mjs --all
```
