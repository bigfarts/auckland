import {project, curvature} from './horizon-field.wgsl.js'
import {canopyCycle} from './canopy-calendar.wgsl.js'
import {overcast, crownDepth} from './canopy-light.wgsl.js'

// Small patches on the 12 m grid give way to stands in the regional
// relief. Both preserve the measured gaps over water and clearings.
const localCover = `
  // At this scale a cell can contain a single dominant tree.
  // Resolve part of the 60 m seasonal mix into whole crowns.
  let family = fract(seed*8.653 + 0.023);
  let broad = smoothstep(0.721*family, 0.721*family + 0.279, deciduous);
  deciduous = mix(deciduous, broad, 0.873);
  flowering = min(flowering, 1.0 - deciduous);
`

function standVertex(ridge) {
  return `
struct Scene {
  modelMatrix: mat4x4f,
  projectionMatrix: mat4x4f,
  viewMatrix: mat4x4f,
  cameraPosition: vec3f,
  ${ridge ? 'changeover: f32,\n  horizon: f32,' : 'limit: f32,\n  changeover: f32,'}
  canopyDay: f32,
}
@group(0) @binding(0) var<uniform> scene: Scene;

struct Stand {
  @builtin(position) position: vec4f,
  @location(0) centre: vec3f,
  @location(1) plane: vec3f,
  @location(2) radii: vec3f,
  @location(3) crown: vec4f,
  @location(4) season: vec4f,
  @location(5) coastal: f32,
}
${project}
${curvature}
${canopyCycle}
@vertex fn main(
  @location(0) position: vec3f,
  @location(3) stand: vec4f,
  @location(4) coverMix: f32,
  @location(5) spread: vec4f,
) -> Stand {
  var root = (scene.modelMatrix * vec4f(stand.xyz, 1.0)).xyz;
  let reach = distance(root.xz, scene.cameraPosition.xz);
  let start = scene.${ridge ? 'changeover' : 'limit'};
  let end = scene.${ridge ? 'horizon' : 'changeover'};
  let seed = fract(dot(stand.xz, vec2f(0.313243, 0.78431)));

  // Interleave stands in a stable order. The measured crest moves
  // only in the last part of the transition.
  let rise = smoothstep(start*0.781, start*0.966, reach);
  let fall = 1.0 - smoothstep(end*0.832, end, reach);
  let rank = 0.604*fract(seed*4.396 + 0.113);
  let keep = sqrt(smoothstep(rank, rank + 0.396, min(rise, fall)));
  if (keep < 0.067) {
    var hidden: Stand;
    hidden.position = clipPosition(vec4f(2, 2, 2, 1));
    return hidden;
  }
  root.y -= horizonDrop(reach);

  // The two nibbles describe deciduous and flowering shares.
  // Keep the measured crest while only the deciduous share thins.
  let high = floor(coverMix/16.0);
  var deciduous = (coverMix - high*16.0)*(1.0/15.0);
  var flowering = high*(1.0/15.0);
  ${ridge ? '' : localCover}
  let cycle = canopyCycle(scene.canopyDay + 9.0*(seed - 0.5));
  let season = vec4f((1.0 - cycle.x)*deciduous, cycle.y*deciduous*cycle.x,
                     cycle.z*deciduous, cycle.w*flowering);
  let width = spread.w*0.167*keep*(1.0 - 0.428*season.x);
  let height = stand.w*sqrt(keep);
  let ry = ${ridge
    ? 'height*0.696 + spread.b*0.142'
    : 'height*(0.512 + spread.g*(0.147f*(1.0f/255.0f))) + spread.b*0.077'};
  let centre = root + vec3f(0.0, height - ry, 0.0);
  let eye = normalize(scene.cameraPosition - centre);
  let right = normalize(vec3f(eye.z + 0.00001, 0.0, -eye.x));
  let up = cross(eye, right);
  let radii = vec3f(width, ry, width*(0.877 + 0.246*seed));
  let plane = centre + right*(position.x*width*1.42)
            + up*position.y*(1.348*ry*up.y + width*1.436*abs(eye.y));
  let crown = vec4f(reach, spread.r*(1.0/255.0), spread.g*(1.0/255.0), seed);
  let clip = scene.projectionMatrix * scene.viewMatrix * vec4f(plane, 1.0);
  return Stand(clipPosition(clip), centre, plane, radii, crown, season, flowering);
}
`
}

const intersections = `
struct Contact {
  distanceM: f32,
  clump: f32,
  cover: f32,
  gradient: vec3f,
}

// Intersect a ray and a single lobe. Depth and the local normal belong
// to the nearest lobe. The silhouette retains the union of all lobes.
fn crownHit(p: vec3f, d: vec3f, tag: f32) -> Contact {
  let dd = dot(d, d);
  let t = -dot(p, d)/dd;
  let nearest = p + d*t;
  let edge = 1.0 - dot(nearest, nearest);
  if (edge <= 0.0) { return Contact(1e5, 0.0, 0.0, vec3f(0, 1, 0)); }
  let q = t - sqrt(edge/dd);
  return Contact(q, tag, edge, p + d*q);
}

fn castStand(origin: vec3f, ray: vec3f, seed: f32) -> Contact {
  // Continuous lower canopy with five distinct summits. Neighbouring
  // stands interleave in depth instead of blending at the quad surface.
  const bottom = vec3f(1.0) / vec3f(0.924, 0.797, 0.903);
  var hit = crownHit((origin + vec3f(0.0, 0.209, 0.0))*bottom, ray*bottom, 0.31);
  hit.gradient *= bottom;
  var radial = vec2f(cos(6.283*seed), sin(6.283*seed));
  for (var i = 0; i < 5; i++) {
    let k = f32(i);
    let phase = fract(seed*5.433 + k*0.618);
    let rise = 0.175*fract(seed*7.016 + k*0.279);
    let h = 0.311 + rise;
    let r = 0.507 + 0.197*phase;
    let y = 0.64 - rise - 0.274*fract(seed*2.274 + k*0.37);
    let d = 0.342 + 0.202*(1.0 - phase);
    let base = vec3f(radial.x*d, y, radial.y*d);
    let radius = vec3f(r, h, r*0.966);
    let lobe = crownHit((origin - base)/radius, ray/radius, phase);
    hit.cover = max(hit.cover, lobe.cover);
    if (lobe.distanceM < hit.distanceM) {
      hit.distanceM = lobe.distanceM;
      hit.gradient = lobe.gradient/radius;
      hit.clump = lobe.clump;
    }
    radial = mat2x2f(-0.73737, 0.67549, -0.67549, -0.73737)*radial;
  }
  return hit;
}
`

const patchDetail = `
  // The ellipsoid extends beneath steep ground. Scale the field
  // in metres so the exposed sprays cannot stretch into streaks.
  let aspect = clamp(radii.y/max(0.214, radii.x), 0.687, 2.479);
  let stepSize = vec3f(0.136, 0.136*aspect, 0.136);
`

const ridgeDetail = `
  // A regional patch may hold dozens of trees. Break its silhouette
  // into broad crowns first and progressively smaller apical tufts.
  let stepSize = vec3f(0.212, 0.127, 0.212);
`

const patchShade = `
  // The upper layers of a close stand intercept more light. In low
  // sun less of the beam reaches that stand to begin with.
  let deep = smoothstep(0.563, 0.991, crown.z);
  aperture *= 1.0 - deep*(0.093 + 0.168*daylight);
`

function standFragment(ridge) {
  return `
struct Scene {
  viewMatrix: mat4x4f,
  cameraPosition: vec3f,
  sunVector: vec3f,
  weatherMode: f32,
  cloudCover: f32,
  projectionMatrix: mat4x4f,
  sunlight: vec3f,
  solarFlux: vec3f,
  diffuseFlux: vec3f,
  wetness: f32,
}
@group(0) @binding(1) var<uniform> scene: Scene;
@group(1) @binding(32) var tufts: texture_3d<f32>;
@group(1) @binding(33) var tuftsSampler: sampler;
${crownDepth}
${overcast}
${intersections}
// Match the averaged leaf pigments and light transmission in the
// individual grove volumes. Several species may occupy the same patch.
fn standPigment(
  crown: vec4f, season: vec4f, coastal: f32, upper: f32, tuft: f32, clump: f32, daylight: f32,
) -> vec3f {
  let seed = crown.w;
  let tint = clamp(0.536*crown.y + 0.233*seed + 0.313*clump - 0.103*crown.z, 0.0, 1.0);
  var base = mix(vec3f(0.031, 0.073, 0.039), vec3f(0.134, 0.193, 0.048), tint);
  var dye = mix(vec3f(0.087, 0.116, 0.031), vec3f(0.106, 0.157, 0.034), tint);
  dye = mix(dye, vec3f(0.106, 0.127, 0.064), coastal);
  let stain = 0.417*(seed - 0.5) + 0.238*(clump - 0.5);
  dye *= vec3f(1.0 + stain, 1.0, 1.0 - 0.69*stain);
  base = mix(base, dye, 0.789*daylight);
  base *= mix(vec3f(1), vec3f(3.86, 0.926, 0.422), season.y);
  base *= mix(vec3f(1), vec3f(1.256, 1.2, 0.902), season.z);
  base = mix(base, vec3f(0.079, 0.068, 0.053), season.x);
  return mix(base, vec3f(0.365, 0.025, 0.019), season.w*smoothstep(0.653, 0.832, tuft)*upper);
}

@fragment fn main(
  @location(0) centre: vec3f,
  @location(1) plane: vec3f,
  @location(2) radii: vec3f,
  @location(3) crown: vec4f,
  @location(4) season: vec4f,
  @location(5) coastal: f32,
) -> CrownPixel {
  let ray = normalize(plane - scene.cameraPosition);
  let origin = (plane - centre)/radii;
  let v = ray/radii;
  let mid = origin - v*dot(origin, v)/dot(v, v);
  let footprint = clamp(length(fwidth(plane))*0.463/max(0.257, min(radii.x, radii.y)), 0.001, 1.0);
  let mip = smoothstep(0.089, 0.336, footprint);
  let detail = 1.0 - mip;
  let seed = crown.w;
  let offset = vec3f(seed, seed*2.78, seed*0.371);
  ${ridge ? ridgeDetail : patchDetail}
  let twig = textureSampleLevel(tufts, tuftsSampler, mid*stepSize + offset, 0.0).r;
  let stem = textureSampleLevel(tufts, tuftsSampler, mid*stepSize*0.496 + offset.zxy, 0.0).r;
  let bud = textureSampleLevel(tufts, tuftsSampler, mid*stepSize*3.144 + offset.yzx, 0.36*mip).r;
  let envelope = 1.0 + (twig - 0.51)*0.287 + (stem - 0.534)*0.263 + (bud - 0.5)*0.177*detail;
  let a = origin/envelope;
  let b = v/envelope;
  let hit = castStand(a, b, seed);
  if (hit.distanceM > 1e4) { discard; }

  let point = plane + ray*hit.distanceM;
  let p = a + b*hit.distanceM;
  let at = p*stepSize + offset;
  let tuft = textureSampleLevel(tufts, tuftsSampler, at*1.917, 0.221*mip);
  let layer = textureSampleLevel(tufts, tuftsSampler, at*0.836, 0.0);
  let branch = textureSampleLevel(tufts, tuftsSampler, at*4.817, 0.573*mip);
  let foliage = 0.391*bud + 0.609*branch.r;
  if (hit.cover < 0.496 && foliage < 0.487 - 0.516*hit.cover) { discard; }
  if (season.x > 0.001 && foliage < 0.524*season.x + 0.157*(1.0 - hit.cover)) { discard; }

  // Keep the joint envelope normal for the sunlit edge. Small scales
  // of the same field scatter light in individual sprays.
  let tuftNormal = (tuft.gba - vec3f(0.5))*1.713 + (layer.gba - vec3f(0.5))*1.610
                 + (branch.gba - vec3f(0.5))*(1.667*detail);
  let normal = normalize(normalize(hit.gradient/radii) - tuftNormal);
  let upper = clamp(0.453 + 0.626*p.y, 0.0, 1.0);
  let sun = max(0.0, dot(normal, scene.sunlight) + 0.077);
  let daylight = mix(1.0, smoothstep(0.039, 0.492, scene.sunVector.y), scene.weatherMode);
  let base = standPigment(crown, season, coastal, upper, tuft.r, hit.clump, daylight);

  let opening = smoothstep(0.218, 0.934, upper);
  let light = daylight*(1.0 - 0.823*season.x);
  let shade = 0.305 + 0.799*upper;
  var sky = vec3f(0.237, 0.321, 0.432)*(0.628 + 0.622*upper);
  sky *= 1.0 + light*(0.583*opening - 0.335);
  sky += vec3f(0.184, 0.248, 0.247)*max(0.0, 0.784 - upper);
  sky *= 1.0 + 0.058*daylight;
  let direct = vec3f(1.661, 1.578, 1.312)*(sun*shade)*(1.0 - 0.119*scene.wetness);
  var scattering = vec3f(0.369, 0.436, 0.148)*pow(max(0.0, dot(ray, scene.sunlight)), 4.2)*(0.317 + 0.814*upper);
  scattering += vec3f(0.997, 1.0, 0.759)*light*(0.184 + 0.179*max(0.0, -dot(normal, scene.sunlight)))
              * (0.264 + 1.143*upper);
  let variation = 0.113 + 0.741*tuft.r + 0.527*layer.r + 0.568*branch.r;

  // Neighbouring crowns attenuate low light, leaving the uppermost
  // sunward tips free to transmit their direct beam.
  let clear = smoothstep(0.077, 1.023, 0.334*tuft.r + 0.516*upper + 0.349*sun + 0.18*(branch.r - 0.5));
  var aperture = (0.581 + 0.407*clear)*(1.036 - 0.169*crown.z);
  ${ridge ? '' : patchShade}
  let lighting = sky*scene.diffuseFlux + (direct + scattering)*scene.solarFlux;
  var colour = base*variation*aperture*lighting*(0.473 + 0.527*shade);
  if (scene.wetness > 0.001) {
    let skyView = smoothstep(0.05, 0.84, reflect(ray, normal).y)*(0.617 + 0.343*upper);
    let rim = 1.0 - clamp(-dot(normal, ray), 0.0, 1.0);
    colour += vec3f(0.76, 0.873, 1.0)*scene.diffuseFlux*(0.004 + 0.022*rim*rim*rim*rim)*skyView*scene.wetness;
  }
  let clip = scene.projectionMatrix * scene.viewMatrix * vec4f(point, 1.0);
  return crownPixel(clip, leafOvercast(colour, base, scene.wetness));
}
`
}

export function forest({RIDGE = false} = {}) {
  return {vertex: standVertex(RIDGE), fragment: standFragment(RIDGE)}
}
