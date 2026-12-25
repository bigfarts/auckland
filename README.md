# Auckland · Tāmaki Makaurau

[Walk Auckland in your browser](https://bigfarts.github.io/auckland/). Use a WebGPU-capable browser with hardware acceleration on. Open the site over HTTPS or use localhost for development. The viewer loads the neighbourhood around you as you move. **Live Auckland** makes an optional request to Open-Meteo.

To run your local copy, serve the repository root with `python3 -m http.server 5196 --bind 127.0.0.1` and open [localhost](http://127.0.0.1:5196/). This runs the same checked-in browser modules with local survey data. The search, maps, simulated weather and train timetable also work without an internet connection.

The opening [4K view](https://bigfarts.github.io/auckland/?q=2&here=-458,-3346,-2.518,-.154,97.7,39.8&date=2027-02-11&hour=17:48&weather=broken) comes from the renderer itself. The walk starts at street level in Freemans Bay. Press **6** or choose **Harbour Bridge outlook** on the map to fly at the camera position used for the opening image. Choose **Northcote Point panorama** to see the moorings and the wider waterfront.

## Check a building

Open the [building atlas](https://bigfarts.github.io/auckland/survey.html), search for an address, then select a building. Compare the footprint with the aerial photograph, toggle the coloured outlines with the eye and use **Open in 3D** to visit. **Share** saves the selection and map position.

The atlas shows two different checks. A close match to LINZ means the model follows the recorded outline. Even a perfect match can describe an older building. The 2024 height map helps identify changes, trees and neighbouring roofs. Most windows, doors and wall finishes are inferred. Select **Façade evidence** to see which walls have photographic records. White strokes mark observed windows. A mapped finish comes from an OpenStreetMap tag for the whole building. The swatch is approximate. Select a building to see its sources. [Inspect a measured frontage in Red Beach](https://bigfarts.github.io/auckland/survey.html?here=-4184,-27694&id=-886342452&layer=street&scale=11) or [see how the photos were aligned](scripts/auckland/oblique-fronts.md). [Measurements and limits](scripts/auckland/outline-audit.md) · [Coverage counts](survey-data/coverage.json).

## Memorial walks

Press **G** and search for **One Tree Hill**, **Cenotaph** or **Savage Memorial**. The map pins mark the monuments. **Walk here** places you on a clear approach. Try the [western summit stairs at Maungakiekie](https://bigfarts.github.io/auckland/?here=2862,4840,-2.778,.357&date=2027-03-08&hour=11:52&weather=broken), the [Court of Honour at Auckland Museum](https://bigfarts.github.io/auckland/?here=2472.55,379.3,-2.802,.154&date=2027-02-11&hour=17:48&weather=broken) or the [reflecting pool at Takaparawhau](https://bigfarts.github.io/auckland/?here=6804.948,-1054.613,-.175,.158&date=2027-02-18&hour=11:07&weather=broken).

The map also finds the [Quay Street beacon](https://bigfarts.github.io/auckland/?here=1446.8,-1506.5,-2.168,.124&date=2027-02-11&hour=17:48&weather=broken), [Three Lamps in Ponsonby](https://bigfarts.github.io/auckland/?here=-505.05,-1018.5,-.0813,.31&date=2027-05-03&hour=17:58) and the memorials at Northcote, Waikumete, Howick, Manurewa, Clevedon, Drury, Waiuku, Warkworth, Wellsford and Port Albert. Search for **monument** to see them together. The [survey notes](scripts/auckland/monuments.md) list the source photographs and explain where the tops of the monuments had to be estimated.

The laser survey and aerial imagery constrain the [obelisk](scripts/auckland/measure-shaft.py), [Cenotaph court](scripts/auckland/measure_memorial.py) and [Savage Memorial](scripts/auckland/savage-memorial.md). Sculpture, inscriptions, planting and material finishes are simplified. The public approaches depict the survey period. The simulation does not establish present-day access.

## Walk together

Press **U** or choose **Together** in the menu. Up to 16 people can explore one shared walk over WebTransport. Start a walk, copy the invitation, then have your friends open the link and choose **Join walk**. Use **Meet** or select a coloured marker on the map to go to a walker. Weather and timetables stay under each player's control.

To try two tabs on the same computer, run `npm run multiplayer` in a second terminal with Rust installed, then open [the local viewer](http://127.0.0.1:5196/). For different computers, enter the HTTPS address of a [public Rust relay](server/README.md#host-a-walk-for-friends) in the online viewer. This repository has no default public relay. [Server setup and privacy](server/README.md)

## Sunrise over the harbour

1. Open the **Harbour Bridge outlook** or **Northcote Point panorama** in the map.
2. Press **T**. Set the Auckland date to **18 December 2026** and choose **Clouds**.
3. Click the sunrise time under the slider. Advance to **06:04** for the low sun over the eastern harbour, or choose **60×** to watch the sun clear the skyline.
4. Close the panel with **T** or **Esc**. Press **I** to hide the controls.

With the development server running, open the [bridge at dawn](http://127.0.0.1:5196/?weather=broken&date=2026-12-18&hour=06:04&here=-458,-3346,-2.518,-.154,97.7,39.8) or the [wider Northcote view](http://127.0.0.1:5196/?weather=broken&date=2026-12-18&hour=06:04&here=-357.65,-4011.91,-2.85141,-.01641,128.86,40.918). Widescreen framing shows more of the harbour.

## Seasons

Press **T** and choose a season beside the Auckland time zone. Each choice sets a date in the current simulation year and keeps the local time. You can also type any date into the calendar. The date, daylight, tree cover and shadows change together. Compare the same verge in [July](https://bigfarts.github.io/auckland/?here=13502.9863,37872.7633,-2.717,-.552&weather=clear&date=2027-07-15&hour=14:03) and [February](https://bigfarts.github.io/auckland/?here=13502.9863,37872.7633,-2.717,-.552&weather=clear&date=2027-02-15&hour=14:03). Exposed patches dry earlier. The colour of nearby grass in the aerial survey helps estimate where moisture lasts longer. This is a seasonal estimate, so switching on rain wets the surface without instantly regrowing the grass.

Try [May in Ellerslie](https://bigfarts.github.io/auckland/?here=5038.176,4235.5044,-.2674,.0177&date=2027-05-12&hour=13:46&weather=clear), [July from the same spot](https://bigfarts.github.io/auckland/?here=5038.176,4235.5044,-.2674,.0177&date=2027-07-15&hour=13:46&weather=clear) or [December on Tāmaki Drive](https://bigfarts.github.io/auckland/?here=6047.25,-869.55,-2.92,.32&date=2027-12-20&hour=13:46&weather=clear). Evergreen trees keep their canopy. Deciduous trees turn, shed their leaves and grow them back at slightly different times. Species and flowering are estimates where individual tree records are missing.

The date also changes the position and direction of the clouds. Wisps of high cirrus can appear at any time of year. Compare [July](https://bigfarts.github.io/auckland/?here=-3948.6027,-283.3647,1.5214,.238&weather=broken&date=2027-07-15&hour=13:28) with [December](https://bigfarts.github.io/auckland/?here=-3948.6027,-283.3647,1.5214,.238&weather=broken&date=2027-12-20&hour=13:28) at the same time and cloud setting. Select **Clear** to remove clouds at all heights. Simulated dates use procedural cloud patterns. **Live Auckland** takes the amount of cloud at each height from a weather model.

## Transit map

Open the map with **G** or tap the minimap. The **Transit** switch shows or hides train lines, stations, scheduled ferry routes and wharves on both maps. The browser saves the setting locally. The line colours match the diagrams inside the trains. Shared stretches show the regular services side by side. Seasonal diversions and short turns may follow a different path.

Select a station symbol, then choose **Go to platform**. Searching for **train stations** lists all 45 Auckland stations in order of straight-line distance, with the lines that serve each station. Search still works with the overlay off.

## Take a ferry

Press **7** to stand at Downtown Pier 2. Tap the departure prompt or press **B** to skip the wait and board for Devonport. Look around, walk on deck, or use **B** underway to jump to arrival. At the wharf, **B** steps ashore facing the ramp. You can also walk across the gangway when the boat is alongside. Search for a ferry terminal in **G** or select a blue wharf symbol to start at another gate. Queens Wharf is still searchable.

The simulation uses the [Auckland Transport timetable](https://at.govt.nz/about-us/at-data-sources/general-transit-feed-specification/) from 10 December 2026 through 28 March 2027. The boats follow reconstructed paths between scheduled stops. Their exact positions, assigned hulls and berth manoeuvres are simulated. The default Auckland time offers the 13:40 departure from Downtown, arriving at 13:52. Set a time in this range with **T** if there is no sailing. Only routes with available landings appear on the map.

## Ride a train

Press **4** for New Lynn Station or search for a station on the map. Walk up to the yellow line. When the prompt offers a jump to the next service, **B** advances the simulated time. Press **B** to board an open door. On board, press **B** to request the next stop or step off when the doors open. On a touch screen, tap the same prompts. The service times come from the bundled timetable.

## Controls

Click to capture the mouse. You can also drag to look around. On touchscreens, drag on the left to move and on the right to look. Tap with two fingers to hide or restore the interface.

| Key | Action |
| --- | --- |
| W A S D | Move |
| Mouse or arrow keys | Look around |
| Esc | Release the mouse, close a dialog or cancel an export |
| U | Start, join or leave a shared walk. |
| G | Open the Auckland map. Search by address, road, suburb, station, ferry terminal, landmark or latitude and longitude. Zoom in for street names. |
| B | Board a train or ferry, skip the wait or get off. Follow the prompt at your platform or wharf. |
| N | Show or hide the minimap. Click it to open the street map. |
| Shift | Boost to at least 90 km/h while held |
| R | Switch between walking and the last fast speed |
| Wheel, + or − | Change speed, up to 360 km/h |
| 0 | Return to walking speed |
| V | Switch between flying and walking |
| E / Q | Climb / descend in flight |
| T | Time, date, seasons, weather and wind |
| 1–9 | Jump to a view across Auckland, including New Lynn Station (4), Harbour Bridge (6), Downtown Ferry Terminal (7) and Auckland Airport (9). Press H for all nine destinations. |
| C | Hold to zoom |
| H | Places, controls and settings. Press / for shortcuts. |
| M | Toggle sound |
| F | Fullscreen where supported |
| I | Hide or show the interface |
| J | Save an HDR JPEG with a standard preview |
| P | Save scene-linear half-float OpenEXR on supported hardware |

On an HDR-capable browser and display, **H → HDR display** enables extended highlight output. The JPEG export includes a gain map on supported systems. Both the walk and saved JPEG preserve a gradual transition into bright clouds. HDR can carry almost two more stops of light above white. The EXR keeps the scene’s linear values. Light, High and Ultra use maximum photo edges of 2,304, 3,840 and 6,000 pixels respectively, subject to a 24-megapixel limit. Ultra allows an 8.3-megapixel live render buffer.

### Motion and image quality

Press **H** and choose **Detail**. **High** keeps a full-resolution history as you walk or turn. On large displays it shades up to 1.6 megapixels per moving frame, then uses the camera motion and depth of each surface to recover fine detail. **Light** uses a smaller buffer for mobile devices. Both reduce the number of lighting samples during motion and use coarser road paint at high speed. Stopping restores the full settings for that level.

**Ultra** keeps its full scene resolution, road paint and lighting sample counts while moving. It can run more slowly. At all three settings a stationary view combines multiple samples, and photo exports use their own full-resolution rendering path.

On High and Ultra, [nearby windows](https://bigfarts.github.io/auckland/?here=-4452.6707,-13850.7848,1.845,.1062,39.4161,48&weather=broken&date=2027-02-11&hour=17:48) can reflect the street directly. Panes on the same wall share a mirrored camera. Depth keeps nearby objects moving across the glass as you walk. When you stop on Ultra or take a photo on either setting, a second camera can capture windows around a corner or on a recessed wall. Both perspectives stay fixed across the tiles of a high-resolution photo. Smaller panes, fast travel and Light use the neighbourhood reflection map.

## How the world is built

[Devonport](https://bigfarts.github.io/auckland/?here=4696,-3160,-2.49,-.389,27.1,56&weather=clear&date=2027-01-20&hour=13:18) and [Grey Lynn](https://bigfarts.github.io/auckland/?here=-231,723,1.106,-.254,75.55,54&weather=clear&date=2027-01-20&hour=13:18) show how the viewer handles a house with two roof levels. Where the surface survey supports a step and the entrances still fit, each wing has its own pitch and eaves. The street and skyline meshes use the same dividing line. This applies to 801 surveyed homes.

The map joins 4,223 survey sheets in a single metric coordinate system. **G** can take you directly to a destination. You can also walk or fly continuously across sheet boundaries. The sea separates islands. Search for **-36.883650, 174.748449** for the Mount Eden street view.

Street and railway alignments come from OpenStreetMap and Auckland Transport. The viewer uses LINZ building outlines, addresses and parcel lines, Stats NZ boundaries, Auckland LiDAR, and urban and rural aerial photography. Local terrain adapts to sharp changes in the elevation survey. Where the scan sees the top of a bridge, the renderer reconstructs the road and ground below it separately. Wharves, platforms, tunnels and bridge decks have their own walking surfaces. Survey dates and coverage vary.

Up close, the viewer uses the distance to the nearest edge of each block to keep houses, gardens and road surfaces detailed on both sides of the street. Aerial colour and laser heights help locate planting, gaps in property boundaries and missing sections of footpath. A [second pass](scripts/auckland/vegetation-spread.md) checks the width of roadside trees against metre-scale laser returns. The model carries those widths into the distance. Individual branches, access points and kerb drains are estimates.

Where a mapped entrance lines up with a surveyed wall, the viewer uses its position for doors and steps. It can also infer a doorway from the end of a private path. Short links between terrace steps and the nearest mapped walkway are estimates. Parcel lines and addresses help divide long terrace façades into individual entrances, as on [Kumerahou Street](https://bigfarts.github.io/auckland/?here=-16927.886,-9459.508,1.563,.011,24.939,55). The positions of doors within each unit are estimates. Aerial images help place driveway crossings and [private lane approaches](scripts/auckland/service-courts.md). [Boundary heights and gaps](scripts/auckland/frontage-edges.md) come from paired terrain and surface surveys where measurements are clear. For six [garage rows](scripts/auckland/garage-rows.md) the survey also fixes the height of the roof deck and the slope of the approach. A street photograph shows four of the doors. The remaining openings are estimates.

[Centre markings](scripts/auckland/centre-traces.md) and [shoulder lines](scripts/auckland/shoulder-lines.md) follow visible paint on roads with survey coverage. The viewer fits parking bays to the kerb where aerial imagery shows a recess. Individual spaces, vehicle models and occupancy are estimates. Turn arrows follow directional lane tags from OpenStreetMap where there is room between the lane edges and pedestrian crossings. Apartment rooms and shop displays use simulated depth, furnishings and lights.

Where a [newer footprint](scripts/auckland/renewed-sites.md) agrees with both the aerial photograph and the surface survey, the viewer can fill a gap or replace an older group of buildings. See [Otaimako Place](https://bigfarts.github.io/auckland/?here=4546.49,13578.131,1.26245,.049) and [Burns Avenue](https://bigfarts.github.io/auckland/?here=2000.384,-7159.844,2.73201,.049). Survey dates vary across Auckland.

The viewer uses the same measured wall and ridge heights at street level and in the skyline. [Stepped roofs](scripts/auckland/roof-split.md) can have different heights over the main house and a lower wing. Where garages and extensions surround several sides of a taller house, an [inset upper storey](scripts/auckland/roof-setback.md) follows the measured changes in height. See [Flat Bush School Road](https://bigfarts.github.io/auckland/?here=14698.2,13331.9,2.859,.106,40.31,56) for an example. Where the laser survey supports a better [roof profile](scripts/auckland/roof-primary.md), the viewer checks the footprint and entrance clearances before using it. For smaller [four-sided homes](scripts/auckland/roof-paired.md), measurements from two survey dates help distinguish a shallow gable from a single roof slope. A roof survey cannot establish the colour of the walls or the arrangement of windows. It omits an obsolete outline across a lane only when the road, ground heights and aerial imagery agree. Archived outlines remain intact.

Where two or more [street photographs](scripts/auckland/street-cladding.md) give a clear view of the same wall, measurements can replace the inferred cladding, paint, window openings and mullions. Compare [these two tall lights](https://bigfarts.github.io/auckland/?here=14693.06,13330.58,-.2075,.07,40.331,56) with [the wider three-part window](https://bigfarts.github.io/auckland/?here=14645.62,13316.13,-.2067,.07,37.513,56). Each observation is tied to a particular wall and floor. Photo coverage is limited. Elsewhere the viewer estimates the floor count from usable wall heights, allowing for the fall of the eaves and for garages cut into sloping sites.

On [Onekiritea Road](https://bigfarts.github.io/auckland/?here=-7651.16,-7271.65,-1.239,.14), the [terrace survey](scripts/auckland/terrace-bands.md) separates eight gables and their lower links. Street photographs locate thirteen entrances and forty windows across the two adjoining buildings. The rear elevations are estimates.

[Historical aerial surveys](scripts/auckland/house-history.md) also help date individual roof outlines. Where the same house shape appears in several flights, its proportions and the earliest match guide the window and entrance details. Alterations and replacement windows are usually invisible from above, so these details remain estimates.

The viewer also checks for buildings inferred from tree crowns. Where the aerial and laser surveys show foliage, it restores the trees and omits the associated house, driveway and entrance. In areas with detailed coverage, [roof measurements](scripts/auckland/architecture-native.md) use the spacing and direction of visible rows to estimate tile or metal sheet patterns. When the evidence is ambiguous, the viewer keeps its existing roof estimate.

For [residential roof colours](scripts/auckland/architecture-colour.md), the viewer uses finer aerial samples where a second measurement deep inside the outline agrees. The same colour is used on the street, in reflected light and in distant views. The survey captures shadows and glare as well as the paint itself.

After you stop, High and Ultra can [load the 7.5 cm aerial detail](scripts/auckland/flight-detail.md) for nearby roofs, lawns and paving from the public LINZ imagery host. [Compare the panels on this Onehunga roof](https://bigfarts.github.io/auckland/?q=2&here=5092.15,7926.13,-0.6516,-0.845,38.24,51) or [inspect the lawn in Maraetai](https://bigfarts.github.io/auckland/?q=2&here=25326.4174,3281.6221,3.1151,-0.499,59.8,48). The request identifies the image sheet covering the area you are viewing and usually transfers about 1–3 MB per new window. Add `&native=0` to this link to skip these requests. The file viewer, Light preset and Save Data mode skip them by default. The base survey still works without them.

Mapped rooftop solar arrays use OpenStreetMap footprints. The viewer omits unsupported portions and estimates panel divisions where module counts are unavailable. It also checks for tree crowns, cables and cranes that can appear as upper floors in a height survey.

Where photographs can be matched to a surveyed wall, [façade measurements](scripts/auckland/gallery/apertures/README.md) place window bays and entrances. The model checks the outline and falls back to the general window layout if the building has changed.

House façades, gardens, interiors, signage and vehicles are reconstructions. Survey coverage and building types vary. Each street uses the same camera-centred detail levels, terrain sampling, reconstructed vegetation, contact shadows, indirect lighting and reflections. Named views store only a position and orientation, plus height and lens for aerial views. Individual landmarks have measured shapes where data is available. The map is a visual simulation. Use current official sources for routes, access, property boundaries and service information.

Three.js manages the scene, materials and visibility. The renderer sends [native WGSL](src/wgsl) to WebGPU for shadows, reflections, exposure, photo capture and final display. Our [Three.js adapter](vendor/three/README.md) keeps scene traversal and material hooks in JavaScript. The browser never opens a WebGL context. On a device without a working WebGPU adapter, the viewer explains the requirement before starting the walk.

Indirect lighting uses a WebGPU compute pass or a WebAssembly worker when the GPU is busy, plus precomputed Embree light transport. The worker computes lighting data only. All drawing goes through WebGPU. High and Ultra also trace short rays against visible surfaces for contact shadows and reflected colour. The [contact pass](src/wgsl/contact-light.wgsl.js) rotates its sampling directions with the sightline and estimates where a raised edge starts between depth samples. Surfaces outside the frame or hidden behind other objects can still drop out of the result.

Edit the WGSL in the [shader modules](src/wgsl) and reload the viewer. GitHub Pages serves these files directly from the repository. There is no shader conversion or publication build. See the [shader guide](scripts/auckland/wgsl/README.md) for material selection, GPU bindings and verification.

The default daylight uses one sun position and a panoramic sky across the city. Dynamic time uses the selected location, date and Pacific/Auckland time, including daylight saving. The sun and moon move, cloud volumes cast shadows, wind moves the water and vegetation, and wet surfaces collect and lose water over time. Street and platform lighting respond to twilight.

Use **T** to change the season or choose a date. The clock keeps the same Auckland time of day. Simulated cloud patterns vary with the date, and **Clear** removes all cloud layers. Weather presets stay selected when the season changes. The simulation uses the [Sun–Earth distance](https://aa.usno.navy.mil/faq/sun_approx) to scale sunlight and the apparent size of the Sun. When fog is present, the depth estimate distinguishes calm winter mornings from moist north-easterly flow in autumn, following [NIWA’s description of Auckland fog](https://webstatic.niwa.co.nz/static/Auckland%20ClimateWEB.pdf#page=29). The simulated sky for a chosen date does not reproduce archived weather.

Compare the sky from Johnstone Street in [July](https://bigfarts.github.io/auckland/?here=-3948.6027,-283.3647,1.5214,.238&weather=broken&date=2027-07-15&hour=13:28&wind=0), [December](https://bigfarts.github.io/auckland/?here=-3948.6027,-283.3647,1.5214,.238&weather=broken&date=2027-12-20&hour=13:28&wind=0) and [January](https://bigfarts.github.io/auckland/?here=-3948.6027,-283.3647,1.5214,.238&weather=broken&date=2027-01-15&hour=13:28&wind=0). Each view uses the same time and **Clouds** preset with the wind paused. The simulated upper air is dry enough on the January date for the cirrus to disappear while lower clouds remain. A separate high-cloud input from a weather report takes priority over that estimate.

Deciduous trees drop their leaves at slightly different times, with fallen leaves fading on the ground. Many native trees keep their leaves through winter. The [street tree survey](scripts/auckland/vegetation-spread.md) uses canopy widths and estimated trunk dimensions from the University of Auckland’s ALTO project. Compare [Longford Park Drive in summer](https://bigfarts.github.io/auckland/?here=15090.0238,21890.0632,-1.5257,.158&date=2027-02-11&hour=17:48&weather=broken) and [winter](https://bigfarts.github.io/auckland/?here=15090.0238,21890.0632,-1.5257,.158&date=2027-07-09&hour=13:44&weather=broken). Species and flowering dates are estimates where tree records are incomplete.

**Live Auckland** fetches a city-centre weather model when selected and refreshes about every 15 minutes. It uses fixed Auckland coordinates. The browser never requests device location. The model drives simulated local conditions. The live cloud shapes, wetness and visibility are approximations. Select a weather preset to return to manual control, or use **Restore summer daylight** to go back to the default sky and light. The train simulation uses a bundled Auckland Transport schedule with approximated acceleration, braking and dwell times. It has no real-time vehicle feed.

Street distribution alignments are adapted from [Vector Limited](https://www.arcgis.com/home/item.html?id=45a165ecd0aa432484bedf1e9de9cf9d), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). These reconstructed graphics cannot be used to locate services.

Motorway guide signs use the [Roadgeek 2014](https://github.com/sammdot/roadgeek-fonts) interpretation of Highway Gothic. The sign atlas draws Modified Series E destination names, Series E directions and exit numbers, and Series C speed limit numerals directly from outlines with added macrons. This is an approximation of the [NZ Transport Agency lettering](https://nzta.govt.nz/assets/resources/traffic-control-devices-manual/docs/part-1-general-requirements.pdf#page=36). Panel text comes from road and destination tags with spelling corrections. Sign locations and individual legends can differ from the physical signs.

On [urban collectors](scripts/auckland/centre-traces.md) with sufficient coverage, the viewer follows painted medians, diagonal bars and clear sections of asphalt. See [Triton Drive](https://bigfarts.github.io/auckland/?here=-2260.2418,-13014.1392,-2.659,-.14). [Footpaths](scripts/auckland/berm-paths.md) can move across the berm to match visible concrete.

On smaller two-way streets, the viewer estimates solid and broken centre lines from the aerial survey. Compare the dashes on [Elizabeth Street](https://bigfarts.github.io/auckland/?here=-272.40296,2768.96637,1.29382,-.245&weather=clear&date=2027-02-14&hour=14:24) with the unmarked road on [Johnstone Street](https://bigfarts.github.io/auckland/?here=-3933.19642,-294.80272,1.68107,-.245&weather=clear&date=2027-02-14&hour=14:24). Where the photograph shows the paint clearly, a [second measurement](scripts/auckland/centre-lines.md) also aligns it across the road. Unclear sections keep the mapped centre. On wider two-lane streets, the viewer also omits automatic dashes and their reflectors where [the aerial check](scripts/auckland/centre-gaps.py) shows bare asphalt. Worn paint or foliage can hide sections of it in the source photographs.

The pay-by-plate machines on [Carlton Gore Road](https://bigfarts.github.io/auckland/?here=2459.99597,1016.09295,-2.93266,-0.31258,55.5053,59&weather=clear&hour=13:46) and [Ponsonby Road](https://bigfarts.github.io/auckland/?here=-502.4654,-986.45783,-0.03201,-0.2784,56.04888,59&weather=clear&hour=13:46) come from Auckland Transport’s inventory. The viewer adjusts the positions to keep paths and parking bays clear and leaves out machines that don’t fit. An area number appears only where a single paid zone contains the surveyed point. The displays and controls are decorative.

Look for the yellow mobility symbol on [King Edward Street](https://bigfarts.github.io/auckland/?here=-110.39066,2607.1394,-2.12583,-0.32547,51.40622,63&weather=clear&hour=14:24) and loading zone on [Ruru Street](https://bigfarts.github.io/auckland/?here=705.76781,1091.28643,-2.96868,-0.32547,77.7637,63&weather=clear&hour=14:24). These use Auckland Transport records and estimated kerb positions. Some bays are omitted where the street model cannot fit them safely. Check the offline fit with `node scripts/auckland/parking-lines.mjs --check` and clearances with `node test/parking-lines.mjs`.

See [credits and data licences](public/credits.txt) for source links and modifications.

## Publishing

GitHub Pages publishes the root of `main`. Push your changes to publish. The browser loads the source directly through `index.html`. The checked-in Three.js modules and Web Workers use relative imports. Pages excludes `Auckland-data/` from the site using `_config.yml` and reads the same files as data from the repository on demand. No package installation or local build is needed for publishing. Keep the place data, vendor licences and credits in the repository.

On a secure static site, `source-worker.js` limits concurrent requests for the viewer’s own modules and retries temporary network errors. It uses the browser’s ordinary HTTP cache. If service workers are unavailable, the viewer still starts and can reload the page once to recover a failed import. Vite and the desktop viewer load the bundled entry directly.

## Optional tools

For the bundled desktop version and tests, run `npm ci` with a Node.js version supported by Vite 8. Run `npm run dev` and open [the local viewer](http://127.0.0.1:5196/). Refresh after edits. The dev server groups the viewer and worker imports in memory so a reload avoids thousands of requests. It serves survey data directly from the checked-in scripts as compressed bytes and WebP images. Refreshes reuse unchanged data. Append `?source` to inspect individual modules.

- `node test/performance.mjs` measures a cold local start, turning, walking and sprinting on Dominion Road at high pixel density. It checks that full resolution, road paint and district shadows return when you stop, and that the indirect light covers your final position. Run this with the dev server open. Set `URL` to compare another viewer or run `URL='http://127.0.0.1:5196/?q=2' node test/performance.mjs` to check that Ultra keeps full detail while moving.
- `node test/dev-modules.mjs` checks that worker imports and browser caches update after a source edit.
- `npm run build` creates the static site in `dist/` and copies the survey into it.
- `npm run offline` also rebuilds `Auckland.html`. The neighbouring `Auckland-data/` directory is required. `Freemans Bay.html` redirects older bookmarks.
- `node test/transit-map.mjs` checks station markers, route colours, the layer switch and platform arrivals. Add `--touch` for phone controls.
- `node test/ferry-schedule.mjs` verifies the service calendar. `node test/ferry-ride.mjs` tests boarding and walking at both ends against the running app. Add `--touch` to exercise the phone layout.
- `node test/static.mjs` verifies the browser modules under a subdirectory and a trip to New Lynn. Set `URL=https://bigfarts.github.io/auckland/` to test the hosted site.
- `node test/source-worker.mjs` checks retry limits and request scope. Run `RETRY_SOURCES=1 RETRY_WORKER=1 RETRY_ASSETS=1 node test/static.mjs` to interrupt the module graph, worker and two assets during startup. `RECOVERY=2 node test/static.mjs` exercises manual recovery when service workers are disabled.
- `node test/centre-lines.mjs` checks local road markings. To verify their placement at four viewing distances run `GROUND=1 node test/static.mjs`. The optional `python3 scripts/auckland/centre-lines.py --check` repeats the image analysis with NumPy and OpenCV. The survey scripts also import Shapely.
- `npm test` checks walking surfaces and desktop and touch controls. Browser tests use local Chrome through Playwright.
- `node test/harbour.mjs`, `node test/terrain.mjs`, `node test/terrain-joins.mjs` and `node test/ridge.mjs` check the bridge, coastline and terrain.
- `node test/stills.mjs` renders the 4K examples and checks for unexpected network requests.
- `node test/input.mjs` and `node test/shots.mjs main up paget` use the local server.

The supplied survey and light data are prebuilt. Rendering does not require raw source downloads. The generation scripts under `scripts/auckland` and `scripts/light` depend on their corresponding survey caches or exported geometry.

Fence and wall profiles use mapped materials and heights where available. The renderer estimates some missing heights from the laser survey and infers open wire fencing on likely pasture boundaries. Run `python3 scripts/auckland/fence_profiles.py CACHE --check` to check these matches against the original survey. The [source list](scripts/auckland/fence_sources.json) records independently verified construction types. Run `node test/fence-records.mjs` and `node test/timber-faces.mjs` to check the geometry and the timber finish.

For a fresh street-network export from the matching raw caches, run `python3 scripts/auckland/network.py CACHE --widths scripts/data/road-widths.npz`. The archive records kerb-to-kerb fits from the mapped kerbs, laser scan and orthophotos. It validates way IDs, baseline widths and flags before changing a value. Regenerate it with `scripts/auckland/roadwidth.py` if the underlying sources change. These corrections are already included in the checked-in survey.

Run `python3 scripts/auckland/path-finish.py CACHE` after refreshing OpenStreetMap to rebuild the index of explicitly sealed footpaths, shared paths and tracks. Add `--check` to verify the committed data against the matching `ways.gz`. The near and distant street renderers use the same index.

`python3 scripts/auckland/kerb-finish.py CACHE --source=OVERLAY.json` estimates older bluestone kerbs from the same council character overlay as the architecture survey, neighbourhood age and contrast measurements along street edges. It reads the checked-in road sheets, aerial imagery and building epochs. Individual materials and joints are estimates. Use `--check` to verify the index or `node test/kerb-finish.mjs` to check alignment across blocks.

Useful URL parameters include `?q=0` (Light), `?q=1` (High), `?q=2` (Ultra) and `?at=1` through `?at=9`. The camera in `here=x,z,yaw,pitch,altitude,fov` uses offsets from NZTM2000 easting 1756000 and northing 5919600. The Z axis points south. Yaw and pitch are radians. The last two fields specify the flight altitude in NZVD2016 metres and vertical field of view in degrees. Omit them to start on the ground.

Manual weather values are `clear`, `broken`, `overcast`, `mist`, `rain` and `squall`. An example is `?weather=broken&date=2026-12-18&hour=06:04&rate=60`. The clock runs at a multiple of real time. A rate of zero freezes the clock. Cloud cover and rain are fractions, wind speed is in metres per second, and bearing is the direction the wind comes from in degrees clockwise from north. A shared URL stores local conditions without enabling a network connection.
