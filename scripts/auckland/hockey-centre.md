# National Hockey Centre

The Cello 1 and TigerTurf 2 pitches share one clubhouse. Its upper
floor looks out at two different field levels. The 2024 LINZ laser
survey shows a continuous canopy over OpenStreetMap way 999818140
and the site of the older dwelling 3788158. The latter lies under
the east bank of seats. Preserve both source records in the archive.
Replace the pair only after their exact rows, neighbours and approaches
match. Keep both original skyline spans if either span changes.

[Pacific Environments](https://www.pacificenvironments.co.nz/portfolio/national-hockey-stadium)
describes the concrete and block lower storey, steel frame, roof
lights and grey glazing. Its project photographs and the
[venue overview](https://www.harbourhockey.co.nz/our-facilities)
show the red end returns, inclined supports, glass balustrades,
fixed seating and stair positions. The [view of Cello 1](https://www.sporty.co.nz/harbourhockey/newsarticle/102730?newsfeedId=1235627)
helps distinguish the main stand from temporary event seating. No
photography is included. Window divisions, rail spacing, seat counts
and the individual opaque doors are approximations.

## Replay

Use [BA31_2043.laz](field-frames.md#replay) and the
[2024–25 urban orthophoto cache](open-pitches.md). The Python
check reads cached inputs only.

```sh
node test/hockey-centre.mjs
node test/architecture-returns.mjs
python3 scripts/auckland/hockey-centre.py "$LAS" "$NATIVE"
```

Use the TigerTurf 2 axes with positive U towards the south and
positive V towards the west. Remove class 18 and use a 94 × 32 m
window. A robust linear fit of elevation against U and V finds
gradients of −0.07863 on the low ends, −0.17344 over the central
stand and +0.10384 on the short western return. The along-field
gradients are below 0.0003. The triangular lights emerge from
positive residuals on these surfaces. Two short rising hips meet
the high break near U 6.26 and 32.97 m. The membrane is bright
and partly clipped in the aerial. Three separated native windows
have median RGB values of 254/254/254, 247/250/252 and 245/247/250.
Use a pale material with room for the sun highlight.

For each plane, exclude every fifth return in source order from
the numerical fit. The following check casts vertical rays against
the actual walking faces and the quantised skyline. It uses returns
at 39.6–44.7 m elevation at least 14 cm inside the 1,823 m² ring.
Report median absolute error where the mesh exists and keep missing
hits in the denominator for the 15 cm threshold. The older skyline
includes the earlier recovery of the dwelling. Structural choices
used the whole survey, so these figures test fit within one acquisition
and cannot establish independent geodetic accuracy.

| Mesh | Covered of 3,172 | Within 15 cm | Median error |
| --- | ---: | ---: | ---: |
| Former walk | 3,089 | 112 | 1.308 m |
| Current walk | 3,172 | 3,118 | 0.015 m |
| Former skyline | 3,029 | 120 | 1.265 m |
| Current skyline | 3,172 | 3,116 | 0.016 m |

The east terrace has 822 returns around the 34.45 m level. Compare
the nearest face there because the roof partly covers this deck.
Both meshes include all 822 within 15 cm. Below it, 294 low returns
place the apron near 31.83 m. The two short end landings have
13 and 15 returns near 33.15 m. The other side has a higher pitch
and only two permanent rows. The measured stair at the village
green has an indexed walk from grade to the entrance. The upper
lounge and spectator seating are exterior models without an interior
route.

## Approaches

The end stairs intrude into the two straight paths as originally
mapped. Infer short bends on ways 1228324234 and 1228324236 from
the paved margins, measured stair extents and adjoining fences.
The native pixels confirm paving. They provide no marked centreline.
Retain every original node including both junctions, the adjoining
1228324235 and all three 1.56 m widths. The walking test probes the
nine lateral offsets out to both edges, radial samples around bends
and junctions, and three traversals up the public stair. It also
checks the piers, walls and stairs that should remain solid. The
inferred offsets belong to this signed reconstruction only.

## Fascia and stadium lights

The architect's entrance photo records the greeting at the north
end. Its inset and width follow the proportions in that view. Set
the text on the actual vertical rim, using its 3.35 m offset over
19.05 m across the stand and its 0.0785 fall per metre. The small
lettering test checks the four resulting corners and a level control.

The west elevation photograph resolves a triple lamp bank on each
of the two inner green-side shafts and both upper and lower groups
on the two inner blue-side shafts. The oblique venue overview puts
one pair in recesses in the eave and the other pair through the
white roof. BA31_2043 supplies the shaft estimates and brackets.
The four groups of high returns have 101, 98, 30 and 33 samples
respectively at U −1.07, 37.65, −17.22 and 17.34 m. Their top
elevations are 57.881, 57.761, 52.028 and 51.761 m. Heights on the
larger masts split into two banks, each with three rows in the photo.
The housing dimensions, pitch, lower anchors and individual head
counts are visual estimates. No illumination state is inferred.
The lamps are exterior fixtures in the normal street-detail tiers.
The skyline and atlas use the structural roof height. Outer pitch
lights near the junctions are excluded from this check.
