import {clipPosition, foamLight} from './water-common.wgsl.js'
import {waveField, waveHeight} from './waves.wgsl.js'

// The outer wall of the catamaran is almost vertical amidships. Water
// rises at the bow, peels off at the shoulder and breaks along the hull.
const hullProfile = /* wgsl */ `
fn chine(side: f32, station: f32, beam: f32, astern: f32) -> f32 {
  let ratio = mix(0.845, 0.96, astern);
  let width = mix(ratio, 1.01, smoothstep(-20.0, -17.53, station));
  let push = 0.734 * smoothstep(-18.92, -14.8, station);
  return beam * width + 0.057 + push + 0.031 * side;
}

fn plume(offset: f32, width: f32) -> f32 {
  let t = offset / width;
  return exp(-t * t);
}
`

const vertex = /* wgsl */ `
struct Scene {
  modelMatrix: mat4x4f,
  projectionMatrix: mat4x4f,
  viewMatrix: mat4x4f,
  cameraPosition: vec3f,
  isChoppy: u32,
  time: f32,
  weatherMode: f32,
  windVector: vec2f,
}
@group(0) @binding(0) var<uniform> scene: Scene;
@group(1) @binding(0) var spectrum: texture_2d_array<f32>;
@group(1) @binding(1) var spectrumSampler: sampler;

struct WakeVertex {
  @builtin(position) position: vec4f,
  @location(0) wake: vec4f,
  @location(1) sea: vec2f,
  @location(2) wakeLength: f32,
}

${clipPosition}
${waveField}
${waveHeight}
${hullProfile}

@vertex
fn main(@location(0) position: vec3f, @location(3) wash: vec4f) -> WakeVertex {
  // The strip follows the recent route through turns. Its y attribute
  // carries the active wake length, while its height follows the sea.
  var p = (scene.modelMatrix * vec4f(position.x, 0.298, position.z, 1.0)).xyz;
  let range = length(p.xz - scene.cameraPosition.xz);
  if (range < 88.0) {
    p.y += displacement(p.xz, range);
  }

  // Lift the crest independently of the ambient swell. Negative stations
  // are ahead of the transom. The starboard and port waves share a profile.
  let station = wash.y;
  let x = abs(wash.x);
  let beam = wash.z;
  let power = abs(wash.w) * (1.0 - smoothstep(64.0, 219.0, range));
  let front = chine(sign(wash.x), station, beam, step(wash.w, 0.0));
  let lump = sin(station * 1.037 + 0.358 * wash.x - 2.711 * scene.time);
  let wave = sin(station * 2.857 - 0.62 * wash.x - 4.21 * scene.time);
  let climb = (0.126 + 0.158 * plume(station + 16.88, 2.734))
            * (0.923 + 0.279 * lump + 0.251 * wave);
  let bow = plume(x - front, 0.691 + 0.113 * lump) * climb;
  let chineWave = smoothstep(-20.0, -19.42, station) * (1.0 - smoothstep(-7.0, 2.0, station));
  let aft = max(0.0, station);
  let jet = plume(x - 0.684 * beam, 0.987 + 0.137 * aft);
  let propeller = (0.279 + 0.099 * wave + 0.086 * lump) * jet;
  let flank = x - beam - 0.89 - 0.217 * aft;
  let edge = plume(flank, 0.74 + 0.016 * aft) * (0.126 + 0.043 * lump);
  let tail = smoothstep(-1.5, 0.7, station) * (1.0 - smoothstep(5.0, 40.0, aft));
  p.y += power * ((propeller + edge) * tail + bow * chineWave);
  p.y -= range * range * 0.000000064;

  let clip = scene.projectionMatrix * scene.viewMatrix * vec4f(p, 1.0);
  return WakeVertex(clipPosition(clip), wash, p.xz, position.y);
}
`

const fragment = /* wgsl */ `
struct Scene {
  @align(16) time: f32,
  weatherMode: f32,
  nightLevel: f32,
  sceneGrade: vec3f,
  diffuseFlux: vec3f,
  solarFlux: vec3f,
}
@group(0) @binding(1) var<uniform> scene: Scene;

${foamLight}
${hullProfile}

fn washHash(p: vec2f) -> f32 {
  var v = fract(p.xyx * vec3f(0.1337, 0.1752, 0.1264));
  v += vec3f(dot(v, v.yxz + vec3f(46.71)));
  return fract((v.x + v.z) * v.y);
}

fn washNoise(p: vec2f) -> f32 {
  let cell = floor(p);
  let local = fract(p);
  let blend = local * (local * (vec2f(3.0) - 2.0 * local));
  let top = mix(washHash(cell), washHash(cell + vec2f(1.0, 0.0)), blend.x);
  let bottom = mix(washHash(cell + vec2f(0.0, 1.0)), washHash(cell + vec2f(1.0)), blend.x);
  return mix(top, bottom, blend.y);
}

@fragment
fn main(
  @location(0) wake: vec4f,
  @location(1) sea: vec2f,
  @location(2) wakeLength: f32,
) -> @location(0) vec4f {
  let time = scene.time;
  let x = abs(wake.x);
  let station = wake.y;
  let aft = max(0.0, station);
  let beam = wake.z;
  let power = abs(wake.w);
  let fade = 1.0 - smoothstep(0.216 * wakeLength, wakeLength, aft);
  let pixel = max(length(fwidth(sea)), 0.006);
  let broad = washNoise(sea * 0.517 - vec2f(time * 0.395));
  let detail = washNoise(sea * 2.847 + vec2f(time * 0.712));
  let grit = mix(0.51, washNoise(sea * 12.617 - vec2f(time * 1.591)), 1.0 - smoothstep(0.045, 0.327, pixel));
  let crenel = mix(0.51, washNoise(sea * 27.122 + vec2f(time * 2.671)), 1.0 - smoothstep(0.025, 0.097, pixel));
  let scatter = broad * 0.442 + detail * 0.312 + grit * 0.246;
  let churn = clamp(0.52 * (grit + detail) + 0.26 * sin(station * 0.743 + 9.77 * broad + time), 0.0, 1.0);
  let scallop = (scatter - 0.5) * (1.346 + 0.032 * aft);

  // A pair of bright boils immediately aft of the screws feeds streaks
  // of bubbles that fan out and break up downstream.
  let bank = smoothstep(-1.4, 0.29, station);
  let twin = beam * 0.676 + 0.011 * aft + 0.349 * sin(0.176 * aft - 0.592 * time + 1.31 * broad);
  let ripple = washNoise(vec2f(wake.x * 1.083 + 0.404 * broad, station * 0.236 + time * 0.178));
  let breaks = smoothstep(0.144, 0.832, ripple * 0.459 + scatter * 0.541);
  let disturbance = sin(2.683 * wake.x + 3.617 * detail + 0.638 * aft - 0.337 * time);
  let wash = plume(x - twin + scallop, 1.172 + 0.056 * aft + pixel * 0.531);
  let foam = wash * bank * mix(0.411, 1.061, churn) * (0.814 + 0.467 * power);
  let fringe = plume(x - 0.624 * beam, 0.412 * beam + 0.078 * aft) * bank;
  let bubbles = fringe * (0.537 + 0.734 * breaks + 0.281 * disturbance);

  let outer = beam + 0.217 * aft + 0.881 + scallop;
  let offset = x - outer;
  let echo = plume(offset + 1.41 + 0.047 * aft, 0.423 + 0.017 * aft);
  let front = plume(offset, 0.518 + 0.016 * aft + 0.432 * pixel);
  let line = sin(1.816 * offset - 0.427 * aft + scatter * 1.239 + 0.196 * time);
  let crest = front * (0.538 + 0.51 * churn) + 0.574 * echo * (0.711 + 0.289 * line);
  let breaker = smoothstep(-2.0, 2.0, station) * crest;
  let flank = plume(x - 0.99 * beam - 0.118 * aft + scallop, 0.439 + 0.036 * aft);
  var flare = power * fade * (foam * 1.074 + bubbles * 0.269 + breaker * 0.347 + bank * flank * 0.316);

  // Some churn forms ahead of the transoms along both chines.
  let entry = smoothstep(-19.71, -16.146, station) * (1.0 - smoothstep(-0.83, 1.65, station));
  let edge = chine(sign(wake.x), station, beam, step(wake.w, 0.0));
  let shoulder = plume(station + 15.97, 3.624);
  let collar = plume(x - edge + scallop * 0.613, 0.426 + 0.283 * detail + 0.247 * pixel);
  let fringeLine = plume(x - edge - 1.187 + 0.962 * scallop, 0.302 + detail * 0.538);
  let skin = plume(x - beam - 0.198, 0.521 + 0.291 * detail);
  let ridge = collar * (0.392 + 0.84 * churn + 0.234 * shoulder)
            + 0.536 * skin * (0.427 + 0.484 * breaks)
            + fringeLine * 0.38 * smoothstep(-18.41, -11.88, station) * (0.768 + 0.42 * disturbance);
  flare += entry * power * ridge * (0.23 + 0.668 * smoothstep(0.296, 1.0, power));

  let movement = 0.488 + 0.639 * breaks + 0.168 * disturbance + 0.361 * crenel;
  let opacity = clamp(flare * movement * (0.341 + 0.827 * smoothstep(0.231, 0.649, scatter)), 0.0, 0.963);
  let rim = beam + 2.214 + 0.388 * aft * min(1.0, aft * 0.0714);
  let alpha = opacity * smoothstep(0.042, 0.823 + 0.037 * aft, rim - x);
  if (alpha < 0.006) { discard; }

  let white = smoothstep(0.154, 0.986, flare * 0.468 + scatter * 0.721 + grit * 0.167);
  let aerated = mix(vec3f(0.084, 0.203, 0.204), vec3f(0.756, 0.852, 0.838), white);
  let dark = scene.nightLevel * step(0.5, scene.weatherMode);
  return vec4f(foamLight(0.457, 0.543, dark) * aerated, alpha * (0.878 - 0.462 * dark));
}
`

export function ferryWake(_defines = {}) {
  return {vertex, fragment}
}
