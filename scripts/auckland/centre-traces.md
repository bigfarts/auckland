# Urban collector and arterial paint

This pass covers ordinary named urban collectors and longer arterials with two lanes, two directions and a speed tag up to 60 km/h. The arterial pass requires 400 m of unambiguous way and a nominal width of at least 7.38 m. It excludes bridges, tunnels, roundabouts, one-way branches, and ways with conflicting clips. Eligibility and directed paths come from the packed OpenStreetMap streets. Measurements use the [Auckland Council 2024–25 survey via LINZ](https://data.linz.govt.nz/layer/121752-auckland-0075m-urban-aerial-photos-2024-2025/) under CC BY 4.0. Public credits list the source and the aerial survey provider.

The generator follows each unambiguous way through all of its overlapping sheet clips. It samples a strip 6.6 m across from the 15 cm overview of the public aerial TIFFs. Lines require narrow highlights above both adjoining asphalt samples and support along the road. Broken strokes need a second hit with similar spacing and lateral position. Two coherent rails define the edge of a painted median. Measurements within 19 cm of an independently traced white shoulder stay in the [shoulder layer](shoulder-lines.md). Otherwise the shoulder could pair with two centre dashes, creating a false solid line across their gap. Diagonal bars need their own evidence between those rails. The clear-asphalt detector independently protects visible unmarked intervals. A few metres of a missing or worn rail may be interpolated. The survey cannot always distinguish paint, seams, reflections, parked vehicles and concrete islands.

The collector file contains coordinates for 1,708 ways across 737 distinct street names. The survey found 9,224 solid sections and 13,374 dashes, covering 276.05 km of strokes. This includes both sides of 30.14 km of paired lines. It also found 1,774 diagonal bars and 553 open intervals totalling 31.51 km. These counts describe evidence in the images, not a road asset inventory. On streets developed or resurfaced after the flights, bare ground may predate today's carriageway. Neither construction dates nor missing paint are inferred from the age of an OpenStreetMap ID.

The arterial file adds 326 ways on 229 street names. It contains 4,498 solid sections, 5,409 dashes and 1,989 diagonal bars. Strokes total 150.19 km including the edges of 30.86 km of paired lines. The survey protects 42 observed bare intervals totalling 2.91 km. A native 7.5 cm review found support at 40 of 40 sampled dash midpoints, 57 of 59 solid midpoints and 29 of 30 bars. One further original control was discarded with its duplicated shoulder. The checks compare resolutions within the same survey and cannot establish present-day restrictions.

Each module contains a compact record per way. It checks the sheet origin and exact clipped polyline, including the road class, width and low flag byte, before using measured coordinates. Both views draw the same 5 cm points, once per way per paint clip. An existing centre gap stays in force. Measured spans suppress automatic dashes and the old inferred studs tied to them. Between consecutive measured dashes the viewer estimates a reflector in every other visible gap. The image resolution cannot establish individual stud positions. Outside these spans, prior markings can remain. The pass does not infer the height of a physical island from its painted borders, change the traffic graph or override traffic signal controls.

## Reproduction

Use the same Python packages as [the local line pass](centre-lines.md). Regenerate the [shoulders](shoulder-lines.md) before updating the centre traces after a network or survey change. The viewer’s existing shoulder modules suffice to replay the committed measurements. Share their persistent cache of public TIFF ranges. The collector pass alone needs about 760 MB with `--fetch` on a cold cache. Omit that flag for offline replay and omit `--check` to refresh the packed module.

```sh
python3 scripts/auckland/centre-traces.py screens/collector-review --fetch --check
python3 scripts/auckland/centre-traces.py screens/collector-review --arterial --fetch --check
python3 test/centre-traces.py
node test/centre-traces.mjs
node test/arterial-lines.mjs
node test/shoulder-lines.mjs
node test/centre-gaps.mjs
```

## Comparison poses

Coordinates are local NZTM offsets in metres followed by yaw and pitch in radians. The same rules apply to every way.

| Road | Pose |
|---|---|
| Selwyn Road, Cockle Bay | `[16493.6954,4571.8179,2.2089,0.0656]` |
| Marua Road | `[7837.8255,4384.3464,1.5634,-0.14]` |
| Golf Road | `[-5463.7498,7243.5912,1.1816,-0.14]` |
| Triton Drive | `[-2260.2418,-13014.1392,-2.659,-0.14]` |
| Glenvar Ridge Road | `[-1014.863,-18833.1282,1.7814,-0.14]` |
| Coates Avenue | `[5986.8354,267.9099,-2.5987,-0.14]` |

The Selwyn Road pose projects to station 290.05 m on way 28462659. The source supports a continuous stroke from 201.5 m to 335.7 m. The former template put 7 m gaps into that stroke. The fit still leaves about 6 m uncertain under a tree beyond it.

Flat Bush School Road at local x 14666.32, z 13322.09 has dashed centre paint about 0.7 m off the mapped chord. Two nearby dashes are separated by roughly 7 m of clear pavement. Both are now distinct from the four shoulder stripes.
