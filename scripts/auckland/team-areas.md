# Lloyd Elsmore hockey sidelines

The [team shelter photographs and surveys](dugouts.md) also show a
wall and two short flights behind the east covers. A separate small
practice turf sits behind the west covers. These are street details
on sheet `11_4`. They leave the building atlas, field lines, address
list and pedestrian route unchanged.

## Evidence

Use [BA32_4528.laz](field-frames.md#replay) and [the native 7.5 cm
ortho cache](open-pitches.md). An optional `--download` byte allowance
permits retrieval of missing public aerial blocks. No photographs or
lettering ship with the viewer.

```sh
node test/team-areas.mjs
python3 scripts/auckland/team-areas.py "$LAS" "$NATIVE"
```

The plan coordinates are in the [measured pitch frames](field-turfs.md),
with negative transverse coordinates behind the blue pitch and
positive coordinates behind the western pitch. Neighbourhood signatures
include the original walking route, nearby plans and addresses.
Require the registered six team covers and the mapped practice area.

* **Bank.** At 38.06 m from the pitch centre, 77 high returns follow
  the coping, with median elevation 13.441 m NZVD2016. The mesh is
  at 13.45 m in the same datum. Median transverse offset is 8 cm and
  the 90th percentile is 19 cm. Ground medians on the two sides are
  10.52 and 12.05 m. Follow the splayed ends in the ortho and use the
  [club photograph](https://www.hphockey.org.nz/news) to divide the
  light face from the dark upper band. Thickness, exact colour and
  dimensions of the bands are estimates. Omit text and advertising.
* **Steps.** The overhead image shows seven alternating dark edges
  on the clearer flight, with the other partly in shadow. The strongest
  intervals in the two traces are 55 and 62 cm. Use seven treads on
  each, shortening the low tread where the smoothed bank rises early.
  The walking support and visible treads share a common profile.
  The terrain interpolates across a sharp change of grade, so the
  steps sit high towards the approach. Median surface discrepancies
  for 37 and 44 laser samples are 17 and 16 cm, with 90th percentiles
  of 29 and 34 cm. Mesh comparisons remove the worker’s common 13.2 cm
  pavement offset before comparing with survey elevations.
* **Aprons.** In the east the broad area reads RGB 154/150/154 and
  the lighter strip behind the seats reads 199/195/196. West of the
  shelters the paving reads 173/170/171. Use the existing worn and
  lighter concrete finishes. Keep the original walkway on top of the
  apron and the observed hard edge adjoining the pitch. Do not bake
  shadows into these surfaces.
* **Practice area.** Trace the unmarked quadrilateral inside the
  existing mapped pitch. Its median colour across 30,109 interior
  samples is RGB 150/166/129. The synthetic mask decodes to within
  six levels per channel. The overview retains the aerial. Reuse the
  [goal frame](hockey-goals.md) where both surveys agree. Fifteen
  and 22 laser returns run across the two crossbars. Median heights
  are 12.942 and 12.851 m, within 2 cm of the model. Both paired
  edges are visible in the independently dated ortho, with minimum
  contrast of 44 and 27 grey levels against 1–7 one metre either side.
  The back depths are estimates. No evidence of permanent markings
  or a high fence is assumed.

Laser residuals measure agreement with the fitting survey. The tests
also check the actual raster paths, the two overview variants, stale
registrations, signed obstacles, terrain contact across each tread,
and 1,518 unobstructed probes on the route and both flights. The
largest step in the bidirectional traversal is 19.1 cm. There are 574
triangles across both sidelines on the walking tiers and 214 on the
outer tier.
