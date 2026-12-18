import {project, surveyCoordinates} from './horizon-field.wgsl.js'

// Eight samples fold the crown's contact disk onto the sloping ground.
// The centre vertex gets the root height with no slope correction.
const vertex = `
struct Scene {
  modelMatrix: mat4x4f,
  modelViewMatrix: mat4x4f,
  projectionMatrix: mat4x4f,
  focusPatch: vec3f,
}
@group(0) @binding(0) var<uniform> scene: Scene;

struct Contact {
  @builtin(position) position: vec4f,
  @location(0) groundUV: vec2f,
  @location(1) contact: vec2f,
}
${project}
${surveyCoordinates}
@vertex fn main(
  @location(0) position: vec3f,
  @location(3) root: vec4f,
  @location(4) slope: vec4f,
  @location(5) corners: vec4f,
  @location(6) penumbra: vec4f,
) -> Contact {
  let i = u32(position.y);
  var rise = 0.0;
  if (i < 4u) {
    rise = slope[i];
  } else if (i < 8u) {
    rise = corners[i - 4u];
  }
  let offset = vec3f(position.x*root.w, rise + penumbra.w, position.z*root.w);
  let p = vec4f(root.xyz + offset, 1.0);
  let view = scene.modelViewMatrix * p;
  let d = length(view.xyz);
  let reach = penumbra.z;
  var strength = abs(penumbra.y) * (1.0 - smoothstep(0.649*reach, reach, d));

  // Keep a small contact on raised leaf litter and twigs. Hand the
  // rest over to the detailed ground alpha at walking range.
  let focus = scene.focusPatch;
  if (penumbra.y < 0.0 && focus.z > 0.0 && d < 18.5) {
    let xz = surveyGrass((scene.modelMatrix * p).xyz);
    let uv = abs((xz - focus.xy) * focus.z);
    let sharp = 1.0 - smoothstep(0.337, 0.466, max(uv.x, uv.y));
    strength *= 1.0 - 0.778 * sharp * (1.0 - smoothstep(10.5, 18.5, d));
  }
  return Contact(clipPosition(scene.projectionMatrix * view), position.xz, vec2f(penumbra.x, strength));
}
`

const fragment = `
@fragment fn main(
  @location(0) groundUV: vec2f,
  @location(1) contact: vec2f,
) -> @location(0) vec4f {
  let r = length(groundUV);
  let core = 1.0 - smoothstep(contact.x * 0.661, contact.x + 0.224, r);
  let fringe = 1.0 - smoothstep(0.0, 1.0, r);
  let shade = contact.y * (0.553 * core + 0.447 * fringe);
  return vec4f(vec3f(1.0) - vec3f(1.0, 0.987, 0.939)*shade, 1.0);
}
`

export function canopyContact(defines = {}) {
  return {vertex, fragment}
}
