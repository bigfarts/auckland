// Helpers used by several of the outer Auckland meshes. Matrices still
// come from the scene camera. Flip clip Y once and map Z to WebGPU [0, w].
export const project = `
fn clipPosition(p: vec4f) -> vec4f {
  return vec4f(p.x, -p.y, 0.5 * (p.z + p.w), p.w);
}
`

export const curvature = `
// Bring the relief, towers, and road decks down together at the horizon.
fn horizonDrop(reach: f32) -> f32 {
  return min(18.0, reach * reach * 0.000000059);
}
`

export const orientation = `
fn linearPart(m: mat4x4f) -> mat3x3f {
  return mat3x3f(m[0].xyz, m[1].xyz, m[2].xyz);
}
`

// Scene coordinates to the same local NZTM frame used for the street grid.
// The origin and yaw match home in auckland/archive.js.
export const surveyCoordinates = `
fn surveyGrass(p: vec3f) -> vec2f {
  let c = 0.9240773738091304;
  let s = 0.3822054515754854;
  return vec2f(p.x*c + p.z*s, p.z*c - p.x*s) + vec2f(-199.74371, -67.51509);
}
`

// One byte per block. Keep the farther silhouette until the exact street
// mesh is in the scene, including when the visitor outruns a job.
export const occupation = `
@group(1) @binding(0) var built: texture_2d<f32>;

fn resident(cell: vec2f) -> bool {
  let index = cell - scene.firstBlock;
  if (any(index < vec2f(0)) || any(index >= vec2f(16))) { return false; }
  return textureLoad(built, vec2i(index), 0).r > 0.5;
}
`

// Stable solar shadow for the next few kilometres. Only the outer shells
// and analytic crowns are required to cast these shadows.
export function broadDaylight(binding) {
  return `
@group(1) @binding(${binding}) var longSun: texture_depth_2d;
@group(1) @binding(${binding+1}) var longSunSampler: sampler_comparison;

fn longShadow(place: vec3f, normal: vec3f) -> f32 {
  if (scene.longBias <= 0.0) { return 1.0; }
  let p = (scene.longClip * vec4f(place + scene.longBias*normal, 1.0)).xyz;
  let edge = abs(p - vec3f(0.5));
  let rim = max(max(edge.x, edge.y), edge.z);
  if (rim >= 0.5) { return 1.0; }

  let z = p.z - 0.000263;
  let d = vec2f(0.371, 0.16) / vec2f(textureDimensions(longSun, 0));
  let a = vec2f(-d.y, d.x);
  let beam = 0.25 * (
    textureSampleCompareLevel(longSun, longSunSampler, p.xy + d, z) +
    textureSampleCompareLevel(longSun, longSunSampler, p.xy - d, z) +
    textureSampleCompareLevel(longSun, longSunSampler, p.xy + a, z) +
    textureSampleCompareLevel(longSun, longSunSampler, p.xy - a, z)
  );
  return mix(beam, 1.0, smoothstep(0.418, 0.5, rim));
}
`
}
