// Soft contact darkening around a recessed window. The mesh supplies
// the inner rectangle and opacity in its colour channel.
export function archRecess(defines = {}) {
  return {vertex, fragment}
}

const vertex = `
struct Scene {
  @align(16) modelViewMatrix: mat4x4f,
  projectionMatrix: mat4x4f,
}

@group(0) @binding(0) var<uniform> scene: Scene;

struct Recess {
  @location(0) zone: vec3f,
  @location(1) positionUV: vec2f,
  @builtin(position) clip: vec4f,
}

@vertex
fn main(@location(0) position: vec3f, @location(2) uv: vec2f,
        @location(3) color: vec3f) -> Recess {
  let view = scene.modelViewMatrix * vec4f(position, 1.0);
  let fade = 1.0 - smoothstep(43.0, 87.0, -view.z);
  let p = scene.projectionMatrix * view;
  let clip = vec4f(p.x, -p.y, 0.5 * (p.z + p.w), p.w);
  return Recess(vec3f(color.xy, color.z * fade), uv, clip);
}
`

const fragment = `
@fragment
fn main(@location(0) zone: vec3f, @location(1) positionUV: vec2f) -> @location(0) vec4f {
  // A rounded distance outside the jamb gives the same falloff at
  // corners and along a straight edge, with no scene colour lookup.
  let gap = max(abs(positionUV) - zone.xy, vec2f(0.0));
  let weight = max(1.0 - length(gap), 0.0);
  return vec4f(0.004, 0.0035, 0.003, zone.z * weight * weight);
}
`
