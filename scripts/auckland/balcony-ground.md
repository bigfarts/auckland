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

These rules retained 369 candidate spans. Replaying the complete building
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
