import {project, curvature, orientation} from './horizon-field.wgsl.js'
export {horizonGround} from './horizon-ground.wgsl.js'

const nearTowers = `
  // Retire entire 60 m blocks together where the detailed city takes over.
  let block = floor(centre.xz*(1.0/60.0))*60.0 + vec2f(30.0);
  let limit = select(3460.0, 3400.0, dimensions.z >= 22.01);
  if (length(block - scene.pivot) <= 333.2 || delta > limit) { return result; }
`
const distantTowers = `
  if (delta < 3400.0) { return result; }
`

function towerVertex(wide) {
  return `
struct Scene {
  modelMatrix: mat4x4f,
  modelViewMatrix: mat4x4f,
  projectionMatrix: mat4x4f,
  fullSkyline: u32,
  pivot: vec2f,
  sunlight: vec3f,
  solarFlux: vec3f,
  diffuseFlux: vec3f,
}
@group(0) @binding(0) var<uniform> scene: Scene;

struct Tower {
  @builtin(position) position: vec4f,
  @location(0) base: vec3f,
  @location(1) windowUV: vec2f,
  @location(2) windows: f32,
  @location(3) key: f32,
  @location(4) tall: f32,
  @location(5) sunColour: vec3f,
}
${project}
${curvature}
${orientation}
@vertex fn main(
  @location(0) position: vec3f,
  @location(1) normal: vec3f,
  @location(2) uv: vec2f,
  @location(3) centre: vec4f,
  @location(4) dimensions: vec4f,
  @location(5) coating: vec4f,
) -> Tower {
  var result: Tower;
  result.position = clipPosition(vec4f(2, 2, 2, 1));
  let delta = length(centre.xz - scene.pivot);
  if (scene.fullSkyline != 0u && dimensions.z > 22.01) { return result; }
  ${wide ? distantTowers : nearTowers}

  let c = cos(centre.w);
  let s = sin(centre.w);
  let turn = mat2x2f(c, s, -s, c);
  var xz = turn * (position.xz * dimensions.xy);
  let roof = normal.y > 0.1;
  var n = normal;
  if (roof) {
    // The ridge vanishes to a common apex over square footprints.
    if (position.y > 1.1) {
      let ridge = max(vec2f(0.0), dimensions.xy - dimensions.yx);
      xz = turn * (position.xz * ridge);
    }
    let slope = normal.xz * dimensions.w * 2.0 / dimensions.xy;
    n = normalize(vec3f(slope.x, 1.0, slope.y));
  }
  let horizontal = turn * n.xz;
  n = normalize(linearPart(scene.modelMatrix) * vec3f(horizontal.x, n.y, horizontal.y));
  let top = dimensions.z + max(0.0, position.y - 1.0) * dimensions.w;
  let y = select(top, -4.56, position.y < 0.1);
  var pos = vec3f(xz.x, y, xz.y) + centre.xyz;
  pos.y -= horizonDrop(delta);

  let key = fract(centre.x*0.247 + centre.z*0.819 + centre.w*8.47);
  let tall = select(0.0, 1.0, dimensions.z > 13.0);
  var paint = pow(coating.rgb, vec3f(2.17));
  if (dot(paint, vec3f(1.0)) < 0.027) { paint = vec3f(0.153, 0.176, 0.183); }
  let value = dot(paint, vec3f(0.244, 0.666, 0.09));
  let roofTint = paint * mix(0.541, 0.323, smoothstep(0.071, 0.559, value));
  var walls = mix(vec3f(0.212, 0.157, 0.118), vec3f(0.427, 0.421, 0.396), key);
  if (coating.a > 0.0118) { walls *= mix(0.57, 1.0, key); }
  let width = select(dimensions.x, dimensions.y, abs(normal.x) > 0.7);
  let bays = vec2f(width / mix(2.771, 1.835, tall), dimensions.z*(1.0/3.211));
  let shade = 0.68 + 0.32*smoothstep(0.0, 1.0, position.y);
  let sky = scene.diffuseFlux * vec3f(0.243, 0.273, 0.322);
  let sun = scene.solarFlux * clamp(dot(scene.sunlight, n), 0.0, 1.0);

  result.position = clipPosition(scene.projectionMatrix * scene.modelViewMatrix * vec4f(pos, 1.0));
  result.base = select(walls, roofTint, roof);
  result.windowUV = uv * max(vec2f(1.0), floor(bays + vec2f(0.43)));
  result.windows = select(1.0, 0.0, roof);
  result.key = key;
  result.tall = tall;
  result.sunColour = (sky + sun*vec3f(1.861, 1.784, 1.651)) * shade;
  return result;
}
`
}

const towerFragment = `
@fragment fn main(
  @location(0) base: vec3f,
  @location(1) windowUV: vec2f,
  @location(2) windows: f32,
  @location(3) key: f32,
  @location(4) tall: f32,
  @location(5) sunColour: vec3f,
) -> @location(0) vec4f {
  let px = clamp(fwidth(windowUV), vec2f(0.016), vec2f(1.5));
  var colour = base;
  if (windows > 0.5) {
    let uv = abs(fract(windowUV) - vec2f(0.5));
    let gap = mix(vec2f(0.227, 0.253), vec2f(0.423, 0.371), tall);
    let mask = vec2f(1.0) - smoothstep(gap - 0.48*px, gap + 0.48*px, uv);
    // Preserve the coverage of a full window when its sub-pixel bars disappear.
    let fade = smoothstep(0.4, 0.99, max(px.x, px.y));
    let glass = mix(mask.x*mask.y, gap.x*gap.y*4.0, fade);
    let glazing = mix(vec3f(0.036, 0.045, 0.05), vec3f(0.188, 0.239, 0.273), key);
    colour = mix(colour, glazing * (0.99 + 0.186*cos(windowUV.y*0.765)), glass);
  }
  return vec4f(colour*sunColour, 1.0);
}
`

export function horizonTowers({WIDE = false} = {}) {
  return {vertex: towerVertex(WIDE), fragment: towerFragment}
}

const roadVertex = `
struct Scene {
  modelMatrix: mat4x4f,
  modelViewMatrix: mat4x4f,
  projectionMatrix: mat4x4f,
  pivot: vec2f,
}
@group(0) @binding(0) var<uniform> scene: Scene;

struct Road {
  @builtin(position) position: vec4f,
  @location(0) earth: vec3f,
  @location(1) profile: vec3f,
  @location(2) metre: vec2f,
}
${project}
${curvature}
@vertex fn main(
  @location(0) position: vec3f,
  @location(2) uv: vec2f,
  @location(3) owner: vec2f,
  @location(4) section: vec3f,
) -> Road {
  let reach = length(owner - scene.pivot);
  if (reach <= 333.2 || reach > 4560.0) {
    var hidden: Road;
    hidden.position = clipPosition(vec4f(2, 2, 2, 1));
    return hidden;
  }
  let d = length(position.xz - scene.pivot);
  let pos = vec4f(position.x, position.y - horizonDrop(d), position.z, 1.0);
  let clip = scene.projectionMatrix * scene.modelViewMatrix * pos;
  return Road(clipPosition(clip), (scene.modelMatrix*pos).xyz, section, uv);
}
`

const roadFragment = `
struct Scene {
  solarFlux: vec3f,
  diffuseFlux: vec3f,
  sunlight: vec3f,
}
@group(0) @binding(1) var<uniform> scene: Scene;

// Fraction of a pixel occupied by the stripe.
fn stripe(d: f32, r: f32, px: f32) -> f32 {
  return clamp((min(d + px*0.5, r) - max(d - px*0.5, -r))/px, 0.0, 1.0);
}

fn repeatMark(distanceM: f32, period: f32) -> f32 {
  let centre = 0.5*period;
  let x = distanceM + centre;
  return x - floor(x/period)*period - centre;
}

@fragment fn main(
  @location(0) earth: vec3f,
  @location(1) profile: vec3f,
  @location(2) metre: vec2f,
) -> @location(0) vec4f {
  let normal = normalize(cross(dpdx(earth), dpdy(earth)));
  let lit = max(0.0, dot(normal, scene.sunlight));
  let x = metre.x + profile.x;
  let dx = abs(metre.x) - profile.x;
  let px = max(0.002, fwidth(x));
  let py = max(0.002, fwidth(metre.y));
  let edge = stripe(dx, 0.076, max(0.002, fwidth(dx)));
  let material = profile.z;
  var base: vec3f;
  if (material < 0.5) {
    let lane = repeatMark(x, profile.y);
    let pulse = repeatMark(metre.y, 10.71);
    let dash = mix(stripe(pulse, 1.55, py), 0.289, smoothstep(4.0, 10.0, py));
    let line = stripe(lane, 0.068, px) * dash * smoothstep(0.27, 0.997, -dx);
    base = mix(vec3f(0.065, 0.067, 0.068), vec3f(0.614, 0.611, 0.554), max(line, edge));
    if (material < -0.5) { base *= 0.218; }
  } else if (material > 3.5) {
    base = vec3f(0.25, 0.226, 0.193);
  } else if (material > 2.5) {
    base = vec3f(0.537, 0.528, 0.476);
  } else if (material > 1.5) {
    base = vec3f(0.389, 0.378, 0.35);
  } else {
    base = vec3f(0.157, 0.144, 0.126);
  }
  let sky = scene.diffuseFlux * vec3f(0.498, 0.562, 0.665);
  let sun = scene.solarFlux * vec3f(1.816, 1.752, 1.648) * lit;
  return vec4f(base * (sky + sun), 1.0);
}
`

export function horizonRoads(defines = {}) {
  return {vertex: roadVertex, fragment: roadFragment}
}
