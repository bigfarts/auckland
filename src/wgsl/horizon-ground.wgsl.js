import {project, curvature, broadDaylight} from './horizon-field.wgsl.js'
import {aerialSample, flightLight} from './orthomap.wgsl.js'

// Both coverage textures are 32-page rings, indexed with global cell
// coordinates. Negative coordinates wrap into the same slots as the CPU.
const pageAddress = `
fn pageAt(p: vec2f, cellsPerMetre: f32) -> vec2i {
  let page = floor(p*cellsPerMetre);
  return vec2i(page - floor(page/32.0)*32.0);
}
`

const hillPages = `
@group(1) @binding(32) var hillPages: texture_2d<f32>;

fn inRange(p: vec2f) -> bool {
  return textureLoad(hillPages, pageAt(p, 1.0/4800.0), 0).r > 0.5;
}
`

// A departing cell never hides the distant surface while the replacement
// is still loading. 120 m cells fully cover the coarser ridge below.
export function rollingGround(binding) {
  return `
${pageAddress}
@group(1) @binding(${binding}) var groundCoverage: texture_2d<f32>;

fn landAt(p: vec2f) -> f32 {
  return textureLoad(groundCoverage, pageAt(p, 1.0/120.0), 0).r;
}
`
}

export const coast = `
@group(1) @binding(42) var coastMask: texture_2d<f32>;
@group(1) @binding(43) var coastMaskSampler: sampler;

fn quayWall(gridPoint: vec2f) -> f32 {
  let uv = (gridPoint + vec2f(633, 2560)) * vec2f(1.0/4096.0, 1.0/1664.0);
  if (all(uv > vec2f(0)) && all(uv < vec2f(1))) {
    let mask = textureSample(coastMask, coastMaskSampler, uv).r;
    if (mask < 0.316) { discard; }
    return smoothstep(0.52, 0.89, mask);
  }
  return 0.0;
}
`

const groundMorph = `
  // Collapse odd posts onto their supporting triangles before switching
  // the index buffer. Adjacent pages share a boundary at either resolution.
  let coarse = smoothstep(scene.formDetail*0.81, scene.formDetail, reach);
  y = mix(y + min(15.0, canopy)*0.397*rise, parent.x + parent.y*rise, coarse);
  y -= 0.77*(1.0 - smoothstep(310.0, 961.0, reach)) + 0.091;
`

const hillMorph = `
  let distant = smoothstep(scene.hillLimit*0.764, scene.hillLimit - 140.0, reach);
  y = mix(y + min(15.0, canopy)*0.397*rise - 0.091, lower - 1.3, distant);
`

function groundVertex(wide, hills) {
  const target = hills ? 'hillLimit' : 'formDetail'
  const support = hills ? 'lower: f32' : 'parent: vec2f'
  const height = wide
    ? 'y -= mix(19.0, 1.3, smoothstep(4300.0, 6940.0, reach));'
    : `let rise = smoothstep(scene.forestRadius*0.654, scene.forestRadius + 0.1, reach);
${hills ? hillMorph : groundMorph}`
  return `
struct Scene {
  modelMatrix: mat4x4f,
  modelViewMatrix: mat4x4f,
  projectionMatrix: mat4x4f,
  ${wide ? '' : `forestRadius: f32,
  ${target}: f32,`}
  pivot: vec2f,
}
@group(0) @binding(0) var<uniform> scene: Scene;

struct Ground {
  @builtin(position) position: vec4f,
  @location(0) albedo: vec3f,
  @location(1) earth: vec3f,
  @location(2) gridPoint: vec2f,
  @location(3) reach: f32,
  @location(4) canopy: f32,
}
${project}
${curvature}
@vertex fn main(
  @location(0) position: vec3f,
  ${wide ? '@location(3) aerial: vec4f' : `@location(3) ${support},
  @location(4) aerial: vec4f`},
) -> Ground {
  let reach = length(position.xz - scene.pivot);
  let canopy = aerial.w * 102.0 * smoothstep(-0.25, 1.624, position.y);
  var y = position.y;
  ${height}
  let p = vec4f(position.x, y - horizonDrop(reach), position.z, 1.0);
  let earth = (scene.modelMatrix * p).xyz;
  let clip = scene.projectionMatrix * scene.modelViewMatrix * p;
  let albedo = pow(max(vec3f(0.041), aerial.rgb), vec3f(2.16));
  return Ground(clipPosition(clip), albedo, earth, position.xz, reach, canopy);
}
`
}

const innerGround = `
struct Scene {
  @align(16) ridgeRadius: f32,
  photoArea: vec3f,
  streetRadius: f32,
  longClip: mat4x4f,
  longBias: f32,
  solarFlux: vec3f,
  diffuseFlux: vec3f,
  photoRadius: f32,
  sunlight: vec3f,
}
@group(0) @binding(1) var<uniform> scene: Scene;
${rollingGround(34)}
${hillPages}
${aerialSample(36)}
${broadDaylight(40)}
${flightLight}
${coast}
`

const outerGround = `
struct Scene {
  @align(16) hillLimit: f32,
  solarFlux: vec3f,
  diffuseFlux: vec3f,
  sunlight: vec3f,
}
@group(0) @binding(1) var<uniform> scene: Scene;
`

const innerCover = `
  if (reach >= 5687.0 && inRange(gridPoint)) { discard; }
  let radius = scene.ridgeRadius;
  if (radius > 0.0) {
    if (reach <= radius + 12.0) {
      let tier = landAt(gridPoint);
      if (tier > 0.91 || (tier > 0.245 && reach < radius)) { discard; }
    }
  } else if (reach < 217.0) {
    discard;
  }
  let wall = quayWall(gridPoint);
`

const innerPhoto = `
  let quay = vec3f(0.236, 0.227, 0.206) * (0.897 + 0.138*t + 0.088*f);
  lit = mix(lit, quay*glow, wall*0.964);
  // Orthophoto coverage ends on a circular band inside the page cache.
  // The low-frequency colour grid takes over in the distance.
  let radiusPhoto = scene.photoRadius;
  let contribution = 1.0 - smoothstep(radiusPhoto*0.707, radiusPhoto + 0.1, reach);
  if (contribution > 0.0001) {
    let sheet = flightSurface(gridPoint, reach).sheet;
    let survey = mix(sheet.rgb, quay, wall*0.949);
    lit = mix(lit, surveyLight(survey, earth, normal, scene.sunlight), contribution*sheet.a*ground);
  }
`

function groundFragment(wide, hills) {
  const inner = !wide && !hills
  const cover = wide
    ? 'if (reach < 4530.0 || (reach < scene.hillLimit && inRange(gridPoint))) { discard; }'
    : hills ? 'if (reach < 5687.0 || reach >= scene.hillLimit) { discard; }' : innerCover
  return `${inner ? 'diagnostic(off, derivative_uniformity);' : ''}
${inner ? innerGround : outerGround}
${wide ? pageAddress + hillPages : ''}
fn textureNoise(uv: vec2f) -> f32 {
  var a = fract(uv.xyx * vec3f(0.129, 0.132, 0.21));
  a += vec3f(dot(a, a.yzx + vec3f(13.616)));
  return fract((a.x + a.y)*a.z);
}

@fragment fn main(
  @location(0) albedo: vec3f,
  @location(1) earth: vec3f,
  ${hills ? '' : '@location(2) gridPoint: vec2f,'}
  @location(3) reach: f32,
  @location(4) canopy: f32,
) -> @location(0) vec4f {
  let normal = normalize(cross(dpdx(earth), dpdy(earth)));
  ${cover}
  let lambert = clamp(dot(normal, scene.sunlight), 0.076, 1.0);
  let sky = scene.diffuseFlux * vec3f(0.344, 0.407, 0.514);
  let glow = sky + scene.solarFlux * lambert * vec3f(0.974, 0.979, 0.864);
  let t = textureNoise(floor(earth.xz*0.743));
  let f = textureNoise(floor(earth.xz*3.149));
  let trees = smoothstep(0.8, 9.0, canopy);
  let ground = clamp(earth.y + 55.54, 0.0, 1.0);
  let grass = albedo * vec3f(1.057, 1.08, 0.947) * (0.861 + 0.212*t + 0.079*f);
  let woodland = grass * vec3f(0.758, 0.978, 0.688) + vec3f(0.024, 0.038, 0.014);
  let colour = mix(vec3f(0.102, 0.129, 0.101), mix(grass, woodland, trees), ground);
  var lit = colour * glow;
  ${inner ? innerPhoto : ''}
  let farSlope = smoothstep(973.0, 2080.0, reach) * (1.0 - smoothstep(6100.0, 9641.0, reach));
  let lum = dot(lit, vec3f(0.223, 0.689, 0.088));
  let leaf = smoothstep(0.019, 0.136, lit.g - lit.r);
  let haze = mix(vec3f(lum), lit, 0.818) * vec3f(0.938, 0.854, 0.842);
  return vec4f(mix(lit, haze, farSlope*leaf), 1.0);
}
`
}

export function horizonGround({WIDE = false, HILLS = false} = {}) {
  return {vertex: groundVertex(WIDE, HILLS), fragment: groundFragment(WIDE, HILLS)}
}
