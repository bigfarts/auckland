# Sports lighting

The 2024 [LINZ laser survey](field-frames.md#replay) resolves
39 additional shafts supporting 44 outward or inward banks. The
measurements cover the six hockey turfs at Rosedale and Lloyd Elsmore
and two grass fields at Madills Farm. All heights use NZVD2016. The
building atlas and the road and field outlines stay unchanged.

## Sources and registration

* [Harbour Hockey Charitable Trust](https://www.sporty.co.nz/harbourhockeycharitabletrust/National-Hockey-Centre/NewTab1)
  confirms lighting on four turfs and additional equipment on Turf 1.
  The [venue and architect views](hockey-centre.md) show the higher,
  grouped bars on Cello 1, the short triples on the other sidelines
  and the posts serving the two adjacent green fields. LINZ
  [2024–25 orthophotos](https://data.linz.govt.nz/layer/121752-auckland-0075m-urban-aerial-photos-2024-2025/)
  show the feet against the paving and the tops displaced by lean.
  Use the laser points to place the bars, including a lower opposing
  tier on each of the three shared posts.
* At Lloyd Elsmore the [club photos and supplier’s evening view](dugouts.md)
  confirm the paired high and low fittings around the blue turf.
  [Auckland Hockey](https://akhockey.org.nz/capital-projects-update/)
  records a Turf 2 LED upgrade in May 2025, after the scan. The
  registration follows the survey date. A particular later lamp type
  or a post-renewal light level cannot be established here.
* At Madills Farm the 23 December 2026 OpenStreetMap snapshot marks
  [328526669](https://www.openstreetmap.org/way/328526669) and
  [328526678](https://www.openstreetmap.org/way/328526678) as grass
  multi-sport pitches with `lit=yes`. The two fields immediately
  south, [328526670](https://www.openstreetmap.org/way/328526670) and
  [328526671](https://www.openstreetmap.org/way/328526671), carry
  `lit=no`. Four 2.6–2.9 m bars along the outer sides and two wider
  paired assemblies between the lit pitches stand 17 m over the
  fields. The 60 cm local image mosaic shows open grass and narrow
  shadows at the supports. Lamp count is inferred from the measured
  spans. Preserve the unlit field ends.

Keep the 2024 high returns regardless of vegetation classification.
Along each sideline, project the narrow upper groups onto their
principal axis and split tiers by elevation. Measure the centres
and tops of the bars. Use the midpoint for a double bank and the
lower crossarm under an offset upper tier. Small offsets, aim,
fastenings, dimensions and exact lens counts remain estimates.
This is a partial registration. Exclude junctions and locations
that would narrow the mapped walks. Skip the southwest Lloyd
Elsmore lamp embedded in a broad crown. Recheck the pitch outline
signatures, grade and road clearance before emitting the geometry.

Two 15.4 m tree peaks at (13333, 5838) and (13351, 5866) belong to
lamp heads. Within a 2.5 m radius around each cell there are zero
laser returns between elevations 18 and 25 m and a narrow strip
overhead. The retained southwest control has 275 returns at those
same elevations. The exclusions match the original metre cell
and height and the former packed coordinates separately. Trees
with independent tags, new heights or reference status stay.

### Access at Lloyd Elsmore Park

The inner paths originally crossed four measured masts. The 7.5 cm
BA32 1000 4528 survey shows a clear paved lane at the foot of the
stands immediately beside each row. The 2024 laser data resolves both
tiers along the east pitch and a separate lower attachment at the west
pitch beneath its top bar. There is insufficient evidence to light
that lower attachment separately.

The path centre is inferred from the visible pavement and obstructions.
In [pitch coordinates](field-turfs.md), the central stretches of
OSM 1182155694 and 1182155695 are respectively at V = −31.08 m and
+33.15 m. Both retain their 1.56 m widths and all four original
connections to loop 1182155692. Changing any of the three mapped
ways cancels both offsets. This only changes the 11_4 road surface
and route geometry. It does not move the building plans. The street
test checks the decoded main and worker paths and walks the centre
and two side lines every 25 cm, including the junctions. All 1,773
samples clear the current street obstacles.

### Access at TigerTurf 2

On 999818138 the laser resolves three-head crossbars at each corner
and along the side facing the road. Two more stand on the main
[clubhouse](hockey-centre.md). The club overview shows the placement
of the four road-side bars above the footpath. The 7.5 cm BA31 1000
2043 aerial shows shadows behind the bar centres. Check for dark
samples with a mean RGB value below 144 in a three-pixel strip along
the shadow, from 0.225 to 0.825 m outboard. The four median offsets
are about 0.49, 0.68, 0.53 and 0.56 m. This is a check on the scale
of the bracket. The precise bolts and shaft centres are unresolved.

Use a shared 0.53 m bracket here, moving two earlier inferred
shaft centres behind their registered lamps. On the opposite
sideline the visible shadow at the north end suggests a shorter
bracket of about 0.40 m. Apply that estimate to both end lamps.
One shadow merges with the building shade. Do not assume that
the two new brackets establish the exact base locations.

OSM 1228324236 retains its original 1.56 m width, both junctions and
all nodes except the intermediate bend at (21254, 18380) in sheet
units. The path goes around the bases and keeps the existing turns
at the stairs. At the north end the path already crossed the narrow
grass margin. Its centreline shifts outward up to half a metre on
that approach. The lane is inferred. The main and worker registrations
are signed together with the original stand. Walking checks cover
41,263 positions on the approaches and 3,744 around turns.

## Replay

Place `BA31_2043.laz`, `BA32_4528.laz` and `BA32_3718.laz` from
the [same public point cloud](field-frames.md#replay) in `$LAS`.
The checks read the local sources without downloading new material.

```sh
node test/turf-lights.mjs
node test/vegetation-lifts.mjs
node test/team-areas.mjs
node test/hockey-centre.mjs
python3 scripts/auckland/turf-lights.py "$LAS"
```

To replay the optional shadow measurements, add
`--native "$NATIVE"` with the [cached orthophoto blocks](open-pitches.md).

The Python check collects returns over 11 m above local grade
within 3.55 m of each registered shaft, without filtering by
lamp height or class. Distance is to each bar’s rectangular outer
envelope including the lamp housings. Each tier has at least
12 supporting returns. These are same-survey residuals. They test
registration and cannot independently establish centimetre accuracy.

| Survey | Shafts | High returns | Within 41 cm |
|---|---:|---:|---:|
| BA31_2043 | 19 | 877 | 870 |
| BA32_4528 | 14 | 407 | 403 |
| BA32_3718 | 6 | 296 | 296 |

The street test checks one owner and one obstacle per shaft,
three levels of detail, obsolete pitch signatures and all 312
nearby walking samples. The minimum support centre to path edge
clearance is 34.4 cm. Each 36.8 cm square base fits within a
26.1 cm radius. The 39 new supports add 5,562 triangles at the
highest detail, with at most 724 in a 60 m block.

## Evening use

The viewer simulates an evening session. It follows local dusk,
fades between 21:30 and 22:00 and stays off overnight. That timing,
the estimated white spectrum, the beam pattern and the radiance are
illustrative. No attendance, booking information or measured lux
readings are available. Areas without verified supports may remain
dark. No lamps are added to fill those gaps.

```sh
node test/sport-evening.mjs
node test/night-lamps.mjs
```

The worker attaches the light to the same guarded geometry that
produces its support. The 39 shafts here, five [club and service
masts](hockey-centre.md), 29 [field masts](field-banks.md),
[Ostend clubhouse mast](ostend-club.md) and four
[tennis masts](tennis-wire.md) share the existing instanced light
passes. Each direction gets one projected footprint, including on
the broadcast towers with several lamp tiers. The individually
resolved optical faces join the existing lens buffer after the
road lights and before the moving boats. This keeps all 78 shafts
to 83 pools and 344 lens entries citywide, with at most 40 entries
in one 60 m block. Both passes fade out before the worker block
can leave the normal walking range.


The two Madills banks on each sideline are 81–84 m apart. Aim the
pool across the grass towards the opposite sideline midpoint to
overlap at midfield. Shorter poles on the 55 m hockey pitches use a
wider beam. The profile caps the correction for shallow angles,
includes inverse-square falloff and cuts out by 4.1 mounting heights.
A planar check of this approximate model samples every metre across
the six synthetic fields, two lighted grass pitches and a neighbouring
unlit pitch. At the blue Lloyd Elsmore pitch, the minimum relative
response before albedo and obstructions increases from zero to 0.56
after restoring the two missing surveyed towers. The minimum
at TigerTurf 2 likewise rises from zero to 0.66. The unlit grass
control has zero response at the centre and under 0.06 at the edge.

The terrain pass preserves the moon shadow in the ordinary image.
When the moon supplies the directional light, surveyed synthetic
turf can carry its lost fraction in the spare range of the existing
slab tag. Only a sports beam over that pixel uses this value to
estimate reflectance. Otherwise the night shadow stays visible.
