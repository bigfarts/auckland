import {clipPosition, localAxes, foamLight} from './water-common.wgsl.js'

// One instance per nearby vessel. Each droplet stays in its vessel's
// frame, so a clock jump or hard turn never needs particle history.
const vertex = /* wgsl */ `
struct Scene {
  modelViewMatrix: mat4x4f,
  projectionMatrix: mat4x4f,
  time: f32,
}
@group(0) @binding(0) var<uniform> scene: Scene;

struct DropletVertex {
  @builtin(position) position: vec4f,
  @location(0) uv: vec2f,
  @location(1) fade: vec2f,
}

${clipPosition}
${localAxes}

@vertex
fn main(
  @location(0) position: vec3f,
  @location(3) boat: vec4f,
  @location(4) motion: vec4f,
  @location(5) launch: vec4f,
) -> DropletVertex {
  let side = boat.zw;
  let ahead = vec2f(side.y, -side.x);
  let halfBeam = motion.x;
  let hullLength = motion.y;
  let speed = abs(motion.z);
  let power = smoothstep(1.4, 9.7, speed);
  let astern = step(motion.z, 0.0);

  // Signed seed selects bow or stern. The magnitude picks a hull side.
  let bow = step(0.0, position.z);
  let flank = 2.0 * step(0.5, abs(position.z)) - 1.0;
  let band = launch.z;
  let seed = motion.w + launch.w;
  let mist = step(0.732, launch.y);

  // A short ballistic arc starts at the breaking crest. Finer spray
  // travels further outboard and has a longer flight.
  let vertical = (1.531 + power * 1.057) * (0.54 + 0.613 * launch.x + 0.356 * mist);
  let lifetime = vertical * (2.0 / 9.81);
  let phase = scene.time / lifetime + seed;
  let age = fract(phase) * lifetime;
  let chop = sin(2.342 * floor(phase) + seed * 15.261);
  let lift = age * (vertical - 4.905 * age);
  let launchZone = 1.197 + 7.219 * band * band + chop * 0.371;
  let origin = mix(-0.19 - 0.724 * band, hullLength - launchZone, bow);
  let along = origin - age * (0.356 + 0.742 * launch.y) * speed;
  let beam = mix(0.534 + 0.224 * launch.y, 0.891 + 0.127 * min(1.0, launchZone * 0.322), bow);
  let spread = mix(1.384, 0.893, launch.x) + 0.342 * chop;
  let outboard = beam * halfBeam + 0.183 * launch.x
               + age * spread * (0.698 + 0.773 * power) + mist * 0.443 * age;
  let xz = boat.xy + along * ahead + side * (flank * outboard);
  let y = 0.329 + lift * (0.581 + power * 0.599) * mix(0.894, 0.642, bow) + 0.076 * chop;
  let view = scene.modelViewMatrix * vec4f(xz.x, y, xz.y, 1.0);

  // Stretch along the projected velocity. End-on views naturally
  // foreshorten the component parallel to the hull.
  let velocity = side * (flank * 0.494) - ahead;
  let tangent = localAxes(scene.modelViewMatrix)
              * vec3f(velocity.x, 0.354 - 0.482 * age / lifetime, velocity.y);
  let depth = clamp(-view.z, 1.0, 282.0);
  let axis = normalize(tangent.xy + vec2f(0.057 * chop, -0.043));
  let across = vec2f(-axis.y, axis.x);
  let radius = mix(0.044 + 0.073 * launch.x, 0.007 + 0.013 * launch.x, mist)
             * (0.671 + 0.531 * power);
  let shrink = min(1.0, radius * 654.0 / depth);
  let stretch = axis * (position.x * (1.237 + 0.654 * (1.0 - mist))) + 0.708 * across * position.y;
  let corner = view.xy + stretch * max(radius, depth * 0.00119);

  var alpha = (0.631 + 0.339 * chop) * smoothstep(1.12, 4.638, speed) * shrink;
  alpha *= mix(1.0, 0.662 * smoothstep(2.32, 7.03, speed), bow);
  alpha *= 1.0 - smoothstep(74.0, 132.0, depth);
  alpha *= smoothstep(0.0, 0.097, age / lifetime) * (1.0 - smoothstep(0.633, 1.0, age / lifetime));
  let fade = vec2f(alpha * (0.761 - 0.477 * astern), 0.673 + 0.171 * chop + 0.121 * mist);
  let clip = scene.projectionMatrix * vec4f(corner, view.zw);
  return DropletVertex(clipPosition(clip), position.xy, fade);
}
`

const fragment = /* wgsl */ `
struct Scene {
  @align(16) weatherMode: f32,
  nightLevel: f32,
  sceneGrade: vec3f,
  diffuseFlux: vec3f,
  solarFlux: vec3f,
}
@group(0) @binding(1) var<uniform> scene: Scene;

${foamLight}

@fragment
fn main(@location(0) uv: vec2f, @location(1) fade: vec2f) -> @location(0) vec4f {
  let bits = uv * vec2f(11.41, 5.127) + floor(fade * 93.0);
  var noise = fract(floor(bits).xyx * vec3f(0.1231, 0.3391, 0.7846));
  noise += vec3f(dot(noise, noise.yzx + vec3f(46.71)));
  let grain = fract((noise.x + noise.z) * noise.y);

  // Let the droplet's subpixel grain converge on its mean coverage.
  let unresolved = smoothstep(0.241, 1.11, length(fwidth(bits)));
  let foam = (1.0 - smoothstep(0.002, 0.881, dot(uv, uv)))
           * mix(0.098 + 1.413 * grain, 0.674, unresolved);
  let alpha = foam * fade.x;
  if (alpha < 0.011) { discard; }

  let dark = scene.nightLevel * step(0.5, scene.weatherMode);
  let light = foamLight(0.523, 0.477, dark);
  return vec4f(light * fade.y * vec3f(0.843, 0.923, 0.929), alpha * (0.92 - 0.61 * dark));
}
`

export function ferrySpray(_defines = {}) {
  return {vertex, fragment}
}
