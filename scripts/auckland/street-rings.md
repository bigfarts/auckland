# Registered walls beneath a continuous roof

At [Toru Street](https://bigfarts.github.io/auckland/?here=-8983,-548,.82,.11),
the original footprint of building 3704262 extends 1.3 m beyond each of
the two walls nearest the bend. Camera positions along the road constrain
both walls. The new outline covers the enclosed ground floor. The roof
projects another 66 cm, including over the now walkable outside corner.
All photographed jambs, the garage and the paired lamps retain their
positions along the original survey axes to within the precision of
the 10 cm plan grid. The original street alignment of the gate stays fixed.

## Sources

* [Auckland 2024 Part 1 LiDAR](https://doi.org/10.5069/G9HH6H8T), Regional Software
  Holdings Limited, BA31_3632, NZTM2000 and NZVD2016,
  [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
* [Auckland Council urban aerial photography](https://data.linz.govt.nz/layer/121752-auckland-0075m-urban-aerial-photos-2024-2025/)
  from 2024–25 and [NZ Building Outlines](https://data.linz.govt.nz/layer/101290-nz-building-outlines/).
* [Side view](https://kartaview.org/details/3592545/114) and
  [front view](https://kartaview.org/details/3592545/119) from KartaView
  contributor 40982 and Grab on 17 November 2019. The adapted measurements
  are [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
  The [photographic controls](street-cladding.md) use frames 113–120.
  No photographs are included.

## Interpretation and checks

The local axes are those of the original street wall, U to the right and
W inward. In this frame the street wall passes through approximately
(U 1.31, W 1.27) and (U 9.80, W 1.48) in metres. The return runs from
that first corner towards (U 1.00, W 14.03). Both the rotation and the
projection follow the high roof returns. The outer limits of the single
pitch were taken from a rectangle aligned to its broad eaves, omitting
isolated returns. The side opposite the street and the back wall have
an assumed equal overhang. Low flat returns there may include an open
deck, whose full extent and enclosure remain uncertain. The archived
stack stays in its prior sheet position because of an isolated high hit.
The laser scan alone cannot resolve that fitting. Allow 15–25 cm of
horizontal uncertainty at the observed corner and more at the back.

The check uses first returns classified as buildings. Every fifth group
of 70 cm squares is reserved before fitting or checking the eaves. In
42 successive 95 cm strips the outer roof return lies within 18 cm of
the proposed overhang. Four returns in the vertical checking strip by
the entrance and seven on the side have median distances of 3.6 and
4.1 cm from their respective planes. Coverage below the eave is sparse.
The `vertical` rows specify edge, start and end distances and low and
high elevations for those checks.

On 744 reserved points at least 15 cm inside the new walls, median
absolute height error fell from 7.0 to 1.8 cm in the walking mesh.
The 90th percentile fell from 11.5 to 4.4 cm. The packed skyline
measures 1.9 and 4.5 cm. These figures check one roof against the same
flight used to interpret it. They say little about the position of
unseen walls.

An exact footprint and source record guard each correction. The
registration writes the single pitch as a ridge outside the high edge.
The walking mesh and both skylines use that same slope. The ordinary
house renderer keeps the measured cladding, entrances, windows and
garage. A synthetic garage without a mapped drive yields to the measured
shutter. If the new survey no longer matches, the correction is skipped.

## Replay

Use a clean prior checkout at `46c9f70a` as `$PRIOR` with the shared
Auckland-data and vendor assets. Set `$LAS` to the local tile directory.
The Python environment is the one described in [house-frontages.md](house-frontages.md).
Run from the project root.

```sh
WORK=screens/ring-replay
python3 scripts/auckland/house-frontages.py --wings scripts/auckland/street-rings.json "$WORK" "$LAS/BA31_3632.laz"
node scripts/auckland/register-frontages.mjs "$PRIOR" "$WORK" "$WORK/architecture-ring-data.js"
cmp "$WORK/architecture-ring-data.js" src/auckland/architecture-ring-data.js
node test/street-rings.mjs "$WORK/frontage-checks.json" "$PRIOR"
node test/street-cladding.mjs
node test/street-entries.mjs
node test/yard-survey.mjs
node scripts/auckland/survey-photos.mjs --check
```

The geometric checks compare 1,152 roof samples across all three
district levels, including points outside the walls under the projecting
eaves. The yard test walks from the gate to the garage and around the
newly open corner in both directions.
