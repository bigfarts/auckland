# Measured public pavilions

These are specific roof and wall records. A newer survey takes precedence when the original building, address, neighbouring structures, public area or registered skyline span changes. The original building ID stays linked to the [LINZ comparison](outline-audit.md). The atlas identifies the revised plan source separately. A disagreement with a historic outline remains visible.

## Container café

The [initial plaza review](plaza-review.md) retained 3972604. Its 2017 footprint is offset from the red kiosk shown in Auckland Council's 2024–25 aerial imagery on BA32_1000_3703. [OpenStreetMap way 1089409204](https://www.openstreetmap.org/way/1089409204) describes a café in a container and records the red roof. The four vertices of this way, rounded to 10 cm, control the 12.3 × 7.3 m outline. The new centre lies about 4.8 m north of the previous centre. All 86 one-metre cells in the rounded plan exceed 2.25 m above ground in the 2024 survey. At native 7.5 cm resolution over 89% of pixels inside the new outline have a strong red component, compared with about 63% in the previous outline. A colour check alone cannot identify a roof.

The retained base is 20.8 m NZVD2016. The ridge ends and slope minimise clipped squared error over 69 cell centres. A separate set of 17 cells checks the fit, with 6.3 cm median and 19 cm maximum absolute errors in surface height. This checks consistency with a gridded surface. It cannot establish container wall thickness, exact placement of the counter, or where an eave overhangs a wall.

[Auckland Live](https://www.aucklandlive.co.nz/container-in-the-square-cafe-and-bar) confirms the name and red pop-up structure. Its [ground photograph](https://cdn.aucklandunlimited.com/live/assets/media/container-in-the-square-1700x300.png) shows corrugated panels, dark counter recesses and a raised sign reading BAR & CAFE. The counter faces the plaza. Hatches, menu board, lighting, fittings and the sign's dimensions are estimates. The business name stays on the retained building record. A public-facing sign is drawn only from the photographed wording.

## Recheck

Use the [2024 elevation cache](street-surveys.md) and [closed building ways](building_ways.py) from the 23 December 2026 New Zealand extract. Optional `--images` retrieves native aerial crops. No source photography is included. Coverage and attribution are described in [credits](../../public/credits.txt).

```sh
work=$(mktemp -d)
python3 scripts/auckland/pavilion_survey.py "$work" "$SURVEY" "$WAYS" --images
node test/plaza-review.mjs
node test/public-pavilions.mjs
node scripts/auckland/footprint-audit.mjs --sheet=0_-1 --sheet=1_-1 --sheet=0_-2
```
