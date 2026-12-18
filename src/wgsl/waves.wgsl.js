// Shared between the moving sea mesh and vessel wakes. The array is
// the periodic wave-spectrum.js atlas: 64 frames in 9.5 s over 36 m.
export const waveField = /* wgsl */ `
// Fold each band's frequency before multiplying by elapsed seconds.
// Matching the f32 rates keeps long voyages in phase with their wakes.
const waveRate: f32 = 1.0 / 9.5;
const atlasFrames = 64;
const atlasWidth = 36.0;

// The atlas has a mean direction of (0.93, 0.3675). Project three systems
// 60 degrees apart so gusts can rotate without swivelling the sea about
// a fixed world origin. Matrix constructors take columns.
const oblique = mat2x2f(0.5, -0.8660254, 0.8660254, 0.5);
const crosswind = mat2x2f(0.5, 0.8660254, -0.8660254, 0.5);
const breeze = mat2x2f(0.887994, 0.459855, -0.459855, 0.887994);
const gust = mat2x2f(0.75327, -0.65769, 0.65769, 0.75327);

fn slopeWeights() -> vec3f {
  let speed = length(scene.windVector);
  let axis = scene.windVector / max(0.001, speed);
  let mean = vec2f(0.93, 0.3675);
  let along = vec3f(dot(mean, axis), dot(mean, oblique * axis), dot(mean, crosswind * axis));
  // Swell from the gulf can persist even when the local air is still.
  let driven = smoothstep(0.12, 3.2, speed);
  return mix(vec3f(0.683, 0.321, 0.382), along * along * along * along, driven);
}

fn wavetrain(p: vec2f) -> vec2f {
  let q = p * 0.0084;
  let meander = vec2f(sin(q.y + 0.77 * sin(q.x * 1.7)), cos(q.x - 0.57 * cos(q.y)));
  return p + meander * 4.81;
}

// Decode horizontal slopes, elevation and ridge strength. Time is in
// atlas periods, with linear interpolation across the last frame seam.
fn swell(position: vec2f, time: f32, lod: f32) -> vec4f {
  if (scene.isChoppy == 0u) { return vec4f(0.0); }
  let frame = fract(time) * f32(atlasFrames);
  let first = i32(floor(frame));
  let next = (first + 1) % atlasFrames;
  let uv = position * (1.0 / atlasWidth);
  let a = textureSampleLevel(spectrum, spectrumSampler, uv, first, lod);
  let b = textureSampleLevel(spectrum, spectrumSampler, uv, next, lod);
  let sample = mix(a, b, fract(frame)) * 255.0 - vec4f(128.0);
  return sample * (vec4f(0.384, 0.384, 0.236, 1.0) / 127.0);
}
`

export const waveHeight = /* wgsl */ `
fn displacement(p: vec2f, range: f32) -> f32 {
  let t = scene.time * waveRate;
  let fade = 1.0 - smoothstep(18.0, 87.0, range);
  if (scene.weatherMode > 0.5) {
    let train = wavetrain(p);
    let height = vec3f(
      swell(train, t, 0.0).z,
      swell(oblique * train * 1.27 + vec2f(19.0), scene.time * (1.127 * waveRate) + 0.17, 0.0).z,
      swell(crosswind * train * 0.897 + vec2f(6.0), scene.time * (0.947 * waveRate) + 0.72, 0.0).z
    );
    let energy = mix(0.44, 1.18, smoothstep(0.1, 9.0, length(scene.windVector)));
    return dot(slopeWeights(), height) * energy * fade;
  }
  let height = swell(p, t, 0.0).z
             + 0.38 * swell(breeze * p * 1.733 + vec2f(11.87), scene.time * (1.34 * waveRate) + 0.151, 0.0).z;
  return height * fade;
}
`

export const waveSlopes = /* wgsl */ `
fn ripples(p: vec2f, lod: f32, fetch: f32) -> vec3f {
  let t = scene.time * waveRate;
  let base = swell(p, t, lod);
  if (scene.weatherMode > 0.5) {
    let weights = slopeWeights();
    let left = swell(oblique * p * 1.27 + vec2f(19.0), scene.time * (1.127 * waveRate) + 0.17, lod + 0.345);
    let right = swell(crosswind * p * 0.897 + vec2f(6.0), scene.time * (0.947 * waveRate) + 0.72, lod - 0.157);
    // Transform slopes back into world axes with the inverse rotation.
    var slope = (weights.x + 0.143) * base.xy
              + (weights.y + 0.148) * (left.xy * oblique)
              + (weights.z + 0.157) * (right.xy * crosswind);
    var ridge = dot(vec3f(base.a, left.a, right.a), weights);

    // Sub-pixel waves contribute to roughness. Fade this band before
    // dropping its two interpolated atlas samples.
    if (lod < 2.4) {
      let chop = swell(gust * p * 8.413, scene.time * (2.928 * waveRate) + 0.312, lod + 2.071);
      let resolved = 1.0 - smoothstep(1.61, 2.4, lod);
      slope += 1.119 * resolved * (chop.xy * gust);
      ridge += 0.327 * resolved * chop.a;
    }
    if (lod < 0.84) {
      let fine = swell(p * 19.738, scene.time * (4.384 * waveRate) + 0.734, lod + 3.287);
      let capillary = swell(breeze * p * 36.642, scene.time * (6.192 * waveRate) + 0.63, lod + 4.326);
      slope += 1.079 * fine.xy + 0.81 * (capillary.xy * breeze);
      ridge += (0.183 * fine.a + 0.091 * capillary.a) * (1.0 - smoothstep(0.16, 0.84, lod));
    }
    return vec3f(slope * fetch, ridge);
  }

  let secondary = swell(breeze * p * 1.733 + vec2f(11.87), scene.time * (1.34 * waveRate) + 0.151, lod + 0.78);
  var slope = base.xy + 0.66 * (secondary.xy * breeze);
  var ridge = base.a + 0.39 * secondary.a;
  // Short wind ripples at two angles to the longer crests.
  if (lod < 3.1) {
    let chop = swell(gust * p * 5.127, scene.time * (2.26 * waveRate) + 0.312, lod + 2.359);
    slope += 0.474 * (chop.xy * gust);
    ridge += 0.27 * chop.a;
  }
  if (lod < 1.7) {
    // Compose gust * breeze before rounding to f32. Applying two
    // rounded rotations can move a short ripple on distant coastlines.
    let rotation = mat2x2f(0.97134125, -0.2376298, 0.2376298, 0.97134125);
    let wind = swell(rotation * p * 9.141, scene.time * (3.023 * waveRate) + 0.431, lod + 2.992);
    slope += 0.389 * (wind.xy * rotation);
    ridge += 0.177 * wind.a;
  }
  if (lod < 0.6) {
    let fine = swell(p * 19.738, scene.time * (4.38 * waveRate) + 0.734, lod + 4.31);
    let capillary = swell(breeze * p * 48.142, scene.time * (6.712 * waveRate) + 0.63, lod + 5.59);
    slope += 0.329 * fine.xy + 0.319 * (capillary.xy * breeze);
  }
  return vec3f(slope * fetch, ridge);
}
`
