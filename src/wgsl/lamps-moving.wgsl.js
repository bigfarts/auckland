import {vertexScene, fragmentScene, surfaceNormal, projectPoint} from './lamps-common.wgsl.js'
import {wetGeometry} from './lamps-wet.wgsl.js'

// The same instanced mesh contains a pair of depth-tested lens halos
// and a light volume. The local frame follows the pitch of the vehicle.
const motion = vertexScene(`
  lampClip: vec2f,
  lampLens: vec4f,
  rainLevel: f32,`, true) + projectPoint

const axes = /* wgsl */ `
  @builtin(position) position: vec4f,
  @location(0) @interpolate(flat) right: vec3f,
  @location(1) @interpolate(flat) up: vec3f,
  @location(2) @interpolate(flat) forward: vec3f,`

const roadPair = /* wgsl */ `
struct RoadBeam {${axes}
  @location(3) @interpolate(flat) source: vec4f,
  @location(4) @interpolate(flat) spectrum: vec3f,
  @location(5) aperture: vec2f,
}
`

export function lampVehicle({LAMP_STEPS = 3} = {}) {
  const vertex = motion + roadPair + /* wgsl */ `
struct Vehicle {
  @location(0) position: vec3f,
  @location(3) heading: vec4f,
  @location(4) upright: vec4f,
  @location(5) pivot: vec4f,
  @location(6) housing: vec4f,
}

@vertex
fn main(in: Vehicle) -> RoadBeam {
  var out: RoadBeam;
  out.position = outside;
  let position = in.position;
  let front = position.z > 0.0;
  let side = select(-1.0, 1.0, front);
  let d = length(u.cameraPosition - in.pivot.xyz);
  let reach = select(${LAMP_STEPS > 3 ? '79.0, 183.0' : '61.0, 134.0'}, front);
  if d >= reach { return out; }

  out.forward = in.heading.xyz*side;
  out.up = in.upright.xyz;
  out.right = cross(out.up, out.forward);
  let frame = mat3x3f(out.right, out.up, out.forward);
  let origin = in.pivot.xyz + out.up*select(in.upright.w, in.housing.y, front)
             + out.forward*select(in.housing.w, in.housing.z, front);
  out.source = vec4f(origin, select(-in.heading.w, in.housing.x, front));
  let led = smoothstep(0.287, 0.346, fract(abs(in.pivot.w)*0.618033));
  let cold = mix(vec3f(1, 0.715, 0.429), vec3f(0.927, 0.953, 1), led);
  let red = vec3f(0.955, 0.019, 0.005)*select(1.0, 3.37, in.pivot.w < 0.0);
  out.spectrum = select(red, cold, front) * (1.0 - smoothstep(reach*0.641, reach, d));

  if abs(position.z) > 2.0 {
    // Test at the centre of the physical lamp, not at the halo's edge.
    let offset = select(-out.source.w, out.source.w, abs(position.z) > 3.5);
    let head = origin + out.forward*0.052 + out.right*offset;
    let local = u.cameraPosition - head;
    let eye = worldToView() * (-local);
    let facing = dot(out.forward, normalize(local));
    if eye.z > -0.106 || facing < 0.096 { return out; }
    let obscured = -eye.z - lampZ(projectEye(eye));
    let visibility = 1.0 - smoothstep(0.08 + 0.0016*d, 0.34 + 0.0025*d, obscured);
    let gain = select(0.102, 0.284, front);
    out.spectrum *= gain*visibility*smoothstep(0.096, 0.814, facing)*(1.0 + 0.643*u.rainLevel);
    let radius = select(0.319, 0.469, front) + 0.00937*d;
    out.aperture = position.xy;
    out.source.w = 2.0;
    out.position = clipPosition(u.projectionMatrix * vec4f(eye.xy + position.xy*radius, eye.z, 1));
    return out;
  }

  let t = abs(position.z) - 1.0;
  let z = select(3.0*t, max(18.0*t, 50.0*t - 16.0), front);
  let width = select(1.279 + 0.536*z, 1.196 + min(0.477*z, 3.51 + 0.086*z), front);
  let base = select(-1.365, -1.193 - 0.044*z, front);
  let top = select(0.759, 0.126 + 0.049*z, front);
  let p = origin + frame*vec3f(width*position.x*side, mix(base, top, 0.5 + 0.5*position.y), z);
  out.position = clipPosition(u.projectionMatrix * u.viewMatrix * vec4f(p, 1));
  return out;
}
`

  const fragment = fragmentScene('wetness: f32,') + roadPair + surfaceNormal + projectPoint + wetGeometry + /* wgsl */ `
const steps: i32 = ${LAMP_STEPS};

fn blocker(viewP: vec3f, delta: vec3f) -> f32 {
  if viewP.z < -52.0 { return 1.0; }
  var occluded = 0.0;
  for (var i = 0; i < steps; i++) {
    let p = viewP + delta*((f32(i) + 0.486)/f32(steps));
    if p.z >= -0.15 { break; }
    let uv = projectEye(p);
    let rim = max(abs(uv.x - 0.5), abs(uv.y - 0.5));
    if rim > 0.498 { break; }
    let diff = -p.z - lampZ(uv);
    let opaque = smoothstep(0.139, 0.281, diff)*(1.0 - smoothstep(0.884, 2.35, diff));
    occluded = max(occluded, opaque*(1.0 - smoothstep(0.424, 0.492, rim)));
  }
  return 1.0 - 0.868*occluded*(1.0 - smoothstep(21.0, 52.0, -viewP.z));
}

fn beam(q: vec3f, normal: vec3f, view: vec3f, wet: f32, front: bool) -> vec2f {
  let d2 = dot(q, q);
  var power: f32;
  if front {
    // Dipped beams rise toward the left kerb. The upper cutoff stays
    // below the windscreens of oncoming vehicles on the right.
    let slope = q.xy/(q.z + 0.491);
    let left = saturate((slope.x + 0.008)/0.261);
    let edge = slope.y - 0.054*left;
    let cut = (1.0 - smoothstep(-0.026, -0.001, edge))*smoothstep(-0.734, -0.141, edge);
    let rim = min(0.441, 0.078 + 3.142/(q.z + 0.491));
    let width = 1.0 - smoothstep(0.071, rim, abs(slope.x - 0.018));
    let hot = 13.7 + 208.0/(1.0 + 33.8*abs(slope.y + 0.018));
    power = hot*cut*width*width/(d2 + 4.74);
  } else {
    power = 0.079*(1.0 - smoothstep(1.0, 8.14, d2))/(d2 + 0.303);
  }
  let light = -q*inverseSqrt(max(0.0001, d2));
  let nl = max(0.0, dot(normal, light));
  var shine = 0.0;
  if wet > 0.004 && nl > 0.0 {
    let h = lampHalfVector(light, view);
    let nh = max(dot(h, normal), 0.0);
    let heel = 1.0 - min(1.0, abs(dot(view, h)));
    let fresnel = 0.026 + 0.974*pow(heel, 5.0);
    let a = mix(0.157, 0.048, wet);
    let b = nh*nh*(a*a - 1.0) + 1.0;
    shine = wet*fresnel*min(5.15, 0.067*a*a/max(0.000008, b*b));
  }
  return power*vec2f(nl, shine*smoothstep(0.0, 0.039, nl));
}

@fragment
fn main(in: RoadBeam) -> @location(0) vec4f {
  if in.source.w > 1.0 {
    let r = dot(in.aperture, in.aperture);
    let glow = exp(-32.0*r) + 0.099*exp(-4.76*r);
    return vec4f(in.spectrum*glow*(1.0 - smoothstep(0.658, 1.0, r)), 1);
  }
  let uv = in.position.xy/u.lampSize;
  let z = lampZ(uv);
  let ray = lampRay(uv);
  let viewP = ray*z;
  let world = transpose(worldToView())*viewP;
  let v = u.cameraPosition - in.source.xyz + world;
  let local = transpose(mat3x3f(in.right, in.up, in.forward));
  let q = local*v;
  let front = in.source.w > 0.0;
  let limit = select(3.0, 34.0, front);
  if q.z <= 0.084 || q.z >= limit || abs(q.x) > 1.17 + 0.529*q.z { discard; }
  if front && (q.y > 0.097 + 0.048*q.z || q.y < -1.167 - 0.042*q.z) { discard; }
  let film = scenePixel(uv);
  let tunnel = abs(film.a - 0.792) < 0.004;
  if (!tunnel && abs(film.a - 0.775) < 0.027) || abs(film.a - 0.625) < 0.012 { discard; }

  var normal = litNormal(uv, ray, z);
  let finish = abs(film.a - 0.5625) < 0.011;
  var wet = select(0.0, 0.247 + 0.384*u.wetness, finish);
  let paved = abs(film.a - 0.3125) < 0.014 || abs(film.a - 0.375) < 0.014;
  if u.wetness > 0.012 && normal.y > 0.777 && paved {
    // Match the puddles and macrotexture seen by the rain pass.
    let at = u.cameraPosition + world;
    let lake = wetPile(at, normal, u.wetness);
    var grain = vec2f(rainNoise(at.xz*5.34), rainNoise(at.zx*4.75)) - vec2f(0.5);
    grain *= mix(0.072, 0.017, lake)*(1.0 - smoothstep(21.0, 76.0, z));
    normal = mix(normal, vec3f(0, 1, 0), 0.726*lake);
    normal = normalize(normal + vec3f(grain.x, 0, grain.y));
    wet = u.wetness * (0.453 + 0.547*lake);
  }
  let n = local*normal;
  let view = local*(-normalize(world));
  let off = vec3f(abs(in.source.w), 0, 0);
  let flux = beam(q - off, n, view, wet, front) + beam(q + off, n, view, wet, front);
  if flux.x + flux.y < 0.001 { discard; }
  var fade = smoothstep(0.084, select(0.556, 0.96, front), q.z)
           * (1.0 - smoothstep(0.666*limit, limit, q.z));
  if front { fade *= smoothstep(-1.167 - 0.042*q.z, -1.049 - 0.034*q.z, q.y); }
  let transmit = blocker(viewP, worldToView()*(-v));
  let response = select(select(1.0, 0.663, finish), 0.573, tunnel);
  var base = clamp(film.rgb, vec3f(0.011), vec3f(0.588))*response;
  let luma = dot(base, vec3f(0.213, 0.715, 0.072));
  base *= 0.854 + 0.216/(0.182 + luma);
  let diffuse = base*(1.0 - 0.441*wet)*flux.x;
  let light = diffuse/(vec3f(1) + diffuse*1.54) + vec3f(min(0.727, flux.y));
  return vec4f(in.spectrum*fade*transmit*light, 1);
}
`
  return {vertex, fragment}
}

const railPair = /* wgsl */ `
struct RailBeam {${axes}
  @location(3) @interpolate(flat) origin: vec4f,
  @location(4) @interpolate(flat) pair: vec2f,
  @location(5) @interpolate(flat) radiance: vec3f,
  @location(6) halo: vec2f,
}
`

export function lampRail({LAMP_STEPS = 4} = {}) {
  const vertex = motion + railPair + /* wgsl */ `
struct Train {
  @location(0) position: vec3f,
  @location(3) head: vec4f,
  @location(4) axisY: vec4f,
  @location(5) lamp: vec4f,
}

@vertex
fn main(in: Train) -> RailBeam {
  var out: RailBeam;
  out.position = outside;
  out.forward = normalize(in.head.xyz);
  out.up = normalize(in.axisY.xyz);
  out.right = cross(out.up, out.forward);
  let frame = mat3x3f(out.right, out.up, out.forward);
  out.pair = vec2f(in.head.w, in.axisY.w);
  out.origin = in.lamp;
  let driving = in.lamp.w < 1.5;
  let red = in.lamp.w > 2.5;
  let d = length(u.cameraPosition - in.lamp.xyz);
  let visibility = 1.0 - smoothstep(116.0, 212.0, d);
  let white = select(vec3f(1, 0.962, 0.854), vec3f(1, 0.882, 0.716), driving);
  out.radiance = visibility*select(white, vec3f(1, 0.013, 0.003), red);
  let pos = in.position;
  if abs(pos.z) > 2.0 {
    let p = in.lamp.xyz + out.forward*0.031 + frame*vec3f(out.pair*sign(pos.z), 0);
    let delta = p - u.cameraPosition;
    let eye = worldToView()*delta;
    let facing = dot(out.forward, -normalize(delta));
    if eye.z > -0.118 || facing < 0.053 { return out; }
    let block = -eye.z - lampZ(projectEye(eye));
    let clear = 1.0 - smoothstep(0.055 + 0.002*d, 0.215 + 0.003*d, block);
    let gain = select(select(0.267, 0.19, red), 0.558, driving);
    out.radiance *= gain*clear*(1.0 + 0.522*u.rainLevel)*smoothstep(0.065, 0.719, facing);
    let radius = select(0.344, 0.578, driving) + 0.0092*d;
    out.halo = pos.xy;
    out.origin.w = 4.0;
    out.position = clipPosition(u.projectionMatrix*vec4f(eye.xy + pos.xy*radius, eye.z, 1));
    return out;
  }
  let z = pos.z*select(select(22.0, 4.7, red), 78.0, driving);
  let width = 1.258 + select(select(0.43, 0.249, driving), 0.524, red)*z;
  let top = select(0.539 + 0.118*z, 0.184 + 0.093*z, driving);
  let base = select(-2.12 - 0.11*z, -4.042 - 0.064*z, driving);
  let p = in.lamp.xyz + frame*vec3f(width*pos.x, mix(base, top, 0.5 + 0.5*pos.y), z);
  out.position = clipPosition(u.projectionMatrix * u.viewMatrix * vec4f(p, 1));
  return out;
}
`

  const fragment = fragmentScene(`
  rainLevel: f32,
  mistDensity: f32,
  wetness: f32,`) + railPair + surfaceNormal + projectPoint + /* wgsl */ `
const steps: i32 = ${LAMP_STEPS};

fn transmission(viewP: vec3f, delta: vec3f) -> f32 {
  var free = 1.0;
  for (var i = 0; i < steps; i++) {
    let t = (f32(i) + 0.43)/f32(steps);
    let p = viewP + delta*t;
    if p.z >= -0.14 { break; }
    let uv = projectEye(p);
    if max(abs(uv.x - 0.5), abs(uv.y - 0.5)) > 0.49 { break; }
    let gap = -p.z - lampZ(uv);
    let shade = smoothstep(0.115, 0.36, gap)*(1.0 - smoothstep(1.45, 3.71, gap));
    free = min(free, 1.0 - 0.863*shade);
  }
  return free;
}

// Integrate a Gaussian shaft only in front of the nearest opaque surface.
fn scatter(eye: vec3f, ray: vec3f, depth: f32, kind: f32) -> f32 {
  let haze = saturate(162.0*u.mistDensity + 0.326*u.rainLevel);
  if haze < 0.022 || kind > 1.5 { return 0.0; }
  let dz = select(ray.z, 0.001, abs(ray.z) < 0.001);
  let a = -eye.z/dz;
  let b = (78.0 - eye.z)/dz;
  let lo = max(0.0, min(a, b));
  let hi = min(depth, max(a, b));
  if hi <= lo { return 0.0; }
  let sin2 = max(0.0001, dot(ray.xy, ray.xy));
  let t = clamp(-dot(eye.xy, ray.xy)/sin2, lo, hi);
  let p = eye + t*ray;
  let radius = 0.44 + 0.148*p.z;
  let span = min(hi - lo, radius*inverseSqrt(sin2));
  let density = exp(-2.86*dot(p.xy, p.xy)/(radius*radius));
  let edge = smoothstep(0.04, 1.4, p.z)*(1.0 - smoothstep(41.0, 78.0, p.z));
  return haze*density*span*edge*(0.043 - 0.031*ray.z)/(1.0 + 0.095*p.z);
}

fn illumination(q: vec3f, normal: vec3f, view: vec3f, wet: f32, kind: f32) -> vec2f {
  let r2 = max(0.025, dot(q, q));
  let light = -q*inverseSqrt(r2);
  let cosine = max(0.0, dot(normal, light));
  if cosine < 0.001 { return vec2f(0); }
  var tilt = q.xy/(q.z + 0.527);
  var energy: f32;
  if kind < 1.5 {
    // The driving pair has a symmetric high beam.
    tilt.y += 0.057;
    let focused = exp(-74.0*tilt.x*tilt.x - 106.0*tilt.y*tilt.y);
    let spread = exp(-21.0*dot(tilt, tilt));
    energy = (1029.0*focused + 274.0*spread)/(r2 + 13.0);
    energy *= 1.0 - smoothstep(0.016, 0.107, tilt.y - 0.057);
  } else if kind < 2.5 {
    tilt.y += 0.073;
    energy = 33.8*exp(-8.61*dot(tilt, tilt))/(r2 + 3.46);
  } else {
    energy = 0.208/(r2 + 0.551);
  }
  var reflection = 0.0;
  if wet > 0.012 {
    let h = normalize(light + view);
    let n = max(0.0, dot(h, normal));
    let a = mix(0.159, 0.066, wet);
    let d = 1.0 + n*n*(a*a - 1.0);
    let fresnel = 0.033 + 0.967*pow(1.0 - saturate(dot(h, view)), 5.0);
    reflection = wet*fresnel*min(4.67, 0.055*a*a/max(1e-5, d*d));
  }
  return energy*vec2f(cosine, reflection);
}

@fragment
fn main(in: RailBeam) -> @location(0) vec4f {
  let kind = in.origin.w;
  if kind > 3.5 {
    let r = dot(in.halo, in.halo);
    let glow = (exp(-43.0*r) + 0.122*exp(-6.61*r))*(1.0 - smoothstep(0.61, 1.0, r));
    return vec4f(in.radiance*glow, 1);
  }
  let uv = in.position.xy/u.lampSize;
  let z = lampZ(uv);
  let ray = lampRay(uv);
  let viewP = z*ray;
  let world = transpose(worldToView())*viewP;
  let frame = mat3x3f(in.right, in.up, in.forward);
  let eye = transpose(frame)*(u.cameraPosition - in.origin.xyz);
  let path = transpose(frame)*world;
  let q = eye + path;
  let view = -normalize(path);
  let shaft = scatter(eye, -view, length(path), kind);
  let reach = select(select(22.0, 4.7, kind > 2.5), 78.0, kind < 1.5);
  var light = vec3f(0);
  if q.z > 0.116 && q.z < reach && abs(q.x) < 1.24 + 0.432*q.z && q.y < 0.53 + 0.12*q.z {
    let film = scenePixel(uv);
    if abs(film.a - 0.625) > 0.011 && abs(film.a - 0.775) > 0.026 {
      let normal = litNormal(uv, ray, z);
      let n = transpose(frame)*normal;
      let wet = u.wetness*smoothstep(0.431, 0.953, normal.y);
      let delta = vec3f(in.pair, 0);
      let irradiance = illumination(q + delta, n, view, wet, kind)
                     + illumination(q - delta, n, view, wet, kind);
      let fade = smoothstep(0.113, 0.816, q.z)*(1.0 - smoothstep(reach*0.644, reach, q.z));
      let visibility = transmission(viewP, worldToView()*(-(frame*q)));
      var base = clamp(film.rgb, vec3f(0.016), vec3f(0.592));
      base *= 0.81 + 0.134/(dot(base, vec3f(0.213, 0.715, 0.072)) + 0.132);
      let diffuse = base*irradiance.x*(1.0 - 0.411*wet);
      light = fade*visibility*(diffuse/(vec3f(1) + diffuse*1.6) + vec3f(min(0.676, irradiance.y)));
    }
  }
  return vec4f(in.radiance*(light + vec3f(shaft)), 1);
}
`
  return {vertex, fragment}
}
