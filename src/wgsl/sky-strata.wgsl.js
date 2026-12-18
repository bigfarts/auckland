// Use the same world intercept for a cloud seen in the dome, a water
// reflection, a sun mask and a ground shadow. All distances are in km.
export const strata = /* wgsl */ `
fn upperRange(h: f32, y: f32, height: f32) -> f32 {
  let k = max(0.0, height-h)*(12742.0+height+h);
  let r = (6371.0+h)*y;
  return k / (sqrt(r*r + k) + r);
}

// Shallow, pleated middle-level droplets. Circulation above the boundary
// layer is faster than at the low cloud base.
fn middleDensity(xz: vec2f, h: f32, cover: f32, lod: f32) -> f32 {
  let q = yaw * (xz + 0.62*scene.cloudField.xy - 0.00147*scene.windOffset);
  let front = cells(vec3f(q*vec2f(0.043, 0.066), 0.693), 0.0);
  let shear = 1.17*(front.ga - vec2f(0.5)) + vec2f(0.081, -0.176)*(h-0.5);
  let folded = q + shear;
  let roll = cells(vec3f(folded*vec2f(0.117, 0.268), 0.23 + 0.113*h - 0.000214*scene.weatherTime), max(0.0, lod-2.11));
  let depth = 0.473*front.r + 0.128*front.g + 0.197*roll.r + 0.156*roll.a;
  let shift = h - 0.462 + 0.133*(front.a-0.5) + 0.117*(roll.r-0.5);
  var amount = depth - (0.671-0.412*cover) - 1.131*shift*shift;
  if (amount < -0.169) { return 0.0; }
  let fringe = smoothstep(-0.169, -0.103, amount);

  // Small altocumulus elements curl around larger rolls. Erode the
  // cloudlet edges only at scales resolved by this ray.
  let eddy = folded + 0.297*(roll.rg - vec2f(0.5));
  let tuft = cells(vec3f(eddy*vec2f(0.429, 0.689), 0.71+0.145*h), max(0.0, lod-0.924));
  let mist = cells(vec3f((eddy + 0.081*tuft.ag)*1.751, 0.13+0.268*h), lod+0.267);
  amount += 0.119*(tuft.r-0.49) + 0.098*(tuft.g-0.5) + 0.061*(tuft.a-0.53)
          + 0.065*(mist.a-0.53) + 0.071*(mist.g-0.5) + 0.043*(mist.b-0.57);
  let profile = smoothstep(0.0, 0.19, h) * (1.0 - smoothstep(0.71, 1.0, h));
  return clamp(5.2*amount + 0.046, 0.0, 1.0)*profile*fringe;
}

struct MiddleColumn {
  opacity: f32,
  tau: f32,
  distanceKm: f32,
  height: f32,
}

fn middleColumn(p: vec3f, d: vec3f, detailed: bool, pattern: f32) -> MiddleColumn {
  const base = 3.92;
  const top = 4.46;
  let cover = scene.cloudLayers.y;
  let weight = scene.cloudLayers.w;
  if (cover*weight < 0.001 || d.y < 0.017 || p.y >= top) { return MiddleColumn(); }
  let first = upperRange(p.y, d.y, base);
  if (first >= 76.0) { return MiddleColumn(); }
  let last = upperRange(p.y, d.y, top);
  var count = 8;
  if (detailed) { count = min(34, 14 + i32(6.1*sqrt(last-first))); }

  // Project fine measured variation at the inversion once, to avoid
  // repeated features along horizontal paths through a thin cloud.
  var humidity = 0.0;
  if (scene.stratusTable > 0.5) {
    let centre = p.xz + d.xz*(0.5*(first+last)) + 0.62*scene.cloudField.xy - 0.00147*scene.windOffset;
    let uv = yaw*centre*0.219;
    let footprint = log2(max(1.0, 0.36*last/max(0.047, d.y)));
    let edge = textureSampleLevel(stratus, stratusSampler, uv, footprint).r - 0.5;
    humidity = 0.093*edge;
  }
  let stepKm = (last-first)/f32(count);
  let lod = max(0.0, log2(stepKm*37.62));
  var tau = 0.0;
  var mass = 0.0;
  var moment = 0.0;
  for (var j = 0; j < 34; j++) {
    if (j >= count || tau > 6.5) { break; }
    let offset = select(0.0, 0.687*(fract(pattern + 0.618034*f32(j))-0.5), detailed);
    let t = first + (f32(j)+0.5+offset)*stepKm;
    let h = (p.y + t*(d.y + t*(1.0-d.y*d.y)/12742.0) - base) / (top-base);
    let path = middleDensity(p.xz+t*d.xz, h, cover+humidity, lod) * stepKm * (8.49+10.31*cover);
    let contribution = path / (1.0 + tau*tau);
    mass += contribution;
    moment += h*contribution;
    tau += path;
  }
  let blend = weight * smoothstep(0.0, 0.079, cover);
  var alpha = (1.0 - exp(-tau)) * blend * (1.0 - smoothstep(41.0, 76.0, first));
  alpha *= 0.51 + 0.49*smoothstep(0.0, 0.506, tau);
  let height = moment / max(0.0001, mass);
  return MiddleColumn(alpha, tau, mix(first, last, height), height);
}

fn thinField(xz: vec2f, t: f32, slope: f32, detailed: bool) -> f32 {
  // Only the upper and middle bands of the panorama have useful ice
  // detail. Sample overlapping strips in kilometres at cloud height to
  // avoid radial stretching or motion with the viewer's height.
  let p = yaw*xz;
  let strip = vec2f(0.839 + 0.0167*p.x, 0.32 + 0.154*p.y);
  let row = floor(strip.y);
  let v = fract(strip.y);
  let u = vec2f(row, row+1.0);
  let lon = vec2f(strip.x) + 0.618034*u + 0.113*sin(2.17*u);
  let fade = smoothstep(0.148, 0.852, v);

  // Oblique rays see a larger area of cloud per pixel.
  let footprint = max(1.0, 0.069*t/max(0.052, slope));
  let lod = max(select(1.34, 0.0, detailed), log2(footprint));
  let a = textureSampleLevel(cirrus, cirrusSampler, vec2f(lon.x, 0.465 + 0.386*v), lod).r;
  let b = textureSampleLevel(cirrus, cirrusSampler, vec2f(lon.y, 0.465 + 0.386*(v-1.0)), lod).r;
  return (mix(a, b, fade) - 0.502) * inverseSqrt(1.0 - 2.0*fade*(1.0-fade));
}

struct IceColumn {
  opacity: f32,
  distanceKm: f32,
}

fn iceColumn(p: vec3f, ray: vec3f, detailed: bool) -> IceColumn {
  // A high-only report can have an empty lower deck. A clear manual
  // sky must also remove the photographic ice filaments.
  let weight = scene.cloudLayers.w;
  let manual = smoothstep(0.0, 0.231, scene.cloudCover) * (1.0 - weight);
  if (ray.y <= 0.0 || p.y >= 8.02 || (manual <= 0.0 && scene.cloudLayers.z*weight <= 0.0)) {
    return IceColumn();
  }
  let t = upperRange(p.y, ray.y, 8.02);
  var xz = p.xz + ray.xz*t - 0.00188*scene.windOffset + vec2f(2.37, 4.01) + scene.cloudField.xy;
  let turn = scene.iceTurn;
  xz += mat2x2f(turn, vec2f(-turn.y, turn.x))*xz;
  let q = yaw*xz;
  let high = cells(vec3f(0.033*q, 0.413), 0.0);
  let swirl = (high.ra - vec2f(0.5))*1.45;
  let streak = cells(vec3f((q+swirl)*vec2f(0.051, 0.267), 0.327), 0.0);
  let tiny = cells(vec3f((q+swirl)*vec2f(0.177, 0.819), 0.16), 0.0);
  let density = 0.541*high.r + 0.264*streak.r + 0.131*streak.a + 0.064*tiny.r;
  var veil = smoothstep(0.534, 0.836, density) * (0.011 + 0.047*scene.cloudCover);
  var detail = 0.0;
  if (scene.fibreTable > 0.5) {
    detail = thinField(xz + swirl*0.238, t, ray.y, detailed);
    let fibre = max(0.0, 0.015 + 0.658*detail);
    veil += fibre * (0.265 + 0.767*scene.cloudCover) * (1.0 - 0.296*coupling())
          * (1.0 - 0.663*smoothstep(0.167, 0.812, scene.sunVector.y));
  }
  veil *= smoothstep(0.036, 0.203, ray.y) * (1.0 - smoothstep(0.79, 1.0, scene.cloudCover));

  // Filaments collect in patches. High humidity below need not imply
  // ice aloft. A dry upper-air mass can leave a whole patch clear.
  let humid = scene.cloudField.z + 0.168*(high.g-0.5);
  let patches = smoothstep(0.141, 0.438, humid) * smoothstep(0.442, 0.887, density + 0.53*humid - 0.108);
  veil *= smoothstep(0.0, 0.231, scene.cloudCover) * patches;

  // Independent forecast layers replace the manual field when present.
  if (weight > 0.001) {
    let cover = scene.cloudLayers.z;
    let humidity = density + 0.39*detail;
    let line = 0.748 - 0.496*cover;
    let crystal = smoothstep(line-0.165, line+0.233, humidity) * smoothstep(0.0, 0.093, cover);
    let grain = clamp(0.49 + 2.218*detail, 0.0, 1.0);
    let tau = crystal * (0.061+0.124*cover) * (0.252+1.387*grain);
    let opacity = (1.0 - exp(-tau/max(0.186, 0.083+ray.y))) * smoothstep(0.018, 0.151, ray.y);
    veil = mix(veil, opacity, weight);
  }
  return IceColumn(veil, t);
}
`

export const upperLight = /* wgsl */ `
fn middleLight(ray: vec3f, background: vec3f, layer: MiddleColumn) -> vec3f {
  // The wide scattering lobe lights a thin patch from behind. The direct
  // beam falls away on the underside of a thick rolling bank.
  let sunDir = scene.sunVector;
  let mu = clamp(dot(ray, sunDir), -1.0, 1.0);
  let sy = cosineAt(scene.observer.y, sunDir.y, mu, layer.distanceKm, 4.19);
  let sun = beam(4.19, sy);
  let site = scene.observer.xz + ray.xz*layer.distanceKm;
  let span = (1.0 - layer.height)*0.54 / max(0.164, sy);
  var shade = 0.0;
  if (sy > -0.063) {
    // Estimate the path back to the sun through this same fold.
    var toward = 0.0;
    for (var i = 0; i < 3; i++) {
      let u = (f32(i) + 0.37) / 3.0;
      let h = mix(layer.height, 1.0, u);
      toward += middleDensity(site + sunDir.xz*span*u, h, scene.cloudLayers.y, 1.93);
    }
    shade = exp(-0.368*layer.tau - 4.49*span*toward);
  }
  let day = smoothstep(-0.146, 0.123, sy);
  let diffuse = diffuseLight(4.19, sy)*incidentSun()*1.98 + vec3f(0.11, 0.135, 0.178)*day;
  let forward = hg(0.716, mu);
  let incident = incidentSun()*sun*(0.084 + 0.214*forward);
  var lit = incident*(0.141 + 0.859*shade) + diffuse*(0.584 + 0.618*layer.height + 0.256*shade);
  if (scene.nightLevel > 0.001) {
    let power = localLight(site, 9.16);
    lit += scene.nightLevel*(vec3f(0.0026, 0.0039, 0.0066) + vec3f(0.019, 0.014, 0.011)*power);
  }
  if (scene.stratusTable > 0.5) {
    let q = site - 0.00147*scene.windOffset;
    let lod = log2(max(1.0, 0.183*layer.distanceKm/max(0.038, ray.y)));
    let roughness = textureSampleLevel(stratus, stratusSampler, yaw*q*0.082, lod).r - 0.5;
    lit *= exp2(1.82*roughness);
  }
  let atmosphere = exp(-layer.distanceKm*(0.024 + 0.012*scene.rainLevel));
  return mix(background, lit, layer.opacity*atmosphere);
}
`
