# Street elevations from two angled views

[See the house in 3D](https://bigfarts.github.io/auckland/?here=-4205.6858,-27685.672,-1.274,0.056) · [Compare the plan and its sources](https://bigfarts.github.io/auckland/survey.html?here=-4184,-27694&id=-886342452&layer=street&scale=11)

## Couldrey Crescent, Red Beach

The building on [way 886342452](https://www.openstreetmap.org/way/886342452) is visible across the road in two aerial views of the opposite property. The [Ray White photograph](https://rwcarpenterrealty.co.nz/properties/sold-residential/rodney/red-beach-0932/house/3286671) shows the whole frontage. The [OneRoof photograph](https://www.oneroof.co.nz/property/auckland/red-beach/16-couldrey-crescent/4M9uz) sees it from a different angle. The highlighted house in the listing is **across the street** from the building being measured. The viewer uses measured positions, with links back to the listings. No listing images are bundled or loaded as textures.

The [roof fit](roof-sections.md) and [approach survey](laser-approaches.md) give independent scale and orientation. The original local origin is at X −4190.7, Z −27701.3, elevation 13.2 m. U runs along the original street wall to the right, W runs into the site, H increases upwards. The current front wall has three parts. From the street, the left and right wings are at roughly W 0.45 and 0.47 m, with the central gable forward at W 0.10 m. The original front corner and edge direction remain the basis for the roof measurements.

## Registration

[Control points](oblique-fronts.json) use pixel coordinates relative to a crop. The origin and scale for the first view are (854, 444) and 1 in a 2048 × 1073 frame. For the other view they are (883, 470) and 3 in a 1199 × 798 frame. A scale of 3 means the crop was enlarged before reading the coordinates. Each control has U, W, H and two pixel coordinates. Each tie has two pixel coordinates per view.

Use Python with OpenCV, NumPy and SciPy to run the fit from the project root.

```sh
python3 scripts/auckland/oblique-fronts.py
node test/oblique-fronts.mjs
node test/laser-approaches.mjs
node test/roof-sections.mjs
```

The first command estimates rotation, translation and focal length per camera using surveyed roof and porch corners. It then locates each common point by minimising its reprojection error across both cameras. The RMS error per coordinate was 2.25 and 1.83 original pixels on the controls and 0.85 pixels on 20 shared features. These figures measure internal fit. The views share control points, small features are only a few pixels wide, and lens distortion and survey dates can differ. Allow several decimetres for the individual openings.

The recorded dimensions round and straighten the measured spans to fit the wall planes. Two groups of windows sit on the left at ground level, with one upstairs. Three more sit under the central gable. The door is near U 8.13 m. The double garage spans about 4.92 m centred near U 17.39 m. It moved roughly 2.25 m in plan. The apron, narrow kerb crossing and turning space have distinct centres. Two posts support a 4.03 m wide porch at the door. A fit to 32 returns on its pitches gives a ridge near H 3.62 m and a median absolute vertical residual of 3 cm.

Rebuild the compact sections with the [roof instructions](roof-sections.md). The registration step checks the original aligned footprint, preserves absolute roof positions when moving the walls and records the new contour for walking, collisions, skyline and atlas. A changed plan or roof survey cancels the observed elevation. The mesh tests compare the pane edges, sidelight positions, garage backing, ridge and post obstacles at all three detail levels.

## Remaining estimates

The two finishes and the garden layout follow visible contrasts. The precise paint, material, board pitch, trim profiles, hidden paving edges, planting species and door hardware remain estimates. The garage is open in the reference. Its closed sectional leaf is an interpretation. Low planting below the centre window is visible in the photo while taller side planting also has support from laser returns. Rear and hidden side openings still use the ordinary building rules.
