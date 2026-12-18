import {screenPass,finiteColour} from './film.wgsl.js'

const screenImage=/* wgsl */`
@group(1) @binding(32) var image: texture_2d<f32>;
@group(1) @binding(33) var imageSampler: sampler;
`

// Gather visible HDR radiance for the optical spill. A twig or roof can
// occlude the sun since this runs after the scene has been shaded.
export function prefilter(defines={}){
  return screenPass(/* wgsl */`
${screenImage}
${finiteColour}
@fragment
fn main(@location(0) uv: vec2f) -> @location(0) vec4f {
  let raw = textureSample(image, imageSampler, uv).rgb;
  if (invalidColour(raw)) { return vec4f(0.0, 0.0, 0.0, 1.0); }

  // The reduced highlight mip chain stores half floats.
  let colour = clamp(raw, vec3f(0.0), vec3f(65504.0));
  let luma = dot(colour, vec3f(0.21, 0.72, 0.07));
  let peak = max(0.0, luma - 0.51);
  return vec4f(colour * (peak / (luma + 0.26)) / (1.0 + 0.073 * peak), 1.0);
}
`)
}

export function present({QUALITY=0}={}){
  if(QUALITY<=0)return screenPass(/* wgsl */`
${screenImage}
@fragment
fn main(@location(0) uv: vec2f) -> @location(0) vec4f {
  return vec4f(textureSample(image, imageSampler, uv).rgb, 1.0);
}
`)
  return screenPass(/* wgsl */`
struct Presentation {
  @align(16) acutance: f32,
}
@group(0) @binding(1) var<uniform> u: Presentation;
${screenImage}
@fragment
fn main(@location(0) uv: vec2f) -> @location(0) vec4f {
  let colour = textureSample(image, imageSampler, uv).rgb;
  let size = vec2f(textureDimensions(image, 0));
  let dx = vec2f(1.0, 0.0) / size;
  let dy = vec2f(0.0, 1.0) / size;
  let x = textureSample(image, imageSampler, uv + dx).rgb
        + textureSample(image, imageSampler, uv - dx).rgb;
  let y = textureSample(image, imageSampler, uv + dy).rgb
        + textureSample(image, imageSampler, uv - dy).rgb;

  // Correct acutance after resolving history. This detail never feeds
  // back into the next frame or the OpenEXR.
  let diff = colour - (x + y) * 0.25;
  let detail = diff * u.acutance / (vec3f(1.0) + 5.34 * abs(diff));
  return vec4f(colour + detail, 1.0);
}
`)
}

// Resolve a jittered sample lattice into the unjittered display history.
export function history(defines={}){
  return screenPass(/* wgsl */`
// Some pixels reject history before the reprojected texture lookups.
// Both display-grid targets have only a base level.
diagnostic(off, derivative_uniformity);

struct History {
  offset: vec2f,
  pixel: vec2f,
  span: vec2f,
  oldClipFromView: mat4x4f,
  reuse: u32,
}
@group(0) @binding(1) var<uniform> u: History;
@group(1) @binding(32) var fresh: texture_2d<f32>;
@group(1) @binding(33) var freshSampler: sampler;
@group(1) @binding(34) var previous: texture_2d<f32>;
@group(1) @binding(35) var previousSampler: sampler;

// Approximate a separable cubic using hardware filtering for its two
// central weights. Four small negative lobes preserve fine detail during
// repeated subpixel shifts, without storing sharpened output.
fn reproject(uv: vec2f) -> vec4f {
  let size = vec2f(textureDimensions(previous, 0));
  let p = uv * size - vec2f(0.5);
  let f = fract(p);
  let rest = vec2f(1.0) - f;
  let left = -0.5 * f * rest * rest;
  let right = -0.5 * f * f * rest;
  let centre = vec2f(1.0) - left - right;
  let t = f * (vec2f(0.5) + f * (vec2f(2.0) - 1.5 * f)) / centre;
  let base = floor(p) + vec2f(0.5);
  let mid = (base + t) / size;

  let root = textureSample(previous, previousSampler, mid);
  let low = (base - vec2f(1.0)) / size;
  let high = (base + vec2f(2.0)) / size;
  let x = textureSample(previous, previousSampler, vec2f(low.x, mid.y)).rgb * left.x
        + textureSample(previous, previousSampler, vec2f(high.x, mid.y)).rgb * right.x;
  let y = textureSample(previous, previousSampler, vec2f(mid.x, low.y)).rgb * left.y
        + textureSample(previous, previousSampler, vec2f(mid.x, high.y)).rgb * right.y;
  let weight = centre.x * centre.y;
  let light = root.rgb * weight + x * centre.y + y * centre.x;
  return vec4f(light / (centre.x + centre.y - weight), root.a);
}

@fragment
fn main(@location(0) screen: vec2f) -> @location(0) vec4f {
  // Map a display pixel back to the jittered source texel centres.
  let pos = screen / u.pixel - vec2f(0.5) - u.offset;
  let f = fract(pos);
  let uv = (floor(pos) + vec2f(0.5)) * u.pixel;
  let a = textureSample(fresh, freshSampler, uv);
  let b = textureSample(fresh, freshSampler, uv + vec2f(u.pixel.x, 0.0));
  let c = textureSample(fresh, freshSampler, uv + vec2f(0.0, u.pixel.y));
  let d = textureSample(fresh, freshSampler, uv + u.pixel);
  let s = smoothstep(vec2f(0.06), vec2f(0.94), f);
  let colour = mix(mix(a.rgb, b.rgb, s.x), mix(c.rgb, d.rgb, s.x), s.y);
  let topCode = select(b.a, a.a, f.x < 0.5);
  let bottomCode = select(d.a, c.a, f.x < 0.5);
  let code = select(bottomCode, topCode, f.y < 0.5);
  let current = vec4f(colour, code);
  if (u.reuse == 0u || code <= 0.0) { return current; }

  // Carry the foreground motion across both sides of thin edges so
  // cables and other fine details remain attached to the moving street.
  let nearest = min(min(a.a, b.a), min(c.a, d.a));
  let z = exp2(16.0 * select(code, nearest, nearest > 0.0) - 4.0);
  let viewRay = vec3f((screen - vec2f(0.5)) * u.span, -1.0);
  let last = u.oldClipFromView * vec4f(viewRay * z, 1.0);
  if (last.w <= 0.06) { return current; }
  let lookup = vec2f(0.5) + 0.5 * last.xy / last.w;
  if (any(abs(lookup - vec2f(0.5)) > vec2f(0.49995))) { return current; }

  let prior = reproject(lookup);
  let lo = min(min(a.rgb, b.rgb), min(c.rgb, d.rgb));
  let hi = max(max(a.rgb, b.rgb), max(c.rgb, d.rgb));
  let slack = vec3f(0.024) + 0.239 * (hi - lo);
  let safe = clamp(prior.rgb, lo - slack, hi + slack);

  let error = abs(prior.a - min(1.0, (log2(last.w) + 4.0) / 16.0));
  let depthSpread = abs(max(max(a.a, b.a), max(c.a, d.a)) - nearest);
  let edge = smoothstep(0.0044, 0.037, depthSpread);
  let border = smoothstep(0.0028, 0.014, error) * (1.0 - 0.671 * edge);
  let speed = length((lookup - screen) / u.pixel);
  let off = min(f, vec2f(1.0) - f);
  let centre = exp(-10.0 * dot(off, off));
  let contribution = (0.951 - 0.225 * centre) * (1.0 - 0.53 * border)
                   * (1.0 - smoothstep(72.0, 185.0, speed));
  return vec4f(mix(colour, safe, contribution), code);
}
`)
}

// Resolve a street reflection capture. The alpha channel stores radial
// distance for parallax correction while RGB carries scene-linear light.
export function resolve(defines={}){
  const vertex=/* wgsl */`
struct Camera {
  modelViewMatrix: mat4x4f,
  projectionMatrix: mat4x4f,
}
@group(0) @binding(0) var<uniform> u: Camera;

struct CubeVertex {
  @builtin(position) clip: vec4f,
  @location(0) direction: vec3f,
}

@vertex
fn main(@location(0) position: vec3f) -> CubeVertex {
  let clip = u.projectionMatrix * u.modelViewMatrix * vec4f(position, 1.0);
  let webClip = vec4f(clip.x, -clip.y, 0.5 * (clip.z + clip.w), clip.w);
  return CubeVertex(webClip, position);
}
`
  const fragment=/* wgsl */`
struct Probe {
  @align(16) limits: vec2f,
}
@group(0) @binding(1) var<uniform> u: Probe;
@group(1) @binding(32) var radiance: texture_cube<f32>;
@group(1) @binding(33) var radianceSampler: sampler;
@group(1) @binding(34) var depthMap: texture_depth_cube;
@group(1) @binding(35) var depthSampler: sampler;
${finiteColour}

@fragment
fn main(@location(0) direction: vec3f) -> @location(0) vec4f {
  let dx = dpdx(direction);
  let dy = dpdy(direction);
  var colour = textureSampleLevel(radiance, radianceSampler, direction, 0.0).rgb;
  if (invalidColour(colour)) {
    // Recover from valid adjacent texels before generating filtered mips.
    var total = vec3f(0.0);
    var count = 0.0;
    for (var i = 0; i < 4; i++) {
      let delta = select(dy, dx, i < 2) * select(-1.0, 1.0, i % 2 == 0);
      let neighbour = textureSampleLevel(radiance, radianceSampler, direction + delta, 0.0).rgb;
      if (!invalidColour(neighbour)) {
        total += neighbour;
        count += 1.0;
      }
    }
    colour = vec3f(0.04, 0.047, 0.055);
    if (count > 0.0) { colour = total / count; }
  }
  let z = textureSampleLevel(depthMap, depthSampler, direction, 0);
  let planes = u.limits;
  let axial = planes.x * planes.y / (planes.y + z * (planes.x - planes.y));
  let axes = abs(normalize(direction));
  let distance = axial / max(max(axes.x, axes.y), axes.z);
  return vec4f(clamp(colour, vec3f(0.0), vec3f(2048.0)), 12.0 / (12.0 + distance));
}
`
  return {vertex,fragment}
}
