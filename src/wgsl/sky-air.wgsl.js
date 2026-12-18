import { air, beams, clearSky, quad, sampled, uplight } from './sky-common.wgsl.js'

const transmittance = /* wgsl */ `
${air}
@fragment
fn main(@location(0) coord: vec2f) -> @location(0) vec4f {
  let ray = skyInputs(coord);
  let h = ray.x;
  let mu = ray.y;
  let groundLimit = -sqrt(max(0.0, h * (2.0*earth + h))) / (earth + h);
  let visible = smoothstep(groundLimit - 0.00465, groundLimit + 0.00465, mu);
  if (visible == 0.0) { return vec4f(0.0); }

  let lengthKm = shell(h, mu, topAir);
  var tau = vec3f(0.0);
  var previous = 0.0;
  for (var i = 1; i <= 64; i++) {
    let u = f32(i) * (1.0 / 64.0);
    let d = lengthKm * mix(u*u, u, 0.073);
    let medium = optical(altitude(h, mu, (d + previous)*0.5));
    tau += medium.extinction * (d - previous);
    previous = d;
  }
  return vec4f(exp(-tau) * visible, visible);
}
`

// Angular transport after the first bounce is close to isotropic. Integrate
// each incoming direction and sum a geometric series for the higher orders.
// Neither this pass nor the optical columns need to run on a moving frame.
const multiple = /* wgsl */ `
${sampled('pathLight', 32)}
${air}
${beams}
@fragment
fn main(@location(0) coord: vec2f) -> @location(0) vec4f {
  let ray = skyInputs(coord);
  let h = ray.x;
  let mu = ray.y;
  let tangent = sqrt(max(0.0, 1.0 - mu*mu));
  var source = vec3f(0.0);
  var scatter = vec3f(0.0);
  const rays = 24;
  for (var j = 0; j < rays; j++) {
    let y = 2.0*(f32(j) + 0.5)/f32(rays) - 1.0;
    let along = y*mu + cos(f32(j)*2.3999632) * sqrt(1.0 - y*y) * tangent;
    var limit = shell(h, y, topAir);
    let ground = y < 0.0 && (earth+h)*(earth+h)*y*y > h*(2.0*earth + h);
    if (ground) {
      limit = -(earth + h)*y - sqrt(max(0.0, sq((earth+h)*y) - h*(2.0*earth+h)));
    }

    var through = vec3f(1.0);
    var previous = 0.0;
    for (var i = 1; i <= 18; i++) {
      let u = f32(i) / 18.0;
      let d = limit * mix(u*u, u, select(0.11, 0.92, ground));
      let mid = 0.5 * (previous + d);
      let z = altitude(h, y, mid);
      let solarY = cosineAt(h, mu, along, mid, z);
      let medium = optical(z);
      let ex = exp(-medium.extinction * (d - previous));
      let bounced = through * beer(medium.extinction, ex) * (medium.molecular + vec3f(medium.spray));
      source += bounced * beam(z, solarY) * 0.07957747;
      scatter += bounced;
      through *= ex;
      previous = d;
    }
    if (ground) {
      let sy = cosineAt(h, mu, along, limit, 0.0);
      let grey = through * vec3f(0.116, 0.138, 0.117);
      source += grey * (max(0.0, sy) / pi) * beam(0.0, sy);
      scatter += grey;
    }
  }
  return vec4f(source / max(vec3f(0.5), vec3f(f32(rays)) - scatter), 1.0);
}
`

export function skyTransmittance(_defines = {}) {
  return { vertex: quad, fragment: transmittance }
}

export function skyMultiple(_defines = {}) {
  return { vertex: quad, fragment: multiple }
}

const atmosphere = /* wgsl */ `
struct Scene {
  @align(16) solarScale: f32,
  sunVector: vec3f,
  moonVector: vec3f,
  observer: vec3f,
  nightLevel: f32,
  cloudCover: f32,
  rainLevel: f32,
  cityGlow: f32,
  solarTable: f32,
}

@group(0) @binding(1) var<uniform> scene: Scene;
${sampled('pathLight', 32)}
${sampled('skyMultiple', 34)}
${sampled('urbanLight', 36)}
${sampled('sunrise', 38)}
${clearSky}
${uplight}

fn nightGlow(d: vec3f) -> f32 {
  // Integrate upward light scattered towards the observer by low
  // aerosols. A view across the Gulf and a view towards the city
  // therefore differ even from the same location.
  var power = 0.0;
  var previous = 0.0;
  for (var i = 1; i <= 13; i++) {
    let end = 0.403 * f32(i*i);
    let t = (previous + end)*0.5;
    let h = max(0.016, scene.observer.y + d.y*t + t*t/12742.0);
    let q = scene.observer.xz + t*d.xz;
    let spread = 1.74 + 2.18*h + 0.108*t;
    let emission = 0.634*localLight(q, spread) + 0.366*localLight(q, 4.14*spread);
    power += emission * exp(-t*0.028 - h*0.375) * (end - previous);
    previous = end;
  }
  return power * 0.063;
}

fn litMorning(d: vec3f, cosine: f32, y: f32) -> vec3f {
  // Angular radiance ratios from the clear HDR sunrise survey. Remap
  // the solar vertical independently of the horizon, then adapt the
  // aerial colour for grazing incidence over the Waitematā.
  let sun = scene.sunVector;
  let bearing = dot(d.xz, normalize(sun.xz)) / max(0.001, length(d.xz));
  let azimuth = acos(clamp(bearing * smoothstep(0.0, 0.121, length(d.xz)), -1.0, 1.0));
  let elevation = asin(sat(y));
  let s = asin(clamp(sun.y, -0.014, 0.209));
  let lowSun = 1.0 - smoothstep(0.002, 0.051, sun.y);
  let h = elevation * (1.0 + 0.43*lowSun*exp(-elevation));
  let sourceSun = 0.0376;
  let targetSun = s * (1.0 + 0.43*lowSun*exp(-s));
  let shift = sourceSun - targetSun;

  // Align the surveyed sun with the ephemeris. Compress the strip
  // underneath as the sun climbs, preserving a one-to-one mapping.
  let t = h - targetSun;
  var z = h + shift*exp(-sq(t/0.221));
  if (shift < 0.0) {
    let ratio = sourceSun / targetSun;
    if (t <= 0.0) {
      z = h * ratio;
    } else {
      z = sourceSun + t*(1.0 - (1.0-ratio)*exp(-t/0.068)) - shift*smoothstep(0.0, 0.264, t);
    }
  }
  let uv = sqrt(vec2f(azimuth, 2.0*z) / pi);
  let measured = exp2(textureSampleLevel(sunrise, sunriseSampler, uv, 0.0).rgb * 9.0 - vec3f(2.0));
  let oblique = smoothstep(0.17, 1.469, azimuth);
  let orange = exp(-11.8*h);
  let distant = exp(-7.1*h);
  var grading = vec3f(0.031 + 0.814*orange + 0.029*distant,
                      0.044 + 0.389*orange + 0.039*distant,
                      0.061 + 0.083*orange + 0.043*distant);
  grading += vec3f(0.022 + 0.051*distant, 0.069 + 0.084*distant, 0.136 + 0.03*distant) * oblique;

  var result = measured * grading;
  let gleam = pow(max(0.0, cosine), 31.0);
  let back = smoothstep(0.62, 1.67, azimuth);
  let rim = exp(-elevation*16.0);
  result *= mix(vec3f(1.02, 0.98, 0.98), vec3f(0.869, 0.908, 1.07), back*rim);
  result += vec3f(0.048, 0.082, 0.122) * gleam;
  let height = smoothstep(0.046, 0.296, h);
  result *= mix(vec3f(1.0, 1.047, 1.114), vec3f(0.548, 0.832, 1.037), height);
  result *= mix(vec3f(1.0), vec3f(0.718, 0.876, 1.0), height*oblique);
  let streak = exp(-sq(elevation/0.078));
  result *= mix(vec3f(1.0), vec3f(1.23, 0.922, 0.556), streak);
  result += vec3f(0.097, 0.068, 0.063) * streak * gleam;
  result += vec3f(0.007, 0.024, 0.019) * exp(-sq((elevation - 0.147)/0.069));
  result *= vec3f(1.017, 1.07, 1.068);

  // The long aerosol path near the rising disc shifts the scattered
  // energy into amber. This contribution travels through clouds too.
  let goldBand = exp(-sq(max(0.0, elevation - 0.55*sun.y)/0.041));
  let aureole = pow(max(0.0, cosine), 23.0);
  let bloom = pow(max(0.0, cosine), 235.0);
  let field = goldBand * aureole * (1.0 - 0.75*bloom);
  result *= mix(vec3f(1.0), vec3f(1.47, 0.435, 0.054), pow(field, 0.84));
  result += vec3f(1.514, 0.291, 0.054) * goldBand * bloom;
  result += vec3f(0.032, 0.018, 0.009) * exp(-elevation*5.0) * (1.0 - back);
  let gold = smoothstep(-0.044, 0.026, sun.y);
  result *= mix(vec3f(0.921, 0.715, 0.576), vec3f(1.0), gold);
  result *= 0.32 + 0.68*smoothstep(-0.074, 0.003, sun.y);
  return result;
}

fn integrateAir(h: f32, y: f32, cosine: f32) -> vec3f {
  let molecular = 0.0596831 * (1.0 + cosine*cosine);
  let aerosol = hg(0.77, cosine);
  let limit = shell(h, y, topAir);
  var total = vec3f(0.0);
  var through = vec3f(1.0);
  var previous = 0.0;
  for (var i = 1; i <= 32; i++) {
    let u = f32(i) / 32.0;
    let d = limit * mix(u*u, u, 0.039);
    let mid = 0.5 * (previous + d);
    let z = altitude(h, y, mid);
    let solarY = cosineAt(h, scene.sunVector.y, cosine, mid, z);
    let medium = optical(z);
    let ex = exp(-medium.extinction * (d - previous));
    let phase = medium.molecular*molecular + vec3f(medium.spray*aerosol);
    let source = phase*beam(z, solarY) + diffuseLight(z, solarY)*(medium.molecular + vec3f(medium.spray));
    total += through * beer(medium.extinction, ex) * source;
    through *= ex;
    previous = d;
  }
  return solar * total;
}

fn daylightBalance(angle: f32, cosine: f32) -> vec3f {
  let day = smoothstep(0.053, 0.52, scene.sunVector.y);
  var balance = mix(vec3f(1.37, 0.99, 1.073), vec3f(0.612, 0.779, 1.046), smoothstep(0.008, 0.391, angle));
  balance = mix(balance, vec3f(0.858, 0.873, 1.074), smoothstep(0.438, 1.0, angle));
  let tropical = smoothstep(0.052, 0.417, angle) * (1.0 - smoothstep(0.53, 0.89, angle));
  balance *= mix(vec3f(1.0), vec3f(0.763, 0.962, 0.979), tropical);

  // Midday over the Gulf has a deeper blue above the marine haze.
  // Keep the near-horizon colour shared by fog and reflections.
  let marine = smoothstep(0.097, 0.372, angle) * (1.0 - 0.352*smoothstep(0.46, 0.874, angle));
  balance *= mix(vec3f(1.0), vec3f(0.627, 0.879, 0.972), marine);
  balance *= mix(vec3f(0.852, 0.911, 0.931), vec3f(1.0), smoothstep(0.008, 0.139, angle));
  let height = smoothstep(0.018, 0.304, angle) * (1.0 - smoothstep(0.532, 1.0, angle));
  balance *= mix(vec3f(1.0), vec3f(0.719, 0.907, 1.034), height);

  // Apply the clear-day response before cloud and haze integration.
  // Clouds, bright solar aureoles, the marine horizon and twilight
  // retain their own scattering spectra.
  var clearBand = smoothstep(0.014, 0.232, angle) * smoothstep(0.122, 0.458, scene.sunVector.y);
  clearBand *= 1.0 - smoothstep(0.692, 0.967, cosine);
  clearBand *= 1.0 - smoothstep(0.486, 0.827, scene.cloudCover);
  // More aerosol path near the skyline lifts red relative to blue.
  // Ease the luminance change from the marine layer to the zenith.
  let upper = smoothstep(0.266, 0.712, angle);
  let daylight = mix(vec3f(0.778, 0.626, 0.808), vec3f(0.903, 0.862, 0.942), upper);
  balance *= mix(vec3f(1.0), daylight, clearBand);
  // Light from broken cloud scatters into the gaps. Ease the
  // clear-day colour adjustment toward the integrated air column
  // there, leaving cloudless blue, the solar halo and horizon intact.
  let bounce = 0.087*clearBand*day*smoothstep(0.066, 0.537, scene.cloudCover);
  return mix(vec3f(1.0), balance, day*(1.0-bounce));
}

fn twilight(radiance: vec3f, d: vec3f, angle: f32, cosine: f32, horizon: f32) -> vec3f {
  // Eye adaptation at civil twilight. The aerosol path at grazing
  // incidence is much longer than the molecular scattering path.
  let sunY = scene.sunVector.y;
  let late = smoothstep(-0.214, -0.069, sunY) * (1.0 - smoothstep(0.006, 0.151, sunY));
  let blue = smoothstep(-0.212, -0.053, sunY) * (1.0 - smoothstep(-0.042, 0.082, sunY));
  var sky = radiance * (vec3f(1.0) + vec3f(1.02, 1.39, 1.68)*late);
  sky += blue * vec3f(0.0097, 0.034, 0.111) * (0.55 + 0.72*exp(-4.0*angle));
  sky += late * vec3f(0.024, 0.042, 0.088) * (0.37 + 0.85*exp(-3.5*angle));
  let sunset = 1.0 - smoothstep(0.015, 0.245, abs(sunY));
  let above = smoothstep(-0.139, 0.029, sunY);
  let rim = max(0.0, cosine);
  let glaze = sunset * above * horizon;
  let glow = pow(rim, 13.0);
  sky += glaze * (0.034 + 0.19*glow) * vec3f(1.0, 0.456, 0.192);
  let warm = exp(-abs(angle + sunY*0.96) * 13.0);
  sky += late * warm * (0.044 + 0.31*pow(rim, 4.0)) * vec3f(0.94, 0.258, 0.063);

  // Opposite the bright solar arc the blue Earth's shadow climbs up
  // the sky. Above the shadow is the pink antitwilight arch.
  let opposite = smoothstep(0.17, 0.88, -cosine);
  let belt = exp(-sq((angle + sunY*1.14 - 0.077)/0.074)) * opposite;
  sky += vec3f(0.15, 0.048, 0.048) * belt * late;

  var solarWindow = smoothstep(-0.091, -0.015, sunY) * (1.0 - smoothstep(0.065, 0.258, sunY));
  solarWindow *= 1.0 - smoothstep(0.61, 0.936, scene.cloudCover);
  if (solarWindow > 0.0001 && scene.solarTable > 0.5) {
    sky = mix(sky, litMorning(d, cosine, angle), 0.991*solarWindow);
  }
  return sky;
}

fn nightAndOvercast(daylight: vec3f, d: vec3f, angle: f32, horizon: f32) -> vec3f {
  let phase = 0.5 - 0.5*dot(scene.moonVector, scene.sunVector);
  let lunarAngle = max(0.0, dot(d, scene.moonVector));
  let moonlight = smoothstep(-0.034, 0.16, scene.moonVector.y) * phase * phase;
  let visibleNight = 1.0 - smoothstep(-0.179, -0.061, scene.sunVector.y);
  var faint = vec3f(0.00144, 0.00247, 0.00644) + vec3f(0.00242, 0.00407, 0.00761)*horizon;
  faint += vec3f(0.0029, 0.0048, 0.0067) * moonlight * (1.0 + hg(0.75, lunarAngle) + 2.5*pow(lunarAngle, 180.0));
  var halo = 0.0;
  if (visibleNight > 0.001 || (scene.nightLevel > 0.001 && scene.cloudCover > 0.57)) {
    halo = nightGlow(d);
  }
  if (visibleNight > 0.001) {
    faint += halo * vec3f(0.0226, 0.0141, 0.0098);
    faint += scene.cityGlow * vec3f(0.00146, 0.00157, 0.0017) * (0.53 + exp(-9.0*angle));
  }
  let sky = daylight + visibleNight*faint;

  let film = smoothstep(0.57, 0.977, scene.cloudCover);
  let ridge = mix(0.24, 0.036, scene.rainLevel) * smoothstep(-0.124, 0.162, scene.sunVector.y);
  var scatter = vec3f(0.64, 0.725, 0.84) * (0.28 + ridge) * (0.65 + 0.41*scene.sunVector.y) * (1.0 - 0.545*scene.rainLevel);
  var overcast = vec3f(0.00121, 0.00195, 0.00451);
  overcast += vec3f(0.00221, 0.0028, 0.00346) * moonlight * (1.0 - 0.77*scene.rainLevel);
  overcast += scene.cityGlow * vec3f(0.0042, 0.0052, 0.0064);
  overcast += halo * vec3f(0.0167, 0.0126, 0.0088);
  scatter = mix(scatter*sq(scene.solarScale), overcast, scene.nightLevel);
  return mix(sky, scatter, film*(0.878 + 0.117*film));
}

@fragment
fn main(@location(0) coord: vec2f) -> @location(0) vec4f {
  let bearing = (coord.x - 0.5) * 6.283185307;
  let altitudeCoord = (coord.y*2.0 - 1.0) * (airRows/(airRows-1.0));
  let elevation = sin(altitudeCoord * abs(altitudeCoord) * 1.570796327);
  // At street level the sky mesh ends at the visible horizon. Extend
  // the lower edge a few degrees beneath it for reflections.
  let h = max(0.001, scene.observer.y);
  let dip = sqrt(2.0*h/earth);
  let y = max(elevation, -dip*0.94);
  let c = sqrt(max(0.0, 1.0 - y*y));
  let d = vec3f(c*cos(bearing), y, c*sin(bearing));
  let cosine = clamp(dot(d, scene.sunVector), -1.0, 1.0);
  let angle = max(0.0, y);
  let horizon = exp(-6.0*angle);
  let radiance = integrateAir(h, y, cosine) * daylightBalance(angle, cosine);

  // Scale only the solar air column, including dawn. Stellar, lunar
  // and city-light terms are independent of this correction.
  let daylight = twilight(radiance, d, angle, cosine, horizon) * sq(scene.solarScale);
  return vec4f(nightAndOvercast(daylight, d, angle, horizon), 1.0);
}
`

export function skyAir(_defines = {}) {
  return { vertex: quad, fragment: atmosphere }
}
