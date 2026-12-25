# Ground contact along mapped walls

The near and rolling ground masks previously integrated generated
boundary runs and domestic foundations. They missed the opaque mapped
fence, brick and wall geometry rendered by the same worker.

Run the existing mapped segment planner with a second output for the
ground masks. It retains the road, rail, path and gate cuts and uses
the walking fence height and grade checks. Include the shaded length
beyond the tile and the half-length of a panel so both neighbours find
a crossing panel. Skip parapets on raised routes, banks, wire and sports
mesh, rails, glass, palisades, pickets and returns lower than 55 cm.
The small contact mask and the wider cosine-weighted sky estimate use
their existing alpha channels. No new shadow map, per-frame shading
branch, contact geometry or change to pedestrian obstacles is needed.

An unqualified surveyed line can have a guessed timber finish. Shelter
matches the solid boards already rendered there. It does not establish
the real fence construction. A gate can still receive ambient shade
from adjacent walls. Small fixtures and relocated road signs use a
separate placement pass and can have different local gaps.

At signed closed storage tanks, use the actual walking cylinder for the
contact line. An older outline can be a rough polygon and neighbouring
sheds can have pitched roofs. Neither is evidence of a tank. Keep
arcades, other commercial buildings and elevated crossing plans out of
the foundation pass.

## Replay

```sh
node test/mapped-shade.mjs
node test/boundary-light.mjs
node test/fence-records.mjs
node test/frontage-gates.mjs
node test/tennis-wire.mjs
```

The first test uses 15 selected walking positions from the isthmus and
the west, north, east and south. In these 48 m squares with a 6 m margin
there are 281 runs covering 2,152 m. The full street mesh supplies the
collision intervals. All 9,032 checks at 25 cm spacing or less match a
parallel obstacle. The test also checks a synthetic opening, an overhead
walk, short returns, transparent materials and one closed tank.

These sites deliberately include long runs. They do not estimate the
fraction of Auckland shaded or the accuracy of the source materials.
At 512² with an all-grass control, the total changed alpha counts were
140,416 and 590,122 across the close and wide tests respectively. The
actual clipped and paved areas vary by location. Scanline traversal
keeps the geometry of the previous distance kernel with a single
callback per row instead of one per texel. The boundary-light tests
exercise orientation, joins, masks, collision-free openings, and cuts.
