import {screenPass,viewDepth,exposureScale} from './film.wgsl.js'

// Logarithmic spot meter. The scene and meter remain linear until the
// reduction into the 64 × 32 texture. Weight sky less than nearby surfaces.
export function meter(defines={}){
  return screenPass(/* wgsl */`
// Invalid radiance can skip a depth tap. Both sources have one level.
diagnostic(off, derivative_uniformity);
struct Meter {
  sceneGrade: vec3f,
  nightLevel: f32,
}
@group(0) @binding(1) var<uniform> u: Meter;
@group(1) @binding(32) var radiance: texture_2d<f32>;
@group(1) @binding(33) var radianceSampler: sampler;
@group(1) @binding(34) var zmap: texture_depth_2d;
@group(1) @binding(35) var depthSampler: sampler;

@fragment
fn main(@location(0) uv: vec2f) -> @location(0) vec4f {
  // A lit interior compensates for the exterior grade before tone mapping.
  // Read final radiance here to avoid metering reciprocal night gain.
  let fixtures = mix(vec3f(1.0), u.sceneGrade, smoothstep(0.0, 0.754, u.nightLevel));
  var data = vec2f(0.0);
  for (var j = 0; j < 4; j++) {
    let quarter = vec2f(select(-0.25, 0.25, j % 2 == 1), select(-0.25, 0.25, j >= 2));
    let p = uv + quarter / vec2f(64.0, 32.0);
    let pixel = textureSample(radiance, radianceSampler, p);

    // These tag ranges survive 8-bit rounding and distinguish interiors
    // and polished indoor floors from bright signs and other stone.
    var colour = pixel.rgb;
    if (abs(pixel.a - 0.6171875) < 0.00275 || abs(pixel.a - 0.27734375) < 0.00165) {
      colour *= fixtures;
    }
    let luminance = dot(colour, vec3f(0.22, 0.71, 0.07));
    if ((bitcast<u32>(luminance) & 0x7f800000u) == 0x7f800000u || luminance < 0.0) {
      continue;
    }
    let depth = textureSample(zmap, depthSampler, p);
    let offset = p - vec2f(0.5);
    let weight = (1.0 - 0.66 * dot(offset, offset)) * (1.0 - 0.86 * smoothstep(0.9986, 0.99999, depth));
    data += weight * vec2f(clamp((log2(0.012 + luminance) + 6.5) / 8.0, 0.0, 1.0), 1.0);
  }
  return vec4f(data * 0.25, 0.0, 1.0);
}
`)
}

function adaptation(levels){
  return screenPass(/* wgsl */`
struct Adaptation {
  @align(16) amount: f32,
  inverseLimit: f32,
}
@group(0) @binding(1) var<uniform> u: Adaptation;
@group(1) @binding(32) var meter: texture_2d<f32>;
@group(1) @binding(33) var meterSampler: sampler;
@group(1) @binding(34) var older: texture_2d<f32>;
@group(1) @binding(35) var olderSampler: sampler;
${exposureScale}
const levels = ${levels}.0;
const unit = 1.0 / levels;

@fragment
fn main() -> @location(0) vec4f {
  let average = textureSampleLevel(meter, meterSampler, vec2f(0.5), 6.0).xy;
  let logMean = average.x / max(0.02, average.y) * 8.0 - 6.5;
  // Allow extra lift under awnings, leaving the calibrated daylight
  // response unchanged in the open.
  let goal = clamp(0.38 * exp2(-0.635 * logMean), 0.835, 2.055)
           + 1.515 * smoothstep(4.46, 5.94, -logMean);

  // Adapt in stops for a symmetric response to a passing tree. The soft
  // rate limit prevents an abrupt jump as the sunlit side comes into view.
  let history = textureSample(older, olderSampler, vec2f(0.5));
  let prior = max(0.83, (history.r + (history.b - 0.5) * unit) * exposureRange);
  let delta = log2(goal / prior) * u.amount;
  let t = delta * u.inverseLimit;
  let stepEV = delta * inverseSqrt(sqrt(1.0 + t * t * t * t));
  let encoded = prior * exp2(stepEV) / exposureRange;

  // Carry rounding error between frames so gradual changes cannot stall.
  let code = encoded * levels + 0.5;
  return vec4f(floor(code) * unit, exp2(logMean), fract(code), 1.0);
}
`)
}

// Every multiple of 1/2048 in the unit interval is exact in binary16.
export function adapt(defines={}){
  return adaptation(2048)
}

export function meterByteAdapt(defines={}){
  return adaptation(255)
}

// Measure the visible area of the solar disc once for the viewport or all
// tiles of a photograph. Cables and leaves in front of the disc mask glare.
export function aperture(defines={}){
  const vertex=/* wgsl */`
@vertex
fn main(@location(0) position: vec3f) -> @builtin(position) vec4f {
  return vec4f(position.x, -position.y, 0.5, 1.0);
}
`
  const fragment=/* wgsl */`
struct Aperture {
  sunVector: vec3f,
  sun: vec3f,
  solarScale: f32,
  edge: vec2f,
  clip: vec2f,
}
@group(0) @binding(1) var<uniform> u: Aperture;
@group(1) @binding(32) var depth: texture_depth_2d;
@group(1) @binding(33) var depthSampler: sampler;
@group(1) @binding(34) var weatherSky: texture_2d<f32>;
@group(1) @binding(35) var skySampler: sampler;
${viewDepth}

@fragment
fn main() -> @location(0) vec4f {
  let forward = max(0.01, -u.sun.z);
  let pos = vec2f(0.5) + u.edge * u.sun.xy / forward;
  let radius = 0.00465305 * u.solarScale * u.edge * (vec2f(1.0) + u.sun.xy * u.sun.xy) / forward;
  let gap = max(abs(pos - vec2f(0.5)) - vec2f(0.5), vec2f(0.0));
  let offScreen = smoothstep(0.0, 0.079, length(gap / u.edge));
  let angular = vec2f(0.5 + atan2(u.sunVector.z, u.sunVector.x) * 0.159154943,
                      0.5 + asin(clamp(u.sunVector.y, -1.0, 1.0)) * 0.318309886);
  var delta = vec2f(1.0, 0.0);
  var coverage = vec3f(0.0);
  for (var i = 0; i < 32; i++) {
    let v = delta * sqrt((f32(i) + 0.5) / 32.0);
    delta = mat2x2f(-0.737369, 0.67549, -0.67549, -0.737369) * delta;

    // Just outside the viewport, blend towards an unoccluded sun.
    let z = viewDistanceAt(textureSample(depth, depthSampler, pos + radius * v), u.clip);
    let open = mix(smoothstep(u.clip.y * 0.94, u.clip.y * 0.999, z), 0.79, offScreen);
    let skyUV = angular + v * vec2f(0.00074, 0.00148);
    let transmission = textureSampleLevel(weatherSky, skySampler, skyUV, 0.0).a;
    coverage += vec3f(open * transmission, open, transmission);
  }
  return vec4f(coverage / 32.0, 1.0);
}
`
  return {vertex,fragment}
}
