# Sports floodlight checks

The supplementary [field survey](field-frames.md) registers 27 masts
on nine laser tiles, including lights at Ashley Park Reserve, Seddon
Fields, Gribblehirst, Parrs Park and Tao-waka / Williams Park. The
sources are the same Auckland 2024 classified point cloud and
[7.5 cm 2024–25 Auckland orthophotos](https://data.linz.govt.nz/layer/121752-auckland-0075m-urban-aerial-photos-2024-2025/).
No source images are published. See the [evening model](turf-lights.md#evening-use).

## Estimation

Search sparse high clusters in the field extracts. Inspect elevated
objects with at least nine returns near a mapped sports pitch, level
heads at least 13 m above ground and long axes of roughly 1–5 m.
Review the orthophoto at each location. The projection of a 20 m
tower can displace the lamp images by several metres. Derive the
height and true orientation from the laser cluster. Locate the foot
where the projected shaft meets its shadow. Do not transfer the
image displacement to the 3D head position.

The replay recovers 733 high returns within 3 m horizontally and
0.48 m vertically of the sample level. Estimate the tops from the
92nd percentile of the cluster plus 48 mm. Use the leading horizontal
principal component of these points for yaw. Approximate pitch,
support diameter, finish and spacing from the survey. There are 78
modelled housing positions. The count describes visible groupings
including several broad single housings at Williams Park. The number
of lamps inside each housing and their exact tilt remain unknown.

`field-banks.json` follows the equipment order and contains the laser
tile, nearby OSM way, approximate shadow direction clockwise from east
in degrees and apparent horizontal image displacement east and south
of the high-point centre in metres. Use 37 samples along the projected
shadow, starting at 0.525 m from the base. Compare the centre with
both sides 0.375 m away. Require a median drop of over 16 levels on
the 8-bit image and a visible dark trace on over 54% of the samples.
Also check local contrast near each observed position on the top bar.
These are consistency checks against hand-reviewed evidence. Contrast
alone could also indicate a fence or painted stripe.

Omit unclear or clipped equipment and projected poles that conflict
with active paths. The worker independently checks terrain and access
on each rebuild. The walk tests check all 57 field supports including
the prior goal and pole registrations.

## Two false tree crowns

At Ashley Park the two 19.8 m tree peaks coincide with the five-lamp
banks. Inside 4.5 m of the shafts and above 7 m, 33 and 41 returns
remain after excluding class 18 high noise. They are all class 1,
within 65 cm of the surveyed lamp height and within 50 cm of the
long axis of each bank. Neither site has vegetation returns in that
height band. In the same two orthophoto windows there are five
bright housings, the opposing mast shadows and open space below.
Keep the lower returns separate. Exclude just the original 19.8 m
trees in the walking data and the corresponding 19.75 m roots in
the older regional packet.

## Replay

Follow [the field input instructions](field-frames.md#replay) with
the nine tiles in `field-banks.json`. To populate missing image blocks,
supply an explicit byte limit via `--download`.

```sh
node test/field-frames.mjs
node test/vegetation-lifts.mjs
python3 scripts/auckland/field-banks.py "$LAS" "$NATIVE"
```

See [field survey attribution](field-frames.md#replay) for Auckland
Council, LINZ, Regional Software Holdings Ltd, Ministry for the
Environment, Woolpert, OpenTopography and OpenStreetMap contributors.
