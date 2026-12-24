# Measured public pavilions

These are specific roof and wall records. A newer survey takes precedence when the original building, address, neighbouring structures, public area or registered skyline span changes. The original building ID stays linked to the [LINZ comparison](outline-audit.md). The atlas identifies the revised plan source separately. A disagreement with a historic outline remains visible.

## Container café

The [initial plaza review](plaza-review.md) retained 3972604. Its 2017 footprint is offset from the red kiosk shown in Auckland Council's 2024–25 aerial imagery on BA32_1000_3703. [OpenStreetMap way 1089409204](https://www.openstreetmap.org/way/1089409204) describes a café in a container and records the red roof. The four vertices of this way, rounded to 10 cm, control the 12.3 × 7.3 m outline. The new centre lies about 4.8 m north of the previous centre. All 86 one-metre cells in the rounded plan exceed 2.25 m above ground in the 2024 survey. At native 7.5 cm resolution over 89% of pixels inside the new outline have a strong red component, compared with about 63% in the previous outline. A colour check alone cannot identify a roof.

The retained base is 20.8 m NZVD2016. The ridge ends and slope minimise clipped squared error over 69 cell centres. A separate set of 17 cells checks the fit, with 6.3 cm median and 19 cm maximum absolute errors in surface height. This checks consistency with a gridded surface. It cannot establish container wall thickness, exact placement of the counter, or where an eave overhangs a wall.

[Auckland Live](https://www.aucklandlive.co.nz/container-in-the-square-cafe-and-bar) confirms the name and red pop-up structure. Its [ground photograph](https://cdn.aucklandunlimited.com/live/assets/media/container-in-the-square-1700x300.png) shows corrugated panels, dark counter recesses and a raised sign reading BAR & CAFE. The counter faces the plaza. Hatches, menu board, lighting, fittings and the sign's dimensions are estimates. The business name stays on the retained building record. A public-facing sign is drawn only from the photographed wording.

## Market Square canopy

2017 LINZ outline 4034185 extended over about 689 m² of Viaduct Harbour's [Market Square](https://www.viaduct.co.nz/news-and-events/viaduct-harbour-presents-harbour-in-bloom). The archive interpreted this as a house. Of 689 one-metre cells, 470 fall within 35 cm of bare ground in 2024 and 192 exceed 2.25 m. The 2024–25 photograph on BA32_1000_3503 shows square paving slabs and trees across the northern part of the site. A striped cover is visible along the southern edge. The covered terrace at [Headquarters](https://www.viaduct.co.nz/eat-and-drink/headquarters) provides a [ground view of the dark frame and open bays](https://cdn.prod.website-files.com/638f1d4699226a92629ed23e/645c84c2cc019a80c1d6a9d3_6.2%20%281%29-p-500.jpg). The exact temporary use of this space in 2017 remains unknown.

Trace the front rail and the end of the fabric on the 7.5 cm aerial. The rectangle follows the cross-rails, 19.35° clockwise from east. In metres relative to viewer coordinates (1128.3, −1480.8), its extent along the rail is −12.1 to 8.55 and the depth perpendicular to that rail runs from 6.95 to 12.85. Round to the nearest decimetre. Six darker stripes across this span, separated by five light ones, are checked from the native pixels. The resulting 123 m² cover is clear of both the [adjoining venue](https://www.openstreetmap.org/way/28899360) and the [covered walk to the east](https://www.openstreetmap.org/way/464283850). The venue itself retains its original walls. The older footprint leaves a gap of about 1.25 m behind the canopy. Its precise rear connection is unresolved.

All 124 surface cells in the revised plan reach 2.25 m above ground. A single slope fitted to 99 cells by minimising clipped squared error rises from 6.1 m to 6.8 m NZVD2016. Across 25 held-out cells the median absolute error is 3.3 cm. The worst error is 4.55 m beneath overhanging foliage. This checks the mean fabric plane. The five bays, individual steel post positions, seams and shallow sag are estimates. The frame stays open between the posts. The [restaurant terrace](market-venue.md) adds seating and low rope barriers. A test walks a 53.4 m course from the waterside through the central aisle and returns through the eastern bay.

## Recheck

Use the [2024 elevation cache](street-surveys.md) and [closed building ways](building_ways.py) from the 23 December 2026 New Zealand extract. Optional `--images` retrieves native aerial crops. No source photography is included. Coverage and attribution are described in [credits](../../public/credits.txt).

```sh
work=$(mktemp -d)
python3 scripts/auckland/pavilion_survey.py "$work" "$SURVEY" "$WAYS" --images
node test/plaza-review.mjs
node test/public-pavilions.mjs
node scripts/auckland/footprint-audit.mjs --sheet=0_-1 --sheet=1_-1 --sheet=0_-2
```
