# Daylight under the shopfronts

The survey can include the overhead shop projection in the building outline.
At street height the wall sits further back. The pedestrian volume and shop
mesh already distinguish the two. The daylight worker now shares the
recessed polygon and the awning dimensions with them.

* For a measured canopy, the light grid follows the inner wall all the way up
  and fills the canopy between its lower and upper faces on the measured edges.
* For a projecting upper floor the setback ends at the arcade soffit, or at
  the first storey where the soffit is unknown. A steep site may have a taller
  entrance. The estimate may understate the clear height at the low end.
* A separate strip identified as cover only does not form another wall.
  Ground, interior walls and the underside of the projection still occlude
  the sky. The direct sun and cast shadows use the same meshes as before.

In the December survey, 2,208 buildings had a recessed walking polygon.
After 36 inner courts and five structures with separate handling, 368 were
canopy candidates and 1,799 had upper projections. These are counts of
candidate plans. Existing bridge, gallery, fitted roof and landmark volumes
take precedence where applicable. Individual cells still represent finite
volumes, so a narrow gap may disappear at the coarser settings.

Run `node test/shop-light.mjs` to check grade, free space at walking height,
the interior wall and overhead shade at 20 frontages across the three light
grid resolutions. The test samples the worker's actual opacity bytes.
