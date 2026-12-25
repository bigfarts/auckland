# Mahunga Drive factory, Māngere Bridge

The LINZ ID is 4076293. The combined envelope was displaced across
the return of the service road to the south and the head of an
independent driveway to the east. It missed the stepped two-storey
office and several thousand laser samples over the main floor.
Preserve the original identity and base datum, and leave the adjacent
[warehouse](mahunga.md) on its own survey.

## Survey and identity

* [Way 329287843](https://www.openstreetmap.org/way/329287843/history)
  and [way 329287909](https://www.openstreetmap.org/way/329287909/history)
  put both blocks on the same sides of the drives as the laser data.
  They do not resolve the office or the hoods. Keep approaches
  603069306, 1428432986, 1511159897, Mahunga Drive 613114609 and
  footpath 1511159898 in their measured positions.
* [Auckland Council 2024–25 orthophoto](https://nz-imagery.s3.ap-southeast-2.amazonaws.com/auckland/auckland_2024_0.075m/rgb/2193/BB32_1000_0108.json),
  7.5 cm. Silver roof sections, discoloured older sheets, translucent
  strips, the red rear addition, the larger equipment enclosure and the
  loading yards are visible. Use the laser data to position the eaves.
  Elevated edges lean in this aerial.
* The [Department of Building and Housing's 2009 determination](https://www.building.govt.nz/assets/Uploads/resolving-problems/determinations/2009/2009-31.pdf#page=1)
  identifies a Superlux factory at 11 Mahunga Drive with two-storey
  offices and a partial manufacturing mezzanine. The [manufacturer's
  history and photograph](https://superlux.co.nz/about-us/) document
  the Māngere Bridge premises, the panelled frontage, the narrow high
  lights and office windows, the paired light brackets, shutter, lower
  glazing and sign. Aerial and laser mapping support a stepped return
  of this form at the front of 4076293. Associated street addresses
  in the current LINZ extract do not unambiguously name the factory.
  The 9 and 9B points fall north of this structure. No address or
  trading identity was added to the source attributes.
* Auckland 2024 laser survey, tile BB32_1000_0108 via LINZ and
  OpenTopography [Part 1](https://doi.org/10.5069/G9HH6H8T) and
  [Part 2](https://doi.org/10.5069/G9M906V9). Survey by Woolpert,
  © RSHL and Auckland Council. Aerial imagery © Auckland Council,
  outlines and addresses © LINZ, all
  [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
  Ways and entrances © OpenStreetMap contributors, derived plan
  available under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/).

The origin is NZTM2000 E 1759702.5, N 5909869.75. The U axis runs
clockwise from east by `atan2(-14.6,69.1)+.0102` radians and V turns
clockwise by another quarter turn. The four central planes rise about
24 cm per metre, the raised fifth about 25 cm. The north gable rises
about 20 cm per metre, with a shorter hip. The pitched office roof is
behind a parapet that rises at the southern end. Of nine extra equipment
rectangles in the previous survey each lies on a sloping roof, with
3.16 cm worst median absolute residual around the old centre. Their
original signature is required when that layer is loaded. Keep the
separately visible large roof box over the western return.

On the north wall the laser resolves a recessed bay immediately west of
the large hood. Twelve class 6 single returns across the opening give
a median V of +0.245 m, compared to −0.244 m for fourteen directly
above. The width, head height and roller construction are inferred.
The survey also shows a paved loading apron continuing across the north
end, with a shared drive to the footway. Only the canopy plane is
measured over the sheltered part. Its brackets, rafters and rainwater
pipes are estimates. There is insufficient evidence to place another
door beneath it.

The revised ground trace is 4,350 m² versus 4,239 m² previously, with
4,503 m² under roof including the west edge and three hoods. The mapped
entrance drive goes to the northern loading end. Two further hoods project
from the office and the return near the mobility spaces, at elevations
9.63 and 8.02 m. The entrances, wall offsets, window and cladding details
are inferred within this evidence. Use plain lettering without company
artwork or slogans. No reference photos are redistributed.

## Reproduction

Use the [Te Tiki Road](te-tiki.md) Python environment. A cache of the
class 6 single returns in scene millimetres also works as input.

```sh
python3 scripts/auckland/mahunga-mill.py BB32_1000_0108.laz /tmp/mill.json
node test/mahunga-mill.mjs /tmp/mill.json
node test/mahunga.mjs
```

Plane fitting holds out one in five two-metre cells. Across thirteen
sampled regions the median absolute residual ranges from 1.06 to
1.82 cm. The short eastern hip has only 16 withheld observations.
The separate mesh check includes fitting points. It uses the highest
class 6 single return in each half-metre square, 63 cm inside the
measured roof perimeter. The old ground envelope missed 2,399 of
17,247 probes. All hit at three walking distances and the packed skyline.

| Mesh | Median cm | Mean cm | P95 cm | Over 30 cm |
| --- | ---: | ---: | ---: | ---: |
| Close and medium | 1.77 | 5.65 | 6.94 | 292 |
| Outer street | 1.76 | 5.65 | 6.94 | 292 |
| Packed | 1.90 | 5.77 | 7.19 | 294 |

Larger residuals include steep returns, parapets and equipment. A roof
match alone cannot authenticate the walls, glazing or current tenancy.
Without the laser file, the test still exercises 13 fixed height probes and four horizontal shutter and wall probes
at every distance, both archival inputs, distinct packed checksums for
both structures, four eligible car positions, yard and threshold
clearance. The setback apron has six ordinary parking spaces, two
mobility spaces and a hatched transfer aisle 3.34 m wide. Marker
positions are traced from the same aerial at ground level. Keep the
two mobility spaces, the aisle and the pedestrian apron clear. Of
3,621 mapped route probes, 290 on the southern return and 67 on the
eastern drive were formerly inside the footprint. All clear it now.
