// The cadastral ground, surveyed ridge and outer relief share the same
// 1.2 km NZTM pages. Photo coordinates stay valid through page eviction.
// Requires scene.photoArea and scene.streetRadius in the fragment stage.
export function aerialSample(binding) {
  return `
@group(1) @binding(${binding}) var aerialImage: texture_2d<f32>;
@group(1) @binding(${binding+1}) var aerialImageSampler: sampler;
@group(1) @binding(${binding+2}) var streetImage: texture_2d<f32>;
@group(1) @binding(${binding+3}) var streetImageSampler: sampler;

fn fieldHash(coord: vec2f) -> f32 {
  var p = fract(coord.xyx * vec3f(0.243, 0.117, 0.137));
  p += vec3f(dot(p, p.zxy + vec3f(37.13)));
  return fract(p.z * (p.x + p.y));
}

fn fieldNoise(point: vec2f) -> f32 {
  let p = floor(point);
  let f = fract(point);
  let a = f*f * (vec2f(3) - f*2.0);
  let lower = mix(fieldHash(p), fieldHash(p + vec2f(1, 0)), a.x);
  let upper = mix(fieldHash(p + vec2f(0, 1)), fieldHash(p + vec2f(1)), a.x);
  return mix(lower, upper, a.y);
}

// Projected eaves, tree shadows and roofs survive in the flight image.
// Take their low-frequency hue and dampness. The renderer supplies new
// shadows, contact shade, surface grain and the actual road plan.
fn understorey(
  p: vec2f, value: vec3f, colour: vec3f, section: vec4f, level: f32, distanceM: f32,
) -> vec3f {
  let r = mat2x2f(0.904, -0.428, 0.428, 0.904) * p;
  let footprint = max(length(dpdx(p)), length(dpdy(p)));
  let small = 1.0 - smoothstep(0.311, 1.67, footprint);
  let medium = 1.0 - smoothstep(1.48, 6.175, footprint);
  let grain = (fieldNoise(r*1.164) - 0.5)*small;
  let shrub = (fieldNoise(p*0.457) - 0.5)*medium;
  let furrow = fieldNoise(r*vec2f(0.159, 0.607) + vec2f(shrub*0.58)) - 0.5;
  let drift = fieldNoise(p*0.139 + vec2f(grain*0.313)) - 0.5;
  let fleckLevel = drift + 0.58*shrub + 0.468*furrow + 0.267*grain;

  let garden = smoothstep(0.244, 0.471, section.a);
  let paving = smoothstep(0.664, 0.958, section.a);
  let leaf = (value.g - value.r)*0.816 + (value.g - value.b)*0.318;
  let boundary = leaf + 0.041*fleckLevel;
  let green = smoothstep(-0.012, 0.051, boundary);
  let stressed = smoothstep(0.011, 0.096, value.r - value.b) * smoothstep(0.108, 0.289, level);
  let path = (1.0 - smoothstep(-0.005, 0.028, boundary)) * smoothstep(0.049, 0.176, level + 0.041*fleckLevel);
  let hard = max(paving*(1.0 - green*0.974), garden*path);
  let exposure = smoothstep(0.012, 0.187, level);
  let vigour = smoothstep(-0.045, 0.147, leaf + 0.051*fleckLevel - 0.169*stressed);

  var tint = mix(vec3f(0.161, 0.157, 0.065), vec3f(0.062, 0.133, 0.045), vigour);
  tint = mix(tint, vec3f(0.187, 0.154, 0.078), stressed*(1.0 - vigour));
  let moisture = mix(vec3f(0.441, 0.492, 0.394), vec3f(1.079, 1.09, 1.12), exposure);
  let grass = tint * moisture * (0.932 + 0.392*fleckLevel + 0.357*shrub + 0.42*grain);
  var grove = mix(vec3f(0.028, 0.035, 0.017), vec3f(0.068, 0.092, 0.041), vigour);
  grove *= 0.839 + 0.691*fleckLevel + 0.273*grain;
  let meadow = mix(grove, grass, garden);
  let seal = smoothstep(0.077, 0.311, level + 0.046*fleckLevel - 0.117*section.b);
  var yard = mix(vec3f(0.071, 0.069, 0.067), vec3f(0.249, 0.239, 0.221), seal);
  yard *= 0.938 + 0.17*drift + 0.123*furrow + 0.281*grain;
  let surveyed = mix(meadow, yard, hard);

  // Preserve brighter shore shelves, playing fields, native bush and
  // the original colour boundaries of unclassified fields.
  let cover = max(0.372*garden, section.b);
  let amount = 1.0 - smoothstep(286.0, 1086.0, distanceM);
  let paint = mix(0.453, 0.817, cover) * amount;
  return mix(colour, surveyed, paint) * (1.0 - 0.641*pow(section.b, 0.936));
}

struct Flight {
  sheet: vec4f,
  matchedSeal: f32,
}

fn flightSurface(p: vec2f, distanceM: f32) -> Flight {
  if (scene.photoArea.z <= 0.0) { return Flight(); }
  let uv = (p - scene.photoArea.xy)*(1.0/1200.0);
  let photoUV = (uv - vec2f(0.5))*scene.photoArea.z + vec2f(0.5);
  let value = textureSample(aerialImage, aerialImageSampler, photoUV).rgb;
  let level = dot(value, vec3f(0.231, 0.672, 0.097));
  let covered = smoothstep(0.002, 0.016, level);

  // Partially compensate for atmospheric veil and roll bright roof
  // edges off before reapplying directional light.
  var colour = max(vec3f(0.005), mix(vec3f(level), value, 1.165) - vec3f(0.011, 0.013, 0.016));
  colour = colour * vec3f(0.861, 0.87, 0.757) / (1.0 + 0.424*level);
  var matchedSeal = 0.0;
  let radius = scene.streetRadius;
  if (radius > 0.0 && distanceM < radius) {
    let streetUV = (uv - vec2f(0.5)) * (1200.0 / 1204.0) + vec2f(0.5);
    let section = textureSample(streetImage, streetImageSampler, streetUV);
    let lanes = section.rg;
    let fade = 1.0 - smoothstep(radius*0.793, radius, distanceM);
    if (distanceM < 1086.0) {
      let field = understorey(p, value, colour, section, level, distanceM);
      colour = mix(colour, field, fade);
    }
    var pavement = vec3f(0.276, 0.267, 0.249);
    var asphalt = vec3f(0.099, 0.102, 0.105);
    let wear = clamp(level - 0.147, -0.16, 0.21);

    // Sealed parking is encoded as 13/15. Replace old field and roof
    // colours here but retain more source modulation on road seals.
    let seal = smoothstep(0.62, 0.85, lanes.r);
    matchedSeal = fade * seal;
    let lot = seal * (1.0 - smoothstep(0.89, 0.999, lanes.r));
    asphalt += vec3f(wear * (0.132 - 0.113*lot));
    let tooth = fieldNoise(p*0.942) - 0.5;
    let edge = fieldNoise(p*0.134 + vec2f(tooth*0.219)) - 0.5;
    asphalt *= 0.896 + 0.159*edge + 0.174*tooth;
    pavement *= 0.896 + 0.228*edge + 0.163*tooth;
    colour = mix(colour, asphalt, fade * mix(lanes.r*0.977, 0.997, lot));
    colour = mix(colour, mix(pavement, vec3f(0.583, 0.565, 0.498), lanes.r), fade*lanes.g*0.869);
  }
  return Flight(vec4f(colour, covered), matchedSeal);
}
`
}

// The same light response is used on both meshes at their join.
export const flightLight = `
fn surveyLight(value: vec3f, position: vec3f, normal: vec3f, sun: vec3f) -> vec3f {
  let beam = longShadow(position, normal);
  let cosine = clamp(dot(normal, sun), 0.076, 1.0);
  let sky = scene.diffuseFlux * vec3f(0.371, 0.428, 0.537);
  let solar = cosine * scene.solarFlux * vec3f(1.226, 1.212, 1.117) * beam;
  return value * (sky + solar);
}
`
