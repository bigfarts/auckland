import {
  screenPass, viewDepth, finiteColour, filmGrain, filmCurve, lensResponse, lensSpill
} from './film.wgsl.js'
import {depthNormal,contactLight} from './contact-light.wgsl.js'
import {weatherScreen} from './weather-screen.wgsl.js'
import {rainScreen} from './rain-screen.wgsl.js'
import {temporal} from './temporal.wgsl.js'

// The compact quality tier drops the district shadow transform, the
// corresponding comparison texture and the highlight pyramid. Keep every
// other texture slot stable, including the holes in the compact layout.
function scene(samples,wide){
  return /* wgsl */`
diagnostic(off, derivative_uniformity);
const sampleCount: i32 = ${samples};

struct Scene {
  ${wide?'viewToDistrict: mat4x4f,\n  ':'@align(16) '}history: f32,
  sampleOffset: f32,
  travelFrame: u32,
  reconstruct: u32,
  viewToSun: mat4x4f,
  pixel: vec2f,
  span: vec2f,
  region: vec4f,
  clip: vec2f,
  exposure: f32,
  linearOutput: u32,
  light: vec3f,
  twilightResponse: f32,
  oldClipFromView: mat4x4f,
  moving: u32,
  extended: u32,
  eyeToWorld: mat4x4f,
  shadowGain: f32,
  sceneGrade: vec3f,
  weatherMode: f32,
  weatherTime: f32,
  solarScale: f32,
  rainLevel: f32,
  wetness: f32,
  nightLevel: f32,
  cloudCover: f32,
  mistDensity: f32,
  hazeTint: vec3f,
  sunVector: vec3f,
  windVector: vec2f,
  cloudShadowBox: vec4f,
  fogHeight: f32,
  solarFlux: vec3f,
  windOffset: vec2f,
  rainExtent: vec2f,
  rainMip: f32,
  stationGloss: u32,
  rainBox: vec4f,
  lampPower: f32,
}
@group(0) @binding(1) var<uniform> u: Scene;

@group(1) @binding(32) var frame: texture_2d<f32>;
@group(1) @binding(33) var frameSampler: sampler;
@group(1) @binding(34) var depth: texture_depth_2d;
@group(1) @binding(35) var depthSampler: sampler;
@group(1) @binding(36) var previous: texture_2d<f32>;
@group(1) @binding(37) var previousSampler: sampler;
${wide?`@group(1) @binding(38) var highlights: texture_2d<f32>;
@group(1) @binding(39) var highlightsSampler: sampler;`:''}
@group(1) @binding(40) var canopy: texture_depth_2d;
@group(1) @binding(41) var canopySampler: sampler_comparison;
${wide?`@group(1) @binding(42) var districtSun: texture_depth_2d;
@group(1) @binding(43) var districtSunSampler: sampler_comparison;`:''}
@group(1) @binding(44) var exposureValue: texture_2d<f32>;
@group(1) @binding(45) var exposureSampler: sampler;
@group(1) @binding(46) var vapour: texture_2d<f32>;
@group(1) @binding(47) var vapourSampler: sampler;
@group(1) @binding(48) var weatherSky: texture_2d<f32>;
@group(1) @binding(49) var weatherSkySampler: sampler;
@group(1) @binding(50) var cloudShadow: texture_2d<f32>;
@group(1) @binding(51) var cloudShadowSampler: sampler;
@group(1) @binding(52) var sunMeter: texture_2d<f32>;
@group(1) @binding(53) var sunMeterSampler: sampler;
@group(1) @binding(54) var rainImage: texture_2d<f32>;
@group(1) @binding(55) var rainImageSampler: sampler;
@group(1) @binding(56) var rainProbe: texture_cube<f32>;
@group(1) @binding(57) var rainProbeSampler: sampler;
@group(1) @binding(58) var rainCapture: texture_2d<f32>;
@group(1) @binding(59) var rainSampler: sampler;
@group(1) @binding(60) var lampField: texture_2d<f32>;
@group(1) @binding(61) var lampFieldSampler: sampler;
`
}

const reconstruction=/* wgsl */`
${viewDepth}
// View coordinates use positive depth. The view matrices, including the
// sun and district projections, expect a negative camera Z direction.
fn positionAt(uv: vec2f) -> vec3f {
  let z = viewDistanceAt(textureSample(depth, depthSampler, uv), u.clip);
  let screen = uv * u.region.zw + u.region.xy - vec2f(0.5);
  return vec3f(screen * u.span, 1.0) * z;
}

fn rotation(m: mat4x4f) -> mat3x3f {
  return mat3x3f(m[0].xyz, m[1].xyz, m[2].xyz);
}

fn toWorldDirection(v: vec3f) -> vec3f {
  return rotation(u.eyeToWorld) * vec3f(v.xy, -v.z);
}

fn toViewDirection(v: vec3f) -> vec3f {
  let eye = transpose(rotation(u.eyeToWorld)) * v;
  return vec3f(eye.xy, -eye.z);
}
`

const sunlightPath=/* wgsl */`
// March the finite, sunlit portion of the view ray. Resting views
// accumulate extra jittered samples without changing overall exposure.
fn lightShafts(ray: vec3f, reach: f32, sunlight: f32, jitter: f32) -> vec3f {
  let metres = min(reach, 43.0);
  let direction = vec3f(ray.xy, -ray.z);
  let origin = u.viewToSun[3].xyz;
  let delta = rotation(u.viewToSun) * direction * metres;
  let wideOrigin = u.viewToDistrict[3].xyz;
  let wideDelta = rotation(u.viewToDistrict) * direction * metres;
  var scattered = 0.0;
  let steps = select(12, 4, u.travelFrame != 0u);
  for (var i = 0; i < steps; i++) {
    let t = (f32(i) + jitter) / f32(steps);
    // Stay within the near frustum across the whole snapped grid,
    // including the last frame before a shadow-map refresh.
    if (metres * t < 24.5) {
      let test = origin + delta * t;
      scattered += textureSampleCompareLevel(canopy, canopySampler, test.xy, test.z);
    } else {
      let test = wideOrigin + wideDelta * t;
      scattered += textureSampleCompareLevel(districtSun, districtSunSampler, test.xy, test.z);
    }
  }
  scattered *= 1.0 / f32(steps);
  return vec3f(1.0, 0.91, 0.66) * (0.000056 * metres * scattered)
       * (0.48 + 4.5 * pow(sunlight, 6.0));
}
`

const shafts=/* wgsl */`
  // Live weather replaces the clear-sky veil outright below.
  if (u.weatherMode <= 0.5 || surface) {
    air.veil += lightShafts(ray, reach, sunlight, jitter);
  }`

const spill=/* wgsl */`
    let highlightsAtPixel = lightSpill(uv, 1.0 / (u.pixel.y * 1080.0));
    let grade = mix(u.sceneGrade, vec3f(1.0), smoothstep(0.998, 0.999, p.z / u.clip.y));
    air.veil += 0.0167 * highlightsAtPixel * grade;`

// HDR scene, linear lighting and aerial perspective, then film response.
// A photographic tile leaves this pass in linear light for later development.
export function process({SAMPLES=12}={}){
  const samples=Number(SAMPLES)
  const wide=samples>6
  return screenPass(/* wgsl */`
${scene(samples,wide)}
${finiteColour}
${filmGrain}
${filmCurve}
${lensResponse}
${wide?lensSpill:''}
${reconstruction}
${depthNormal}
${contactLight}
${weatherScreen}
${rainScreen}
${temporal}
${wide?sunlightPath:''}

@fragment
fn main(@location(0) uv: vec2f, @builtin(position) fragment: vec4f) -> @location(0) vec4f {
  let p = positionAt(uv);
  let origin = round(u.region.xy / (u.region.zw * u.pixel));
  let jitter = fract(grainAt(fragment.xy + origin) + u.sampleOffset);
  let shaded = textureSample(frame, frameSampler, uv);
  var incoming = shaded.rgb;
  if (invalidColour(incoming)) { incoming = vec3f(0.0); }
  var contact = vec3f(1.0);
  if (p.z < 65.0) {
    let gain = contactGain(uv, p, jitter * 6.28318);
    contact = mix(gain, vec3f(1.0), smoothstep(27.0, 65.0, p.z));
  }
  if (invalidColour(contact)) { contact = vec3f(1.0); }

  let ray = normalize(p);
  let sunlight = max(dot(ray, u.light), 0.0);
  let reach = length(p);
  let surface = p.z < u.clip.y * 0.999;
  var air = clearAir(p.z, reach, sunlight);${wide?shafts:''}

  // The aerial survey already contains diffuse daylight. Restore contrast
  // in sheltered far surfaces without altering street exposure or sky detail.
  let diffuse = dot(incoming, vec3f(0.222, 0.671, 0.107));
  let reachGrade = smoothstep(497.0, 1640.0, reach) * (1.0 - smoothstep(7200.0, 14300.0, reach));
  let contrast = mix(0.704, 0.926, smoothstep(0.187, 0.775, diffuse));
  air.visibility *= mix(1.0, contrast, reachGrade);

  var sourceGain = vec3f(1.0);
  if (u.weatherMode > 0.5) {
    if (surface) {
      // Prelit surfaces already include the time-of-day response.
      if (abs(shaded.a - 0.775) > 0.029) {
        let world = (u.eyeToWorld * vec4f(p.xy, -p.z, 1.0)).xyz;
        sourceGain = u.sceneGrade * localCloudShade(world, reach, diffuse);
        incoming *= sourceGain;
      }
      if (u.wetness > 0.001) {
        incoming = wetSurface(uv, incoming, p, shaded.a, jitter);
      }
      air = maritimeAir(p, reach, sunlight, air);
    } else {
      air.veil = vec3f(0.0);
    }
    air.veil += veilingLight(ray, reach);
    if (u.lampPower > 0.0) {
      incoming += textureSample(lampField, lampFieldSampler, uv).rgb * u.lampPower;
    }
  } else if (u.shadowGain > 0.0 && reach > 145.0 && surface) {
    incoming *= cloudTransmission(p, reach, diffuse);
  }
  if (u.stationGloss != 0u && abs(shaded.a - 0.28125) < 0.006) {
    incoming = stoneSurface(uv, incoming, p, jitter);
  }
  incoming *= contact;
  sourceGain *= contact;

  var colour = incoming * air.visibility + air.veil;
  if (u.linearOutput == 0u) {${wide?spill:''}
    let gain = lensGain(uv, u.exposure);
    colour = display((incoming * air.visibility + air.veil) * gain, u.extended != 0u);
    if (u.moving != 0u && u.reconstruct == 0u && shaded.a > 0.2) {
      // Apply the same sky attenuation to the neighbourhood bounds to
      // avoid a daylight fringe around edges in moving night scenes.
      let extra = (incoming - shaded.rgb * sourceGain) * air.visibility;
      colour = accumulate(uv, p, colour, gain * air.visibility * sourceGain, (air.veil + extra) * gain);
    }
    colour += vec3f((jitter - 0.5) * 0.009);
  }
  if (invalidColour(colour)) { colour = vec3f(0.0); }
  var code = select(packDistance(p.z), 1.0, u.linearOutput != 0u);
  if (u.reconstruct != 0u && shaded.a <= 0.2) { code = 0.0; }
  return vec4f(holdExposure(uv, colour, code, reach, shaded.a), code);
}
`)
}
