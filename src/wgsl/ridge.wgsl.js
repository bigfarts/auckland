import {project, curvature, orientation, broadDaylight} from './horizon-field.wgsl.js'
import {rollingGround, coast} from './horizon-ground.wgsl.js'
import {aerialSample, flightLight} from './orthomap.wgsl.js'
import {terrainGrain} from './shore-material.wgsl.js'

const vertex = `
struct Scene {
  modelMatrix: mat4x4f,
  modelViewMatrix: mat4x4f,
  projectionMatrix: mat4x4f,
  origin: vec2f,
  pivot: vec2f,
  ridgeRadius: f32,
}
@group(0) @binding(0) var<uniform> scene: Scene;

struct Ridge {
  @builtin(position) position: vec4f,
  @location(0) tint: vec3f,
  @location(1) earth: vec3f,
  @location(2) gridPoint: vec2f,
  @location(3) viewPosition: vec3f,
  @location(4) terrainFrame: vec4f,
  @location(5) beachSection: vec3f,
  @location(6) reach: f32,
  @location(7) blend: f32,
}
${project}
${curvature}
@vertex fn main(
  @location(0) position: vec3f,
  @location(1) normal: vec3f,
  @location(3) pigment: vec3f,
  @location(4) substrate: vec3f,
  @location(5) lower: f32,
) -> Ridge {
  let gridPoint = position.xz + scene.origin;
  let reach = length(gridPoint - scene.pivot);
  let blend = smoothstep(scene.ridgeRadius*0.745, scene.ridgeRadius - 9.0, reach);
  // The lower attribute is interpolated on the coarse surface's two
  // planar triangles so this boundary meets the outer relief precisely.
  let low = lower - 0.77*(1.0 - smoothstep(310.0, 961.0, reach)) - 0.091;
  let y = mix(position.y, low, blend) - horizonDrop(reach);
  let pos = vec4f(position.x, y, position.z, 1.0);
  let earth = (scene.modelMatrix * pos).xyz;
  let local = scene.modelViewMatrix * pos;
  let clip = clipPosition(scene.projectionMatrix * local);
  let tint = pow(max(vec3f(0.041), pigment), vec3f(2.16));
  return Ridge(clip, tint, earth, gridPoint, -local.xyz, vec4f(normal, y), substrate, reach, blend);
}
`

function ridgeSurface(reliefSteps) {
  return `diagnostic(off, derivative_uniformity);
struct Scene {
  viewMatrix: mat4x4f,
  ridgeRadius: f32,
  photoArea: vec3f,
  streetRadius: f32,
  longClip: mat4x4f,
  longBias: f32,
  solarFlux: vec3f,
  diffuseFlux: vec3f,
  sunlight: vec3f,
  modelMatrix: mat4x4f,
}
@group(0) @binding(1) var<uniform> scene: Scene;
${orientation}
${rollingGround(32)}
${aerialSample(34)}
${broadDaylight(38)}
${flightLight}
${terrainGrain(40, reliefSteps)}
${coast}
@fragment fn main(
  @location(0) tint: vec3f,
  @location(1) earth: vec3f,
  @location(2) gridPoint: vec2f,
  @location(3) viewPosition: vec3f,
  @location(4) terrainFrame: vec4f,
  @location(5) beachSection: vec3f,
  @location(6) reach: f32,
  @location(7) blend: f32,
) -> @location(0) vec4f {
  if (reach >= scene.ridgeRadius || landAt(gridPoint) > 0.91) { discard; }
  let apron = quayWall(gridPoint);
  let sheet = flightSurface(gridPoint, reach).sheet;
  let above = smoothstep(-0.24, 1.19, terrainFrame.w);
  let base = mix(vec3f(0.102, 0.129, 0.101), tint, above);
  let grain = flecks(gridPoint*1.719) + 0.45*flecks(gridPoint*0.431);
  let quay = vec3f(0.236, 0.227, 0.206)*(0.825 + 0.235*grain);
  let survey = mix(mix(base, sheet.rgb, sheet.a), quay, apron*0.949);

  let slope = normalize(terrainFrame.xyz);
  let facet = normalize(cross(dpdx(earth), dpdy(earth)));
  var stone = survey;
  var rockSlope = vec3f(0);
  if (apron < 0.336 && blend < 0.999) {
    let finish = shoreFinish(gridPoint, 0.125, 0.0, tint, survey, terrainFrame, beachSection, viewPosition);
    stone = finish.colour;
    rockSlope = finish.slope;
  }
  let value = mix(stone, survey, blend);
  let local = normalize(linearPart(scene.modelMatrix) * (slope + rockSlope*0.87));
  let normal = normalize(mix(local, facet, blend));
  return vec4f(surveyLight(value, earth, normal, scene.sunlight), 1.0);
}
`
}

export function ridge({RELIEF_STEPS = 0} = {}) {
  return {vertex, fragment: ridgeSurface(RELIEF_STEPS)}
}
