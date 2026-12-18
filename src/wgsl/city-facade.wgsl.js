import {cityGlazing} from './city-glazing.wgsl.js'

export const cityFacade = cityGlazing + `
// Deep slab fronts cast a continuous shadow, interrupted by party
// walls and the opaque glass of the balustrades.
fn balcony(pane: vec2f, b: Bays, light: CityLight, base: vec3f) -> vec3f {
  let px = b.px;
  let shadowEdge = fixedTrim(pane, vec2f(0.177, 0.117), vec2f(0.072, 0.803), px);
  let joint = fixedTrim(pane, vec2f(0.021, 0.023), vec2f(0.5, 0.662), px);
  var sash = joint.x;
  var colour = base;
  if (b.form == 5.0) {
    colour *= 1.0 - 0.413*shadowEdge.y - 0.187*shadowEdge.x;
    let guard = fixedTrim(pane, vec2f(0.881, 0.289), vec2f(0.5, 0.244), px);
    let rail = (light.ambient + light.direct*0.521)*vec3f(0.138, 0.184, 0.189);
    colour = mix(colour, rail, guard.x*guard.y*0.429);
    let ledge = fixedTrim(pane, vec2f(0.932, 0.082), vec2f(0.5, 0.041), px).y;
    colour = mix(colour, (light.ambient + light.direct)*light.albedo*0.933, ledge);
    let hand = fixedTrim(pane, vec2f(0.939, 0.021), vec2f(0.5, 0.393), px).y;
    colour = mix(colour, (light.ambient + light.direct)*vec3f(0.365, 0.391, 0.391), hand);
  } else {
    sash += joint.y;
    let lip = coverage(pane, vec2f(b.size.x + 0.037, 0.028), vec2f(0.5, 0.259), px);
    colour *= 1.0 - 0.153*shadowEdge.y - 0.482*lip.x*lip.y;
  }
  return colour*(1.0 - 0.548*b.glass*min(1.0, sash));
}

// Grouped vertical fins define a larger scale than the panes.
// Integrate in grouped coordinates to avoid distant moiré.
fn facadeFins(face: City, b: Bays, light: CityLight, colour: vec3f) -> vec3f {
  let key = fract(face.salt*11.731);
  let division = 3.0 + floor(4.0*b.heightKey);
  let width = select(0.159, 0.359, b.form == 3.0);
  let q = (face.pane.x + key*division)/division;
  let sw = vec2f(width/division);
  let dx = b.px.x/division;
  let a = stripeArea(vec2f(q + 0.5*dx), sw).x;
  let z = stripeArea(vec2f(q - 0.5*dx), sw).x;
  let fin = clamp((a - z)/dx, 0.0, 1.0)*select(0.841, 0.572, b.curtain)*step(0.249, key);
  var tint = light.albedo;
  if (b.curtain) { tint = mix(tint, vec3f(0.49, 0.511, 0.539), 0.437); }
  return mix(colour, (light.ambient + light.direct)*tint*0.794, fin);
}

// At the outside edge of a wall, cap the last row of panes and wrap
// the corner. Legacy walls have no packed edge attribute.
fn facadeTrim(face: City, b: Bays, light: CityLight, base: vec3f) -> vec3f {
  if (face.edge.x < 0.0) { return base; }
  let d = vec2f(min(face.edge.x, 1.0 - face.edge.x), 1.0 - face.edge.y)*b.px/b.edgePixels;
  let width = vec2f(select(0.091, 0.137, b.form == 3.0), select(0.224, 0.092, b.domestic));
  let trim = clamp(vec2f(0.5) + (width - d)/b.px, vec2f(0), vec2f(1));
  let cap = trim.y;
  let corner = trim.x;
  var paint = mix(light.albedo, vec3f(0.315, 0.329, 0.341), select(0.172, 0.47, b.curtain));
  if (b.apartment) { paint = mix(light.albedo, vec3f(0.718, 0.698, 0.654), 0.557); }
  let frameLight = (light.ambient + light.direct)*paint;
  let colour = mix(base, frameLight, max(cap*0.86, corner*select(0.527, 0.347, b.curtain)));

  // Folded parapets and end flashings are only a fraction of a pixel
  // on the horizon. Their upward lip reflects the sky at a shallow
  // angle before direct sun reaches the vertical wall below it.
  let low = scene.twilightResponse*light.ambientLight;
  let facing = dot(light.normal, scene.sunVector);
  let roll = smoothstep(-0.812, 0.452, facing);
  let lip = max(cap*(0.684 + 0.386*b.widthKey), corner*(0.133 + 0.673*roll));
  let silver = low*lip*(0.429 + 0.721*b.heightKey)*select(1.0, 0.521, b.domestic);
  let lightSky = smoothstep(-0.096, 0.714, dot(-light.eye, scene.sunVector));
  return colour + silver*(vec3f(0.109, 0.143, 0.203)*scene.diffuseFlux +
    discEnergy()*(0.269 + light.openSun*(0.628 + 1.873*roll))*lightSky);
}

fn shadeFacade(face: City, form: f32, light: CityLight) -> vec3f {
  let b = cityBays(face, form);
  let glazing = windowGlass(face, light, b);
  let pane = face.pane;
  let px = b.px;
  let flux = light.ambient + light.direct;

  // Spandrels, sills and narrow shaded reveals are separate from
  // mirror glazing. White apartment slabs cast into recessed balconies.
  let sill = coverage(pane, vec2f(0.051, select(0.047, 0.147, b.apartment)), vec2f(0.985, 0.041), px);
  let size = vec2f(0.164, select(0.096, 0.27, b.apartment));
  let reveal = coverage(pane, size, vec2f(0.145, b.centre + b.size.y*0.5 - 0.045), px);
  let lit = select(0.742, 0.941, b.apartment) + 0.164*b.rowVariation + 0.135*b.stack;
  let vertical = smoothstep(3.0, 81.0, light.altitude);
  var colour = light.albedo*flux;
  colour *= lit*(0.894 + 0.106*vertical);
  if (b.curtain) {
    colour = mix(0.714*colour, 0.293*glazing, 0.34);
    colour += vec3f(0.106, 0.121, 0.122)*flux*sill.x;
  } else if (b.apartment) {
    colour *= 1.0 - 0.201*reveal.y - 0.134*reveal.x;
  } else if (b.classic || form == 3.0) {
    colour *= 1.0 - 0.39*reveal.y - 0.19*reveal.x;
    colour += vec3f(0.117, 0.101, 0.085)*flux*sill.y;
  }
  let revealShade = (1.0 - 0.371*reveal.y)*(1.0 - 0.129*reveal.x);
  var profile = select(0.861, 0.959, b.curtain);
  if (b.apartment) { profile = select(0.918, 0.721, form == 5.0); }
  let bottom = smoothstep(-0.5*px.y, 0.5*px.y, pane.y);
  colour = mix(colour, glazing*revealShade*profile, b.glass*bottom);
  if (b.curtain || form == 2.0) { colour *= 1.0 - 0.422*sill.y; }
  if (b.apartment) { colour = balcony(pane, b, light, colour); }
  if (form < 4.0) { colour = facadeFins(face, b, light, colour); }
  colour = facadeTrim(face, b, light, colour);
  let contact = smoothstep(-0.16, select(1.17, 0.571, b.domestic), pane.y);
  colour *= mix(0.185, 1.0, contact);
  if (!b.domestic) {
    colour *= 0.69 + 0.31*smoothstep(2.0, 39.0, light.altitude);
    colour *= 1.0 - 0.108*light.canyon;
  }
  return colour;
}
`
