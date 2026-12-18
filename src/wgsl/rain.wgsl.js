import {clipSpace} from './clip.wgsl.js'
import {screenPass, viewDepth, finiteColour} from './film.wgsl.js'

// Pack the clearance camera into a single map shared by precipitation,
// specular film and ripples. The four channels hold whole and fractional
// metres, tree height and a signed measure of local water retention.
export function rainBasin(defines = {}) {
  const fragment = /* wgsl */ `
struct Survey {
  treeAxis: vec4f,
  treeOffset: vec2f,
  spanM: vec3f,
}
@group(0) @binding(1) var<uniform> survey: Survey;
@group(1) @binding(32) var elevation: texture_depth_2d;
@group(1) @binding(33) var elevationSampler: sampler;
@group(1) @binding(34) var heights: texture_2d<f32>;
@group(1) @binding(35) var heightsSampler: sampler;

fn heightAt(uv: vec2f) -> f32 {
  let depth = textureSample(elevation, elevationSampler, uv);
  return survey.spanM.y - survey.spanM.z * depth;
}

fn fall(uv: vec2f, stepM: vec2f, centre: f32) -> f32 {
  let offset = stepM / survey.spanM.x;
  let sides = vec2f(heightAt(uv - offset), heightAt(uv + offset)) - vec2f(centre);

  // A kerb traps water. Suppress the larger discontinuities at veranda
  // roofs or vehicle tops so dry ground below them cannot pool water.
  let weight = vec2f(1.0) - smoothstep(vec2f(0.158), vec2f(0.293), abs(sides));
  let rise = clamp(sides, vec2f(-0.136), vec2f(0.136)) * weight;
  return rise.x + rise.y;
}

@fragment
fn main(@location(0) uv: vec2f) -> @location(0) vec4f {
  // Opposed samples cancel the grade on a plane. Sample narrow kerb
  // channels and wider sags in the surveyed mesh at three scales.
  let centre = heightAt(uv);
  let near = fall(uv, vec2f(0.243, 0.0), centre) + fall(uv, vec2f(0.0, 0.243), centre);
  let mid = fall(uv, vec2f(0.294, 0.294), centre) + fall(uv, vec2f(0.294, -0.294), centre);
  let wide = fall(uv, vec2f(0.803, 0.0), centre) + fall(uv, vec2f(0.0, 0.803), centre);
  let basin = 0.531 * near + 0.324 * mid + 0.145 * wide;
  let storage = sign(basin) * smoothstep(0.0026, 0.086, abs(basin));

  let local = uv - vec2f(0.5);
  let treeUV = survey.treeOffset + vec2f(dot(survey.treeAxis.xy, local), dot(survey.treeAxis.zw, local));
  let trees = textureSample(heights, heightsSampler, treeUV).r;
  let h = clamp(centre + 96.0, 0.0, 255.999);
  return vec4f(floor(h) * (1.0 / 255.0), fract(h), trees, 0.5 + 0.5 * storage);
}
`
  return screenPass(fragment)
}

// One full-frame irradiance and depth pyramid gives every film tile a
// consistent source for rough reflections beyond its local guard band.
export function rainCache(defines = {}) {
  const fragment = /* wgsl */ `
struct Scene {
  lampPower: f32,
  clip: vec2f,
  sceneGrade: vec3f,
}
@group(0) @binding(1) var<uniform> scene: Scene;
@group(1) @binding(32) var source: texture_2d<f32>;
@group(1) @binding(33) var sourceSampler: sampler;
@group(1) @binding(34) var zMap: texture_depth_2d;
@group(1) @binding(35) var zSampler: sampler;
@group(1) @binding(36) var lampField: texture_2d<f32>;
@group(1) @binding(37) var lampSampler: sampler;

${viewDepth}
${finiteColour}

@fragment
fn main(@location(0) uv: vec2f) -> @location(0) vec4f {
  let z = textureSample(zMap, zSampler, uv);
  let depth = viewDistanceAt(z, scene.clip);
  let sample = textureSample(source, sourceSampler, uv);
  var colour = sample.rgb;
  if (abs(sample.a - 0.775) > 0.029 && depth < scene.clip.y * 0.999) {
    colour *= scene.sceneGrade;
  }
  if (scene.lampPower > 0.001) {
    colour += textureSample(lampField, lampSampler, uv).rgb * scene.lampPower;
  }

  // A single non-finite HDR pixel can spread across an entire mip chain.
  let finite = select(colour, vec3f(0.0), invalidColour(colour));
  let range = min(1.0, sqrt(depth * (1.0 / 360.0)));
  return vec4f(clamp(finite, vec3f(0.0), vec3f(8.0)), range);
}
`
  return screenPass(fragment)
}

// The clearance camera must hit the chipseal through the lower mask
// and the top of the footpath through the raised mask. Only depth is used.
export function rainGround(defines = {}) {
  const vertex = /* wgsl */ `
${clipSpace}

struct Scene {
  modelViewMatrix: mat4x4f,
  projectionMatrix: mat4x4f,
}
@group(0) @binding(0) var<uniform> scene: Scene;

struct GroundPoint {
  @builtin(position) clip: vec4f,
  @location(0) surface: vec3f,
}

@vertex
fn main(
  @location(0) position: vec3f,
  @location(2) uv: vec2f,
  @location(3) raised: f32,
) -> GroundPoint {
  let clip = scene.projectionMatrix * scene.modelViewMatrix * vec4f(position, 1.0);
  return GroundPoint(clipSpace(clip), vec3f(uv, raised));
}
`
  const fragment = /* wgsl */ `
@group(1) @binding(32) var layer: texture_2d<f32>;
@group(1) @binding(33) var layerSampler: sampler;

@fragment
fn main(@location(0) surface: vec3f) -> @location(0) vec4f {
  let ids = textureSample(layer, layerSampler, surface.xy);
  if (ids.a < 0.405) { discard; }
  if (surface.z < 0.5 && ids.r < 0.195) { discard; }
  if (surface.z > 0.5 && ids.r > 0.536) { discard; }
  return vec4f(0.0);
}
`
  return {vertex, fragment}
}
