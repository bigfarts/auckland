# Open garden shelters

The Te Atatū Peninsula example sits between Tuscany Way and Rhone
Avenue on sheet `-8_-2`. Its NZ Building Outline 3744717 previously
generated a closed house with a high roof. The source ring still
identifies the site and supplies the independent outline comparison.
The walking and skyline meshes use a square hip and an optional row
of open shade bays, oriented down the line of supporting posts.
A mismatched building, path or packed skyline keeps its own geometry.

## Source history and licence

* NZ Building Outlines © LINZ, CC BY 4.0. Auckland 2024 classified
  LiDAR [BA31_3533](https://doi.org/10.5069/G9HH6H8T) from Regional
  Software Holdings Limited and LINZ, CC BY 4.0. Coordinates are
  metres east and south from NZTM 1756000 E, 5919600 N. Vertical
  coordinates are NZVD2016 metres.
* The public walk alignment is © OpenStreetMap contributors under
  ODbL 1.0. Footway 1221420182 sets the start of the new branch.
* KartaView contributor 40982 and Grab, sequence 3590517, frames
  118, 119 and 120, 22 August 2020. These consecutive views share
  one pass. Their adapted observations in
  `src/auckland/architecture-park-shelter-plan.js`,
  `src/auckland/architecture-park-shelter.js`, the survey references
  and these notes are available under
  [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
  No photographs are included.

## Measurements and limits

The initial axis follows the first edge from (−8590.7, −1581.9)
toward (−8577.6, −1571.4). Let A be distance along that edge and B
distance inward. The hip sample uses class 6 returns in
−0.7 < A < 7, −1.2 < B < 7.3 and 24.8 < Y < 26.5. Robust regression
fits a square pyramid to 768 of 963 returns, with a 0.035 m Cauchy
scale. The 195 withheld observations have
`(floor(1.4*A) + 2*floor(1.4*B)) % 5 == 2`. Median absolute height
error is 0.026 m, with 0.080 m at the 95th percentile.
These errors describe the sloping sheet only.

* The new origin (−8586.322, −1582.144) lies below the fitted apex.
  U runs along the shade bays at 0.71923145 radians from east toward
  south. V is perpendicular, positive to the right of U on a map
  with north up. Sheet height is approximately
  `26.420 - 0.35794 * max(abs(U),abs(V))`. Outer eaves are at
  ±3.65 m and height 25.113 m. The decorative finial extends to an
  estimated 27.83 m and is excluded from the inspector roof height.
* The continuation beyond the hip is open. Across a 20.8 m² patch of
  the upper flat returns, 159 of 186 paired pulses from two swaths
  have lower returns within 0.09 m of 22.082. Median upper height is
  24.665 m. The transverse spacing signal peaks near 0.588 m. Model
  ten separated joists at this pitch, with supporting pairs at 7.52
  and 12.49 m beyond the hip axis. The open sky between joists,
  post centres and both exposed arch profiles are visible in the
  photographs. The backs of the posts, rear beam and unseen trim are
  estimates. A high-return pair alone can come from glazing or foliage
  and is insufficient to remove a wall.
* Two adjacent sides of the hip show pale grouped standards on
  banded piers, dark green framing, lattice and a pale rainwater
  pipe. The upper grid, muted green roof and small plaque are visual
  estimates. The plaque has no legible inscription. The atlas marks
  only the two visible post lines. It counts no walls or windows.
* Ground intensity separates a roughly 1.5 m walking spur from lawn
  for about 8.7 m from the existing path. Both sides meet the original
  walkway within 0.075 m of its centreline. The model deck at
  22.274 m clears the existing terrain surface, which itself stands
  0.132 m above the grid. This clearance is a rendering allowance.
* The low clustered returns under the two open bays have median
  heights 22.62 and 22.54 m. The adjacent planting to the left of
  the approach includes woody ground cover and a flax-like tuft.
  Heights use the 2024 evidence. The tuft was taller in the 2020
  photos. Exact plant identities and individual roots are inferred.

## Check other roofs for repeating gaps

Use local Auckland 2024 classified point clouds with NumPy, SciPy and
laspy with lazrs. The audit accepts one or more original LAZ files,
retains GPS times only in memory, and prints one JSON line per tile.
It does not edit the viewer or fetch data.

```sh
python3 scripts/auckland/shelter-pulses.py --self-test
python3 scripts/auckland/shelter-pulses.py /path/to/BA31_3533.laz
```

1. Match consecutive echoes of one beam by exact GPS time, channel
   and source. Require a building return and another 1.7 to 4.7 m
   beneath. Group nearby level areas on a 0.4 m grid. Discard sparse,
   narrow and inconsistent lower planes.
2. A ground-only return can pass between two members. Project its
   position upward, using the gradient of a nearby split beam from
   the same source and channel at a similar time. Restrict this
   comparison to the neighbourhood of the paired hits.
3. On the source with the most balanced samples, find the transverse
   spatial frequency where the difference between upper and ground
   patterns is strongest. Test exactly that pitch, normal and phase on
   every other usable source. Each must show opposite patterns and a
   consistent contrast. The cells and height selection use all the
   scans. Only the repeat is checked on separate sources.
4. Each `swaths` row gives split and clear counts, each pattern's
   amplitude, phase difference in degrees, projected contrast and
   contrast divided by the estimated spread of the mean difference.
   Neighbouring returns are correlated. The last quantity ranks
   candidates and does not assign a probability to any observation.

An eight-tile check used BA31_2735, BA31_2832, BA31_3533, BA31_3631,
BA31_3632, BA32_3007, BB32_0630 and BB32_0632. It yielded 230 level
patches, 104 with enough returns on separate sources, and five with
a repeat. The first return at the Te Atatū shelter had a fitted pitch
of 0.584 m, against the earlier 0.588 m measurement on the registered
axes. The projected gaps differ in phase from the upper pattern by
174° and 177°. The full-tile replay uses consecutive returns and a
padded cell grid. Its selected neighbourhood around this structure
is 21.6 m² with 168 of 196 lower echoes aligned near 22.081 m.
This is a second extraction of the same laser survey.

A repeated pattern can also occur beneath glazing. Independently
check an aerial or street view, side returns and the ground before
suggesting a profile change. The audit makes no inference about
whether a person can pass underneath.

## Checks

Run `node test/park-shelters.mjs` for the ring and public path guards,
walking mesh levels, post positions, floor contact, route clearance,
planting, light volumes and independently registered skyline. Run
`node scripts/auckland/survey-photos.mjs --check` and
`node test/survey-evidence.mjs` for inspector coverage.

Use `?here=-8599.86,-1605.93,-2.3087,.1423` for the street alignment
or `?here=-8593.099,-1588.08,-2.290,.055` to approach the open arch.
The inspector point is `-8586.322,-1582.144`.
