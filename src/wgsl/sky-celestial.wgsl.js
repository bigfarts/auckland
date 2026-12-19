import { clip, sampled } from './sky-common.wgsl.js'

// Rotate sky directions with the eye. Omitting translation keeps the dome
// at the optical centre on a walk and on a reflected view.
const projection = /* wgsl */ `
${clip}
fn projectDirection(d: vec3f) -> vec4f {
  let view = scene.viewMatrix;
  let rotation = mat3x3f(view[0].xyz, view[1].xyz, view[2].xyz);
  return scene.projectionMatrix * vec4f(rotation*d, 1.0);
}
`

// Both the sky dome and the star vertices must see the same cloud bank.
// Its alpha is transmittance, including thin cirrus, so that bright discs
// and stellar point sources can stay sharp at any atlas resolution.
function cloudAtlas(binding) {
  return /* wgsl */ `
${sampled('weatherSky', binding)}
${sampled('skyFocus', binding + 2)}

fn skySample(d: vec3f) -> vec4f {
  // Reproject the last bank by the relative translation of the eye and
  // the wind. Near banks move quickly while the horizon stays put.
  let shift = scene.windowShift;
  let ray = normalize(d + shift.xyz * (shift.w * max(0.0, d.y)));
  let uv = vec2f(0.5 + atan2(ray.z, ray.x)*0.15915494,
                 0.5 + asin(clamp(ray.y, -1.0, 1.0))*0.31830989);
  let panorama = textureSampleLevel(weatherSky, weatherSkySampler, uv, 0.0);
  let band = scene.turnAngles;
  var local: vec2f;
  if (band.z > 0.0) {
    // Use the nearest longitude across the panorama seam. Blend out at
    // the logical edge, never at the physical wrap inside the texture.
    let azimuth = (fract(uv.x - band.x*0.15915494) - 0.5)*6.283185307;
    local = vec2f(0.5 + azimuth/band.z, ((uv.y - 0.5)*3.141592654 - band.y)/band.w);
  } else {
    let window = scene.skyWindow * ray;
    if (window.z <= 0.001) { return panorama; }
    local = window.xy / window.z;
  }
  let q = local + vec2f(scene.turnOffset, 0.0);
  let edge = min(local, vec2f(1.0) - local);
  let margin = min(edge.x, edge.y);
  if (margin <= 0.0) { return panorama; }

  // Four half-texel taps resolve the interleaved ray offsets of the
  // camera's detailed cloud window. Leave stars, moon and sun sharp.
  let a = vec2f(0.5) / vec2f(textureDimensions(skyFocus, 0));
  let b = vec2f(a.x, -a.y);
  let crisp = 0.25 * (textureSampleLevel(skyFocus, skyFocusSampler, q-a, 0.0)
                    + textureSampleLevel(skyFocus, skyFocusSampler, q+a, 0.0)
                    + textureSampleLevel(skyFocus, skyFocusSampler, q-b, 0.0)
                    + textureSampleLevel(skyFocus, skyFocusSampler, q+b, 0.0));
  return mix(panorama, crisp, smoothstep(0.0, 0.032, margin));
}
`
}

const domeVertex = /* wgsl */ `
struct Scene {
  @align(16) projectionMatrix: mat4x4f,
  viewMatrix: mat4x4f,
}
@group(0) @binding(0) var<uniform> scene: Scene;
${projection}
struct DomeVertex {
  @builtin(position) position: vec4f,
  @location(0) dir: vec3f,
}

@vertex
fn main(@location(0) position: vec3f) -> DomeVertex {
  return DomeVertex(clipPosition(projectDirection(position).xyww), position);
}
`

const domeFragment = /* wgsl */ `
struct Scene {
  @align(16) skyWindow: mat3x3f,
  windowShift: vec4f,
  turnAngles: vec4f,
  turnOffset: f32,
  lunarTable: f32,
  moonBody: mat3x3f,
  weatherMode: f32,
  solarScale: f32,
  observer: vec3f,
  sunVector: vec3f,
  moonVector: vec3f,
  sun: vec3f,
  offset: f32,
  mirrorGain: vec3f,
}
@group(0) @binding(1) var<uniform> scene: Scene;
${cloudAtlas(32)}
${sampled('pathLight', 36)}
${sampled('lunar', 38)}
${sampled('sky', 40)}

fn directDisc(d: vec3f, toward: vec3f, radius: f32, pixel: f32, moon: bool) -> vec3f {
  let delta = length(toward-d);
  let disc = 1.0 - smoothstep(radius-0.51*pixel, radius+0.51*pixel, delta);
  if (disc <= 0.0) { return vec3f(0.0); }
  let penumbra = sqrt(max(0.001, 1.0 - delta*delta/(radius*radius)));
  let uv = vec2f(0.5 + 0.5*sign(d.y)*sqrt(abs(d.y)), sqrt(max(0.0, scene.observer.y*0.01)));
  let transmittance = textureSampleLevel(pathLight, pathLightSampler, uv, 0.0).rgb;
  if (!moon) {
    return min(vec3f(119.0), 154.0*transmittance) * disc * (0.58 + 0.42*penumbra);
  }

  // Reconstruct the facing lunar hemisphere and rotate it into the
  // measured albedo map. The unilluminated limb still sees earthshine.
  let sphere = normalize((d-toward)/radius - penumbra*toward);
  let solar = max(0.0, dot(sphere, scene.sunVector));
  var albedo = 0.541;
  if (scene.lunarTable > 0.5) {
    let normal = scene.moonBody * sphere;
    let lunarUV = vec2f(0.5 + atan2(normal.y, normal.x)*0.15915494,
                        0.5 - asin(clamp(normal.z, -1.0, 1.0))*0.31830989);
    let lod = log2(max(1.0, pixel*80.0/radius));
    let rock = textureSampleLevel(lunar, lunarSampler, lunarUV, lod).r;
    albedo = rock*rock*mix(0.625, 1.144, smoothstep(0.326, 0.822, rock));
  }
  let scattering = mix(sqrt(solar), 2.0*solar/(solar + penumbra + 0.018), 0.517);
  let phase = 0.5 - 0.5*dot(scene.moonVector, scene.sunVector);
  let day = smoothstep(-0.064, 0.329, scene.sunVector.y);
  let earthshine = vec3f(0.021, 0.028, 0.037) * (1.0 - phase);
  let light = earthshine + vec3f(2.87, 2.78, 2.66) * scattering * mix(1.0, 0.136, day);
  let adaptation = mix(0.47, 1.0, smoothstep(0.000081, 0.0005, pixel));
  return transmittance * disc * albedo * light * adaptation;
}

fn atmosphereLight(d: vec3f) -> vec3f {
  let pixel = max(0.000001, 0.5*(length(dpdx(d)) + length(dpdy(d))));
  let bank = skySample(d);
  let sun = directDisc(d, scene.sunVector, 0.00465305*scene.solarScale, pixel, false);
  let moon = directDisc(d, scene.moonVector, 0.00457, pixel, true);
  return bank.rgb + (sun + moon)*bank.a;
}

fn photographicSky(ray: vec3f) -> vec3f {
  // Reorient the photograph so the sun matches the light. Feather the
  // correction to zero at the horizon. Expand the low cloud bank gently
  // while retaining the horizon and the measured solar altitude.
  let axis = normalize(vec3f(-scene.sun.z, 0.0, scene.sun.x));
  let baseAngle = asin(clamp(ray.y, -1.0, 1.0));
  let elevation = baseAngle * (1.0 + 0.231*(1.0 - smoothstep(0.29, 0.88, ray.y))*smoothstep(-0.02, 0.1, ray.y));
  let ground = ray.xz * cos(elevation) / max(0.0001, cos(baseAngle));
  let d = vec3f(ground.x, sin(elevation), ground.y);
  let angle = (0.83755 - asin(scene.sun.y)) * smoothstep(0.02, 0.88, d.y);
  let turned = d*cos(angle) + cross(axis,d)*sin(angle) + axis*dot(axis,d)*(1.0 - cos(angle));
  let uv = vec2f(atan2(turned.z, turned.x)*0.15915494 + 0.5 + scene.offset,
                 asin(clamp(turned.y, -1.0, 1.0))*0.31830989 + 0.5);
  var radiance = textureSample(sky, skySampler, uv).rgb;

  // Separate clear air from white edges using the photograph's chroma.
  // Keep the full illuminance of the horizon and the solar halo.
  let angleUp = smoothstep(-0.04, 0.53, ray.y);
  let blue = smoothstep(0.081, 0.341, (radiance.b-radiance.r)/max(0.26, radiance.b));
  let openAir = blue * (1.0 - smoothstep(0.221, 0.61, radiance.r)) * smoothstep(-0.023, 0.134, ray.y);
  let cloud = mix(vec3f(1.514, 1.613, 1.782), vec3f(2.003, 2.05, 2.03), angleUp);
  let air = mix(vec3f(0.592, 1.024, 1.672), vec3f(0.912, 1.311, 2.036), angleUp);
  radiance *= mix(cloud, air, openAir);
  let depth = smoothstep(0.013, 0.329, ray.y);
  let azure = smoothstep(0.309, 0.689, 1.0 - radiance.r/max(0.021, radiance.b));
  let veil = 1.0 - smoothstep(0.88, 1.62, radiance.g);
  let corona = 1.0 - smoothstep(0.723, 0.978, dot(ray, scene.sun));
  radiance *= mix(vec3f(1.0), vec3f(0.516, 0.697, 1.055), depth*azure*veil*corona);
  return min(vec3f(120.0), radiance);
}

@fragment
fn main(@location(0) dir: vec3f) -> @location(0) vec4f {
  let ray = normalize(dir);
  if (scene.weatherMode > 0.5) {
    return vec4f(atmosphereLight(ray) * scene.mirrorGain, 1.0);
  }
  return vec4f(photographicSky(ray), 1.0);
}
`

export function skyDome(_defines = {}) {
  return { vertex: domeVertex, fragment: domeFragment }
}

const starVertex = /* wgsl */ `
struct Scene {
  @align(16) projectionMatrix: mat4x4f,
  viewMatrix: mat4x4f,
  skyWindow: mat3x3f,
  windowShift: vec4f,
  turnAngles: vec4f,
  turnOffset: f32,
  starPixel: vec2f,
  pole: mat3x3f,
  sunVector: vec3f,
  moonVector: vec3f,
  cityGlow: f32,
  weatherTime: f32,
  angularPixels: f32,
}
@group(0) @binding(0) var<uniform> scene: Scene;
${projection}
${cloudAtlas(0)}
struct StarVertex {
  @builtin(position) position: vec4f,
  @location(0) starOffset: vec2f,
  @location(1) source: vec4f,
}

@vertex
fn main(@location(0) position: vec3f, @location(3) starlight: vec4f,
        @location(4) starCorner: vec2f) -> StarVertex {
  let hidden = StarVertex(clipPosition(vec4f(2.0, 2.0, 2.0, 1.0)), starCorner, vec4f(0.0));
  let direction = scene.pole * position;
  if (direction.y <= 0.0) { return hidden; }

  // The magnitude visible at a site depends on the local skyglow,
  // lunar phase, angular separation from the moon and twilight.
  let mag = starlight.a;
  let night = 1.0 - smoothstep(-0.207, -0.069 - 0.009*mag, scene.sunVector.y);
  let lunar = 0.5 - 0.5*dot(scene.moonVector, scene.sunVector);
  let moon = lunar*lunar * smoothstep(0.0, 0.26, scene.moonVector.y);
  let separation = length(direction - scene.moonVector);
  let dome = mix(0.0, 1.85, scene.cityGlow) + moon*(0.793 + 2.75*exp(-6.0*separation));
  let limit = 6.14 - dome - 0.978*(1.0-direction.y) - 2.78*(1.0-night);
  let eye = night * (1.0 - smoothstep(limit-0.67, limit+0.52, mag));
  if (eye < 0.001 || separation < 0.00475) { return hidden; }

  let altitude = degrees(asin(min(1.0, direction.y)));
  let bend = radians(0.017 / tan(radians(altitude + 10.3/(altitude+5.11))));
  let d = normalize(vec3f(direction.x, direction.y+bend, direction.z));
  let centre = projectDirection(d);
  let highlight = smoothstep(0.0, 3.0, 2.0-mag);
  let span = (6.39 + 3.42*highlight) * scene.angularPixels * scene.starPixel;

  // Cull only when the whole footprint misses this lens or photo tile.
  // Avoid four identical sets of cloud taps for stars behind the eye.
  if (centre.w <= 0.0 || any(abs(centre.xy) > centre.ww*(vec2f(1.0) + 0.5*span))) {
    return hidden;
  }
  let transmittance = skySample(d).a;
  if (transmittance < 0.004) { return hidden; }

  let path = max(0.0, 1.0/(d.y + 0.028) - 0.975);
  let phase = dot(position, vec3f(773.0, 511.0, 981.0));
  let flicker = sin(4.33*scene.weatherTime + phase) * cos(7.65*scene.weatherTime - phase*0.691);
  var radiant = 0.593 * exp2(-0.899*mag) * eye * transmittance;
  radiant *= 1.0 + flicker*(0.069 + 0.145*(1.0 - d.y));
  let p = vec4f(centre.xy + starCorner*span*centre.w, centre.ww);
  let colour = starlight.rgb * exp(-vec3f(0.087, 0.147, 0.22)*path);
  return StarVertex(clipPosition(p), starCorner, vec4f(colour*radiant, highlight));
}
`

const starFragment = /* wgsl */ `
@fragment
fn main(@location(0) starOffset: vec2f, @location(1) source: vec4f) -> @location(0) vec4f {
  let r2 = dot(starOffset, starOffset);
  let core = exp(-47.0*r2);
  let halo = 0.041 * exp(-14.0*r2) * source.w;
  return vec4f((core + halo)*source.rgb, 1.0);
}
`

export function stars(_defines = {}) {
  return { vertex: starVertex, fragment: starFragment }
}
