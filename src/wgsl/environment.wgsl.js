// Cube environment capture and split-sum GGX prefiltering.
// Adapted from Three.js PMREMGenerator, see vendor/three/LICENSE.
const vertex=`
struct Camera {
  modelMatrix: mat4x4f,
  modelViewMatrix: mat4x4f,
  projectionMatrix: mat4x4f,
}

struct CubeFace {
  @builtin(position) position: vec4f,
  @location(0) direction: vec3f,
}

@group(0) @binding(0) var<uniform> camera: Camera;

@vertex
fn main(@location(0) position: vec3f) -> CubeFace {
  let direction = normalize((camera.modelMatrix * vec4f(position, 0)).xyz);
  let clip = camera.projectionMatrix * (camera.modelViewMatrix * vec4f(position, 1));
  return CubeFace(vec4f(clip.x, -clip.y, clip.w, clip.w), direction);
}
`

const source=`
@group(1) @binding(32) var environment: texture_cube<f32>;
@group(1) @binding(33) var environmentSampler: sampler;
`

export function cube(){
  const fragment=`
${source}

struct Orientation {
  @align(16) flipEnvMap: f32,
}
@group(0) @binding(1) var<uniform> face: Orientation;

@fragment
fn main(@location(0) direction: vec3f) -> @location(0) vec4f {
  let ray = vec3f(face.flipEnvMap * direction.x, direction.yz);
  return vec4f(textureSample(environment, environmentSampler, ray).rgb, 1);
}
`
  return {vertex,fragment}
}

// The renderer computes lodBias using this sample count.
export const environmentSamples=256

export function filter(){
  const fragment=`
${source}

struct Surface {
  @align(16) roughness: f32,
  lodBias: f32,
}
@group(0) @binding(1) var<uniform> surface: Surface;
const samples = ${environmentSamples}u;

// The second coordinate of a Hammersley point is the radical inverse
// in base two. reverseBits reflects the digits around the binary point.
fn hammersley(i: u32) -> vec2f {
  return vec2f(f32(i) / f32(samples), f32(reverseBits(i)) * 2.3283064365386963e-10);
}

@fragment
fn main(@location(0) direction: vec3f) -> @location(0) vec4f {
  let n = normalize(direction);
  if (surface.roughness < 0.001) {
    return vec4f(textureSampleLevel(environment, environmentSampler, n, 0).rgb, 1);
  }

  let alpha = surface.roughness * surface.roughness;
  let alpha2 = alpha * alpha;
  let axis = select(vec3f(1, 0, 0), vec3f(0, 0, 1), abs(n.z) < 0.999);
  let tangent = normalize(cross(axis, n));
  let bitangent = cross(n, tangent);
  var sum = vec3f(0);
  var weight = 0.0;
  for (var i = 0u; i < samples; i++) {
    let xi = hammersley(i);
    // View and normal coincide during prefiltering. Sample reflected
    // directions directly and ignore the lobe below the horizon.
    let invQ = 1.0 / (1.0 - xi.x + alpha2 * xi.x);
    let cosTheta = (1.0 - xi.x - alpha2 * xi.x) * invQ;
    if (cosTheta <= 0.0) { continue; }
    let sinTheta = 2.0 * alpha * sqrt(xi.x * (1.0 - xi.x)) * invQ;
    let phi = 6.283185307179586 * xi.y;
    let ray = n * cosTheta + (tangent * cos(phi) + bitangent * sin(phi)) * sinTheta;
    let lod = max(log2(alpha2 * invQ) + surface.lodBias, 0.0);
    sum += textureSampleLevel(environment, environmentSampler, ray, lod).rgb * cosTheta;
    weight += cosTheta;
  }
  return vec4f(sum / weight, 1);
}
`
  return {vertex,fragment}
}

// At the rough end of the chain the source is small enough to integrate
// every contributing cube texel. Fold opposite faces into one hemisphere.
export function integrate(){
  const fragment=`
${source}

struct Surface {
  @align(16) roughness: f32,
  sourceLod: f32,
  sourceSize: i32,
}
@group(0) @binding(1) var<uniform> surface: Surface;

@fragment
fn main(@location(0) direction: vec3f) -> @location(0) vec4f {
  let n = normalize(direction);
  let alpha = surface.roughness * surface.roughness;
  let alpha2 = alpha * alpha;
  let stepUV = 2.0 / f32(surface.sourceSize);
  var sum = vec3f(0);
  var total = 0.0;
  for (var face = 0; face < 3; face++) {
    for (var y = 0; y < surface.sourceSize; y++) {
      for (var x = 0; x < surface.sourceSize; x++) {
        let uv = (vec2f(f32(x), f32(y)) + 0.5) * stepUV - 1.0;
        var ray = vec3f(uv, 1);
        if (face == 0) { ray = vec3f(1, uv); }
        if (face == 1) { ray = vec3f(uv.x, 1, uv.y); }
        let invDistance = inverseSqrt(1.0 + dot(uv, uv));
        let projection = dot(n, ray);
        if (projection < 0.0) { ray = -ray; }
        let cosine = abs(projection) * invDistance;
        // The inverse cube corrects the changing solid angle across a face.
        let d = 1.0 + alpha2 + (alpha2 - 1.0) * cosine;
        let weight = cosine * invDistance * invDistance * invDistance / (d * d);
        sum += textureSampleLevel(environment, environmentSampler, ray, surface.sourceLod).rgb * weight;
        total += weight;
      }
    }
  }
  return vec4f(sum / total, 1);
}
`
  return {vertex,fragment}
}
