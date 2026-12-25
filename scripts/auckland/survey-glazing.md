# Interiors behind surveyed openings

The same four corners and physical joinery now frame a different part of the room atlas. A default display code could select convenience shelves on the side of a schoolroom. Form 24 still serves some display screens. Its returns use plain paint. Only independently assigned products in other inventories can request grocery fixtures.

The [survey wall builder](../../src/auckland/architecture-survey-wall.js) crops a single clear pane from form 2 or 3. The visible fraction depends on the width and height of the opening. The derivative of those coordinates over the actual wall metres sets the interior scale and depth parallax. Existing sash, reveal and sill geometry supplies the frame. The surrounding wall texture remains outside that crop.

For these two forms, seed tags from −1 to −512 select a teaching room. Tags from −513 to −1024 select a deeper hall. Other forms retain their own tag interpretation. Both [daylight variants](../../src/wgsl/surfaces/facades-frag.wgsl.js) recover the original light seed before computing blinds, reflections and occupancy. The classroom places the existing whiteboard on one wall and desks closer to the glass. The hall omits the office furniture, desk lamps and blinds. The surface still reflects its surroundings and responds to daylight and occupancy at night.

## Scope and limits

The approach uses the visualisation's existing building class, teaching and hall estimates. An upper window, an explicitly fitted portal and a named shop may share one building. Retail inventories on fitted panels retain priority. A mapped commercial entrance and its lettering remain on the same wall. Opening dimensions and room usage depend on the existing survey, exterior photographs or building-use estimates. The furnishing, occupancy, teaching layouts and finish are illustrative. They convey no measurements or images of occupied rooms.

The December 2026 replay inspected all 320 outlines with measured roof facets. It found 25,944 affected glazing quads across 309 buildings. This includes 20,822 teaching-room quads, 2,295 assembly or church quads and 2,827 neutral rooms. These are mesh counts at the highest street detail setting. A quad may cover several lights. Eight glazed institutional door inserts formerly shared the generic retail portal. None of the changes move a vertex, threshold or label. The check also counted 172 retained displays and 630 other display and entrance quads. The shared shader fix for generic campus wings applies beyond this sample.

## Campus wings

The [campus builder](../../src/auckland/architecture-campus.js) uses the same crop for entrance glass, transoms, and classroom and hall windows outside that survey. Wide bands of glass share the room across the mullions. All the windows of an open hall share one light seed. The hall, teaching and annex designations come from the existing building-use and campus models.

The separate campus replay covered the 4,223 archive pages. At walking distance 6,318 buildings changed, including 2,045 annexes with residential source classes. The run counted 108,700 former display quads and 22,513 former generic entrance quads. The same geometry now shows 129,993 classroom and 1,220 hall quads. A before-and-after comparison of the glazing change found no changes to mesh positions, colours, collisions or labels. These counts describe the models in the December 2026 archive and include inferred locations.

## Replay

`node test/survey-glazing.mjs` checks the cropped coordinates through Float32 storage, the signed tags, eight representative buildings and both shader sources. `node --single-threaded test/survey-glazing.mjs --all` visits the measured roof inventory. `node test/architecture-survey-openings.mjs` checks the source sightlines, registered openings and mapped shop identities. All tests use the shipped data.

`node test/campus-glazing.mjs` checks six generic controls. `node --single-threaded test/campus-glazing.mjs --all` scans the archive for additional campus wings, counts teaching and hall glazing, and checks consistency of the hall seeds.
