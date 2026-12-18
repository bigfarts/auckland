import {marineProfile} from './sky-fog.wgsl.js'

// Extinction and forward scattering between the surface and the camera.
// The height of the local survey origin is 55.54 m above sea level.
export const weatherScreen=/* wgsl */`
${marineProfile}
const surveyAltitude = 55.54;

struct Air {
  visibility: f32,
  veil: vec3f,
}

// Clear maritime air has a long extinction length in the first kilometres.
// The distant ranges lose contrast in blue light. Add a warmer solar aureole.
fn clearAir(depthM: f32, reach: f32, sunlight: f32) -> Air {
  let optical = 0.000022 * min(160.0, reach)
              + 0.0000196 * clamp(reach - 160.0, 0.0, 3070.0)
              + 0.0000604 * max(0.0, reach - 3230.0);
  let haze = select(0.0, 1.0 - exp(-optical), depthM < u.clip.y * 0.999 && u.weatherMode < 0.5);
  let horizon = smoothstep(10550.0, 19850.0, reach);
  let aureole = 0.082 * pow(sunlight, 4.0) + 0.534 * pow(sunlight, 14.0);
  let scatter = mix(vec3f(0.099, 0.192, 0.353), vec3f(0.56, 0.699, 0.963), horizon);
  let veil = (scatter + vec3f(1.0, 0.927, 0.845) * aureole) * haze;
  return Air(1.0 - haze, veil);
}

// Fixed-sky scenario. Project the sun from the receiver to the cloud
// base over the Waitematā. Average a wider cone at long distances.
fn cloudTransmission(p: vec3f, reach: f32, diffuse: f32) -> vec3f {
  let world = (u.eyeToWorld * vec4f(p.xy, -p.z, 1.0)).xyz;
  let centre = vec2f(1213.6610538584227, -2411.7212497736);
  let axis = vec2f(0.20971261280029826, -0.3978574796328988);
  let anchor = world.xz - centre - (world.y + surveyAltitude) * axis;
  let lod = mix(0.28, 3.13, smoothstep(1800.0, 14310.0, reach));
  let cloud = textureSampleLevel(vapour, vapourSampler, vec2f(0.5) + anchor * (1.0 / 12544.0), lod).r;
  let skyFraction = 1.0 - smoothstep(0.019, 0.318, diffuse);
  let shade = u.shadowGain * cloud * (1.0 - 0.66 * skyFraction) * smoothstep(145.0, 577.0, reach);
  return vec3f(1.0) - vec3f(0.727, 0.671, 0.592) * shade;
}

// Live weather. Move the receiver into the projected cloud field.
fn localCloudShade(world: vec3f, reach: f32, diffuse: f32) -> vec3f {
  let box = u.cloudShadowBox;
  let shift = (world.y - box.w) * u.sunVector.xz / max(0.035, u.sunVector.y);
  let uv = (world.xz - box.xy - shift) * box.z;
  let margin = max(abs(uv.x), abs(uv.y));
  if (box.z <= 0.0 || margin > 0.5 || u.sunVector.y <= 0.0) { return vec3f(1.0); }
  let lod = smoothstep(1500.0, 10400.0, reach) * 2.41;
  let cover = textureSampleLevel(cloudShadow, cloudShadowSampler, uv + vec2f(0.5), lod).r;
  let exposed = mix(0.365, 1.0, smoothstep(0.027, 0.28, diffuse));
  let beam = clamp(dot(u.solarFlux, vec3f(0.211, 0.687, 0.102)), 0.0, 1.0);
  let shade = cover * beam * exposed * (1.0 - smoothstep(0.442, 0.5, margin));
  return vec3f(1.0) - vec3f(0.702, 0.66, 0.587) * shade;
}

fn skyRay(d: vec3f, lod: f32) -> vec3f {
  let uv = vec2f(0.5 + atan2(d.z, d.x) * 0.159154943,
                 0.5 + asin(clamp(d.y, -1.0, 1.0)) * 0.318309886);
  return textureSampleLevel(weatherSky, weatherSkySampler, uv, lod).rgb;
}

// Fixed intervals keep the lower layers in place as distant buildings
// are revealed. Integrate density through each interval exactly. Beyond
// the harbour return to the mean vertical profile.
fn mistPath(ray: vec3f, reach: f32, y: f32, endY: f32, layer: vec2f) -> vec2f {
  let halfTexel = vec2f(0.5) / vec2f(textureDimensions(cloudShadow, 0));
  var sum = 0.0;
  var light = 0.0;
  var start = 0.0;
  for (var i = 1; i <= 6; i++) {
    let end = min(reach, 114.0 * f32(i * i));
    let xz = u.eyeToWorld[3].xz + ray.xz * (0.5 * (start + end));
    let uv = mix(halfTexel, vec2f(1.0) - halfTexel, mistAddress(xz, u.windOffset));
    let field = textureSampleLevel(cloudShadow, cloudShadowSampler, uv, 0.0).gb;
    let a = max(-2.0, y + ray.y * start);
    let b = max(-2.0, y + ray.y * end);
    let path = (end - start) * lowDensity(field, a, b, u.fogHeight);
    sum += path;
    light += path * (field.y - 0.5);
    start = end;
    if (end >= reach) { break; }
  }
  if (start < reach) {
    let a = max(-2.0, y + ray.y * start);
    sum += (reach - start) * lowDensity(vec2f(0.5), a, endY, u.fogHeight);
  }
  let column = mix(reach * marineDensity(layer.x, y, endY), sum, layer.y);
  return vec2f(column, 1.0 + 0.129 * layer.y * light / max(0.001, column));
}

// A high camera can see summits above fog that hides the shoreline.
fn maritimeAir(p: vec3f, reach: f32, sunlight: f32, prior: Air) -> Air {
  let d = toWorldDirection(normalize(p));
  let y = max(-2.0, u.eyeToWorld[3].y + surveyAltitude);
  let endY = max(-2.0, y + d.y * reach);
  let layer = marineLayer(u.mistDensity, u.rainLevel);
  var path: vec2f;
  if (layer.y < 0.001 || mistRelief(u.mistDensity) < 0.001) {
    path = vec2f(reach * meanDroplets(layer, y, endY, u.fogHeight), 1.0);
  } else {
    path = mistPath(d, reach, y, endY, layer);
  }
  let optical = u.mistDensity * path.x;
  let marine = 0.000020 * min(3200.0, reach) + 0.000061 * max(0.0, reach - 3200.0);
  var air = 1.0 - exp(-marine - optical);
  // Reduce clear-air haze on nearby ground seen from above. Keep full
  // extinction in showers and fog.
  air *= 1.0 - 0.34 * smoothstep(0.028, 0.22, -d.y)
                   * (1.0 - smoothstep(0.000039, 0.00021, u.mistDensity))
                   * (1.0 - smoothstep(492.0, 1087.0, reach));

  // In thick air, take radiance from the sky along the ray. A brighter
  // local tint several optical depths away would leave a luminous ring.
  let limit = smoothstep(1.34, 3.83, optical);
  let thick = max(limit, smoothstep(0.00014, 0.000663, u.mistDensity));
  let ray = normalize(vec3f(d.x, mix(0.016, max(0.00001, d.y), limit), d.z));
  let horizon = skyRay(ray, mix(3.84, 0.84, max(0.53 * thick, limit)));
  let fog = smoothstep(0.0001, 0.0028, u.mistDensity);
  let haze = smoothstep(0.00004, 0.0006, u.mistDensity);
  let sky = mix(u.hazeTint, min(horizon, vec3f(2.26, 1.95, 1.67)), 0.41 + 0.36 * haze);
  let clear = mix(sky * vec3f(0.33, 0.423, 0.532), sky, smoothstep(1250.0, 10191.0, reach));
  let bright = 1.0 - u.nightLevel * 0.874;
  let diffuse = mix(vec3f(0.593, 0.664, 0.725) * u.sceneGrade, sky, 0.744);
  let tint = mix(clear, diffuse, max(fog, haze * 0.755));
  let scatter = 0.068 * pow(sunlight, 4.0) + 0.381 * pow(sunlight, 17.0);
  let veil = (tint + u.solarFlux * scatter * (1.0 - 0.86 * haze)) * air
           + prior.veil * u.sceneGrade * bright;
  return Air(prior.visibility * (1.0 - air), mix(veil, horizon * air, thick) * path.y);
}

// Normalize the near-axis phase at the centre so its response stays
// independent of the field of view. The broad airborne halo can remain
// on the skyline when a building occludes the solar disc.
fn forwardLobe(radius: f32, halfAngle: f32) -> f32 {
  let f = halfAngle * halfAngle;
  let t = f / (radius + f);
  return t * sqrt(t);
}

fn veilingLight(ray: vec3f, path: f32) -> vec3f {
  let world = toWorldDirection(ray);
  let angle = max(0.0, 2.0 - 2.0 * dot(world, u.sunVector));
  if (angle > 1.5 || u.sunVector.y < -0.068) { return vec3f(0.0); }
  let coverage = textureSampleLevel(sunMeter, sunMeterSampler, vec2f(0.5), 0.0).rgb;
  let low = 1.0 - smoothstep(0.025, 0.218, u.sunVector.y);
  let sunUp = smoothstep(-0.008, 0.009, u.sunVector.y);
  let fog = 1.0 - smoothstep(0.000086, 0.0031, u.mistDensity);
  let transmission = (1.0 - smoothstep(0.519, 0.995, u.cloudCover) * 0.978) * fog;
  let twilight = smoothstep(-0.066, 0.017, u.sunVector.y);
  let beam = mix(vec3f(1.0, 0.961, 0.887), vec3f(1.0, 0.424, 0.036), low);
  let corona = forwardLobe(angle, 0.0813);
  let nearDisc = forwardLobe(angle, 0.0176);
  let broad = forwardLobe(angle, 0.297);
  let optics = coverage.r * sunUp * (nearDisc * 6.71 + corona * (0.351 + low * 0.413) + broad * 0.022);

  // A low sun illuminates a deep column of maritime aerosol, strongly
  // coloured by the long horizontal path.
  let column = 1.0 - exp(-path * 0.000813);
  let level = 1.0 / (1.0 + 54.0 * world.y * world.y);
  let halo = column * level * mix(0.19, 1.0, coverage.b) * twilight * low * (broad * 0.599 + corona * 0.861);
  return beam * (u.solarScale * u.solarScale) * (optics + halo)
       * transmission * (1.0 - smoothstep(1.04, 1.5, angle));
}
`
