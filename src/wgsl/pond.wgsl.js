// Inland ponds borrow the harbour reflection target while the sea pass is
// idle. The mirror belongs to one water level only, even when several
// ponds and fountains are visible in the same frame.
import {clipPosition} from './water-common.wgsl.js'
import {waterLight} from './water-light.wgsl.js'
import {rainHash} from './lamps-wet.wgsl.js'
import {rainSites} from './rain-common.wgsl.js'

const vertex = /* wgsl */ `
struct Scene {
  modelMatrix: mat4x4f,
  projectionMatrix: mat4x4f,
  viewMatrix: mat4x4f,
}
@group(0) @binding(0) var<uniform> scene: Scene;

struct PondVertex {
  @builtin(position) position: vec4f,
  @location(0) matCover: f32,
  @location(1) surface: vec4f,
  @location(2) shore: vec3f,
}
${clipPosition}
@vertex
fn main(@location(0) position: vec3f, @location(3) shoreInfo: vec4f) -> PondVertex {
  let p = scene.modelMatrix * vec4f(position, 1.0);
  let level = abs(shoreInfo.y) + scene.modelMatrix[3].y;
  let surface = vec4f(shoreInfo.x, level, shoreInfo.z, step(0.0, -shoreInfo.y));
  let clip = scene.projectionMatrix * scene.viewMatrix * p;
  return PondVertex(clipPosition(clip), shoreInfo.w, surface, p.xyz);
}
`

const basinWaves = /* wgsl */ `
${rainHash}
${rainSites}

fn shower(p: vec2f, pixel: f32) -> vec3f {
  let hit = rainImpact(floor(p / impactSpan), scene.weatherTime, scene.rainLevel);
  if (hit.w < 0.01 || hit.z > 0.392) { return vec3f(0.0); }
  let away = p - hit.xy;
  let d = length(away);
  let ring = d - 0.006 - 0.256 * hit.z;
  let window = smoothstep(-0.046, -0.017, ring) * (1.0 - smoothstep(0.003, 0.014, ring));
  let gain = hit.w * window * (1.0 - smoothstep(0.003, 0.017, pixel))
           * (1.0 - smoothstep(0.183, 0.39, hit.z)) * (1.0 - smoothstep(0.095, 0.113, d));
  return vec3f(0.065 * away * sin(319.0 * ring) / max(0.001, d), 0.287) * gain;
}

// The target and flight time of each tube control a circular wave train.
// Move the origin with the wind just as in the ballistic spray shader.
fn rings(delta: vec2f, phase: f32, radius: f32, pixel: f32) -> vec3f {
  let d = length(delta);
  let r = abs(d - radius);
  let packet = sin(r * 36.27 - 9.41 * scene.time + phase)
             + 0.446 * sin(r * 55.19 - 12.56 * scene.time + phase * 2.6);
  let gain = (1.0 - smoothstep(0.031, 1.981, r)) * (1.0 - smoothstep(0.027, 0.121, pixel));
  let impact = 1.0 - smoothstep(0.009, 0.224, r);
  return vec3f(delta * (0.047 * packet * gain / (0.062 + d)), impact);
}

fn radial(q: vec2f, radius: f32) -> vec2f {
  let axis = select(vec2f(0.0, sign(q.y)), vec2f(sign(q.x), 0.0), abs(q.x) > abs(q.y));
  return q - radius * axis;
}

// Survey frames for the Albert Park and Wintergardens fountain meshes.
// The rotations map the renderer's horizontal axes into each local basin.
const albertAxes = mat2x2f(0.72264034, -0.6912242, 0.6912242, 0.72264034);
const albertOrigin = vec2f(1898.8274, 162.81891);
const winterAxes = mat2x2f(0.99742216, 0.071756504, -0.071756504, 0.99742216);
const winterOrigin = vec2f(1975.4226, 1363.6654);

struct FountainHit {
  wave: vec3f,
  basin: vec2f,
}

fn fountain(p: vec2f, pixel: f32, matCover: f32) -> FountainHit {
  if (matCover > -1.5) {
    let q = albertAxes * (p - albertOrigin);
    let drift = albertAxes * scene.windVector * (scene.weatherMode * 0.020);
    let d = q - 0.973 * 0.973 * drift;
    var wake = rings(d - 1.9247447 * sign(d), 1.131, 0.0, pixel);
    wake += rings(radial(q - 1.17 * 1.17 * drift, 2.971), 0.037, 0.0, pixel);
    wake += 0.732 * rings(radial(q - 0.782 * 0.782 * drift, 1.432), 2.774, 0.0, pixel);
    return FountainHit(vec3f(transpose(albertAxes) * wake.xy, wake.z), q);
  }
  let q = winterAxes * (p - winterOrigin);
  let basin = q - vec2f(sign(q.x) * 8.711, -0.121);
  let wake = rings(basin, 0.813, 0.326, pixel);
  return FountainHit(vec3f(transpose(winterAxes) * wake.xy, wake.z * 0.293), basin);
}

// The mosaic basins are below the waterline. Refract the position of each
// tessera and fade out the fine seams when a tile fits inside a pixel.
fn mosaic(basin: vec2f, slope: vec2f, eye: vec3f, pixel: f32) -> vec3f {
  let q = basin + winterAxes * (slope * 0.319 - eye.xz * 0.061);
  let r = length(q) / 0.068;
  let course = floor(r);
  let count = max(1.0, floor(course * 6.283 + 0.5));
  let a = (atan2(q.y, q.x + 0.000001) * 0.159154943 + 0.5) * count + course * 0.411;
  let tile = vec2f(floor(a), course);
  let seam = min(abs(fract(a + 0.5) - 0.5), abs(fract(r + 0.5) - 0.5));
  let fade = smoothstep(0.007, 0.063, pixel);
  let line = mix(smoothstep(0.031, 0.072, seam), 0.912, fade);
  var tone = vec3f(0.064, 0.163, 0.184);
  if (course == 3.0 || course == 10.0 || course == 15.0) { tone = vec3f(0.017, 0.027, 0.039); }
  if (course == 4.0 || course == 9.0 || course == 16.0) { tone = vec3f(0.358, 0.317, 0.208); }
  return tone * mix(0.398, 1.0, line) * mix(0.691 + 0.607 * pondHash(tile), 1.0, fade);
}
`

const fragment = /* wgsl */ `
diagnostic(off, derivative_uniformity);

struct Scene {
  cameraPosition: vec3f,
  longClip: mat4x4f,
  longBias: f32,
  sunClip: mat4x4f,
  offset: f32,
  reflectedProjection: mat4x4f,
  lifted: mat4x4f,
  mirrorLevel: f32,
  sun: vec3f,
  solarFlux: vec3f,
  diffuseFlux: vec3f,
  sceneGrade: vec3f,
  weatherMode: f32,
  windVector: vec2f,
  rainLevel: f32,
  time: f32,
  weatherTime: f32,
}
@group(0) @binding(1) var<uniform> scene: Scene;

@group(1) @binding(32) var longSun: texture_depth_2d;
@group(1) @binding(33) var longSunSampler: sampler_comparison;
@group(1) @binding(34) var worldSun: texture_depth_2d;
@group(1) @binding(35) var worldSunSampler: sampler_comparison;
@group(1) @binding(36) var sky: texture_2d<f32>;
@group(1) @binding(37) var skySampler: sampler;
@group(1) @binding(38) var reflection: texture_2d<f32>;
@group(1) @binding(39) var reflectionSampler: sampler;
@group(1) @binding(40) var reflectedDepth: texture_depth_2d;
@group(1) @binding(41) var reflectedDepthSampler: sampler;
@group(1) @binding(42) var mud: texture_2d<f32>;
@group(1) @binding(43) var mudSampler: sampler;
@group(1) @binding(44) var grit: texture_2d<f32>;
@group(1) @binding(45) var gritSampler: sampler;
@group(1) @binding(46) var bankTurf: texture_2d<f32>;
@group(1) @binding(47) var bankTurfSampler: sampler;
@group(1) @binding(48) var weatherSky: texture_2d<f32>;
@group(1) @binding(49) var weatherSkySampler: sampler;

fn pondHash(xy: vec2f) -> f32 {
  var p = fract(xy.xyx * vec3f(0.1031, 0.1137, 0.1313));
  p += vec3f(dot(p, p.yzx + vec3f(33.33)));
  return fract((p.x + p.y) * p.z);
}

fn grain(p: vec2f) -> f32 {
  let cell = floor(p);
  let f = fract(p);
  let u = f * f * (vec2f(3.0) - 2.0 * f);
  let a = mix(pondHash(cell), pondHash(cell + vec2f(1.0, 0.0)), u.x);
  let b = mix(pondHash(cell + vec2f(0.0, 1.0)), pondHash(cell + vec2f(1.0)), u.x);
  return mix(a, b, u.y);
}
${basinWaves}
${waterLight}
fn pondShadow(shore: vec3f, normal: vec3f) -> f32 {
  let origin = shore + normal * 0.116;
  let beam = longShadow(origin, normal);
  var q = (scene.sunClip * vec4f(origin, 1.0)).xyz;
  let edge = shadowRim(q);
  if (edge > 0.499) { return beam; }
  q.z -= 0.000121;
  let stride = vec2f(0.431, 0.22) / vec2f(textureDimensions(worldSun, 0));
  let nearBeam = shadowTaps(worldSun, worldSunSampler, q, stride);
  return min(beam, mix(nearBeam, 1.0, smoothstep(0.431, 0.493, edge)));
}

fn reflectedSky(ray: vec3f) -> vec3f {
  let uv = vec2f(atan2(ray.z, ray.x) * 0.15915494 + 0.5 + scene.offset,
                asin(clamp(ray.y, 0.0, 1.0)) * 0.31831 + 0.5);
  var light = clamp(textureSample(sky, skySampler, uv).rgb * vec3f(1.04, 1.29, 1.54),
                    vec3f(0.018), vec3f(2.91));
  if (scene.weatherMode > 0.5) {
    let weatherUV = uv - vec2f(scene.offset, 0.0);
    light = textureSampleLevel(weatherSky, weatherSkySampler, weatherUV, 0.84).rgb
          / max(scene.sceneGrade, vec3f(0.009));
  }
  let canopy = grain(ray.xz * 9.53) + 0.29 * grain(ray.zx * 28.31);
  let horizon = smoothstep(0.018, 0.096 + 0.28 * canopy, ray.y);
  return mix(vec3f(0.052, 0.097, 0.057) * scene.diffuseFlux * (0.52 + canopy * 0.76), light, horizon);
}

fn reflectedLight(shore: vec3f, level: f32, ray: vec3f, reach: f32, footprint: f32) -> vec3f {
  let light = reflectedSky(ray);
  if (abs(scene.mirrorLevel - level) > 0.108) { return light; }
  let pos = scene.reflectedProjection * vec4f(shore, 1.0);
  if (pos.w < 0.01) { return light; }

  // Reconstruct the mirror hit with the camera's original projection.
  // The sampled depth is in [0,1] while the inverse expects [-1,1].
  let coord = pos.xy / pos.w;
  let z = textureSample(reflectedDepth, reflectedDepthSampler, vec2f(0.5) + 0.5 * coord);
  let probe = scene.lifted * vec4f(coord, z * 2.0 - 1.0, 1.0);
  var depth = reach * 3.0;
  if (z <= 0.99999 && abs(probe.w) >= 1.0e-5) {
    depth = min(depth, length(shore - probe.xyz / probe.w));
  }
  let bent = scene.reflectedProjection * vec4f(shore + ray * depth, 1.0);
  let shift = clamp(bent.xy / max(0.01, bent.w) - coord, vec2f(-0.28), vec2f(0.28));
  let uv = vec2f(0.5) + 0.5 * (coord + shift * (0.816 - 0.29 * footprint));
  let edge = min(uv, vec2f(1.0) - uv);
  let fade = smoothstep(0.016, 0.083, min(edge.x, edge.y));
  var local = textureSample(reflection, reflectionSampler, uv).rgb;
  if (invalidRadiance(local)) { return light; }
  if (scene.weatherMode > 0.5) {
    // Only the captured sky is already graded. Treat the reflected
    // surfaces and pond together later in the lighting pass.
    let gain = max(scene.sceneGrade, vec3f(0.009));
    if (textureSample(reflectedDepth, reflectedDepthSampler, uv) > 0.999992) {
      local /= gain;
    }
    return mix(light, clamp(local, vec3f(0.0), vec3f(6.3) / gain), fade);
  }
  return mix(light, clamp(local, vec3f(0.001), vec3f(3.1)), fade);
}

fn bankLight(shore: vec3f, normal: vec3f, eye: vec3f, covered: f32, formal: f32,
             silt: f32, rootlets: f32, flecks: f32) -> vec3f {
  let p = shore.xz;
  var site = p;
  if (formal < 0.5) {
    // Continue the surveyed texture grid on a planted bank, irrespective
    // of the camera and the rotation of the harbour coordinates.
    let row = vec2f(0.9240774, 0.38220546);
    site = vec2f(dot(row, p), dot(vec2f(-row.y, row.x), p)) + vec2f(-199.74371, -67.51509);
  }
  let uv = select(vec2f(site.y, -site.x) * 0.791, (p + shore.y * vec2f(0.317, 0.443)) * 0.671, formal > 0.5);
  let gravel = textureSample(grit, gritSampler, uv).rgb;
  let soil = textureSample(mud, mudSampler, site * 0.632).rgb;
  let wet = 1.0 - smoothstep(0.011, 0.23, -covered + 0.167 * (silt - 0.5));
  var earth = mix(soil * vec3f(0.536, 0.758, 0.831), gravel * vec3f(0.144, 0.176, 0.152),
                  smoothstep(0.217, 0.793, silt));
  let reed = textureSample(bankTurf, bankTurfSampler, site / 2.1).rgb * vec3f(0.131, 0.309, 0.136);
  let cover = smoothstep(0.078, 0.832, -covered + 0.529 * (silt - 0.31) + 0.316 * (rootlets - 0.569));
  earth = mix(earth, reed, cover * 0.847);
  let stone = gravel * vec3f(0.701, 0.721, 0.746) * (0.847 + 0.371 * flecks);
  var bank = mix(earth, stone, formal) * (1.0 - mix(0.354, 0.431, formal) * wet);
  let beam = pondShadow(shore, normal) * max(0.0, dot(scene.sun, normal));
  bank *= vec3f(0.287, 0.347, 0.416) * scene.diffuseFlux
        + vec3f(1.482, 1.394, 1.331) * beam * scene.solarFlux;
  let gleam = pow(clamp(dot(reflect(-eye, normal), scene.sun), 0.0, 1.0), 34.0);
  return bank + vec3f(0.063) * wet * gleam * beam * scene.solarFlux;
}

fn slope(p: vec2f, wave: vec2f, phase: f32, scale: f32, pixel: f32) -> vec2f {
  let f = length(wave);
  return wave * (scale * cos(dot(wave, p) + phase) * (1.0 - smoothstep(1.0, 4.9, pixel * f)) / f);
}

// Short wind trains cross longer capillary ripples. Damp the disturbance
// near planted banks, filtering sub-pixel ridges along their long axis.
fn windWaves(p: vec2f, drift: f32, flecks: f32, covered: f32,
             formal: f32, pixel: f32, filtered: f32) -> vec2f {
  let t = scene.time;
  let shelter = smoothstep(0.01, 1.31, covered) + 0.329;
  let deformed = grain(p * vec2f(0.716, 1.597) + t * vec2f(-0.142, 0.043));
  var u = p + vec2f(0.447 * drift + 0.137 * deformed,
                    0.319 * grain(p * 0.357 + vec2f(0.037 * t)) + 0.115 * flecks);
  let fineWind = grain(p.yx * 3.86 - t * vec2f(0.271, 0.596));
  u += 0.037 * vec2f(fineWind, grain(p * 3.16 + t * vec2f(0.371, 0.088)));
  var flow = mat2x2f(1.0, 0.0, 0.0, 1.0);
  let speed = length(scene.windVector);
  if (scene.weatherMode > 0.5 && speed > 0.01) {
    // Turn the waves without rotating the whole surface about a remote
    // world origin as the wind backs.
    let axis = scene.windVector / speed;
    flow = mat2x2f(axis, vec2f(-axis.y, axis.x));
    u += 0.036 * vec2f(grain(p + vec2f(t * 0.213)), deformed);
  }
  var waves = slope(u, vec2f(4.17, 1.76), -1.732 * t, 0.009, pixel)
            + slope(u, vec2f(11.62, -4.6), -3.416 * t, 0.014, pixel)
            + slope(u, vec2f(7.73, 16.8), 2.17 * t, 0.011, pixel)
            + slope(u, vec2f(35.99, 9.87), -5.15 * t, 0.014, filtered)
            + slope(u, vec2f(-23.21, 49.43), 7.33 * t, 0.011, filtered)
            + slope(u, vec2f(72.11, 13.51), -11.31 * t, 0.009, filtered)
            + slope(u, vec2f(94.71, -39.89), -12.71 * t, 0.008, filtered)
            + slope(u, vec2f(86.93, 87.07), 14.21 * t, 0.006, filtered);
  waves *= shelter * (0.236 + 0.611 * drift + 0.419 * deformed) * (0.978 - 0.263 * formal);
  if (scene.weatherMode > 0.5) {
    waves = flow * waves * clamp(0.274 + speed * 0.128 + 0.275 * scene.rainLevel, 0.247, 1.91);
  }
  return waves;
}

// Floating colonies gather along sheltered edges. Small clear openings
// reveal moving water and reflected scenery between overlapping leaves.
fn duckweed(p: vec2f, matCover: f32, drift: f32, silt: f32, covered: f32,
            blur: f32, pixel: f32, beam: f32, incidence: f32, facing: f32) -> vec4f {
  let f = p + vec2f(0.328 * silt, 0.219 * drift);
  var mass = 0.396 * grain(f * 0.146) + 0.264 * grain(f * 0.384)
           + 0.214 * grain(f * 1.484) + 0.126 * grain(f * 5.621);
  mass += 0.121 * (1.0 - smoothstep(0.23, 2.15, covered));
  let threshold = 0.734 - 0.407 * matCover;
  let raft = mat2x2f(0.772, -0.636, 0.636, 0.772) * p;
  let buds = textureSample(grit, gritSampler, raft * 1.074 - vec2f(0.003 * drift)).rgb;
  let leaves = textureSample(mud, mudSampler, p.yx * 2.781 + vec2f(0.017 * drift)).rgb;
  let dots = clamp(1.783 * buds.g + 2.914 * leaves.r - 0.129, 0.023, 1.312);
  let fine = smoothstep(0.224, 0.873, dots) - 0.499;
  let broken = (0.141 * (grain(f * 17.21) - 0.5) + 0.112 * fine) * (1.0 - blur);
  var film = smoothstep(threshold - 0.036, threshold + 0.027, mass + broken);
  var light = grain(f * 3.218) + 0.431 * grain(f * 9.18) + 0.19 * grain(raft * 32.84) + 0.449 * fine;
  if (pixel < 0.0091) {
    // Pairs of millimetre-scale oval fronds are visible near the feet.
    let field = raft * 104.0 + 0.316 * vec2f(grain(p * 81.0), grain(p.yx * 41.0));
    let k = pondHash(floor(field));
    let a = k * 6.28318;
    let local = mat2x2f(cos(a), sin(a), -sin(a), cos(a)) * (fract(field) - vec2f(0.5));
    let leaf = length(vec2f(abs(local.x) - 0.191, local.y * 1.196));
    let close = 1.0 - smoothstep(0.002, 0.0091, pixel);
    let centre = 1.0 - smoothstep(0.137, 0.221, leaf);
    film *= 1.0 - close * 0.241 * (1.0 - centre);
    light += close * (0.332 * centre + 0.627 * k - 0.391);
  }
  var herbs = mix(vec3f(0.134, 0.198, 0.063), vec3f(0.357, 0.426, 0.171),
                  clamp(0.711 * light + 0.214 * mass, 0.0, 1.0));
  herbs *= 0.781 + 0.312 * clamp(dots, 0.0, 1.322);
  herbs *= vec3f(0.178, 0.224, 0.285) * scene.diffuseFlux
         + vec3f(0.989, 0.947, 0.749) * beam * incidence * scene.solarFlux;
  return vec4f(herbs, film * (0.701 + 0.291 * smoothstep(0.019, 0.211, facing)));
}

@fragment
fn main(@location(0) matCover: f32, @location(1) surface: vec4f,
        @location(2) shore: vec3f) -> @location(0) vec4f {
  let delta = scene.cameraPosition - shore;
  let dist = length(delta);
  let eye = delta / max(0.001, dist);
  let p = shore.xz;
  let dx = length(dpdx(p));
  let dy = length(dpdy(p));
  let pixel = sqrt(max(1.0e-9, dx * dy));
  let face = cross(dpdx(shore), dpdy(shore));
  let blur = smoothstep(0.012, 0.395, pixel);
  let formal = surface.w;
  var covered = surface.x;
  let flecks = grain(p * 2.718);
  let silt = 0.543 * grain(p * 0.426) + 0.284 * flecks + 0.173 * grain(p * 10.0);
  var rootlets = 0.76;
  if (covered < 0.45) { rootlets = grain(p * 13.62) + 0.52 * grain(p * 37.98); }

  if (formal < 0.5) {
    // A high bank can obscure the water inside its mapped outline. Use
    // the vertical clearance to avoid wet triangles on the retaining fill.
    let gap = shore.y - surface.y + surface.z;
    if (gap < 0.078) {
      var brace = rootlets;
      if (covered >= 0.45) { brace = grain(p * 13.62) + 0.26; }
      var rim = 0.012 + 0.019 * (flecks - 0.5) + 0.013 * (brace - 0.76);
      rim += 0.006 * (grain(p * 43.21) - 0.5) * (1.0 - blur);
      if (gap < max(0.002, rim) * (1.0 - 0.875 * smoothstep(0.21, 1.89, covered))) {
        discard;
      }
    }
    // Alternate fingers of silt with small inlets at the foot of the
    // slope. Leave the straight edges of fountains and stone coping sharp.
    covered += 0.056 * (flecks - 0.5) + 0.036 * (rootlets - 0.76);
  }
  if (covered < 0.0) {
    var normal = vec3f(0.0, 1.0, 0.0);
    if (dot(face, face) > 1.0e-19) { normal = normalize(face); }
    return vec4f(bankLight(shore, normal, eye, covered, formal, silt, rootlets, flecks), 1.0);
  }

  let drift = grain(p * 0.226 - vec2f(0.113 * scene.time));
  let filtered = 0.436 * pixel + 0.564 * max(dx, dy);
  var waves = windWaves(p, drift, flecks, covered, formal, pixel, filtered);
  var splash = vec3f(0.0);
  var basin = vec2f(0.0);
  if (matCover < -0.5) {
    let hit = fountain(p, filtered, matCover);
    splash = hit.wave;
    basin = hit.basin;
  }
  if (scene.weatherMode > 0.5 && scene.rainLevel > 0.01 && pixel < 0.019) {
    splash += shower(p, pixel);
  }
  let froth = splash.z * (1.0 - smoothstep(0.036, 0.21, pixel));
  let bubbles = grain(p * 28.7 + vec2f(scene.time * 2.61));
  let eddy = grain(p.yx * 36.7 - vec2f(scene.time * 3.18));
  waves += splash.xy + froth * (vec2f(bubbles, eddy) - vec2f(0.5)) * 0.353;

  let normal = normalize(vec3f(waves.x, 1.0, waves.y));
  let ray = reflect(-eye, normal);
  let beam = pondShadow(shore, vec3f(0.0, 1.0, 0.0));
  let facing = clamp(dot(normal, eye), 0.0, 1.0);
  let fresnel = 0.021 + 0.949 * pow(1.0 - facing, 5.0);
  let visibility = smoothstep(0.006, 0.193, covered);
  let depth = max(0.0, surface.z) + 0.297 * covered;
  let transmission = exp(-depth * 2.97 / max(0.36, facing));
  let bed = textureSample(mud, mudSampler, p * 0.637 + waves * 1.64).rgb * vec3f(0.688, 0.631, 0.672);
  let bloom = grain(p * 0.132 + vec2f(drift * 0.331));
  var body = mix(vec3f(0.016, 0.055, 0.058), vec3f(0.043, 0.071, 0.028), bloom);
  body = mix(body, vec3f(0.012, 0.087, 0.101), formal * 0.59);
  body = mix(body, bed, transmission * 0.713);
  if (matCover < -0.5) {
    if (matCover > -1.5) {
      body = mix(body, vec3f(0.082, 0.248, 0.214), 0.731);
    } else {
      body = mix(body, vec3f(0.047, 0.119, 0.091), 0.44);
      if (length(basin) < 1.14) { body = mosaic(basin, waves, eye, filtered); }
    }
  }

  let incidence = max(0.0, dot(normal, scene.sun));
  body *= vec3f(0.214, 0.267, 0.321) * scene.diffuseFlux
        + vec3f(0.971, 0.953, 0.887) * beam * incidence * scene.solarFlux;
  let reflected = reflectedLight(shore, surface.y, ray, dist, blur);
  let bent = mix(reflected * vec3f(0.769, 0.808, 0.852),
                 vec3f(0.093, 0.136, 0.136) * scene.diffuseFlux, blur * 0.111);
  let glint = pow(max(0.0, dot(ray, scene.sun)), mix(2754.0, 133.0, blur));
  var colour = mix(body, bent, clamp(0.861 * fresnel + 0.014, 0.018, 0.912));
  colour += vec3f(6.12, 5.73, 5.68) * scene.solarFlux * beam * glint * (1.0 - 0.952 * blur);
  if (froth > 0.001) {
    let scatter = vec3f(0.198, 0.271, 0.307) * scene.diffuseFlux
                + vec3f(0.911, 0.927, 0.829) * beam * scene.solarFlux;
    colour = mix(colour, scatter, clamp(0.831 * froth * smoothstep(0.119, 0.779, bubbles), 0.0, 0.951));
  }
  colour *= 0.939 + 0.107 * drift;
  if (matCover > 0.003) {
    let raft = duckweed(p, matCover, drift, silt, covered, blur, pixel, beam, incidence, facing);
    colour = mix(colour, raft.rgb, raft.a);
  }
  return vec4f(colour * (0.618 + 0.382 * visibility), 1.0);
}
`

export function pond(_defines = {}) {
  return {vertex, fragment}
}
