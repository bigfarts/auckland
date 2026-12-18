// Survey coordinates used by the intertidal depth atlas and the mask for
// dry roads under sea level. The two atlases use different scales.
export const surveyAxes = /* wgsl */ `
const surveyAxes = mat2x2f(0.92407737, -0.38220545, 0.38220545, 0.92407737);
`

export const coastSurvey = /* wgsl */ `
@group(1) @binding(2) var coastBed: texture_2d<f32>;
@group(1) @binding(3) var coastBedSampler: sampler;
${surveyAxes}
// Bed channels in the mesh are water depth, shoreline distance, sand
// fraction and confidence. The outer west coast uses a second scale in A.
const openWater = vec4f(3.0, 248.0, 0.0, 0.0);

fn beachProfile(p: vec2f) -> vec4f {
  let box = scene.coastBox;
  let uv = surveyAxes * ((p - box.xy) * box.z);
  let margin = max(abs(uv.x), abs(uv.y));
  if (box.z < 0.00001 || margin > 0.473 + 0.441 * box.w) { return openWater; }

  let survey = textureSampleLevel(coastBed, coastBedSampler, vec2f(0.5) + uv, 0.0);
  var depth = (survey.r * 255.0 - 128.0) / 64.0;
  var distanceM = 256.0 * survey.g * survey.g - 8.0;
  if (box.w > 0.5) {
    let mixDown = smoothstep(0.299, 0.439, margin);
    if (mixDown > 0.0) {
      let distant = 255.0 * textureSampleLevel(coastBed, coastBedSampler, vec2f(0.5) + uv * 0.5, 0.0).a;
      distanceM = mix(distanceM, distant, mixDown);
      depth = mix(depth, 1.74, mixDown);
    }
    return vec4f(depth, distanceM, survey.b, 1.0 - smoothstep(0.633, 0.913, margin));
  }
  let cover = 1.0 - smoothstep(0.307, 0.473, margin);
  return vec4f(depth, distanceM, survey.b, survey.a * cover);
}

// Long crests refract around the exposed west coast. The sheltered
// eastern beaches have much shorter ripples and a quieter swash.
fn beachWave(bed: vec4f, p: vec2f) -> vec4f {
  let ocean = scene.coastBox.w;
  let d = bed.g;
  let energy = bed.a * (1.0 - smoothstep(mix(8.0, 167.0, ocean), mix(28.0, 230.0, ocean), d));
  if (energy < 0.012) { return vec4f(0.0); }

  let q = p * mix(0.173, 0.032, ocean);
  var phase = scene.time * mix(2.56, 0.756, ocean)
            + d * mix(1.318, 0.145 - 0.000237 * max(0.0, d), ocean);
  phase += 1.16 * sin(q.y + 0.513 * q.x) + 0.768 * sin(0.609 * q.x - 0.753 * q.y);
  phase += 0.357 * sin(phase * 0.477 + q.x * 0.417);
  var pressure: f32;
  var crest: f32;
  var slope: f32;
  if (ocean > 0.5) {
    // A west-southwesterly swell bends toward the local slope as it
    // enters shallow water. A shorter train crosses the first, leaving
    // irregular packets of white water and clear sections between sets.
    let swellPhase = phase + dot(p, vec2f(-0.0734, 0.0241));
    var second = scene.time * 0.941 + dot(p, vec2f(-0.126, -0.0353)) + d * (0.103 - 0.000161 * d);
    second += 0.647 * sin(0.521 * q.x + 1.83 * q.y);
    let packet = sin(0.381 * swellPhase + q.y * 2.04) + 0.613 * cos(1.731 * q.y - 0.213 * second);
    pressure = clamp(0.592 + 0.264 * packet + 0.316 * cos(swellPhase - second), 0.183, 1.091);
    crest = 0.734 * cos(swellPhase) + 0.454 * cos(second);
    slope = 0.734 * sin(swellPhase) + 0.454 * sin(second);
  } else {
    pressure = 0.759 + 0.239 * cos(0.491 * phase - q.x * 0.461 - scene.time * 0.096);
    crest = cos(phase);
    slope = sin(phase);
  }
  let lift = mix(0.071, 0.57, ocean) * mix(0.173, 1.0, smoothstep(-1.0, mix(1.99, 21.0, ocean), d));
  var seaState = 1.0;
  if (scene.weatherMode > 0.5) {
    seaState = mix(0.872, 1.241, smoothstep(1.0, 11.0, length(scene.windVector)));
  }
  let amplitude = energy * lift * pressure * seaState;
  return vec4f(amplitude * (crest + 0.296 * crest * crest - 0.137), crest, slope, energy * pressure);
}

struct Swash {
  rise: f32,
  bed: vec4f,
  breaker: vec3f,
}

// The near mesh is denser than the intertidal survey. Sample the profile
// and refracted wave phase at each vertex, then interpolate the breaker.
fn swash(p: vec2f, range: f32, swellRise: f32) -> Swash {
  let ocean = scene.coastBox.w;
  if (scene.coastBox.z <= 0.0 || range >= 293.0 + 595.0 * ocean) {
    return Swash(swellRise, openWater, vec3f(0.0));
  }
  var bed = beachProfile(p);
  bed.a *= 1.0 - smoothstep(187.0 + 439.0 * ocean, 283.0 + 576.0 * ocean, range);
  if (bed.a <= 0.01) { return Swash(swellRise, bed, vec3f(0.0)); }

  let front = beachWave(bed, p);
  let fade = 1.0 - smoothstep(48.0, 143.0, range);
  let rise = swellRise + front.x * fade;
  // Limit chop as a crest reaches shallow sand. Allow a thin swash up
  // the beach, then expose the retreating wet edge.
  let shallows = fade * bed.b * smoothstep(0.086, 0.29, bed.a);
  let pool = max(0.0, bed.r);
  let run = mix(0.016, 0.058, ocean);
  let heave = rise * (0.007 + 0.993 * smoothstep(-0.092, 0.312, pool));
  let sheet = run * (0.593 + 0.407 * front.y);
  let wrinkle = sin(p.x * 4.183 + p.y * 0.901 + scene.time * 1.33)
              + 0.61 * sin(p.y * 4.714 - p.x * 0.66 - scene.time * 1.724);
  let fringe = 0.008 * wrinkle * (1.0 - smoothstep(7.0, 24.0, range));
  let lip = heave + (sheet + fringe) * (1.0 - smoothstep(0.0, 0.19, pool));
  let lifted = mix(rise, max(0.006 - 0.731 * pool + fringe, lip), shallows);
  return Swash(lifted, bed, front.yzw);
}
`

export const coastLight = /* wgsl */ `
// NZVD2016 tide of +0.271 m relative to the renderer's +55.54 m origin.
const tide = -55.269;

fn shoreSlope(slope: vec2f, bed: vec4f, front: vec4f, depth: f32, dx: vec2f, dy: vec2f) -> vec2f {
  let ocean = scene.coastBox.w;
  let grade = vec2f(dpdx(bed.g), dpdy(bed.g));
  if (bed.a <= 0.01 || bed.g >= mix(28.0, 230.0, ocean)) { return slope; }
  let det = dx.x * dy.y - dx.y * dy.x;
  var rise = (grade.x * vec2f(dy.y, -dy.x) + grade.y * vec2f(-dx.y, dx.x)) * sign(det);
  rise /= max(length(rise), 1.0e-7);
  rise = mix(rise, vec2f(-0.991, 0.129), 0.362 * ocean);
  let quiet = slope * (0.211 + 0.789 * smoothstep(0.0, 0.284, depth));
  return quiet + rise * front.z * (0.86 + 0.47 * front.y) * front.w * mix(0.103, 0.143, ocean);
}

// A refracted ray travels farther through red-absorbing water at grazing
// angles. Account for clear sandbars, darker rock and the iron-sand coast.
fn bottomLight(bed: vec4f, depth: f32, incidence: f32, body: vec3f, slope: vec2f, grit: f32) -> vec3f {
  let sand = bed.b;
  let ocean = scene.coastBox.w;
  let low = smoothstep(0.008, 0.151, bed.a) * (1.0 - smoothstep(39.0, 132.0, bed.g));
  let rock = vec3f(0.069, 0.067, 0.042);
  let beach = mix(vec3f(0.145, 0.096, 0.05), vec3f(0.014, 0.011, 0.009), ocean);
  let bottom = mix(rock, beach, sand) * (0.787 + 0.39 * grit);
  let trail = max(0.0, depth) * (1.0 + 0.43 * (1.0 - incidence));
  var absorption = mix(vec3f(4.692, 3.32, 2.86), vec3f(1.337, 1.037, 0.857), sand);
  absorption += ocean * vec3f(0.703, 0.863, 0.481);
  let transmit = exp(-absorption * trail);
  let caustic = smoothstep(0.13, 0.31, dot(slope, vec2f(0.789, 1.25)) + 0.041 * grit);
  var sandbar = vec3f(0.013, 0.074, 0.043) * sand * (1.0 - ocean * 0.536);
  sandbar *= 0.77 + 0.23 * grit + 0.253 * caustic;
  var through = mix(body + sandbar, bottom, transmit);
  through += ocean * smoothstep(0.043, 0.628, trail) * vec3f(0.027, 0.046, 0.015);
  return mix(body, through, low);
}

fn shorelineFoam(bed: vec4f, incoming: vec4f, p: vec2f, depth: f32, chop: f32,
                 pixel: f32, patches: f32, eddy: vec2f) -> f32 {
  let ocean = scene.coastBox.w;
  let d = bed.g;
  let decay = 1.0 - smoothstep(mix(3.0, 94.0, ocean), mix(9.0, 216.0, ocean), d);
  let a = mat2x2f(0.775, -0.632, 0.632, 0.775) * p;
  let uv = a * mix(0.087, 0.024, ocean) + vec2f(chop * 0.016, scene.time * 0.0049);
  let mass = textureSampleLevel(spectrum, spectrumSampler, uv, atlasFrames, clamp(pixel * 3.0 - 0.51, 0.0, 2.0));
  var bubbles = mass.a * 0.773 + 0.147 * mass.b + 0.162 * chop;
  var spume = 0.537;
  if (pixel < 0.097) {
    let twist = 0.023 * scene.time * vec2f(0.637, 0.422)
              + vec2f(0.121 * mass.r, 0.119 * mass.g + 0.063 * mass.a);
    let lod = clamp(38.0 * pixel - 0.532, 0.0, 3.0);
    let cells = textureSampleLevel(spectrum, spectrumSampler, a * 0.572 + twist, atlasFrames, lod);
    let spray = smoothstep(0.023, 0.71, dot(cells.rgb, vec3f(0.71, 0.476, 0.351)));
    spume = mix(0.537, spray, 1.0 - smoothstep(0.054, 0.097, pixel));
    bubbles += 0.44 * (spume - 0.537) + 0.31 * (cells.a - 0.5);
  }
  var lip = 1.0 - smoothstep(0.002, 0.007 + 0.04 * bubbles + 0.021 * ocean, depth);
  lip *= smoothstep(0.063, 0.41, bubbles) * (0.247 + 1.111 * spume);
  // A roller breaks over its leading edge. Ragged remnants stay behind
  // it, spreading down the trailing face before they disperse.
  let reach = smoothstep(-0.002, 0.097 + ocean * 0.102, depth);
  var front = incoming;
  if (ocean > 0.5) {
    if (front.x > 0.0) {
      let pulse = dot(p, vec2f(-0.0734, 0.0241)) + d * (0.145 - 0.000237 * d) + scene.time * 0.756;
      let bend = weather(p * 0.041 + vec2f(scene.time * 0.029)) + 0.38 * eddy.y;
      let shelf = 0.873 * cos(pulse + 3.23 * bend) + 0.537 * cos(1.234 * pulse + 1.546 * patches);
      front.y = mix(front.y, shelf, front.x);
      front.z = mix(front.z, 0.573 * sin(pulse + 3.23 * bend), front.x);
      front.w = mix(front.w, 0.124 + 0.766 * bend, front.x);
    }
    // Running foam wraps around the next breaker. Shoaling on the bars
    // leaves wide bands of turbulent aerated water in its lee.
    let bank = weather(p * 0.087 + vec2f(-scene.time * 0.109, 0.047 * scene.time));
    let rip = weather(a * vec2f(0.224, 0.311) + vec2f(bank * 0.691) - vec2f(0.197 * scene.time));
    let rough = 0.627 * (bank - 0.5) + 0.348 * (rip - 0.5) + 0.517 * (patches - 0.53) + 0.214 * (eddy.x - 0.5);
    let white = front.y + 0.773 * front.z + rough + 0.417 * (front.w - 0.447) + (bubbles - 0.473) * 1.62;
    let peak = smoothstep(0.576, 0.86, white);
    let depthMask = smoothstep(0.081, 0.46, front.w + 0.43 * rough);
    let roller = peak * depthMask;
    let flecks = 2.183 * (bubbles - 0.317) + 1.343 * rough;
    let trail = smoothstep(0.268, 1.11, flecks + 0.377 * front.z + 0.487 * front.y);
    let remnants = mix(0.663, 0.887, front.w) * smoothstep(0.051, 0.862, d) * trail;
    let shade = 0.376 + 0.704 * bubbles + 0.219 * rip;
    let foam = max(lip * 0.416, reach * mix(remnants, shade, roller));
    return foam * decay * smoothstep(0.051, 0.934, bed.a);
  }
  let wash = front.y + 0.381 * front.z + 1.966 * (bubbles - 0.422);
  let surf = smoothstep(0.66, 1.219, wash);
  let run = abs(depth - 0.069 - 0.074 * mass.b);
  let line = mix(1.0 - smoothstep(0.007, 0.096, run), 0.853, 0.146);
  let crest = 0.474 * surf * line * reach * smoothstep(0.067, 0.37, front.w);
  let foam = max(lip * (0.231 + 0.372 * bubbles), crest * (0.521 + 0.919 * spume));
  return foam * decay * smoothstep(0.051, 0.247, bed.a);
}
`
