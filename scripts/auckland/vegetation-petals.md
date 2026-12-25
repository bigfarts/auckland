# Flowering garden meshes

The planted borders and pot templates are estimates. A measured position
or height does not establish the cultivar, exact colour or flowering date.

At walking distance, lobelia has a three-lobed fan below a pair of narrow
upper lobes. Alyssum has groups of four small flowers with a pair of buds.
The calyx, lip and tube of scarlet sage vary in inclination along the
spike. The bedding and shrub versions of the mophead share a single
geometry function for their overlapping pairs of cupped sepals.

These are shared meshes. No plant placement, new texture, material,
instance buffer or draw pass is required. The three near bedding meshes
use the following counts before instancing.

| Form | Vertices before | Vertices now | Triangles before | Triangles now |
| --- | ---: | ---: | ---: | ---: |
| Lobelia | 1,636 | 1,446 | 1,142 | 1,134 |
| Alyssum | 1,484 | 1,362 | 1,066 | 1,062 |
| Scarlet sage | 1,332 | 1,276 | 1,140 | 1,132 |

The existing garden calendar controls both visible petals and their
shadows. Each stem keeps its local growth anchor across detail levels.
The summer shoots shrink back to the attachment when their window
closes. Basal leaves or woody canes remain. The garden calendar also
allows some dried hydrangea bracts after summer. Other plants such as
winter-flowering camellias follow their own dates.

Run `node test/vegetation-petals.mjs` for face orientation, petal reach,
three detail budgets, shared anchors and the summer and winter windows
in both shaders. Run `node test/groundcover.mjs` for the packed seasonal
coordinates on each triangle and clearance around neighbouring plants.
