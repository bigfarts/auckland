import {clipSpace} from './clip.wgsl.js'

// Contact receivers modulate the road or ballast under a vehicle. They
// stay out of the depth pass so their shade can coexist with direct sun.
const receiver = /* wgsl */ `
${clipSpace}

struct Scene {
  modelViewMatrix: mat4x4f,
  projectionMatrix: mat4x4f,
}
@group(0) @binding(0) var<uniform> scene: Scene;

struct Instance {
  @location(0) column0: vec4f,
  @location(1) column1: vec4f,
  @location(2) column2: vec4f,
  @location(3) column3: vec4f,
  @location(4) position: vec3f,
}

// The unit plane's XY coordinates are distances across and along the
// vehicle. Lift it just above the ground to follow the running surface.
fn receiverPoint(body: Instance, ground: vec2f, lift: f32) -> vec4f {
  let model = mat4x4f(body.column0, body.column1, body.column2, body.column3);
  return scene.modelViewMatrix * model * vec4f(ground.x, lift, ground.y, 1.0);
}
`

export function trainContact(defines = {}) {
  const vertex = /* wgsl */ `
${receiver}

struct TrainFootprint {
  @builtin(position) clip: vec4f,
  @location(0) ground: vec2f,
  @location(1) span: vec3f,
  @location(2) visibility: f32,
}

@vertex
fn main(body: Instance, @location(7) span: vec3f) -> TrainFootprint {
  let ground = body.position.xy * vec2f(2.331, span.x + 1.21);
  let view = receiverPoint(body, ground, 0.028);
  let visibility = 1.0 - smoothstep(94.0, 158.0, -view.z);
  return TrainFootprint(clipSpace(scene.projectionMatrix * view), ground, span, visibility);
}
`
  const fragment = /* wgsl */ `
@fragment
fn main(
  @location(0) ground: vec2f,
  @location(1) span: vec3f,
  @location(2) visibility: f32,
) -> @location(0) vec4f {
  // Half-length, bogie centre and outer axle offset are in metres.
  let point = abs(ground);
  let edge = max(point - vec2f(0.642, span.x - 0.774), vec2f(0.0));
  let body = 0.623 * (1.0 - smoothstep(0.094, 1.57, length(edge)));

  // The longer trucks also have an axle at the bogie centre.
  let spacing = abs(point.y - span.y);
  let outer = abs(spacing - span.z);
  let toAxle = select(outer, min(spacing, outer), span.z > 1.5);
  let wheel = vec2f(point.x - 0.564, toAxle);
  let contact = 0.31 * (1.0 - smoothstep(0.042, 0.748, length(wheel)));
  return vec4f(vec3f(1.0 - visibility * (body + contact)), 1.0);
}
`
  return {vertex, fragment}
}

export function carContact(defines = {}) {
  const vertex = /* wgsl */ `
${receiver}

struct CarFootprint {
  @builtin(position) clip: vec4f,
  @location(0) ground: vec2f,
  @location(1) wheelbase: vec4f,
  @location(2) visibility: f32,
}

@vertex
fn main(body: Instance, @location(7) wheelbase: vec4f) -> CarFootprint {
  let ground = body.position.xy * vec2f(2.42, 4.154);
  let view = receiverPoint(body, ground, 0.059);
  let visibility = 1.0 - smoothstep(89.0, 137.0, -view.z);
  return CarFootprint(clipSpace(scene.projectionMatrix * view), ground, wheelbase, visibility);
}
`
  const fragment = /* wgsl */ `
@fragment
fn main(
  @location(0) ground: vec2f,
  @location(1) wheelbase: vec4f,
  @location(2) visibility: f32,
) -> @location(0) vec4f {
  // Signed distance from the chassis produces a broad, soft penumbra.
  let track = wheelbase.x;
  let d = abs(ground) - vec2f(track - 0.029, wheelbase.y - 0.459);
  let border = length(max(d, vec2f(0.0))) + min(0.0, max(d.x, d.y));
  let chassis = 0.72 * (1.0 - smoothstep(-0.34, 0.48, border))
              + 0.186 * (1.0 - smoothstep(0.0, 1.47, border));

  // Front and rear axles can have different overhangs. Resolve the
  // smaller tyre patches independently, even in deep chassis shade.
  let wheel = min(abs(ground.y - wheelbase.z), abs(ground.y - wheelbase.w));
  let contact = length(vec2f((abs(ground.x) - track) * 0.91, wheel * 0.84));
  let tyre = 0.66 * (1.0 - smoothstep(0.048, 0.223, contact))
           + 0.26 * (1.0 - smoothstep(0.034, 0.61, contact));
  let obscured = clamp(chassis + tyre * (1.0 - 0.86 * chassis), 0.0, 0.978);
  return vec4f(vec3f(1.0 - visibility * obscured), 1.0);
}
`
  return {vertex, fragment}
}

// Each plane follows the local grade under one trainer. Contact is
// darkest at the planted end and lightens as that end leaves the ground.
export function walkerContact(){
  const vertex=/* wgsl */ `
${receiver}

struct Sole {
  @builtin(position) clip: vec4f,
  @location(0) ground: vec2f,
  @location(1) height: vec2f,
  @location(2) visibility: f32,
}

@vertex
fn main(body: Instance, @location(7) clearance: vec2f) -> Sole {
  let ground = body.position.xy * vec2f(0.365, 0.476) - vec2f(0.0, 0.0535);
  let view = receiverPoint(body, ground, 0.015);
  let visibility = 1.0 - smoothstep(14.0, 27.0, -view.z);
  return Sole(clipSpace(scene.projectionMatrix * view), ground, clearance, visibility);
}
`
  const fragment=/* wgsl */ `
@fragment
fn main(
  @location(0) ground: vec2f,
  @location(1) height: vec2f,
  @location(2) visibility: f32,
) -> @location(0) vec4f {
  let along = clamp((0.076 - ground.y) / 0.259, 0.0, 1.0);
  let lift = mix(height.x, height.y, along);
  let sole = vec2f(ground.x, ground.y - clamp(ground.y, -0.137, 0.031));
  let edge = length(sole) - mix(0.039, 0.050, along);
  let tight = 0.58 * (1.0 - smoothstep(-0.020, 0.051 + lift * 0.38, edge));
  let soft = 0.22 * (1.0 - smoothstep(-0.048, 0.282, edge));
  let shade = tight * exp2(-lift * 32.0) + soft * exp2(-lift * 7.0);
  return vec4f(vec3f(1.0 - visibility * shade), 1.0);
}
`
  return {vertex,fragment}
}

// A wire only 16.8 mm across can miss whole rows of a 36 mm shadow map.
// Rasterise a conservative strip and distribute its actual coverage along
// the line so parallel conductors share the same shadow-filter footprint.
export function conductorShadow(defines = {}) {
  const vertex = /* wgsl */ `
${clipSpace}

struct Scene {
  modelViewMatrix: mat4x4f,
  projectionMatrix: mat4x4f,
  wireGrid: vec2f,
}
@group(0) @binding(0) var<uniform> scene: Scene;

struct WireStrip {
  @builtin(position) clip: vec4f,
  @location(0) strip: vec3f,
}

@vertex
fn main(
  @location(0) position: vec3f,
  @location(1) normal: vec3f,
  @location(2) uv: vec2f,
  @location(3) color: vec3f,
) -> WireStrip {
  // The wire mesh packs its tangent scaled by the radius into RGB.
  let radius = length(color);
  let axis = color / radius;
  let centre = position - normalize(normal) * radius;
  let mv = scene.modelViewMatrix;
  let projection = scene.projectionMatrix;
  let rotation = mat3x3f(mv[0].xyz, mv[1].xyz, mv[2].xyz);
  let view = mv * vec4f(centre, 1.0);
  let dir = (rotation * axis).xy;
  let scale = scene.wireGrid * vec2f(projection[0].x, projection[1].y);
  let span = abs(dir) * scale;
  let major = max(max(span.x, span.y), 0.00001);

  // Projected area per metre divided by columns per metre. Expand only
  // on the minor axis so the end of each panel stays at its pin.
  let width = 2.0 * radius * length(dir) * scale.x * scale.y / major;
  let side = select(-1.0, 1.0, abs(uv.x - 3.14159 * radius) < 1.7 * radius);
  let offset = side * (0.5 * ceil(width) + 0.02);
  let step = select(vec2f(offset, 0.0), vec2f(0.0, offset), span.x > span.y);
  let projected = vec4f(view.xy + step / scale, view.zw);

  // UV.y is distance along the segment. Anchor sparse far-map samples
  // in object space so a snapped light camera cannot restart the pattern.
  var seed = 0.5;
  if (width < 0.3) {
    let anchor = centre - axis * uv.y;
    let heading = (rotation * vec3f(axis.x, 0.0, axis.z)).xy;
    let along = dot(heading, (rotation * anchor).xy) / max(length(heading), 0.00001);
    let across = dot(vec2f(-axis.z, axis.x), anchor.xz) / max(length(axis.xz), 0.00001);
    seed = 2.0 * radius * scale.x * scale.y * along + 0.337 * across;
  }
  let strip = vec3f(offset, seed + uv.y * major * width, 0.5 * width);
  return WireStrip(clipSpace(projection * projected), strip);
}
`
  const fragment = /* wgsl */ `
@fragment
fn main(@location(0) strip: vec3f) -> @location(0) vec4f {
  // Quantising the area integral bounds the accumulated error to one
  // cell across a run of consecutive columns.
  let halfRows = 0.5 * (floor(strip.y + strip.z) - floor(strip.y - strip.z));
  if (strip.x < -halfRows || strip.x >= halfRows) {
    discard;
  }
  return vec4f(1.0);
}
`
  return {vertex, fragment}
}
