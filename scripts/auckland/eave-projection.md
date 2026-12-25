# Projecting a roof past the wall

The wall and fascia meet at different horizontal positions. At a mitre
the offset can run across a crest even if the wall station sits exactly
under it. Extrapolating the lower sample from one pitch gave the outer
lip as much as 80 mm of fictitious height in the citywide eave check.

For hips and gables, limit a rising return to the remaining distance up
to the roof peak. Keep the sampled wall height and all falling edges.
A mono-pitch can rise beyond its upper wall.

On a simple gable, intersect the direction of a drawn ridge with the
outer fascia. Share that stop between the two sides of the apron, the
rake board and the existing folded or tiled closure. Leave a narrow or
reversed interval alone. The projection needs 122 mm of clear width on
both sides, a level ridge, a forward-facing cut and room for a full
profile. Do not reroute a cut over a door return or reinterpret measured
changes in pitch as a simple gable.

Run the checks from the repository root.

```sh
node test/eave-projection.mjs
node test/architecture-ridge-stops.mjs --all
node test/architecture-eaves.mjs --all --mesh
```

The first test includes asymmetric ends, both close detail levels,
flat and sloping controls and the 26 actual buildings that originally
exceeded their registered peaks. Compare the unrounded roof skin to
the registered height. Raised cap profiles, flues and aerials are
separate hardware. The last check compares the packed roofs and
walking geometry, allowing for mesh quantisation.

These are geometric checks. A clean junction does not establish the
material, exact overhang or window layout at a particular address.
