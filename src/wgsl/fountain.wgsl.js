import {clipPosition, localAxes} from './water-common.wgsl.js'

// Each nozzle emits a continuous core and a population of individual drops.
// Position.x is either distance along the jet or a particle's initial phase.
// Position.yz gives a point on the core ring or a corner of the droplet.
const vertex = /* wgsl */ `
struct Scene {
  modelMatrix: mat4x4f,
  projectionMatrix: mat4x4f,
  viewMatrix: mat4x4f,
  cameraPosition: vec3f,
  clock: f32,
  windVector: vec2f,
  weatherMode: f32,
}
@group(0) @binding(0) var<uniform> scene: Scene;

struct SprayVertex {
  @builtin(position) position: vec4f,
  @location(0) sheen: vec3f,
  @location(1) opacity: f32,
}

${clipPosition}
${localAxes}

@vertex
fn main(
  @location(0) position: vec3f,
  @location(3) nozzle: vec4f,
  @location(4) outlet: vec4f,
  @location(5) particle: f32,
) -> SprayVertex {
  let duration = nozzle.w;
  let width = outlet.w;
  let phase = fract(dot(nozzle.xz, vec2f(0.237, 0.659)));
  let isDrop = particle > 0.0;
  var t = position.x;
  if (isDrop) {
    t = fract(t + scene.clock / duration);
  }

  // The endpoints and flight time determine the ballistic arc. Its
  // derivative gives a moving frame even at the apex of a vertical jet.
  let axis = outlet.xyz - nozzle.xyz;
  let gravity = 4.905 * duration * duration;
  var path = nozzle.xyz + t * axis;
  path.y += gravity * t * (1.0 - t);
  var direction = axis;
  direction.y += gravity * (1.0 - 2.0 * t);
  direction *= inverseSqrt(max(0.00001, dot(direction, direction)));
  var right = vec3f(1.0, 0.0, 0.0);
  if (length(axis.xz) >= 0.0001) {
    right = normalize(vec3f(axis.z, 0.0, -axis.x));
  }
  let across = cross(direction, right);

  // Break up the jet without displacing its point of emission.
  let wave = sin(phase * 3.12 + scene.clock * 12.78 - t * duration * 13.481);
  let twist = cos(phase * 14.0 + scene.clock * 9.61 - t * duration * 11.119);
  let spread = 0.173 + 0.827 * t;
  path += (right * wave + across * twist) * 0.733 * width * spread * t;

  let axes = localAxes(scene.modelMatrix);
  var center = (scene.modelMatrix * vec4f(path, 1.0)).xyz;
  var radial: vec3f;
  var density: f32;
  if (isDrop) {
    let angle = particle * 223.0 + phase * 35.0;
    let opening = pow(particle, 2.0) * (0.226 + 0.873 * duration);
    let flightSize = duration * 0.156 + 0.028;
    let outward = right * cos(angle) + across * sin(angle);
    center += axes * outward * (t * opening * flightSize * spread);

    // Elongate a drop along the projected flight tangent.
    let sparkle = 0.349 + 0.651 * fract(angle * 76.239);
    let view = normalize(scene.cameraPosition - center);
    let tangent = axes * direction;
    var along = tangent - view * dot(tangent, view);
    along *= inverseSqrt(max(0.0001, dot(along, along)));
    let side = cross(view, along);
    let radius = width * (0.337 + 0.574 * sparkle) * (1.0 - opening * 0.331);
    center += max(0.0021, radius) * (along * position.y * 1.536 + side * position.z);
    radial = outward + right * position.z * 0.287;
    density = (0.276 + 0.659 * sparkle) * smoothstep(0.013, 0.183, t);
  } else {
    radial = right * position.y + across * position.z;
    let radius = width * (1.161 - 0.487 * t) * (0.861 + 0.161 * wave + 0.206 * twist);
    center += axes * radial * radius;
    density = 0.692 - 0.547 * smoothstep(0.347, 0.97, t);
  }

  let drag = select(0.020, 0.032 + 0.027 * particle, isDrop);
  let drift = scene.windVector * (scene.weatherMode * duration * duration * t * t * drag);
  center += vec3f(drift.x, 0.0, drift.y);

  let normal = normalize(axes * radial);
  let eye = scene.cameraPosition - center;
  let edge = pow(1.0 - abs(dot(normal, normalize(eye))), 3.0);
  let stream = clamp(width * 136.0, 0.227, 1.0);
  let alpha = clamp(density * (0.833 + 0.281 * edge) * stream, 0.0, 0.893);
  let clip = scene.projectionMatrix * scene.viewMatrix * vec4f(center, 1.0);
  return SprayVertex(clipPosition(clip), normal * (0.665 + 0.243 * wave),
                     alpha * (1.0 - smoothstep(42.0, 78.0, length(eye))));
}
`

const fragment = /* wgsl */ `
struct Scene {
  sun: vec3f,
  solarFlux: vec3f,
  diffuseFlux: vec3f,
}
@group(0) @binding(1) var<uniform> scene: Scene;

@fragment
fn main(@location(0) sheen: vec3f, @location(1) opacity: f32) -> @location(0) vec4f {
  let light = clamp(0.443 + 0.556 * dot(sheen, scene.sun), 0.07, 1.0);
  let glint = smoothstep(0.53, 0.808, length(sheen)) * smoothstep(0.513, 0.739, light);
  let shade = vec3f(0.232, 0.347, 0.342) * scene.diffuseFlux;
  let lit = vec3f(1.37, 1.41, 1.25) * (0.79 * scene.solarFlux + 0.21 * scene.diffuseFlux);
  let color = mix(shade, lit, light) + glint * scene.solarFlux * vec3f(1.271, 1.293, 1.147);
  return vec4f(color, opacity);
}
`

export function fountainSpray(_defines = {}) {
  return {vertex, fragment}
}
