import {groveVertex, groveVaryings} from './grove-shape.wgsl.js'
import {groveBranches} from './grove-branches.wgsl.js'
import {groveVolume} from './grove-volume.wgsl.js'
import {groveLight} from './grove-light.wgsl.js'
import {crownDepth} from './canopy-light.wgsl.js'

const shadowUniforms = `
struct Scene {
  viewMatrix: mat4x4f,
  sunlight: vec3f,
  projectionMatrix: mat4x4f,
}
`

const eyeUniforms = `
struct Scene {
  viewMatrix: mat4x4f,
  cameraPosition: vec3f,
  sunlight: vec3f,
  solarFlux: vec3f,
  diffuseFlux: vec3f,
  groveLimit: f32,
  projectionMatrix: mat4x4f,
  canopySample: vec3f,
  wetness: f32,
  longClip: mat4x4f,
  longBias: f32,
  sunVector: vec3f,
  weatherMode: f32,
  cloudCover: f32,
}
@group(1) @binding(36) var tufts: texture_3d<f32>;
@group(1) @binding(37) var tuftsSampler: sampler;
`

const eye = `
  let ray = normalize(g.point - scene.cameraPosition);
  let width = length(fwidth(g.point));
  let pixel = width*0.548;
  let branchPixels = width*(0.548f*9.842f);
  if (g.crown.w < 0.9999 && canopyRank(g.position.xy) >= g.crown.w) { discard; }
`

const sun = `
  let ray = -scene.sunlight;
  let branchPixels = 1.05f*9.842f;
`

const eyeHit = `
  let norm = max(0.187, min(min(g.extent.x, g.extent.z), 0.45*g.extent.y));
  let footprint = clamp(pixel/norm, 0.001, 1.0);
  let fineMip = smoothstep(0.028, 0.163, footprint);
  let leafMip = smoothstep(0.036, 0.332, footprint);
  let salt = vec3f(g.form.z, g.form.z*1.347, 0.23);
  var hit = stemHit(g, p, v, k, field.slot, footprint);
  if (g.cycle.x > 0.002) {
    let spray = opticalSpray(g, field, p, v, k, salt, leafMip, fineMip);
    hit = traceCrown(g, field, p, v, k, spray, hit);
  }
  if (k == 9.0 && hit.distanceM > 1e4) {
    hit = lowBoughs(p, v, field.slot);
  }
`

const shadowHit = `
  var hit = miss;
  if (g.cycle.x > 0.002) {
    // Stable midpoint sampling for the solar view.
    let spray = Spray(0.5, 0.898, 1.02, 0.6, vec3f(0));
    hit = traceCrown(g, field, p, v, k, spray, hit);
  }
`

const eyeOutput = `
  let q = p + v*hit.distanceM;
  let surface = Surface(k, salt, leafMip, fineMip, q, o.y + hit.distanceM*d.y, point, ray);
  let colour = shadeGrove(g, field, hit, surface, toStand, shear);
  return crownPixel(clip, colour);
`

function groveFragment(caster) {
  return `
${caster ? shadowUniforms : eyeUniforms}
@group(0) @binding(1) var<uniform> scene: Scene;
@group(1) @binding(32) var stands: texture_3d<f32>;
@group(1) @binding(33) var standsSampler: sampler;
@group(1) @binding(34) var branches: texture_2d<f32>;
@group(1) @binding(35) var branchesSampler: sampler;
${crownDepth}
${groveVaryings(caster, true)}
${groveBranches(caster)}
${groveVolume(caster)}
${caster ? '' : groveLight}
@fragment fn main(g: Grove) -> CrownPixel {
  ${caster ? sun : eye}
  // Unrotate and unshear the ray before entering the atlas. Both the
  // volume and scaffold use this space to agree on the first hit.
  let frame = g.frame;
  let toStand = mat3x3f(frame.x, 0.0, frame.z, 0.0, 1.0, 0.0, frame.y, 0.0, frame.w);
  let k = floor(g.form.x + 0.5);
  let shear = toStand*g.lean*(1.27835/g.crown.x);
  let o = toStand*(g.point - g.middle);
  let d = toStand*ray;
  let p = (o - shear*o.y)/g.extent;
  let v = (d - shear*d.y)/g.extent;
  let field = atlasCell(k, g.form.w);
  ${caster ? shadowHit : eyeHit}
  if ((k == 1.0 || k == 6.0) && hit.distanceM > 1e4) {
    hit = scaffold(g, p, v, d, k == 6.0, branchPixels);
  }
  if (hit.distanceM > 1e4) { discard; }
  let point = g.point + ray*hit.distanceM;
  let clip = scene.projectionMatrix * scene.viewMatrix * vec4f(point, 1.0);
  if (clip.w <= 0.0) { discard; }
  ${caster ? 'return crownPixel(clip, vec3f(1));' : eyeOutput}
}
`
}

export function groves({CASTER = false} = {}) {
  return {vertex: groveVertex(CASTER), fragment: groveFragment(CASTER)}
}
