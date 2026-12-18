import {rainFilm} from './rain-common.wgsl.js'

// Reflection tracing uses the whole view even for a photographic tile.
// Alpha of the irradiance pyramid stores sqrt(view depth / 360 metres).
const reflections=/* wgsl */`
fn rainDepth(uv: vec2f) -> f32 {
  // Bilinear depth at a fence post would invent a wall between it and
  // the building behind. Compare to a single full-resolution texel.
  let size = vec2i(textureDimensions(rainImage, 0));
  let at = clamp(vec2i(uv * vec2f(size)), vec2i(0), size - vec2i(1));
  let z = textureLoad(rainImage, at, 0).a;
  return z * z * 360.0;
}

fn rainProjection(v: vec3f) -> vec2f {
  return vec2f(0.5) + (v.xy / v.z) / u.span;
}

fn rainRadiance(uv: vec2f, pixels: f32, incidence: f32) -> vec3f {
  var level = clamp(log2(max(1.0, pixels)), 0.0, 6.0);
  if (sampleCount > 6) {
    // At grazing angles water compresses the reflection footprint across
    // the plane of incidence. A column of light should stay narrow.
    let along = 1.0 - smoothstep(0.38, 0.94, incidence);
    level = max(0.0, level - along * 0.904);
    if (level > 0.47 && along > 0.03) {
      let offset = vec2f(0.0, pixels * 0.332 * along / u.rainExtent.y);
      let a = textureSampleLevel(rainImage, rainImageSampler, uv - offset, level).rgb;
      let b = textureSampleLevel(rainImage, rainImageSampler, uv + offset, level).rgb;
      let c = textureSampleLevel(rainImage, rainImageSampler, uv, level).rgb;
      return 0.274 * (a + b) + 0.452 * c;
    }
  }
  return textureSampleLevel(rainImage, rainImageSampler, uv, level).rgb;
}

// Leaves, latticework and roof edges cause depth discontinuities. Blend
// in a wider estimate anchored to the visible skyline at those edges.
fn skylineHit(eye: vec3f, v: vec3f, density: f32, hit: vec4f) -> vec4f {
  let farUV = rainProjection(eye + v * 168.0);
  let edge = max(abs(farUV.x - 0.5), abs(farUV.y - 0.5));
  if (edge > 0.495) { return hit; }
  let level = clamp(log2(max(1.0, density)), 2.15, 6.0);
  let encoded = textureSampleLevel(rainImage, rainImageSampler, farUV, level).a;
  let farDepth = 360.0 * encoded * encoded;
  var confidence = smoothstep(eye.z + 1.0, eye.z * 1.44 + 4.0, farDepth);
  confidence *= (1.0 - smoothstep(0.406, 0.495, edge)) * (1.0 - hit.a) * 0.839;
  if (confidence < 0.001) { return hit; }
  let metres = clamp((farDepth - eye.z) / v.z, 4.0, 168.0);
  let parallax = rainProjection(eye + v * metres);
  let farColour = textureSampleLevel(rainImage, rainImageSampler, parallax, level).rgb;
  let energy = hit.rgb * hit.a + farColour * confidence;
  return vec4f(energy / (hit.a + confidence), hit.a + confidence);
}

fn rainRay(eye: vec3f, direction: vec3f, rough: f32, jitter: f32, incidence: f32, skyline: bool) -> vec4f {
  let v = toViewDirection(direction);
  var lo = 0.014;
  var hi = (0.172 + 0.018 * eye.z) * (0.972 + 0.056 * jitter);
  var hit = vec4f(0.0);
  let density = rough * u.rainExtent.y / max(0.1, u.span.y);

  // Clip the ray in homogeneous coordinates. Throwing out a whole march
  // step at the screen edge would leave stairs across a continuous light.
  let bound = u.span * 0.4987;
  let side = sign(v.xy * eye.z - eye.xy * v.z);
  let limit = (eye.z * bound - side * eye.xy) / max(vec2f(0.0001), side * v.xy - bound * v.z);
  let last = min(limit.x, limit.y);
  if (last <= lo) { return hit; }

  let steps = select(9, 14, sampleCount > 6);
  for (var i = 0; i < steps; i++) {
    hi = min(hi, last);
    let q = eye + v * hi;
    if (q.z < 0.12) { break; }
    if (q.z - rainDepth(rainProjection(q)) > 0.0) {
      // Bisect the crossing to keep a light or roofline registered as
      // the viewer passes it. Give thin indoor fixtures two more steps.
      for (var j = 0; j < select(6, 4, skyline); j++) {
        let mid = 0.5 * (lo + hi);
        let m = eye + v * mid;
        if (m.z > rainDepth(rainProjection(m))) { hi = mid; }
        else { lo = mid; }
      }
      let crossing = eye + v * hi;
      let uv = rainProjection(crossing);
      let width = 0.167 + 0.024 * crossing.z;
      var valid = 1.0 - smoothstep(width, 2.1 * width, crossing.z - rainDepth(uv));
      valid *= smoothstep(0.08, 0.294, hi);
      valid *= 1.0 - smoothstep(0.423, 0.496, max(abs(uv.x - 0.5), abs(uv.y - 0.5)));
      if (valid > 0.001) {
        let footprint = hi * density / max(0.1, crossing.z);
        hit = vec4f(rainRadiance(uv, footprint, incidence), valid);
        if (valid > 0.995) { return hit; }
      }
      break;
    }
    if (hi >= last) { break; }
    lo = hi;
    hi = hi * 1.392 + 0.163;
  }
  if (!skyline || v.z < 0.16) { return hit; }
  return skylineHit(eye, v, density, hit);
}

fn rainNormal(uv: vec2f, p: vec3f) -> vec3f {
  let face = depthNormal(uv, p, false);
  return toWorldDirection(select(face, -face, dot(face, p) > 0.0));
}

// The sealed stone of a platform or passenger hall has a broad specular
// lobe. Only accept reflections actually visible inside the building.
fn stoneSurface(uv: vec2f, incoming: vec3f, p: vec3f, jitter: f32) -> vec3f {
  let reach = length(p);
  if (reach > 48.0 || reach < 0.08) { return incoming; }
  let normal = rainNormal(uv, p);
  if (normal.y < 0.952) { return incoming; }
  let ray = toWorldDirection(p);
  let world = u.eyeToWorld[3].xyz + ray;
  let grain = rainNoise(world.xz * 7.923);
  let rough = 0.029 + 0.021 * grain;

  let polished = normalize(mix(normal, vec3f(0.0, 1.0, 0.0), 0.372));
  let incident = ray / reach;
  let incidence = clamp(-dot(incident, polished), 0.003, 1.0);
  let bias = toViewDirection(polished);
  let start = p + bias * (0.013 + 0.002 * p.z);
  // Keep the march nearly deterministic for thin, bright ceiling panels.
  let hit = rainRay(start, reflect(incident, polished), rough, mix(0.5, jitter, 0.032), incidence, false);
  let energy = dot(hit.rgb, vec3f(0.213, 0.715, 0.072));
  let bright = smoothstep(0.355, 1.07, energy);
  let glaze = 0.078 + 0.233 * pow(1.0 - incidence, 3.3);
  let fade = 1.0 - smoothstep(17.0, 48.0, reach);
  return mix(incoming, hit.rgb * (1.0 + 0.55 * bright), hit.a * glaze * fade);
}
`

export const rainScreen=/* wgsl */`
${rainFilm}
${reflections}

// The ripple and the splash geometry originate at the same rainImpact.
// Return a radial disturbance in XY and the highlight intensity in Z.
fn poolRipple(p: vec2f, time: f32, pixelM: f32, toEye: vec2f) -> vec3f {
  let hit = rainImpact(floor(p / impactSpan), time, u.rainLevel);
  if (hit.w <= 0.001 || hit.z > 0.396) { return vec3f(0.0); }
  let delta = p - hit.xy;
  let radius = length(delta);
  let radial = delta / max(0.001, radius);
  let front = radius - (0.005 + (0.174 + 0.083 * hit.w) * hit.z);
  let packet = smoothstep(-0.046, -0.017, front) * (1.0 - smoothstep(0.003, 0.014, front));
  let fade = hit.w * packet * (1.0 - smoothstep(0.181, 0.39, hit.z))
                            * (1.0 - smoothstep(0.093, 0.114, radius));
  let wave = front * (291.0 + 37.0 * hit.w);
  let tap = fade * sin(wave) * (1.0 - smoothstep(0.003, 0.018, pixelM));
  // Only parts of the wave train catch light. Opposite sides of
  // successive crests flash instead of a complete white circle.
  let angle = dot(radial, toEye);
  let crest = abs(angle * cos(wave - 0.48));
  let sparkle = fade * (0.071 + 0.716 * crest * crest) * (1.0 - smoothstep(0.003, 0.019, pixelM));
  return vec3f(radial * tap, sparkle);
}

fn wetSurround(direction: vec3f, rough: f32, nearby: f32) -> vec3f {
  let azimuth = atan2(direction.z, direction.x + 0.0000001) * 0.15915494 + 0.5;
  let altitude = asin(clamp(direction.y, -1.0, 1.0)) * 0.31830989 + 0.5;
  let lod = clamp(rough * 56.0, 1.0, 5.8);
  var sky = textureSampleLevel(weatherSky, weatherSkySampler, vec2f(azimuth, altitude), lod).rgb;
  let below = vec3f(0.108, 0.118, 0.128) * u.sceneGrade;
  sky = mix(below, min(sky, vec3f(7.0)), smoothstep(-0.053, 0.219, direction.y));
  if (nearby > 0.001 && u.rainMip > 0.5) {
    // Recover off-screen buildings from the existing street probe.
    // Replace bright daytime sky returns with the live sky at night.
    let width = clamp(0.067 + rough * 1.63, 0.093, 0.32);
    let level = u.rainMip * width * (2.0 - width);
    let capture = textureSampleLevel(rainProbe, rainProbeSampler, direction, level).rgb;
    let power = dot(capture, vec3f(0.222, 0.671, 0.107));
    let openSky = smoothstep(0.26, 0.741, power) * smoothstep(-0.054, 0.196, direction.y);
    let walls = min(capture, vec3f(0.94)) * u.sceneGrade;
    sky = mix(sky, walls, nearby * (0.857 - 0.851 * openSky));
  }
  return sky;
}

// Geometry alpha identifies asphalt, paving and roofs. Measure water
// cover, ripple dimensions and slope in geographic metres.
fn wetSurface(uv: vec2f, incoming: vec3f, p: vec3f, mark: f32, jitter: f32) -> vec3f {
  if (mark < 0.296 || mark > 0.516) { return incoming; }
  let reach = length(p);
  let roof = mark > 0.409;
  let paving = mark > 0.344 && mark < 0.409;
  var normal = rainNormal(uv, p);
  if (normal.y < 0.2) { return incoming; }
  let ray = toWorldDirection(p);
  let world = u.eyeToWorld[3].xyz + ray;
  let site = shelter(world);
  let cover = site.x;
  var amount = u.wetness * (1.0 - 0.911 * cover) * smoothstep(0.231, 0.816, normal.y);
  // Leaves intercept the first shower. Prolonged rain saturates the
  // crown and the water starts dripping onto the ground beneath.
  amount *= 1.0 - site.y * (0.309 - 0.255 * u.wetness);
  if (amount < 0.006) { return incoming; }
  let organic = select(select(0.493, 0.302, paving), 0.206, roof);
  let grain = rainNoise(world.xz * vec2f(3.827, 4.556));
  let stain = vec3f(1.0, 0.979, 0.959) * amount * (organic + 0.176 * (grain - 0.5));
  let road = incoming * (vec3f(1.0) - stain);
  let nearFade = 1.0 - smoothstep(92.0, 263.0, reach);
  if (nearFade <= 0.001) { return road; }

  let nearby = 1.0 - smoothstep(16.0, 43.0, reach);
  let pitch = u.pixel * u.region.zw * u.span;
  let pixelM = max(pitch.x, pitch.y) * p.z;
  var pool = 0.0;
  if (!roof) {
    pool = wetPile(world, normal, u.wetness) * (1.0 - cover) * select(1.0, 0.637, paving);
    let channel = smoothstep(0.238, 0.956, u.wetness) * smoothstep(0.987, 0.998, normal.y) * (1.0 - cover);
    pool = mix(pool, step(0.0, site.z), channel * abs(site.z) * 0.814);
  }
  var rings = vec3f(0.0);
  if (pixelM < 0.028 && u.rainLevel > 0.01 && nearby > 0.001 && !roof && cover < 0.951) {
    let r = mat2x2f(0.6, 0.8, -0.8, 0.6);
    let sight = -ray.xz / max(0.316, length(ray.xz));
    rings = poolRipple(world.xz, u.weatherTime, pixelM, sight);
    let second = poolRipple(r * world.xz * 1.478, u.weatherTime + 7.211, pixelM * 1.478, r * sight);
    rings += vec3f(transpose(r) * second.xy, second.z) * 0.57;
    rings *= (1.0 - cover) * (1.0 - 0.362 * site.y);
  }

  // Exposed chipseal retains a rough film on high points. Depressions
  // fill to a nearly level Fresnel surface.
  let tilt = clamp(-dot(ray / reach, normal), 0.08, 1.0);
  let irregular = 1.0 - smoothstep(0.003, 0.041, pixelM / tilt);
  let pores = vec2f(rainNoise(world.xz * 29.24), rainNoise(world.zx * 32.1 + vec2f(0.27))) - vec2f(0.5);
  var glint = pores * mix(0.039, 0.006, pool) * irregular;
  let swell = vec2f(rainNoise(world.xz * 5.34), rainNoise(world.zx * 4.75)) - vec2f(0.5);
  glint += swell * mix(0.029, 0.00394, pool) * (1.0 - smoothstep(0.018, 0.187, pixelM / tilt));
  glint += rings.xy * mix(0.019, 0.114, pool);
  normal = mix(normal, vec3f(0.0, 1.0, 0.0), pool * 0.835);
  normal = normalize(normal + vec3f(glint.x, 0.0, glint.y));

  let incident = ray / max(reach, 0.001);
  let incidence = clamp(-dot(incident, normal), 0.001, 1.0);
  let bounce = reflect(incident, normal);
  let baseline = select(select(0.062, 0.093, paving), 0.067, roof);
  let rough = mix(baseline, 0.0061, pool) * (1.0 + 0.32 * (grain - 0.5));
  var sky = wetSurround(bounce, rough, nearby);
  if (nearby > 0.001 && u.rainExtent.x > 0.0) {
    let start = p + toViewDirection(normal) * (0.012 + 0.0027 * p.z);
    let probe = rainRay(start, bounce, rough, jitter, incidence, true);
    sky = mix(sky, probe.rgb, nearby * probe.a);
  }
  let fresnel = 0.0204 + 0.9796 * pow(1.0 - incidence, 5.0);
  let water = mix(select(select(0.764, 0.607, paving), 0.481, roof), 0.982, pool) * amount;
  let reflection = water * nearFade * (0.036 + fresnel * 0.924);
  let needle = rings.z * (0.007 + 0.067 * pool) * amount;
  return mix(road, sky, reflection) + vec3f(0.789, 0.931, 1.0) * needle * u.sceneGrade;
}
`
