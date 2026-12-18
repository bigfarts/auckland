// Local wave spectra, broad wind shadows and the current through the
// Harbour Bridge. All three fields are anchored in world metres.
export const seaMotion = /* wgsl */ `
// The last atlas layer stores independent uniform noise in its alpha
// channel. Cubic interpolation of the lattice position lets one bilinear
// sample represent four neighbouring values of the breeze field.
fn weather(p: vec2f) -> f32 {
  if (scene.isChoppy == 0u) { return 0.5; }
  let f = fract(p);
  let uv = (floor(p) + f * f * (vec2f(3.0) - 2.0 * f) + vec2f(0.5)) / 128.0;
  return textureSampleLevel(spectrum, spectrumSampler, uv, atlasFrames, 0.0).a;
}

struct SeaWind {
  flow: vec2f,
  broad: f32,
  field: f32,
  slick: f32,
  gustLine: f32,
  strength: f32,
  fetch: f32,
  streaks: f32,
  drift: f32,
}

fn windAt(p: vec2f) -> SeaWind {
  // Parallel shear bands collect small ripples and foam. Compress distance
  // across the wind, perturbing the run by the broad currents.
  let broad = weather(p * 0.0036 + vec2f(17.0));
  let fetchAxis = mat2x2f(0.941, -0.338, 0.338, 0.941) * p;
  var bands = fetchAxis * vec2f(0.0371, 0.187) + vec2f(broad * 3.193);
  bands.y += 1.183 * weather(p * 0.0184 + vec2f(6.7)) + 0.291 * weather(p * 0.0994);
  let slick = weather(bands + vec2f(-scene.time * 0.105, 0.0));
  let gustLine = weather(bands * vec2f(2.43, 3.71) + vec2f(-scene.time * 0.296, 0.0));
  let field = 0.61 * weather(p * vec2f(0.014, 0.031) + vec2f(broad * 0.917)) + 0.39 * weather(p * 0.061);
  var wind = smoothstep(0.145, 0.823, 0.54 * field + 0.352 * broad + 0.108 * slick);
  var flow = p + vec2f(weather(p * 0.029), weather(p * 0.034 + vec2f(3.28))) * 2.74;

  // Advect the long wind shadows and slicks between gust fronts
  // independently of individual wave phases.
  var fetch = 0.642 + 0.966 * wind + 0.273 * gustLine;
  var streaks = 0.0;
  var drift = 0.5;
  if (scene.weatherMode > 0.5) {
    flow = wavetrain(p) + (flow - p - vec2f(1.37)) * 0.683;
    let shelf = mat2x2f(0.923, -0.385, 0.385, 0.923) * (p - scene.windOffset * 0.418);
    let channel = weather(shelf * vec2f(0.0043, 0.0111));
    let stream = shelf + vec2f(13.83 * channel) + vec2f(3.72 * weather(shelf * 0.027));
    let front = weather(stream * vec2f(0.022, 0.058));
    let filament = weather(stream * vec2f(0.033, 0.109) + vec2f(0.451 * front));
    let longSlick = weather(stream * vec2f(0.0034, 0.031) + vec2f(0.41 * front));
    let damp = smoothstep(0.21, 0.782, 0.301 * channel + 0.416 * longSlick + 0.219 * front + 0.064 * filament);
    streaks = smoothstep(0.46, 0.83, 0.477 * longSlick + 0.321 * front + 0.202 * filament);
    drift = mix(channel, damp, 0.83);
    fetch = (0.309 + 0.741 * damp + 0.271 * filament) * (0.86 + 0.588 * wind + 0.193 * gustLine);
    wind = mix(wind, drift, 0.51);
  }
  return SeaWind(flow, broad, field, slick, gustLine, wind, fetch, streaks, drift);
}

// Chainage in metres from the southern viaduct, following crossing.js.
fn pierDistance(s: f32) -> f32 {
  let south = abs(vec4f(s) - vec4f(71.1, 171.65, 272.25, 382.08));
  let north = abs(vec4f(s) - vec4f(493.3, 670.18, 914.02, 1090.9));
  let d = min(south, north);
  return min(min(d.x, d.y), min(d.z, d.w));
}

struct PierWake {
  foam: f32,
  contactShadow: f32,
  sediment: f32,
}

// Turbulent eddies down-current of the concrete. The length and spread
// of each wake depend on distance from its own cutwater.
fn eddies(p: vec2f, flow: vec2f, ridge: f32) -> PierWake {
  let v = p - scene.alignment.xy;
  // Flood tide runs up-harbour, to the western side of the span.
  let r = -dot(v, scene.alignment.zw);
  let s = dot(v, vec2f(scene.alignment.w, -scene.alignment.z));
  if (s < 35.0 || s > 1150.0 || r < -44.0 || r > 212.0) { return PierWake(0.0, 1.0, 0.0); }

  let breadth = select(11.77, 13.79, s < 117.0 || s > 1021.0);
  let thickness = select(3.66, 4.28, breadth > 12.0);
  let q = vec2f(abs(r) - breadth, pierDistance(s) - thickness);
  let distanceM = length(max(q, vec2f(0.0))) + min(max(q.x, q.y), 0.0);
  let swirl = smoothstep(-0.73, 1.13, ridge * 0.52 + flow.y * 2.56);
  let tail = max(0.0, r - breadth);

  // A chain of staggered vortices, alternately shed from each side,
  // makes a soft filament of sediment. Advect the small eddies along it.
  let phase = tail * 0.153 - scene.time * 0.224 + s * 0.0128;
  let speed = tail - scene.time * 1.08;
  let crossFlow = weather(vec2f(speed * 0.116, s * 0.308)) - 0.5;
  let small = weather(vec2f(speed * 0.387, s * 0.941)) - 0.5;
  let run = tail * 0.059;
  let centre = run * (0.57 * sin(phase) + 1.047 * crossFlow) + 0.472 * sin(speed * 0.241);
  let meander = weather(vec2f(speed * 0.076, s * 0.224 + sin(phase) * 0.31)) - 0.5;
  let crossLine = pierDistance(s + centre + small * 1.66 + meander * 1.883);
  let widening = thickness + run;

  // Turbulence diffuses into a single broken tail. Phase and strength
  // vary across the two wake shoulders as the rollers separate.
  let wobble = weather(vec2f(speed * 0.042 + 0.73, s * 0.167 + phase * 0.668));
  let fade = exp(-tail * 0.024);
  let flowline = (crossLine - widening + wobble * run) / (1.12 + run * 1.383);
  let threads = exp(-flowline * flowline);
  let wake = (1.0 - smoothstep(-0.51, 1.91, flowline))
           * smoothstep(-1.0, 2.0, r - breadth) * (1.0 - smoothstep(9.0, 147.0, tail));
  let edge = abs(flowline + 0.183 + flow.x * 1.884 + crossFlow * 0.386);
  let streak = smoothstep(0.0, 2.1, tail) * (1.0 - smoothstep(1.0, 107.0, tail))
             * (1.0 - smoothstep(0.0, 0.79, edge)) * clamp(0.584 + 0.61 * small + 0.398 * ridge, 0.0, 1.0);

  // Breaking wavelets and the brighter upstream bow wave hug the footing.
  // The downstream current widens much more slowly than the foam.
  let foamNoise = weather(vec2f(speed * 0.624 + swirl * 0.517, s * 1.68));
  let crest = sin(distanceM * 3.827 - scene.time * 2.266 + 2.013 * crossFlow);
  let headWave = (1.0 - smoothstep(0.12, 5.196, distanceM)) * (0.5 + 0.5 * crest);
  let lip = 0.37 + 0.77 * swirl + 1.114 * foamNoise + 0.91 * crossFlow;
  let contact = 1.0 - smoothstep(0.052, max(0.126, lip), distanceM);
  var foam = (contact * (0.277 + 0.31 * swirl) + 0.16 * headWave) * (0.41 + 0.957 * foamNoise);
  foam += streak * (0.042 + 0.141 * foamNoise) * fade * wobble;
  let mist = weather(vec2f(speed * 0.052 + sin(phase) * 0.29, s * 0.171 + phase * 0.34));
  var sand = wake * (0.127 + 0.374 * threads) * (0.139 + 0.731 * swirl + 0.581 * mist + 0.47 * small);
  sand *= 0.137 + 1.091 * fade + 0.517 * mist;
  let contactShadow = 1.0 - 0.876 * exp(-0.329 * max(0.0, distanceM));
  return PierWake(foam, contactShadow, sand);
}
`
