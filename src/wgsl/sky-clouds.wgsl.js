import { clearSky, quad, sampled, uplight } from './sky-common.wgsl.js'
import { marineProfile } from './sky-fog.wgsl.js'
import { strata, upperLight } from './sky-strata.wgsl.js'
import { volume, weatherFields } from './sky-volume.wgsl.js'

function steps(value) {
  const n = Number(value)
  if (!Number.isInteger(n) || n < 1 || n > 0x7fffffff) throw new RangeError('Invalid cloud step count')
  return n
}

const cloudShadow = /* wgsl */ `
struct Scene {${weatherFields}
  cloudShadowBox: vec4f,
}
@group(0) @binding(1) var<uniform> scene: Scene;
${volume}
${strata}
${marineProfile}

// Survey the vertical area using the optical columns seen by the sun.
// Earth curvature matters most at low solar angles.
fn obscuredSky(xz: vec2f, direction: vec3f) -> f32 {
  if (direction.y < 0.003) { return 0.0; }
  let p = vec3f(xz.x, 0.0, xz.y);
  // Thin ice can cover a gap in the low deck. Integrate the same ice
  // column as the visible sun even without a forecast.
  var above = 1.0 - iceColumn(p, direction, false).opacity;
  if (scene.cloudLayers.w > 0.001) {
    above *= 1.0 - middleColumn(p, direction, false, 0.0).opacity;
  }
  let floorKm = baseHeight();
  let distanceKm = upperRange(0.0, direction.y, floorKm);
  if (scene.cloudCover <= 0.066 || distanceKm > 44.0) { return 1.0 - above; }

  var tau = 0.0;
  let dy = depthKm() / f32(shadowSteps);
  let stepKm = (upperRange(0.0, direction.y, floorKm+depthKm()) - distanceKm) / f32(shadowSteps);
  for (var i = 0; i < shadowSteps; i++) {
    let f = f32(i) + 0.5;
    let y = floorKm + f*dy;
    let q = xz + direction.xz*(distanceKm + f*stepKm);
    let samplePos = vec3f(q.x, y, q.y);
    tau += vapour(samplePos, 1.196, true)*stepKm*opticalScale();
    if (tau > 6.0) { break; }
  }
  let shade = (1.0 - exp(-tau)) * (1.0 - smoothstep(27.0, 44.0, distanceKm));
  return 1.0 - above*(1.0-shade);
}

@fragment
fn main(@location(0) coord: vec2f) -> @location(0) vec4f {
  var mist = vec2f(0.5);
  let relief = mistRelief(scene.mistDensity);
  if (relief > 0.001 && scene.rainLevel < 0.486) {
    let stepUV = vec2f(dpdx(coord.x), dpdy(coord.y));
    let q = (coord - 0.5*stepUV) / (vec2f(1.0) - stepUV);
    mist = mix(mist, mistField(q), relief);
  }
  let box = scene.cloudShadowBox;
  let xz = (box.xy + (coord - vec2f(0.5))/box.z)*0.001;
  return vec4f(obscuredSky(xz, scene.sunVector), mist, 1.0);
}
`

export function skyShadow({ SHADOW_STEPS = 12 } = {}) {
  const sampling = `const shadowSteps: i32 = ${steps(SHADOW_STEPS)};\n`
  return { vertex: quad, fragment: sampling + cloudShadow }
}

const cloudySky = /* wgsl */ `
struct Scene {${weatherFields}
  solarScale: f32,
  fogHeight: f32,
  observer: vec3f,
  moonVector: vec3f,
  nightLevel: f32,
  cityGlow: f32,
  directionGrid: mat3x3f,
  detailedView: u32,
  turnAngles: vec4f,
  turnOffset: f32,
  galaxyTable: f32,
  pole: mat3x3f,
}
@group(0) @binding(1) var<uniform> scene: Scene;
${sampled('pathLight', 38)}
${sampled('skyMultiple', 40)}
${sampled('urbanLight', 42)}
${sampled('skyBlue', 44)}
${sampled('galaxy', 46)}
${volume}
${strata}
${clearSky}
${uplight}
${marineProfile}
${upperLight}

fn detailedView() -> bool {
  return scene.detailedView != 0u;
}

fn milkyWay(ray: vec3f) -> vec3f {
  if (scene.galaxyTable < 0.5 || scene.sunVector.y > -0.109 || ray.y <= 0.0) {
    return vec3f(0.0);
  }
  // Transform back into the equatorial frame of the survey.
  let equator = ray*scene.pole;
  let uv = vec2f(0.5 - atan2(equator.y, equator.x)*0.15915494,
                 0.5 - asin(clamp(equator.z, -1.0, 1.0))*0.31830989);
  let lowLight = textureSampleLevel(galaxy, galaxySampler, uv, select(0.51, 0.0, detailedView())).r;
  let dark = 1.0 - smoothstep(-0.249, -0.109, scene.sunVector.y);
  let lunar = 0.5 - 0.5*dot(scene.moonVector, scene.sunVector);
  let contrast = 1.0 - 0.847*smoothstep(0.0, 0.25, scene.moonVector.y)*lunar*lunar;
  let power = sq(lowLight)*dark*contrast*sq(1.0 - scene.cityGlow);
  return power * vec3f(0.041, 0.048, 0.059) * smoothstep(0.0, 0.243, ray.y);
}

struct Visibility {
  tau: f32,
  upper: f32,
  relief: f32,
}

fn firstBeam(p: vec3f, toward: vec3f, density: f32) -> Visibility {
  // Near samples retain the frayed boundary seen by the eye. Far samples
  // use wider footprints to integrate a soft penumbra.
  let fine = detailedView() && broken() > 0.217;
  let near = vapour(p + toward*0.032, 0.16, true);
  let lobe = vapour(p + toward*0.088, 1.58, fine);
  var direct = 0.014*density
             + 0.043*near + 0.087*lobe
             + 0.196*vapour(p + toward*0.227, 2.18, fine)
             + 0.394*vapour(p + toward*0.518, 1.16, false)
             + 0.524*vapour(p + toward*1.063, 1.63, false)
             + 0.612*vapour(p + toward*2.182, 2.17, false);

  // A low solar ray can travel many kilometres in the cloud layer.
  // Other cells shade what would otherwise look like a sunward face.
  let shallow = coupling() * (1.0 - smoothstep(0.069, 0.19, toward.y))
                           * (1.0 - smoothstep(0.353, 0.51, direct));
  if (shallow > 0.005) {
    direct += shallow * (0.641*vapour(p + toward*3.614, 1.30, false)
                       + 0.726*vapour(p + toward*6.189, 1.41, false));
  }
  var upper = exp(-1.72*density);
  if (fine) {
    let depth = 0.023*density
              + 0.097*vapour(p + vec3f(0.021, 0.063, -0.014), 2.157, true)
              + 0.196*vapour(p + vec3f(-0.028, 0.183, 0.055), 0.836, false);
    upper = exp(-depth*12.46);
  }
  // The two nearest samples estimate how quickly the cloud thins
  // towards the sun, even if a distant cell obscures the direct beam.
  let slope = density - (0.42*near + 0.58*lobe);
  return Visibility(direct*opticalScale(), upper, slope);
}

fn solarVisibility(p: vec3f, density: f32, h: f32, solarY: f32) -> Visibility {
  // A contiguous, optically thick deck has no small clear channels
  // towards the sun. Integrate its slant column directly.
  if (scene.cloudCover <= 0.881) { return firstBeam(p, scene.sunVector, density); }
  let thickness = max(0.0, 1.0-h)*depthKm();
  let tau = thickness*opticalScale()*0.52 / max(0.146, solarY);
  let upper = exp(-5.0*thickness);
  if (scene.cloudCover >= 0.926) { return Visibility(tau, upper, 0.0); }

  let brokenSky = firstBeam(p, scene.sunVector, density);
  let t = smoothstep(0.881, 0.926, scene.cloudCover);
  return Visibility(mix(brokenSky.tau, tau, t), mix(brokenSky.upper, upper, t), brokenSky.relief*(1.0-t));
}

fn dawnLight(sunlight: vec3f, dome: vec3f, visibility: Visibility,
             mu: f32, forward: f32, elevation: f32, density: f32) -> vec3f {
  let tau = visibility.tau;
  let upper = visibility.upper;
  let close = smoothstep(0.22, 0.77, mu);
  let dawnSun = vec3f(sunlight.r, 0.817*sunlight.g + 0.174*sunlight.r, 0.45*sunlight.b + 0.046*sunlight.g);
  let shaft = dot(exp(-tau*vec3f(1.14, 0.468, 0.172)),
                  vec3f(forward*1.127, 0.411*hg(0.389, mu), 0.139*0.07957747));
  var litEdge = incidentSun()*dawnSun*shaft;
  let penumbra = exp(-tau*0.127)*(0.37 + 0.63*elevation);
  litEdge += vec3f(0.837, 0.316, 0.062) * penumbra * sunlight.r * close;
  let glitter = exp(-0.317*tau)*(0.18 + 0.82*elevation)*(0.39 + 0.61*(1.0-density));
  litEdge += vec3f(1.213, 0.463, 0.147) * sunlight.r * glitter;
  let broad = exp(-tau*0.254)*(0.31 + 0.69*upper)*smoothstep(0.0, 0.84, mu);
  litEdge += vec3f(1.426, 0.436, 0.061) * sunlight.r * broad;
  litEdge *= 0.346 + 0.363*elevation + 0.271*upper + 0.255*smoothstep(0.941, 0.991, mu);

  var hemisphere = vec3f(0.051, 0.071, 0.106) * (0.61 + 0.74*elevation);
  hemisphere += dome * vec3f(0.234, 0.216, 0.356);
  let wrap = vec3f(0.083, 0.054, 0.026) * close * (0.27 + 0.67*elevation);
  var dawnSky = (hemisphere + wrap)*smoothstep(-0.134, 0.026, scene.sunVector.y);
  dawnSky *= 0.318 + 0.641*upper + 0.398*exp(-tau*0.565);
  dawnSky += vec3f(0.038, 0.053, 0.085) * upper * elevation * smoothstep(-0.12, 0.052, scene.sunVector.y);
  return litEdge + dawnSky;
}

fn layerLight(h: f32, level: f32, d: vec3f, sunlight: vec3f,
              density: f32, visibility: Visibility) -> vec3f {
  // Peaks in the phase function taper with each scattering order.
  // Integrate three orders plus the diffuse dome and upwelling light.
  let tau = visibility.tau;
  let upper = visibility.upper;
  let mu = clamp(dot(scene.sunVector, d), -1.0, 1.0);
  let forward = 0.62*hg(0.786, mu) + 0.38*hg(-0.321, mu);
  let attenuation = exp(-tau*vec3f(0.878, 0.268, 0.082));
  // Sunlit cumulus has an open boundary. Estimate escape through
  // the local 45 m of droplets and the column above. The second
  // and third scattering orders need one and two additional flights
  // inside the cloud. The first beam can still light a thin rim.
  let daylight = broken()*convection();
  let escape = upper*exp(-0.045*opticalScale()*density);
  let retained = mix(1.0, 0.925*(1.0 - escape), daylight);
  let rim = upper*attenuation.x*(0.27 + 0.21*smoothstep(0.39, 0.94, mu));
  let primary = mix(1.48, 1.0 + rim, daylight);
  let weight = vec3f(forward*primary, 0.668*hg(0.292, mu)*retained,
                     0.389*0.07957747*retained*retained);
  let relief = clamp(2.13*visibility.relief, -1.0, 1.0);
  let backlit = smoothstep(0.493, 0.981, mu);
  // Direct sunlight favours an exposed edge. Multiple bounces fill in
  // the interior so its shape is lit more softly than the first beam.
  let response = daylight*(0.313*relief - 0.225 - 0.354*backlit);
  let phaseScale = vec3f(1.0) + response*vec3f(1.0, 0.73, 0.51);
  let direct = dot(attenuation*phaseScale, weight);
  let bounce = dot(sunlight, vec3f(0.221, 0.69, 0.089));
  let floorLight = vec3f(0.134, 0.126, 0.128)*bounce;
  let dome = diffuseLight(h, scene.sunVector.y) * incidentSun() * 2.25;
  let elevation = smoothstep(0.061, 0.745, level);
  var ambient = mix(floorLight + 0.64*dome, 1.68*dome, elevation);
  let gradient = 0.77 + 0.23*smoothstep(0.024, 0.681, level + 0.25*(1.0-density));
  ambient += vec3f(0.101, 0.13, 0.151)*smoothstep(-0.083, 0.132, scene.sunVector.y);
  ambient *= gradient*mix(0.885, 0.626, scene.rainLevel);

  let phase = 0.5 - 0.5*dot(scene.sunVector, scene.moonVector);
  let moonlight = phase*phase*smoothstep(0.0, 0.21, scene.moonVector.y);
  let facing = max(0.0, dot(scene.moonVector, d));
  let night = vec3f(0.00232, 0.00352, 0.00616)
            + vec3f(0.004, 0.006, 0.009)*moonlight*(0.56 + 0.88*facing + pow(facing, 87.0))
            + scene.cityGlow*vec3f(0.0014, 0.0015, 0.00172);
  let low = smoothstep(-0.166, -0.047, scene.sunVector.y) * (1.0 - smoothstep(-0.001, 0.069, scene.sunVector.y));
  var twilight = (0.436 + 0.538*elevation) * vec3f(0.033, 0.039, 0.069);
  twilight += vec3f(0.102, 0.052, 0.031)*smoothstep(-0.15, 0.94, mu);

  let reflected = 1.0 - smoothstep(0.496, 0.984, scene.cloudCover);
  let glare = 1.0 - smoothstep(0.556, 0.988, scene.cloudCover);
  let highlight = sunlight * incidentSun() * direct * mix(0.065, 1.0, glare);
  let facingSun = exp(-tau*0.657);
  // The base sees little sky but receives light reflected from
  // the ground. That return increases with solar elevation.
  let cavity = (1.0 - upper)*(1.0 - elevation);
  let ground = 0.79*max(0.0, scene.sunVector.y - 0.5) - 0.152;
  let fill = 1.0 + daylight*(0.195*upper*facingSun + ground*cavity);
  let marbling = (0.796 + 0.108*elevation + 0.271*upper)*fill;
  let diffuse = ambient*(0.51 + 0.18*elevation + 0.134*facingSun)*marbling;
  let top = smoothstep(0.019, 0.851, level);
  var day = highlight*(0.588 + 0.315*top + 0.142*upper) + diffuse*(0.891 + 0.162*top) + twilight*low;
  day *= mix(vec3f(1.066, 1.015, 0.988), vec3f(1.119, 1.047, 0.947), facingSun);
  day = mix(day, highlight + ambient + twilight*low, 1.0 - glare);

  // The lower surfaces inside a cumulus bank see less of the bright
  // sky. Top-lit facets still receive the full direct beam.
  let thick = (1.0 - upper)*(1.0 - exp(-0.494*tau));
  let shade = thick * broken() * smoothstep(0.133, 0.51, scene.sunVector.y);
  day *= vec3f(1.0) - shade*vec3f(0.214, 0.178, 0.111);
  let dawn = dawnLight(sunlight, dome, visibility, mu, forward, elevation, density);
  let light = mix(day, dawn, coupling()) + night*scene.nightLevel;
  return light * mix(vec3f(1.0), vec3f(1.126, 1.015, 0.941), reflected);
}

fn reflectedCity(cloud: vec3f) -> vec3f {
  let lights = localLight(cloud.xz, 1.71 + 3.13*cloud.y);
  let halo = localLight(cloud.xz, 8.3 + 3.39*cloud.y);
  let bounce = (0.737*lights + 0.43*halo) * exp(-0.156*max(0.0, cloud.y));
  let tufts = cells(cloud*0.584 + vec3f(0.762, 0.317, 0.517), 0.0);
  let underside = 1.0 + 0.311*(tufts.g-0.5) + 0.216*(tufts.r-0.5);
  return vec3f(0.0214, 0.0158, 0.0128)*bounce*underside*scene.nightLevel;
}

fn deckTransmission(direction: vec3f, base: f32) -> vec3f {
  // A cloud deck is optically thick. Diffuse illumination from above
  // still varies with the local thickness, slope and rain load.
  let y = direction.y;
  let height = base + 0.089*depthKm();
  let distanceKm = max(0.0, shell(scene.observer.y, y, height));
  let field = scene.observer.xz + direction.xz*distanceKm - 0.001*scene.windOffset + climateOrigin();
  let q = vec3f(field.x, height, field.y);
  let shape = cells(0.078*q, 0.0);
  let shift = vec3f(0.353, 0.082, 0.32)*(shape.gra - vec3f(0.5));
  let mass = cells(0.283*(q+shift), 0.0);
  let lobes = cells(0.826*(q+shift) + mass.agr*0.067, 0.0);
  let fur = cells(2.12*(q+0.226*shift) + lobes.arg*0.115, 0.0);
  var thickness = dot(shape.rga, vec3f(0.263, 0.139, 0.126));
  thickness += dot(mass.rga, vec3f(0.149, 0.092, 0.081));
  thickness += dot(lobes.rga, vec3f(0.082, 0.043, 0.027));
  thickness += dot(fur.rg, vec2f(0.032, 0.02));
  thickness = smoothstep(0.202, 0.791, thickness);
  let openness = 0.39*shape.b + 0.32*mass.b + 0.186*lobes.b + 0.104*fur.b;
  var occlusion = mix(0.388, 1.387, thickness);
  occlusion *= mix(0.5, 1.27, smoothstep(0.112, 0.865, openness));
  if (scene.stratusTable > 0.5) {
    // De-lit HDR texture at two wind speeds. The projected footprint
    // grows toward the horizon, especially on the low rain ceiling.
    let footprint = 0.00121 * distanceKm / max(0.027, y);
    let lod = log2(max(1.0, footprint*0.1876*1536.0));
    let uv = deckUV(field) + 0.071*(shape.ra - vec2f(0.5));
    let turbulence = yaw*deckUV(field - 0.000126*scene.windOffset)*3.827
                   + 0.142*(mass.ga - vec2f(0.5)) + 0.061*(lobes.ra - vec2f(0.5));
    let thick = textureSampleLevel(stratus, stratusSampler, uv, lod).r - 0.502;
    let scud = textureSampleLevel(stratus, stratusSampler, turbulence, lod+1.917).r - 0.502;
    let direct = smoothstep(-0.47, 0.916, dot(scene.sunVector, direction));
    let light = exp2((2.18 + 0.238*scene.rainLevel)*thick + 0.874*scud);
    let storm = 0.91 + 0.092*(1.0 - scene.rainLevel);
    occlusion = mix(1.0, occlusion, 0.416)*light*storm*(0.787+0.327*direct);
  }
  occlusion *= mix(1.0, 0.525, scene.rainLevel);
  return vec3f(0.741, 0.699, 0.655)*occlusion;
}

// RGB is integrated radiance. Alpha is the fraction of an unresolved
// source, such as a star, that can still reach the eye.
struct SkyLayer {
  colour: vec3f,
  through: f32,
}

fn bank(direction: vec3f, background: vec3f, through: f32, pattern: f32) -> SkyLayer {
  let observer = scene.observer;
  let y = direction.y;
  let base = baseHeight();
  let start = select(shell(observer.y, y, base), 0.0, observer.y >= base);
  let end = min(shell(observer.y, y, base + depthKm()), 46.0);
  if (y < -0.009 || start >= end || scene.cloudCover <= 0.066) {
    return SkyLayer(background, 1.0);
  }

  let km = end - start;
  // Keep march planes continuous when the path changes by a fraction
  // of a step. The last interval gets only its share of optical depth.
  var divisions = min(f32(envSteps), 14.0 + 10.0*sqrt(km) + km*2.4);
  if (detailedView()) {
    divisions = min(f32(traceSteps), 29.0 + 22.0*sqrt(km) + km*4.5 + 18.0*smoothstep(0.277, 0.837, y));
  }
  divisions = max(12.0, divisions * mix(0.347, 1.0, smoothstep(0.018, 0.721, through)));
  let count = i32(ceil(divisions));
  let stepKm = km/divisions;
  let dither = (pattern - 0.5)*0.619;
  let lod = max(0.0, log2(max(0.0001, stepKm)*88.71));
  var viewer = 1.0;
  var scatter = vec3f(0.0);
  var firstMoment = 0.0;
  var direct = -1.0;
  for (var i = 0; i < traceSteps; i++) {
    if (i >= count || viewer < 0.008) { break; }
    let span = stepKm*min(1.0, divisions - f32(i));
    let t = start + stepKm*f32(i) + span*(0.5 + dither);
    var p = observer + direction*t;
    p.y = altitude(observer.y, y, t);
    let density = vapour(p, lod, true);
    if (density < 0.008) { continue; }

    let solarY = cosineAt(observer.y, scene.sunVector.y, dot(direction, scene.sunVector), t, p.y);
    var sun = beam(p.y, solarY);
    // Trace the sun through the same upper cloud seen from the street.
    // Reuse its transmission throughout this lower cloud column.
    if (direct < 0.0) {
      let cirrusOpacity = iceColumn(p, scene.sunVector, false).opacity;
      direct = (1.0 - cirrusOpacity)*(1.0 - 0.448*scene.cloudLayers.w*scene.cloudLayers.y);
    }
    sun *= direct;
    let h = (p.y - base)/depthKm();
    var visibility = Visibility(0.0, 1.0, 0.0);
    if (sun.g + sun.r > 0.009) {
      visibility = solarVisibility(p, density, h, solarY);
    }
    let light = layerLight(p.y, h, direction, sun, density, visibility);
    let energy = viewer * (1.0 - exp(-density*span*opticalScale()));
    scatter += energy*light;
    firstMoment += energy*t;
    viewer -= energy;
  }
  if (viewer == 1.0) { return SkyLayer(background, 1.0); }

  let depth = firstMoment / max(0.000001, 1.0-viewer);
  let cool = coupling();
  let haze = 0.011*broken()*(1.0-cool);
  let fog = 1.0 - exp(-depth*(0.018 + haze + 0.011*scene.cloudCover + 0.036*scene.rainLevel));
  let horizon = 1.0 - smoothstep(0.004, 0.044, y);
  let distant = mix(0.83*smoothstep(17.0, 38.0, depth)*broken(), smoothstep(11.0, 26.0, depth), cool);
  let veil = mix(fog, 1.0, max(horizon, max(distant, smoothstep(27.0, 44.0, depth))));
  if (scene.nightLevel > 0.001) {
    scatter += reflectedCity(observer + direction*depth) * (1.0-viewer);
  }
  let sheet = smoothstep(0.637, 0.955, scene.cloudCover);
  if (sheet > 0.002) {
    scatter *= mix(vec3f(1.0), deckTransmission(direction, base), sheet);
  }
  var airTone = background * (1.0 - 0.089*broken()*(1.0-cool)*(1.0-horizon));
  airTone *= 1.0 - 0.314*cool*(1.0-scene.nightLevel)*(1.0-horizon)*(1.0-smoothstep(17.0, 35.0, depth));
  let sky = background*viewer + mix(scatter, (1.0-viewer)*airTone, veil);

  // A ray that reached the opacity cutoff cannot carry a sharp solar
  // or lunar disc, even if a few per mille of energy remain.
  let alpha = viewer*smoothstep(0.008, 0.023, viewer);
  return SkyLayer(sky, mix(alpha, 1.0, smoothstep(27.0, 44.0, depth)));
}

fn ice(ray: vec3f, background: vec3f) -> SkyLayer {
  let layer = iceColumn(scene.observer, ray, detailedView());
  let veil = layer.opacity;
  if (veil < 0.00001) { return SkyLayer(background, 1.0); }
  let cosine = dot(ray, scene.sunVector);
  let solarY = cosineAt(scene.observer.y, scene.sunVector.y, cosine, layer.distanceKm, 8.0);
  let sun = beam(8.0, solarY);
  let phase = hg(0.79, cosine);
  let frost = incidentSun()*sun*(0.129 + phase*0.204) + background*0.51;
  let crystal = incidentSun()*sun*(0.072 + 0.146*phase) + background*0.746;
  return SkyLayer(mix(background, mix(frost, crystal, scene.cloudLayers.w), veil), 1.0-veil);
}

// Share the coastal visibility profile with the landscape. A low fog
// bank can hide the ceiling from a walker while an eye above the fog
// still resolves the clouds. This layer's colour is the local haze.
fn seaMist(ray: vec3f) -> SkyLayer {
  let moisture = max(0.0, scene.mistDensity*1000.0 - 0.034);
  if (moisture <= 0.001) { return SkyLayer(vec3f(0.0), 1.0); }
  let mist = marineLayer(scene.mistDensity, scene.rainLevel);
  let scud = baseHeight()*(1.0 - 0.354*scene.rainLevel) + (0.122 - 0.086*scene.rainLevel)*depthKm();
  let ceiling = max(0.025, scud-scene.observer.y);
  var roof = smoothstep(0.553, 0.939, scene.cloudCover);
  roof = max(roof, mist.y*smoothstep(0.492, 0.723, scene.cloudCover));
  let height = mix(0.005*mist.x, ceiling, roof);
  let eye = max(0.0, scene.observer.y*1000.0);
  var conditions = vec2f(0.5);
  let relief = mistRelief(scene.mistDensity);
  if (mist.y > 0.001 && relief > 0.001) {
    let p = 1000.0*scene.observer.xz + ray.xz*79.0/max(0.077, ray.y);
    conditions = mix(conditions, mistField(mistAddress(p, scene.windOffset)), relief);
  }
  let upper = eye + 1000.0*height;
  var drops = marineDensity(mist.x, eye, upper);
  var shallow = 0.0;
  if (mist.y > 0.001) {
    shallow = mist.y * lowDensity(conditions, eye, upper, scene.fogHeight);
  }
  drops = drops*(1.0 - mist.y) + shallow;
  let column = height*drops;
  let through = exp(-moisture*column / max(mix(0.038, 0.003, mist.y), ray.y));
  let edge = normalize(vec3f(ray.x, 0.016, ray.z));
  var haze = min(vec3f(1.46, 1.33, 1.26), textureSampleLevel(skyBlue, skyBlueSampler, airMap(edge), 0.0).rgb);
  haze *= 1.0 + 0.129*shallow*(conditions.y-0.5)/max(0.00001, drops);
  return SkyLayer(haze, through);
}

fn skyRay(coord: vec2f) -> vec3f {
  if (detailedView()) {
    let band = scene.turnAngles;
    if (band.z > 0.0) {
      // Follow the logical left edge as it wraps around the texture.
      let uv = vec2f(fract(coord.x - scene.turnOffset) - 0.5, coord.y);
      let a = band.xy + uv*band.zw;
      let h = cos(a.y);
      return vec3f(h*cos(a.x), sin(a.y), h*sin(a.x));
    }
    return normalize(scene.directionGrid*vec3f(coord, 1.0));
  }
  let angle = (coord - vec2f(0.5)) * vec2f(6.283185307, 3.141592654);
  let h = cos(angle.y);
  return vec3f(h*cos(angle.x), sin(angle.y), h*sin(angle.x));
}

@fragment
fn main(@builtin(position) pixel: vec4f, @location(0) coord: vec2f) -> @location(0) vec4f {
  let ray = skyRay(coord);
  let mist = seaMist(ray);
  if (mist.through < 0.004) { return vec4f(mist.colour, 0.0); }

  // Integrate from the panorama towards the eye. Use one phase for
  // the middle and lower layers at this pixel, including on photo tiles.
  let pattern = fract(52.982 * fract(dot(pixel.xy, vec2f(0.06711056, 0.00583715))));
  let clear = textureSampleLevel(skyBlue, skyBlueSampler, airMap(ray), 0.0).rgb + milkyWay(ray);
  let high = ice(ray, clear);
  var colour = high.colour;
  let middle = middleColumn(scene.observer, ray, detailedView(), pattern);
  if (middle.opacity > 0.0001) { colour = middleLight(ray, colour, middle); }
  let lit = bank(ray, colour, mist.through, pattern);
  let deck = smoothstep(0.774, 0.929, scene.cloudCover) * (1.0 - smoothstep(0.051, 0.137, ray.y));
  let through = high.through * (1.0 - middle.opacity) * (1.0 - deck) * mist.through;
  return vec4f(mix(mist.colour, lit.colour, mist.through), lit.through*through);
}
`

export function skyClouds({ TRACE_STEPS = 102, ENV_STEPS = 44 } = {}) {
  const sampling = `const traceSteps: i32 = ${steps(TRACE_STEPS)};
const envSteps: i32 = ${steps(ENV_STEPS)};
`
  return { vertex: quad, fragment: sampling + cloudySky }
}
