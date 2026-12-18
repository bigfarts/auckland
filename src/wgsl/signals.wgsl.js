// The colour channel carries phase offset, lens index and signed arrow
// direction. The time and exposure values come from the traffic and
// lighting clocks used by the rest of the scene.
export function diode(defines = {}) {
  return {vertex, fragment}
}

const vertex = `
struct Scene {
  @align(16) modelViewMatrix: mat4x4f,
  projectionMatrix: mat4x4f,
}

@group(0) @binding(0) var<uniform> scene: Scene;

struct Lens {
  @location(0) state: vec3f,
  @location(1) point: vec2f,
  @builtin(position) clip: vec4f,
}

@vertex
fn main(@location(0) position: vec3f, @location(2) uv: vec2f,
        @location(3) color: vec3f) -> Lens {
  let p = scene.projectionMatrix * scene.modelViewMatrix * vec4f(position, 1.0);
  return Lens(color, uv, vec4f(p.x, -p.y, 0.5 * (p.z + p.w), p.w));
}
`

const fragment = `
struct Scene {
  @align(16) signalNight: f32,
  signalGrade: vec3f,
  seconds: f32,
}

@group(0) @binding(1) var<uniform> scene: Scene;

// The glass stays dark under the lamp pass. Compensate lit LEDs for
// the blue night grade so a red aspect retains its daytime hue.
fn signalLight(rgb: vec3f, lit: bool) -> vec4f {
  if (scene.signalNight <= 0.052) {
    return vec4f(rgb, 1.0);
  }
  if (!lit) {
    return vec4f(rgb, 0.625);
  }
  let dusk = smoothstep(0.052, 0.836, scene.signalNight);
  let afterDark = 0.257 * rgb / max(scene.signalGrade, vec3f(0.009));
  return vec4f(mix(rgb, afterDark, dusk), 0.625);
}

fn limb(p: vec2f, a: vec2f, b: vec2f) -> f32 {
  let s = b - a;
  let t = clamp(dot(p - a, s) / dot(s, s), 0.0, 1.0);
  return length(p - a - s * t);
}

// The raised foot and opposite hand form the walk pictogram. With
// stride zero, the same distances give the upright stop pictogram.
fn figure(p: vec2f, walk: bool, pixel: f32) -> f32 {
  let stride = select(0.0, 1.0, walk);
  var d = length(p - vec2f(0.13 * stride, 0.684)) - 0.154;
  d = min(d, limb(p, vec2f(0.06 * stride, 0.33), vec2f(-0.036 * stride, -0.127)) - 0.132);
  for (var j = 0; j < 2; j++) {
    let side = f32(j) * 2.0 - 1.0;
    let foot = vec2f(side * (0.137 + 0.314 * stride), -0.734 + step(side, 0.0) * 0.106 * stride);
    let knee = mix(foot, vec2f(0.0, -0.075), 0.51) + vec2f(0.104 * stride, 0.0);
    let shoulder = vec2f(side * 0.107, 0.386);
    let elbow = vec2f((0.237 + 0.127 * stride) * side, 0.227);
    let hand = vec2f((0.25 + 0.27 * stride) * side, 0.002 + 0.184 * stride * (side + 1.0));
    d = min(d, limb(p, vec2f(side * 0.071, -0.094), knee) - 0.093);
    d = min(d, limb(p, knee, foot) - 0.09);
    d = min(d, limb(p, shoulder, elbow) - 0.078);
    d = min(d, limb(p, elbow, hand) - 0.071);
  }
  let w = min(0.142, 0.46 * pixel);
  return 1.0 - smoothstep(-0.009 - w, 0.009 + w, d);
}

fn pedestrian(t: f32, walk: bool, point: vec2f, pixel: f32) -> vec4f {
  let crossing = t >= 24.5 && t < 33.4;
  let warning = t >= 33.4 && t < 43.5;
  let stop = !crossing && (!warning || fract(t * 1.48) < 0.56);
  let lit = select(stop, crossing, walk);
  let led = select(vec3f(6.1, 0.061, 0.013), vec3f(0.084, 4.3, 1.03), walk);
  let mark = figure(point, walk, pixel);
  let rgb = vec3f(0.006, 0.008, 0.009) + mark * led * select(0.004, 1.3, lit);
  return signalLight(rgb, lit && mark > 0.001);
}

// Arrow strokes have fixed endpoints. Keep the inverse squared
// lengths constant so the GPU only has to project each fragment.
fn arrowStroke(p: vec2f, edge: vec2f) -> f32 {
  let t = clamp(dot(p, edge) * (1.0 / dot(edge, edge)), 0.0, 1.0);
  return length(p - edge * t);
}

fn lampColor(index: f32) -> vec3f {
  if (index < 0.5) { return vec3f(5.66, 0.071, 0.017); }
  if (index < 1.5) { return vec3f(5.66, 1.051, 0.024); }
  return vec3f(0.061, 4.41, 0.753);
}

@fragment
fn main(@location(0) state: vec3f, @location(1) point: vec2f) -> @location(0) vec4f {
  // Evaluate the pixel footprint for the entire quad before any lens
  // branch or circular discard. It also filters the arrow and LED grid.
  let pixel = length(fwidth(point));
  // Keep the 48 s period in sync with junctions.js, including negative time.
  let clock = scene.seconds + state.x;
  let t = clock - floor(clock / 48.0) * 48.0;
  let index = state.y;
  if (index > 2.5) {
    return pedestrian(t, index > 3.5, point, pixel);
  }

  let r = length(point);
  if (r > 1.0) { discard; }
  let selected = select(select(0.0, 1.0, t < 20.0), 2.0, t < 17.0);
  var lit = abs(index - selected) < 0.42;
  let lamp = lampColor(index);
  let led = fract(point * 8.51) - vec2f(0.5);
  let mask = mix(1.0, 0.66 + 0.534 * step(dot(led, led), 0.134),
                 1.0 - smoothstep(0.012, 0.105, pixel));
  var albedo = select(vec3f(0.012, 0.013, 0.013) + lamp * 0.003,
                      lamp * (1.0 - 0.56 * r * r) * mask, lit);

  if (abs(state.z) > 0.5) {
    let p = vec2f(point.x * state.z, abs(point.y));
    let d = min(arrowStroke(p - vec2f(-0.759, 0.0), vec2f(1.269, 0.0)),
                arrowStroke(p - vec2f(0.061, 0.649), vec2f(0.649, -0.649)));
    let w = clamp(0.541 * pixel, 0.017, 0.27);
    let arrow = 1.0 - smoothstep(0.127 - w, 0.127 + w, d);
    albedo = mix(vec3f(0.009, 0.01, 0.01), albedo * 1.18, arrow);
    lit = lit && arrow > 0.018;
  }
  return signalLight(albedo, lit);
}
`
