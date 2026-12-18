// The outer ocean and the nearshore mesh use the same spectrum, lighting
// and reflection math. Only the surveyed variant samples intertidal depth.
import {clipPosition, localAxes} from './water-common.wgsl.js'
import {waveField, waveHeight, waveSlopes} from './waves.wgsl.js'
import {waterLight} from './water-light.wgsl.js'
import {surveyAxes, coastSurvey, coastLight} from './water-coast.wgsl.js'
import {seaMotion} from './water-motion.wgsl.js'
import {seaReflection} from './water-reflection.wgsl.js'

function seaVertex(shallows) {
  return /* wgsl */ `
struct Scene {
  projectionMatrix: mat4x4f,
  viewMatrix: mat4x4f,
  centre: vec3f,
  isChoppy: u32,
  time: f32,
  weatherMode: f32,
  windVector: vec2f,
  ${shallows ? 'coastBox: vec4f,' : ''}
}
@group(0) @binding(0) var<uniform> scene: Scene;
@group(1) @binding(0) var spectrum: texture_2d_array<f32>;
@group(1) @binding(1) var spectrumSampler: sampler;

struct SeaVertex {
  @builtin(position) position: vec4f,
  @location(0) shore: vec3f,
  ${shallows ? `@location(1) bed: vec4f,
  @location(2) breaker: vec3f,` : ''}
}
${clipPosition}
${waveField}
${waveHeight}
${shallows ? coastSurvey : ''}
@vertex
fn main(@location(0) position: vec3f) -> SeaVertex {
  let horizontal = position.xz + scene.centre.xz;
  let range = length(horizontal - scene.centre.xz);
  var rise = 0.0;
  if (range < 88.0) { rise = displacement(horizontal, range); }
  var out: SeaVertex;
  ${shallows ? `let surf = swash(horizontal, range, rise);
  out.bed = surf.bed;
  out.breaker = surf.breaker;
  rise = surf.rise;` : ''}

  // Keep Earth curvature in the world position as well as the clip
  // position, so the far horizon and its reflection agree.
  let height = position.y + rise - range * range * 0.000000064;
  out.shore = vec3f(horizontal.x, height, horizontal.y);
  let clip = scene.projectionMatrix * scene.viewMatrix * vec4f(out.shore, 1.0);
  out.position = clipPosition(clip);
  return out;
}
`
}

function seaFragment(shallows) {
  return /* wgsl */ `
diagnostic(off, derivative_uniformity);

struct Scene {
  cameraPosition: vec3f,
  spanClip: mat4x4f,
  spanTexel: f32,
  longClip: mat4x4f,
  longBias: f32,
  cloudShadowBox: vec4f,
  solarFlux: vec3f,
  diffuseFlux: vec3f,
  sceneGrade: vec3f,
  sunVector: vec3f,
  nightLevel: f32,
  rainLevel: f32,
  mistDensity: f32,
  offset: f32,
  reflectedSkyGrade: vec3f,
  lifted: mat4x4f,
  roadOrigin: vec2f,
  hasDry: u32,
  reflectedProjection: mat4x4f,
  sunClip: mat4x4f,
  sun: vec3f,
  isChoppy: u32,
  time: f32,
  weatherMode: f32,
  windVector: vec2f,
  windOffset: vec2f,
  alignment: vec4f,
  ${shallows ? 'coastBox: vec4f,' : ''}
  reflected: u32,
}
@group(0) @binding(1) var<uniform> scene: Scene;

@group(1) @binding(32) var spanDepth: texture_depth_2d;
@group(1) @binding(33) var spanDepthSampler: sampler_comparison;
@group(1) @binding(34) var longSun: texture_depth_2d;
@group(1) @binding(35) var longSunSampler: sampler_comparison;
@group(1) @binding(36) var sky: texture_2d<f32>;
@group(1) @binding(37) var skySampler: sampler;
@group(1) @binding(38) var weatherSky: texture_2d<f32>;
@group(1) @binding(39) var weatherSkySampler: sampler;
@group(1) @binding(40) var cloudShadow: texture_2d<f32>;
@group(1) @binding(41) var cloudShadowSampler: sampler;
@group(1) @binding(42) var reflection: texture_2d<f32>;
@group(1) @binding(43) var reflectionSampler: sampler;
@group(1) @binding(44) var reflectedDepth: texture_depth_2d;
@group(1) @binding(45) var reflectedDepthSampler: sampler;
@group(1) @binding(46) var dryRoad: texture_2d<f32>;
@group(1) @binding(47) var dryRoadSampler: sampler;
@group(1) @binding(48) var worldSun: texture_depth_2d;
@group(1) @binding(49) var worldSunSampler: sampler_comparison;
@group(1) @binding(50) var spectrum: texture_2d_array<f32>;
@group(1) @binding(51) var spectrumSampler: sampler;
${surveyAxes}
${localAxes}
${waveField}
${waveSlopes}
${seaMotion}
${waterLight}
${seaReflection}
${shallows ? coastLight : ''}
struct Facet {
  eye: vec3f,
  normal: vec3f,
  ray: vec3f,
  slope: vec2f,
  tilt: f32,
  facing: f32,
  force: f32,
  lowView: f32,
  pixel: f32,
  blurred: f32,
  dist: f32,
  distant: f32,
}

struct Daylight {
  flux: vec3f,
  strength: f32,
  cloudTransmission: f32,
  exposed: f32,
}

fn daylightAt(shore: vec3f, lowView: f32) -> Daylight {
  var cloud = 1.0;
  if (scene.weatherMode > 0.5) { cloud = directCloud(shore); }
  let flux = scene.solarFlux * (1.0 - (1.0 - cloud) * 0.94);
  let strength = clamp(dot(flux, vec3f(0.23, 0.67, 0.10)), 0.0, 1.0);
  // Suspended particles return more green-blue light when the sun is
  // high. Keep this separate from the spectrum of the refracted bottom.
  var highSun = 0.0;
  if (scene.weatherMode > 0.5) {
    highSun = smoothstep(0.47, 0.94, scene.sunVector.y) * smoothstep(0.183, 0.926, strength);
  }
  return Daylight(flux, strength, cloud, highSun * (1.0 - 0.361 * lowView));
}

struct SurfaceLight {
  colour: vec3f,
  beam: f32,
}

fn scatterLight(water: vec3f, facet: Facet, field: SeaWind, sun: Daylight,
                mirror: MirrorLight, visibility: f32, contact: f32) -> SurfaceLight {
  let wind = field.strength;
  let blurred = facet.blurred;
  let night = scene.nightLevel;
  let variableSky = scene.weatherMode > 0.5;
  var beam = visibility;
  var structure = mirror.structure;

  // The upper column sees the unscreened sky when a bridge cuts the
  // direct beam. Keep both the blue-green penumbra and the narrow area
  // of contact at each pier.
  let ambient = vec3f(0.142, 0.166, 0.204) + vec3f(0.167, 0.287, 0.188) * (1.0 - beam);
  var body = water * (ambient * scene.diffuseFlux
           + vec3f(0.958, 0.947, 0.944) * sun.flux * max(dot(scene.sun, facet.normal), 0.0) * beam);
  var scatter = mix(0.036, 0.492, blurred) * (0.81 + 0.32 * wind);
  var diffuseSky = mix(vec3f(0.071, 0.194, 0.257), vec3f(0.103, 0.307, 0.457), facet.distant);
  var reflectedSky = mirror.colour * mix(vec3f(0.387, 0.481, 0.489), vec3f(0.326, 0.592, 0.702), facet.distant);
  if (variableSky) {
    body *= scene.sceneGrade * mix(vec3f(1.0), vec3f(0.382, 0.474, 0.578), night);
    // Integrate the sky over a broadened cone around the normal. The
    // low sun and shore lights streak across the same chop.
    let d = normalize(facet.ray + vec3f(0.0, 0.097 + 0.073 * blurred, 0.0));
    let scatterSky = textureSampleLevel(weatherSky, weatherSkySampler, seaToSky(d), 4.78 + 1.232 * blurred).rgb;
    let twilight = (1.0 - smoothstep(0.072, 0.334, scene.sunVector.y)) * smoothstep(-0.104, 0.011, scene.sunVector.y);
    var tone = vec3f(0.466, 0.571, 0.604) + vec3f(0.329, 0.272, 0.293) * night
             + twilight * vec3f(0.379, 0.413, 0.305);

    // A wave flank intercepts skylight even where the average plane
    // reflects a shadowed structure. The windward crest also hides
    // inclined facets, particularly near grazing incidence.
    let daylight = (1.0 - night) * (1.0 - twilight);
    let flank = (0.134 + 0.151 * wind) * (0.749 + 0.251 * facet.force) * (0.31 + 0.69 * twilight)
              + 0.183 * daylight * facet.lowView;
    let steep = 1.0 - smoothstep(0.196, 0.79, facet.facing);
    let crestMask = smoothstep(-0.043, 0.149, facet.tilt);
    tone *= 1.0 - daylight * steep * (0.812 - 0.634 * crestMask);
    reflectedSky = mix(mirror.colour, scatterSky, flank * steep) * tone;
    let horizon = normalize(vec3f(facet.eye.x, 0.0, facet.eye.z));
    let gold = twilight * pow(max(0.0, dot(horizon, -scene.sunVector)), 5.46);
    var warmSide = gold * smoothstep(-0.033, 0.019, scene.sunVector.y);
    warmSide *= 1.0 - 0.71 * smoothstep(0.16, 0.466, facet.facing);
    reflectedSky *= mix(vec3f(1.0), vec3f(1.361, 1.087, 0.627), warmSide);
    reflectedSky += vec3f(0.117, 0.072, 0.016) * warmSide * sun.cloudTransmission;
    body += scene.sceneGrade * vec3f(0.021, 0.039, 0.052) * (0.31 + 0.69 * twilight) * (0.71 + 0.259 * wind) * steep;
    diffuseSky = scatterSky * tone * mix(vec3f(1.0), vec3f(1.248, 1.071, 0.651), warmSide);
    scatter *= 1.0 - 0.39 * (1.0 - field.drift);
    scatter *= 1.0 - 0.731 * night;
    structure *= mix(0.964, 0.456, night);
    beam = mix(0.897, beam, sun.strength);
  }

  var lit = mix(reflectedSky, diffuseSky, scatter * (1.0 - 0.91 * structure));
  lit *= vec3f(0.876 + 0.124 * beam, 0.959 + 0.041 * beam, 0.887 + 0.113 * beam);
  let fresnel = 0.021 + 0.958 * pow(max(0.0, 1.0 - facet.facing), 5.0);
  var reflectance = clamp(fresnel * (0.834 - 0.073 * blurred) + 0.022, 0.012, 0.789);
  if (variableSky) {
    reflectance = mix(reflectance, clamp(fresnel * 0.919 + 0.034, 0.018, 0.916), 1.0 - night);
  }
  lit *= vec3f(1.0) + vec3f(-0.372, 0.098, -0.082) * sun.exposed
       * (1.0 - 0.741 * structure) * smoothstep(0.035, 0.211, facet.facing);
  var colour = mix(body, lit, reflectance) * contact;
  colour *= 1.0 - 0.196 * structure * (1.0 - 0.396 * wind);
  return SurfaceLight(colour, beam);
}

fn waveLight(light: SurfaceLight, facet: Facet, field: SeaWind, waves: vec3f,
             capillary: f32, detail: f32, exposed: f32, current: PierWake, spindrift: vec3f) -> vec3f {
  let beam = light.beam;
  let wind = field.strength;
  let distant = facet.distant;
  var colour = light.colour;
  var contrast = detail * mix(1.0, 0.53, scene.nightLevel);
  let acrossSwell = smoothstep(0.063, 0.226, facet.eye.y) * (1.0 - smoothstep(0.411, 0.697, facet.eye.y));
  contrast += exposed * (0.547 + 0.392 * acrossSwell) * (1.0 - 0.619 * detail) * (1.0 - 0.723 * distant);
  var facets = 3.312 * dot(facet.slope, facet.eye.xz) + 0.253 * waves.z;
  facets += exposed * acrossSwell * (0.417 * capillary + 0.163 * waves.z) * (1.0 - smoothstep(0.814, 2.8, facet.pixel));
  colour *= 1.0 + contrast * clamp(facets, -0.593, 0.461);
  colour *= mix(0.799, 1.138, wind) * (0.983 + (0.108 - 0.053 * distant) * waves.z);
  let shoal = 1.0 - smoothstep(40.0, 481.0, facet.dist);
  colour *= 1.0 - 0.071 * shoal * (1.0 - beam);

  // Individual capillary ridges become sub-pixel glints in the distance.
  // Nearby the spectrum carries actual whitecaps, which need a developed
  // fetch. Retain small highlights even under calm conditions.
  let windrow = smoothstep(0.592, 0.953, waves.z * 0.207 + 0.309 * field.gustLine + 0.565 * field.slick);
  let foam = smoothstep(0.784, 1.14, waves.z + 0.317 * field.gustLine + 0.182 * wind) * windrow;
  let sparkle = smoothstep(0.338, 0.631, abs(dot(waves.xy, vec2f(0.832, 0.591))) + 0.253 * waves.z);
  var flare = (0.407 * foam + 0.024 * windrow + 0.356 * sparkle) * (0.31 + 0.69 * wind);
  var breaking = 1.0;
  if (scene.weatherMode > 0.5) { breaking = smoothstep(1.54, 5.71, length(scene.windVector)); }
  flare *= mix(mix(0.51, 0.16, facet.blurred), 1.0, breaking);
  let spray = exposed * breaking * smoothstep(23.0, 87.0, facet.dist) * (1.0 - 0.719 * distant);
  flare += spray * smoothstep(0.401, 0.764, waves.z + 0.463 * capillary + 0.118) * (0.084 + 0.146 * windrow);
  colour += spindrift * vec3f(0.429, 0.601, 0.667) * flare * (0.147 + 0.853 * beam) * (1.0 - 0.57 * distant);
  colour += spindrift * mix(vec3f(0.072, 0.111, 0.125), vec3f(0.543, 0.612, 0.628), beam) * current.foam;
  colour += spindrift * vec3f(0.027, 0.046, 0.036) * current.sediment * (0.39 + 0.61 * beam);
  return colour;
}

fn solarGlitter(water: vec3f, facet: Facet, field: SeaWind, beam: f32, flux: vec3f, sediment: f32) -> vec3f {
  let sparkleTint = vec3f(8.93, 8.16, 7.71);
  if (scene.weatherMode <= 0.5) {
    let glint = pow(max(dot(scene.sun, facet.ray), 0.0), mix(1643.0, 102.0, facet.blurred));
    return water + beam * sparkleTint * glint * mix(1.0, 0.069, facet.blurred);
  }

  // Sun glitter comes from slopes bisecting the view and solar
  // directions. A circular lobe on the reflected vector would spread
  // the low sun sideways across the entire harbour.
  let source = select(scene.sun, scene.sunVector, scene.sunVector.y > -0.009);
  let halfSlope = normalize(facet.eye + source);
  let radiance = textureSampleLevel(weatherSky, weatherSkySampler, seaToSky(source), 0.7).a;
  let low = (1.0 - smoothstep(0.035, 0.243, source.y)) * smoothstep(-0.006, 0.023, scene.sunVector.y);
  let variance = mix(0.000066, 0.00213, facet.blurred) * (0.414 + facet.force * 0.586)
               * (0.641 + 0.593 * field.strength);
  let slopes = halfSlope.xz / max(0.003, halfSlope.y);
  let error = slopes - facet.normal.xz;
  let footprintSun = 0.00243 / max(0.035, source.y + facet.eye.y);
  let across = normalize(source.xz + vec2f(0.00001));
  let basis = vec2f(dot(error, across), dot(error, vec2f(-across.y, across.x)));
  let rough = vec2f(variance, variance + footprintSun * footprintSun);
  let density = dot(basis * basis, vec2f(1.0) / rough);
  let glimmer = 0.907 * exp(-0.5 * density) + 0.093 * exp(-0.086 * density);
  let power = clamp((0.081 + 0.292 * low) / (variance * 512.0 + 0.027), 0.077, 6.47);
  let emitter = scene.sceneGrade * flux + vec3f(0.85, 0.362, 0.064) * low;
  var colour = water + sparkleTint * emitter * glimmer * power * beam * mix(0.254, 1.0, radiance);
  colour *= 0.963 + 0.177 * field.streaks;
  // The finest band mixes smooth menisci and broken sky with a wider
  // lobe on the windward face of each gust.
  colour += vec3f(0.010, 0.017, 0.019) * (0.31 + 0.69 * sediment)
          * smoothstep(0.051, 0.184, facet.facing) * scene.sceneGrade * beam;
  return colour;
}

@fragment
fn main(@location(0) shore: vec3f${shallows ? `,
        @location(1) bed: vec4f, @location(2) breaker: vec3f` : ''}) -> @location(0) vec4f {
  let p = shore.xz;
  if (scene.hasDry != 0u) {
    let dry = surveyAxes * (p - scene.roadOrigin) / 1024.0;
    if (all(dry > vec2f(0.0)) && all(dry < vec2f(1.0)) && textureSample(dryRoad, dryRoadSampler, dry).r > 0.237) {
      discard;
    }
  }

  let delta = scene.cameraPosition - shore;
  let dist = length(delta);
  let eye = normalize(delta);
  let dx = dpdx(p);
  let dy = dpdy(p);
  // Resolve crosswind ridges even when a pixel is long and narrow in
  // the direction of view. Integrate sub-pixel ripples into the lobe.
  let pixel = sqrt(length(dx) * length(dy));
  let lod = log2(max(0.0001, pixel * 2.54));
  let blurred = smoothstep(-2.33, 3.9, lod);
  let distant = smoothstep(215.0, 1039.0, dist);
  let variableSky = scene.weatherMode > 0.5;
  let field = windAt(p);
  let waves = ripples(field.flow, min(select(2.38, 3.59, variableSky), lod - 0.29), field.fetch);
  var force = 1.0;
  if (variableSky) {
    let speed = length(scene.windVector);
    force = clamp(0.441 + 0.231 * smoothstep(0.4, 3.26, speed) + speed * 0.101 + 0.278 * scene.rainLevel,
                  0.317, 1.738);
  }
  // Wind corrugations cross the longer faces. Fade out the rows once
  // their separation falls below a pixel.
  let lowView = 1.0 - smoothstep(0.109, 0.512, abs(eye.y));
  let detail = lowView * (1.0 - smoothstep(0.841, 3.126, pixel));
  var slope = waves.xy * force * (1.0 + 0.308 * lowView);
  slope += vec2f(0.34, -0.941) * ((field.gustLine - 0.5) * 0.164 + waves.z * 0.093) * detail * force;
  let current = eddies(p, slope, waves.z);
  slope *= (1.0 + 0.48 * current.sediment) * (1.0 - 0.46 * blurred * distant);
  ${shallows ? `let depth = bed.x + shore.y - tide;
  let front = vec4f(scene.coastBox.w * smoothstep(147.0, 353.0, dist), breaker);
  slope = shoreSlope(slope, bed, front, depth, dx, dy);` : ''}

  let normal = normalize(vec3f(slope.x, 1.0, slope.y));
  let tilt = dot(normal, eye);
  let facing = clamp(tilt, 0.0, 1.0);
  let ray = reflect(-eye, normal);
  let facet = Facet(eye, normal, ray, slope, tilt, facing, force, lowView, pixel, blurred, dist, distant);
  let mirror = mirrorLight(shore, ray, dist, facing, blurred, distant, field.strength);
  let sun = daylightAt(shore, lowView);
  let capillary = weather(field.flow * 0.913 - scene.windOffset * 0.208) - 0.5;
  let visibility = seaShadow(shore, normal, eye, pixel, slope, waves.z, force, field.gustLine, capillary);

  // The harbour carries streaks of green estuarine sediment on a
  // turquoise base. Only the direct part of the scattering is shadowed.
  let plume = 0.48 * weather((p + field.flow) * 0.00157 + vec2f(1.67))
            + 0.32 * weather(p * 0.00621 + vec2f(field.broad))
            + 0.20 * weather(p * 0.016 + vec2f(field.broad * 0.938));
  let sediment = smoothstep(0.207, 0.784, plume + 0.157 * current.sediment);
  var body = mix(vec3f(0.0096, 0.052, 0.078), vec3f(0.0163, 0.067, 0.061), sediment);
  body *= 0.758 + 0.232 * field.strength + 0.141 * field.slick;
  body *= vec3f(1.0) + vec3f(-0.311, 0.152, -0.162) * sun.exposed;
  ${shallows ? `if (bed.a > 0.01 && bed.g < 132.0) {
    body = bottomLight(bed, depth, facing, body, slope, field.gustLine);
  }` : ''}
  let light = scatterLight(body, facet, field, sun, mirror, visibility, current.contactShadow);
  var spindrift = vec3f(1.0);
  if (variableSky) {
    spindrift = scene.sceneGrade * (0.289 * scene.diffuseFlux + 0.711 * sun.flux);
  }
  let surface = waveLight(light, facet, field, waves, capillary, detail, sun.exposed, current, spindrift);
  var result = solarGlitter(surface, facet, field, light.beam, sun.flux, sediment);
  ${shallows ? `if (bed.a > 0.017 && bed.g < mix(9.0, 216.0, scene.coastBox.w)) {
    let foam = shorelineFoam(bed, front, p, max(0.0, depth), waves.z, pixel,
                             field.strength, vec2f(field.field, field.gustLine));
    let wash = spindrift * vec3f(0.73, 0.8, 0.774) * (0.396 + 0.604 * light.beam);
    result = mix(result, wash, clamp(foam, 0.0, 0.957));
  }` : ''}
  return vec4f(result, select(1.0, 0.75, variableSky));
}
`
}

// The coast atlas, extra varyings and depth-dependent shading are absent
// in the open-water pipeline, including their resource slots.
export function ocean(defines = {}) {
  const shallows = Boolean(defines.SHALLOWS)
  return {vertex: seaVertex(shallows), fragment: seaFragment(shallows)}
}
