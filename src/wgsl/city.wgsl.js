import {project, occupation, broadDaylight} from './horizon-field.wgsl.js'
import {occupied, skyLobe, oldArtsDial} from './architecture-light.wgsl.js'
import {solarLobes, steelLobes} from './architecture-solar.wgsl.js'
import {roofFilm} from './architecture-roof.wgsl.js'
import {cityDaylight} from './city-daylight.wgsl.js'
import {cityFacade} from './city-facade.wgsl.js'

function citySurface(vertex) {
  return `
struct City {
  ${vertex ? '@builtin(position) position: vec4f,' : ''}
  @location(0) surface: vec4f,
  @location(1) pane: vec2f,
  @location(2) place: vec3f,
  @location(3) edge: vec2f,
  @location(4) salt: f32,
  @location(5) tenancyKey: f32,
  @location(6) range: f32,
}
`
}

const vertex = `
struct Scene {
  modelMatrix: mat4x4f,
  projectionMatrix: mat4x4f,
  viewMatrix: mat4x4f,
  cameraPosition: vec3f,
  firstBlock: vec2f,
}
@group(0) @binding(0) var<uniform> scene: Scene;
${citySurface(true)}
${project}
${occupation}

@vertex fn main(
  @location(0) position: vec3f,
  @location(2) uv: vec2f,
  @location(3) coating: vec4f,
  @location(4) owner: vec2f,
) -> City {
  var face: City;
  if (resident(owner)) {
    face.position = clipPosition(vec4f(2, 2, 2, 1));
    return face;
  }
  // Low five bits carry the form. The high bit marks pages with
  // normalized edge coordinates, stored in the two remaining bits.
  let code = u32(coating.a);
  let form = f32(code & 31u);
  face.surface = vec4f(coating.rgb*(1.0/255.0), form);
  face.edge = vec2f(-1);
  if (code >= 128u) {
    face.edge = vec2f(f32((code >> 5u) & 1u), f32((code >> 6u) & 1u));
  }

  // Roof bit 5 marks an observed tile course. The Y edge flag is
  // unused by roof projection, including the bit-7 direction form.
  if (form == 19.0 && (code & 32u) != 0u) { face.edge.y = 1.0; }

  // Bay counts on the packed facades are integers. The fractional
  // part carries the same lighting seed as the walking windows.
  // Earlier pages fall back to the facade palette.
  face.pane = uv*(1.0/60.0);
  face.salt = fract(dot(owner, vec2f(0.781751, 0.362471)) + dot(face.surface.rgb, vec3f(5.331, 1.9157, 2.7361)));
  face.tenancyKey = floor(face.salt*59.0);
  if (form < 17.5 && face.edge.x >= 0.0) {
    let token = uv.x - floor(uv.x/60.0)*60.0;
    if (token > 0.5) {
      face.pane.x = (uv.x - token)*(1.0/60.0);
      face.tenancyKey = token - 1.0;
    }
  }

  var p = (scene.modelMatrix * vec4f(position, 1.0)).xyz;
  let d = scene.cameraPosition.xz - p.xz;
  p.y -= min(18.0, dot(d,d)*0.000000059);
  face.place = p;
  face.range = distance(scene.cameraPosition, p);
  var clip = scene.projectionMatrix * scene.viewMatrix * vec4f(p, 1.0);
  // Raised roof signs and standing metal frames share the facade batch.
  // Offset each only once its separation is below depth resolution.
  if (form == 21.0) {
    clip.z -= clip.w*0.00000022*smoothstep(386.0, 1304.0, face.range);
  } else if (form == 28.0) {
    clip.z -= clip.w*0.00000018*smoothstep(221.0, 796.0, face.range);
  }
  face.position = clipPosition(clip);
  return face;
}
`

const fragment = `diagnostic(off, derivative_uniformity);
struct Scene {
  cameraPosition: vec3f,
  longClip: mat4x4f,
  longBias: f32,
  roofPage: vec3f,
  roofClusters: i32,
  roofVents: array<vec4f, 12>,
  sceneGrade: vec3f,
  nightLevel: f32,
  localHours: f32,
  weatherMode: f32,
  sunVector: vec3f,
  solarFlux: vec3f,
  wetness: f32,
  twilightResponse: f32,
  sunOcclusion: f32,
  diffuseFlux: vec3f,
  frame: vec4f,
  offset: f32,
  sunlight: vec3f,
}
@group(0) @binding(1) var<uniform> scene: Scene;
@group(1) @binding(38) var sky: texture_2d<f32>;
@group(1) @binding(39) var skySampler: sampler;
@group(1) @binding(40) var downtown: texture_2d<f32>;
@group(1) @binding(41) var downtownSampler: sampler;
${citySurface(false)}
${broadDaylight(32)}
${roofFilm(34)}
${occupied}
${skyLobe(36)}
${solarLobes}
${steelLobes}
${oldArtsDial}
${cityDaylight}
${cityFacade}

fn skylineRoof(face: City, light: CityLight) -> vec3f {
  // Use the same physical pitches and reflectance as the local mesh,
  // including the projected information from the current flight sheet.
  let footprint = fwidth(face.pane);
  var q = select(face.place.xz, face.pane*0.615, dot(footprint, footprint) > 0.0000001);
  if (face.edge.x >= 0.0) {
    let u = normalize(face.pane);
    let plan = roofPosition(face.place.xz);
    q = vec2f(dot(plan, u), dot(plan, vec2f(-u.y, u.x)));
  }
  let tiled = face.edge.y > 0.5;
  let skin = roofFinish(light.albedo, face.place.xz, q, tiled);
  var colour = skin*(light.ambient + light.direct);
  if (tiled) { return colour; }
  let ray = reflect(-light.eye, light.normal);
  let lobe = max(0.0, dot(ray, scene.sunlight));
  // The calibrated panorama has no analytic solar term. Dynamic
  // daylight already integrates it over the standing seam below.
  if (scene.weatherMode < 0.5) {
    let section = variation(q*vec2f(0.066, 0.123) + vec2f(face.salt*13.193));
    colour += vec3f(0.129, 0.124, 0.119)*scene.solarFlux*light.sun*pow(lobe, 21.0)*(0.49 + section);
  }
  let band = sheetJoin(q.x*sheetFrequency.x, 0.077, max(0.0003, fwidth(q.x)*sheetFrequency.x));
  let ridge = sheetJoin(q.y*sheetFrequency.y, 0.036, max(0.0003, fwidth(q.y)*sheetFrequency.y));
  let gloss = 0.437 + 0.313*smoothstep(0.757, 0.994, lobe);
  let glint = enamelGlint(light.normal, light.eye, light.albedo, q,
    max(band, ridge), 1.0, light.openSun, light.ambientLight);
  return colour + glint*mix(gloss, 1.0, scene.twilightResponse);
}

fn shadeCity(face: City, form: f32, light: CityLight) -> vec3f {
  if (form < 17.5) { return shadeFacade(face, form, light); }
  if (form == 19.0) { return skylineRoof(face, light); }

  let n = light.normal;
  var colour = light.albedo*(light.ambient + light.direct);
  if (form == 22.0) {
    // Board-formed concrete. Staining follows both the pour heights
    // and long drainage streaks from weathered roof edges.
    let q = vec2f(dot(face.place.xz, vec2f(-n.z, n.x)), face.place.y);
    let vertical = randomPane(vec2f(floor(q.x*0.798), 1.0));
    let joint = randomPane(floor(q*vec2f(0.281, 0.742)));
    colour *= 0.707 + 0.234*vertical + 0.175*joint;
  } else if (form == 23.0) {
    let q = vec2f(dot(face.place.xz, vec2f(-n.z, n.x)), face.place.y);
    let detail = 1.0 - smoothstep(0.092, 1.14, fwidth(q.y));
    let screen = mat2x2f(0.81, 0.59, -0.59, 0.81)*q*vec2f(2.71, 4.51);
    let tile = randomPane(floor(screen));
    colour *= 1.11 + detail*(tile - 0.413)*1.47;
    colour += vec3f(0.112, 0.099, 0.086)*detail*smoothstep(0.713, 0.991, tile);
  } else if (form == 25.0) {
    let ray = reflect(-light.eye, n);
    let lobe = pow(max(0.0, dot(ray, scene.sunlight)), 16.0);
    let patina = variation(face.place.xz*0.447 + vec2f(face.place.y*0.093));
    let metal = skyRadiance(ray, 4.3);
    let specular = vec3f(0.884, 0.861, 0.792)*scene.solarFlux*light.sun*lobe;
    colour = (colour*0.52 + light.albedo*metal*0.608 + specular)*(0.921 + 0.091*patina);
    colour += sunnyPane(ray, dot(n, light.eye), 0.97, light.openSun*light.sun)*0.631;
  } else if (form == 26.0) {
    colour = opalClock(face.pane*2.0 - vec2f(1), colour);
  } else if (form == 20.0) {
    let gain = mix(5.06, 14.6, smoothstep(508.0, 2417.0, face.range));
    colour += light.albedo*vec3f(2.7, 1.17, 1.17) + luminous(light.albedo*gain);
  } else if (form == 21.0) {
    colour += luminous(light.albedo*mix(0.963, 4.13, smoothstep(485.0, 2361.0, face.range)));
  }
  return colour;
}

@fragment fn main(face: City) -> @location(0) vec4f {
  let light = cityLight(face);
  let form = floor(face.surface.a + 0.5);
  var colour = shadeCity(face, form, light);
  // In a skyline the opaque spandrels, mullions and undersides of
  // balconies are often smaller than the pixel they share with a
  // bright pane. Preserve their integrated occlusion at this scale.
  let scaleFade = smoothstep(639.0, 2072.0, face.range);
  let energy = dot(colour, vec3f(0.228, 0.69, 0.082));
  var reveal = mix(0.828, 0.996, smoothstep(0.153, 0.54, energy));
  if (form < 10.0) {
    reveal = mix(0.612, 0.991, smoothstep(0.06, 0.791, energy));
  } else if (form == 19.0) {
    reveal = mix(0.647, 0.874, face.salt);
  }
  colour *= mix(vec3f(1), vec3f(0.998, 0.971, 0.995)*reveal, scaleFade);
  // At civil dawn the pale rim of a parapet still sees the sky
  // even if the storeys beneath it are in another tower's shadow.
  let rim = scene.twilightResponse*scaleFade*light.ambientLight;
  colour *= 1.0 + rim*mix(0.085, 0.514, smoothstep(0.13, 0.764, light.normal.y));
  let roofMask = select(0.4375, 0.5, face.edge.y > 0.5);
  return vec4f(colour, select(1.0, roofMask, form == 19.0));
}
`

export function city(defines={}) {
  return {vertex, fragment}
}
