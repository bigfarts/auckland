# The Loxley, 32–34 Tennyson Avenue, Takapuna

The Auckland 2024 laser survey resolves two separate roofs on a site
previously occupied by several houses. The four positive records
3820328, 3820330, 3820331 and 3820332 match NZ Building Outlines
source 1014, 2017 capture. The fifth record −165245250597 is an
inferred shape. The older outlines cover 739.3 m² in total, of which
546.2 m² intersects the new ground plans. One of the old walls cuts the
mapped driveway and another cuts through the open court.

## Sources and dates

* [OpenStreetMap way 1066063480](https://www.openstreetmap.org/way/1066063480)
  gives the building group. The building and road geometry uses
  NZTM2000. OSM Tennyson Avenue 7633156, footway 1257632182 and drive
  1416527429 remain in place. © OpenStreetMap contributors, [ODbL
  1.0](https://opendatacommons.org/licenses/odbl/1-0/). Derived site
  data are in `src/auckland/architecture-loxley-plan.js`.
* [Auckland 2024 survey, tile BA32_1000_2805](https://opentopography.s3.sdsc.edu/pc-bulk/NZ24_Auckland/CL2_BA32_2024_1000_2805.laz)
  includes the two roof plates under construction. The returns used
  here are from strip 2243, 18 May 2024 at 10 am NZST. Woolpert ©
  RSHL and Auckland Council, via LINZ and OpenTopography
  [Part 1](https://doi.org/10.5069/G9HH6H8T) and
  [Part 2](https://doi.org/10.5069/G9M906V9). Auckland Council 7.5 cm
  [aerial tile](https://nz-imagery.s3.ap-southeast-2.amazonaws.com/auckland/auckland_2024_0.075m/rgb/2193/BA32_1000_2805.json)
  shows the crane and staging. NZ Building Outlines © Toitū Te Whenua
  LINZ. [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
* [Phillips Associates](https://www.phillipsassociates.co.nz/project/loxley-takapuna/)
  and [Cadzow Design](https://archipro.co.nz/project/loxley-apartments-auckland-cadzow-design)
  establish the general arrangement, precast construction, roof materials
  and elevated walkways. The [Colliers project report](https://www.colliers.co.nz/en-nz/real-estate-news/apartment-development-in-takapuna)
  of June 2025 describes five residential floors in each block.
  [Arcwell Engineering](https://www.arcwellengineering.co.nz/projects/The-Loxley-Takapuna)
  records completion. OSM counts six levels, consistent with five
  residential levels and parking on the slope.
* [UNEX, 1 May 2026](https://unex.co.nz/blog/2026/05/01/balustrade-and-screening-solutions-for-loxley-apartments/)
  records the installed railings, corner terraces, screens, ground
  approaches, sliding doors, parking aperture, exposed rainwater goods
  and front planting. The completed photographs take precedence over
  design illustrations where they differ. No photographs, logos or
  architectural drawings are redistributed.

## Fit and limits

The local origin is E 1758002.60, N 5926489.45. U runs 27.06° north of
east along Tennyson Avenue. V increases into the property. Heights use
NZVD2016. The principal roofs have four and three shallow faces. Three
northern roof projections face the street. Their locations are checked
with a cross section at V 3.1–4.61 m. At the southern wing the western
terrace is about 23.9 m high and the eastern roof about 27.2 m.

The northern ground plan covers 568.7 m² and the southern plan 353.5 m².
The nearest retained outline lies 7.67 m away. The map, walking meshes
and distant page share these two outlines. The northern ID is the
negative OSM way number. The southern ID −311066063480 is a part of
that way, derived by subtracting 310000000000. The two outline records
are one development. The 3.86 m gap at ground level stays open under
the links. The mapped driveway is clear. The parking interior is beyond
the modelled shutter. The use of the building, roof fit, stepped façade,
glazing groups and colours have sources. Exact mullion locations,
parking depth, sill and storey heights, constructed bridges, roof
equipment, unseen courtyard openings and planting details are estimates.

## Verification

From the project root, with the optional LAS replay using Laspy, Lazrs,
NumPy, Shapely 2, SciPy and Rasterio.

```sh
node test/loxley.mjs
python3 scripts/auckland/loxley.py BA32_1000_2805.laz /tmp/loxley.json
node test/loxley.mjs /tmp/loxley.json
```

The Python check fits seven roof planes and the terrace to single
class 6 returns. Entire two-metre cells are held out during these
plane checks. The separate model comparison retains the highest
return per 0.5 m cell 0.63 m inside the two walls, without a height
filter. It includes 3,161 samples. Across three walking meshes and
the packed distant mesh, the median absolute vertical residual is
22–23 mm and the 95th percentile 144–146 mm. The mean is 196–199 mm,
with 91–94 samples exceeding 0.3 m. The crane, scaffolding and other
construction outliers remain in this check. These are in-sample roof
residuals. They do not quantify façade or wall-position error.

The JS check also corrupts the original records, access routes and
packed roof spans one at a time. A mismatch retains the whole old
group. It tests 5,526 route positions and 1,111 approach positions,
the elevated bridge decks, western parking aperture, entrances,
shrub placement and the pavement-height terrain under the terrace.
