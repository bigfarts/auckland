import {screenPass,filmCurve,filmGrain,neighbourTaps,lensSpill,lensResponse,viewDepth} from './film.wgsl.js'

// Develop linear light once, after integrating the aperture and pixel
// samples. A scene-linear EXR bypasses this pass.
export function photoDevelop(defines={}){
  return screenPass(/* wgsl */`
struct Photograph {
  region: vec4f,
  fullSize: vec2f,
  highlightAmount: f32,
  recordGain: u32,
  twilightResponse: f32,
}
@group(0) @binding(1) var<uniform> u: Photograph;
@group(1) @binding(32) var picture: texture_2d<f32>;
@group(1) @binding(33) var pictureSampler: sampler;
@group(1) @binding(34) var highlights: texture_2d<f32>;
@group(1) @binding(35) var highlightsSampler: sampler;
@group(1) @binding(36) var exposureValue: texture_2d<f32>;
@group(1) @binding(37) var exposureSampler: sampler;
${filmCurve}
${lensResponse}
${lensSpill}
${filmGrain}
${neighbourTaps}

fn toLinear(v: vec3f) -> vec3f {
  let nonlinear = pow((v + vec3f(0.055)) * (1.0f / 1.055f), vec3f(2.4));
  return select(nonlinear, v * (1.0f / 12.92f), v <= vec3f(0.04045));
}

@fragment
fn main(@location(0) uv: vec2f) -> @location(0) vec4f {
  let full = u.region.xy + uv * u.region.zw;
  let gain = lensGain(full, 1.0);
  let spill = u.highlightAmount * lightSpill(uv, u.fullSize.y * (1.0 / 1080.0));
  let light = (textureSample(picture, pictureSampler, uv).rgb + spill) * gain;
  let colour = display(light, false);
  if (u.recordGain != 0u) {
    // Record the extra HDR stops separately for each channel. Leave
    // grain and sharpening on the shared base image.
    let base = toLinear(min(colour, vec3f(1.0)));
    let high = toLinear(display(light, true));
    let black = vec3f(0.015625);
    let stops = log2((high + black) / (base + black));
    return vec4f(clamp(stops * 0.5, vec3f(0.0), vec3f(1.0)), 1.0);
  }

  let pixel = vec2f(1.0) / vec2f(textureDimensions(picture, 0));
  var surround = vec3f(0.0);
  for (var j = 0; j < 4; j++) {
    let sampleUV = uv - pixel * cardinalOffset(j);
    let sampleLight = textureSample(picture, pictureSampler, sampleUV).rgb;
    surround += display((sampleLight + spill) * gain, false);
  }
  let diff = colour - surround * 0.25;
  let detail = diff * 0.554 / (vec3f(1.0) + 6.2 * abs(diff));
  // Anchor the grain to full-image pixels so adjacent tiles meet exactly.
  let grain = grainAt(floor(full * u.fullSize));
  return vec4f(colour + detail + vec3f((grain - 0.5) * 0.0054), 1.0);
}
`)
}

export {photoDevelop as photoDisplay}

// The camera reads a small central patch in log depth and takes a robust
// percentile, so an isolated branch does not take over the focus.
export function photoFocus(defines={}){
  return screenPass(/* wgsl */`
struct Focus {
  @align(16) clip: vec2f,
}
@group(0) @binding(1) var<uniform> u: Focus;
@group(1) @binding(32) var depth: texture_depth_2d;
@group(1) @binding(33) var depthSampler: sampler;
${viewDepth}

@fragment
fn main(@location(0) uv: vec2f) -> @location(0) vec4f {
  let sampleUV = vec2f(0.5) + (uv - vec2f(0.5)) * vec2f(0.126, 0.169);
  let z = viewDistanceAt(textureSample(depth, depthSampler, sampleUV), u.clip);
  return vec4f((log2(z) + 2.0) * (1.0 / 7.0), 0.0, 0.0, 1.0);
}
`)
}
