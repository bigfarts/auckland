import {vertexScene, fragmentScene, surfaceNormal} from './lamps-common.wgsl.js'
import {campusProfiles} from './lamps-campus.wgsl.js'
import {streetProfiles} from './lamps-street.wgsl.js'

// Each instance is a measured, oriented light volume. Test reconstructed
// surface positions against the same axes as the building, so an intervening
// tree or vehicle outside a narrow cast never receives facade lighting.
const volume = /* wgsl */ `
struct Wash {
  @builtin(position) position: vec4f,
  @location(0) @interpolate(flat) centre: vec4f,
  @location(1) @interpolate(flat) basis: vec4f,
  @location(2) @interpolate(flat) thickness: f32,
  @location(3) @interpolate(flat) rangeFade: f32,
}
`

const museum = /* wgsl */ `
// Distance to the centre of the repeating bay. Use floor so negative
// coordinates also wrap to the interval [0, pitch).
fn bayDistance(x: f32, pitch: f32) -> f32 {
  return abs(x - pitch*floor(x/pitch) - 0.5*pitch);
}

fn porticoWash(p: vec3f, n: vec3f) -> vec3f {
  let x = abs(p.x);
  let h = p.y - 0.09;
  let flank = abs(n.x);
  let front = max(0.0, n.z);
  let under = max(0.0, -n.y);
  let stone = vec3f(1, 0.601, 0.294);
  let brass = vec3f(1, 0.466, 0.112);
  if p.z > 1.24 {
    let spill = (1.0 - smoothstep(0.93, 6.4, p.z))*(1.0 - smoothstep(13.0, 16.0, x));
    return stone*0.057*spill*max(0.0, n.y);
  }
  var top: f32;
  if x < 15.53 {
    if h < 13.41 {
      let high = smoothstep(1.14, 1.639, h);
      let col = bayDistance(x, 4.004);
      let back = 1.0 - smoothstep(-3.627, -1.0, p.z);
      let lit = 1.0/(1.0 + 0.0137*(h - 1.143)*(h - 1.143));
      // The fluted columns partly shade one another. A separate return
      // reaches the vestibule behind them.
      let pillar = 0.065 + 0.437*flank*flank + 0.077*front;
      let edge = smoothstep(0.16, 0.827, col);
      let wall = (0.347 + 0.376*edge)*(0.18 + 0.82*front);
      let face = mix(pillar, wall, back);
      let lower = 0.071*max(0.0, n.y);
      return mix(brass, stone, 0.69)*(lit*face*high + 0.219*under + lower);
    }
    let lower = 1.0 - smoothstep(13.31, 15.88, h);
    top = lower*(0.094 + 0.178*under) + (1.0 - lower)*(0.118 + 0.21*smoothstep(15.88, 19.63, h));
    if h > 19.94 { top = 0.113 + 0.097*under; }
  } else if x < 18.98 {
    if p.z > -0.87 && h < 12.92 { return vec3f(0); }
    top = 0.061 + 0.12*under + 0.043*flank;
  } else {
    if h > 16.95 || p.z > -3.26 { return vec3f(0); }
    let bay = bayDistance(x - 18.74 + 2.412, 4.824);
    let sigma = 0.636 + 0.092*h;
    let peak = exp(-bay*bay/(sigma*sigma));
    let fall = 1.0/(1.0 + h*h*0.0096);
    let crown = smoothstep(12.73, 14.65, h);
    top = mix(0.046 + peak*fall*0.558, 0.166 + 0.167*under, crown);
  }
  let frieze = 1.0 - smoothstep(0.04, 0.231, abs(h - 19.49));
  return mix(brass, stone, 0.69)*((0.112 + 0.888*front)*top + 0.36*frieze*front);
}

// Match the sixteen risers of the middle flight. White arrays sit in
// the exposed vertical edges of the two outer nosings.
fn treadWash(p: vec3f, n: vec3f) -> vec3f {
  let y = p.z + 18.11;
  if y < 13.79 || y > 22.407 { return vec3f(0); }
  let rise = (y - 13.81)*(16.0/8.57);
  let at = 2.236 - rise*(2.005/16.0);
  let side = abs(abs(p.x) - 19.54);
  let light = 1.0 - smoothstep(0.851, 1.09, side);
  let face = max(0.0, n.z);
  let band = 1.0 - smoothstep(0.017, 0.047, abs(p.y - at - 0.061));
  let edge = (1.0 - smoothstep(0.003, 0.032, abs(fract(rise + 0.5) - 0.5)))*(0.26 + 0.74*face);
  let spill = 0.062*(1.0 - smoothstep(0.75, 2.68, side));
  return vec3f(0.674, 1, 0.889)*(spill + 1.352*light*band*edge);
}

fn memorialWash(p: vec3f, n: vec3f) -> vec3f {
  let around = max(abs(n.x), abs(n.z));
  let projected = 1.0 - smoothstep(1.621, 2.66, length(p.xz*vec2f(1, 0.64)));
  let access = 0.11 + 0.89*around;
  let falloff = 1.0/(1.0 + p.y*p.y*0.064);
  let stepLight = max(0.0, n.y)*0.033*(1.0 - smoothstep(1.7, 3.1, length(p.xz)));
  return vec3f(1, 0.733, 0.424)*(0.361*access*falloff*projected + stepLight);
}

fn courtWater(p: vec3f, n: vec3f, ray: vec3f) -> vec3f {
  let x = abs(p.x);
  if p.z > 3.66 {
    let plaque = 1.0 - smoothstep(0.46, 0.582, bayDistance(x + 1.7705, 3.541));
    let plate = smoothstep(0.43, 0.468, p.y)*(1.0 - smoothstep(0.172, 0.266, abs(p.z - 4.139)));
    return vec3f(1, 0.711, 0.443)*(0.015 + 0.068*plate*plaque)*(0.4 + 0.6*max(0.0, n.y));
  }
  if x > 5.037 || p.z > 2.306 || p.z < -2.237 || p.y < 0.262 { return vec3f(0.012, 0.012, 0.014); }
  let wall = 0.272 + (2.3 - p.z)*(0.951/4.531);
  if p.y < wall - 0.043 { return vec3f(0.004, 0.005, 0.007); }
  // Trace the north elevation and two rows of lights reflected in the
  // inclined polished stone. Its normal follows the measured fall.
  let upper = normalize(vec3f(0, 1, 0.951/4.531));
  let r = reflect(ray, upper);
  let fresnel = pow(1.0 - saturate(-dot(ray, upper)), 4.0);
  var light = vec3f(0.013, 0.019, 0.033);
  if r.z < -0.092 {
    let q = p + r*((-58.84 - p.z)/r.z);
    let col = bayDistance(q.x, 4.004);
    let hall = (1.0 - smoothstep(14.0, 17.0, abs(q.x)))*smoothstep(3.0, 6.0, q.y)*(1.0 - smoothstep(15.0, 22.0, q.y));
    let wing = (1.0 - smoothstep(39.0, 46.0, abs(q.x)))*(1.0 - smoothstep(20.0, 26.0, q.y))*smoothstep(3.0, 7.0, q.y);
    light += vec3f(0.159, 0.088, 0.034)*(hall*(0.39 + 0.61*smoothstep(0.16, 1.85, col)) + 0.44*wing);
    let lamp = p + r*((-13.04 - p.z)/r.z);
    let d = length(vec2f(abs(lamp.x) - 32.74, (lamp.y - 6.364)*1.37));
    light += vec3f(0.271, 0.161, 0.104)*exp(-d*d*0.31);
  }
  return light*(0.36 + 1.18*fresnel) + vec3f(0.009, 0.012, 0.022);
}
`

const ferry = /* wgsl */ `
fn towerWash(p: vec3f, n: vec3f) -> vec3f {
  let h = p.y + 21.93;
  let a = abs(p.xz);
  let side = max(a.x, a.y);
  let axis = min(a.x, a.y);
  let down = max(0.0, -n.y);
  let flank = max(abs(n.x), abs(n.z));
  let edge = 0.184 + 0.653*flank + 1.46*down;
  var radiance = 0.016;
  if h < 28.63 {
    // Brickwork rises to the cornice above the backlit dials.
    // Leave the moving hands and faces to the clock shader.
    let brick = smoothstep(22.39, 26.54, h);
    let cog = 1.0 - smoothstep(0.053, 0.246, abs(h - 24.871));
    var ledge = smoothstep(26.92, 27.423, h);
    let moulding = length(vec2f(axis/2.087, max(0.0, h - 27.292)/1.422));
    ledge += 0.516*(1.0 - smoothstep(0.041, 0.213, abs(moulding - 1.0)));
    let triangle = smoothstep(1.219, 1.844, axis);
    let spill = exp(-0.294*(axis - 2.557)*(axis - 2.557));
    radiance = brick*(0.044 + 0.107*spill) + 0.107*cog*(1.0 - triangle);
    radiance += ledge*(0.157 + 0.098*triangle);
    radiance *= smoothstep(4.18, 4.423, side);
    if h > 27.925 { radiance *= 1.0 - smoothstep(28.31, 28.628, h); }
  } else if h > 33.78 {
    // Four pairs of grazing beams meet below the vane. Accentuate
    // the two bands projecting from the folded roof.
    let upper = smoothstep(34.73, 35.86, h);
    let d = axis - 0.739*side;
    let ridge = exp(-d*d*2.06);
    let cap = smoothstep(41.31, 41.679, h);
    let top = 1.0 - smoothstep(42.123, 42.879, h);
    let accent = 1.0 - smoothstep(0.073, 0.318, abs(h - 35.627));
    radiance = mix(0.093 + 0.219*accent, 0.233 + 0.391*ridge + 0.093*cap, upper)*top;
    radiance *= smoothstep(33.78, 34.339, h);
  }
  return vec3f(1, 0.554, 0.147)*radiance*edge;
}

fn belfryWash(p: vec3f, n: vec3f) -> vec3f {
  let diameter = 0.537 + 0.123*p.y;
  let behind = p.z + 0.34 + 0.068*p.y;
  let d = p.x*p.x + 0.74*behind*behind;
  let spot = exp(-d/(diameter*diameter));
  let wall = 0.158 + 0.547*max(0.0, n.z) + 1.077*max(-n.y, 0.0);
  let falloff = 1.0/(1.0 + 0.036*p.y*p.y);
  return vec3f(1, 0.57, 0.174)*(1.028*spot*wall*falloff*(1.0 - smoothstep(5.75, 6.97, p.y)));
}

fn ferryWash(p: vec3f, n: vec3f, shortSide: bool) -> vec3f {
  let x = abs(p.x);
  let h = p.y - 0.22;
  // Project each opening along its outward normal. The piers between
  // windows stay in shade under the warm light from the arcade.
  var arcade = vec3f(0);
  if h < 5.34 && p.z > -0.124 {
    var door = min(abs(x - 19.092), abs(x - 27.84));
    if x < 15.0 { door = bayDistance(x + 3.005, 6.01); }
    if shortSide { door = min(x, abs(x - 4.388)); }
    let t = max(0.0, p.z);
    let radius = select(select(1.733, 2.989, x > 15.0 && x < 23.0), 1.091, shortSide);
    let window = 1.0 - smoothstep(radius*0.462, radius + 1.292 + t*0.308, door);
    let opening = window*smoothstep(-0.124, 0.184, p.z)*(1.0 - smoothstep(2.49, 4.633, t));
    let foot = (0.041 + window*0.102)*max(0.0, n.y)/(1.0 + 0.278*t*t);
    let jamb = (0.041*abs(n.x) + 0.068*max(-n.y, 0.0) + 0.039*max(n.z, 0.0))*(1.0 - smoothstep(0.36, 1.615, t));
    arcade = vec3f(1, 0.579, 0.282)*(foot + jamb)*opening*(1.0 - smoothstep(4.36, 5.322, h));
  }
  let lower = 1.0 - smoothstep(5.23, 5.92, h);
  let upper = smoothstep(14.173, 14.832, h);
  let spread = 0.448 + 0.099*max(0.0, h - 5.113);
  let axis = select(min(abs(x - 15.03), abs(x - 23.154)), min(abs(x - 2.06), abs(x - 3.13)), shortSide);
  var shaft = exp(-axis*axis/(spread*spread));
  var bow = 0.0;
  if !shortSide {
    let ap = vec2f((x - 19.092)/4.66, max(0.0, h - 14.375)/2.994);
    let arc = smoothstep(13.547, 14.647, h);
    let radial = 1.0 - smoothstep(0.05, 0.246, abs(length(ap) - 1.0));
    bow = 0.272*arc*radial + 0.048*arc*(1.0 - smoothstep(0.684, 1.0, length(ap)));
    let d = bayDistance(x, 6.01);
    shaft += 0.258*exp(-d*d/(spread*spread))*(1.0 - smoothstep(10.0, 14.0, x));
  }
  let fall = 1.0/(1.0 + 0.007*(h - 5.32)*(h - 5.32));
  let crown = 1.0 - smoothstep(0.047, 0.48, abs(h - 14.67));
  let rim = 1.0 - smoothstep(0.037, 0.31, abs(h - 21.93));
  let edge = 0.12 + 0.88*max(0.0, n.z) + 1.274*max(0.0, -n.y);
  let wax = (0.066 + shaft*0.762)*(1.0 - lower*0.914)*(1.0 - 0.871*upper)*fall;
  let coverage = (1.0 - smoothstep(1.1, 2.54, abs(p.z)))*smoothstep(2.8, 5.95, h);
  return arcade + vec3f(1, 0.571, 0.177)*edge*(bow + wax + 0.194*crown + 0.094*rim)*coverage;
}
`

export function lampWash(defines = {}) {
  const vertex = vertexScene('lampRange: vec2f,') + volume + /* wgsl */ `
struct Wall {
  @location(0) position: vec3f,
  @location(3) fixture: vec4f,
  @location(4) direction: vec4f,
  @location(5) depthRange: f32,
}

@vertex
fn main(in: Wall) -> Wash {
  var out: Wash;
  out.position = outside;
  let d = in.fixture.xyz - u.cameraPosition;
  let reach = u.lampRange.y;
  let distance2 = dot(d, d);
  if distance2 > reach*reach { return out; }
  out.rangeFade = 1.0 - smoothstep(0.742*reach, reach, sqrt(distance2));
  out.centre = in.fixture;
  out.basis = in.direction;
  out.thickness = in.depthRange;
  let y = (in.position.y + 0.5)*in.fixture.w;
  let xz = vec2f(in.direction.y, -in.direction.x)*in.position.x*in.direction.w
         + in.direction.xy*in.position.z*in.depthRange;
  let p = in.fixture.xyz + vec3f(xz.x, y, xz.y);
  out.position = clipPosition(u.projectionMatrix * u.viewMatrix * vec4f(p, 1));
  return out;
}
`

  const fragment = fragmentScene('localHours: f32,') + volume + surfaceNormal
    + museum + ferry + campusProfiles + streetProfiles + /* wgsl */ `
// Each profile is in the local coordinates of its washSites instance.
fn profile(kind: f32, p: vec3f, n: vec3f, ray: vec3f, span: f32) -> vec3f {
  switch u32(kind) {
    case 0u: { return porticoWash(p, n); }
    case 1u: { return treadWash(p, n); }
    case 2u: { return memorialWash(p, n); }
    case 3u: { return belfryWash(p, n); }
    case 4u, 5u: { return ferryWash(p, n, kind == 5.0); }
    case 6u: { return courtWater(p, n, ray); }
    case 7u: { return towerWash(p, n); }
    case 8u: { return artsCrown(p, n); }
    case 9u: { return artsSteps(p, n); }
    case 10u: { return houseSteps(p, n); }
    case 11u: { return glennCourt(p, n, ray); }
    case 12u, 13u: { return glennApron(p, n, kind == 13.0); }
    case 14u: { return chevronLight(p, n); }
    case 15u: { return capitolWash(p, n); }
    case 16u: { return festoonWash(p, n); }
    case 17u, 18u: { return slotLight(p, n, ray, span, kind == 18.0); }
    case 19u: { return hallSpill(p, n, ray); }
    case 20u: { return grassSpot(p, n); }
    case 21u, 22u: { return ocLight(p, n, ray, kind == 21.0); }
    case 23u: { return ocFronds(p, n); }
    default: { return vec3f(0); }
  }
}

fn wallFrame(v: vec3f, forward: vec2f) -> vec3f {
  return vec3f(dot(v.xz, vec2f(forward.y, -forward.x)), v.y, dot(v.xz, forward));
}

@fragment
fn main(in: Wash) -> @location(0) vec4f {
  let uv = in.position.xy/u.lampSize;
  let z = lampZ(uv);
  let ray = lampRay(uv);
  let worldRay = transpose(worldToView())*ray;
  let delta = u.cameraPosition - in.centre.xyz + z*worldRay;
  let p = wallFrame(delta, in.basis.xy);
  if p.y < 0.0 || p.y > in.centre.w || abs(p.x) > 0.5*in.basis.w || abs(p.z) > 0.5*in.thickness { discard; }
  let film = scenePixel(uv);
  if abs(film.a - 0.625) < 0.012 || abs(film.a - 0.775) < 0.029 { discard; }
  let n = wallFrame(litNormal(uv, ray, z), in.basis.xy);
  let kind = in.basis.z;
  let leaflet = abs(film.a - 0.6875) < 0.012;
  if kind >= 8.0 && kind != 20.0 && kind != 23.0 && leaflet { discard; }
  let incident = normalize(wallFrame(worldRay, in.basis.xy));
  let lamp = profile(kind, p, n, incident, in.basis.w);
  let luma = max(0.0, dot(film.rgb, vec3f(0.213, 0.715, 0.072)));
  let exposed = 1.0 - smoothstep(0.87, 2.74, luma);
  let rock = clamp(film.rgb, vec3f(0.018), vec3f(0.659));
  var gain = mix(vec3f(0.727), rock/(luma + 0.044), 0.64);
  gain *= 0.448 + 0.731*smoothstep(0.021, 0.203, luma);
  if kind == 23.0 {
    // Separate fine leaflets and bark from the adjacent masonry.
    let tissue = select(vec3f(0.686, 0.744, 0.496), vec3f(0.366, 0.818, 0.271), leaflet);
    let strength = clamp(0.435 + luma*2.646, 0.468, 1.0);
    gain *= mix(vec3f(1), tissue*strength, smoothstep(0.093, 0.77, p.y));
  }
  return vec4f(lamp*gain*in.rangeFade*exposed, 1);
}
`
  return {vertex, fragment}
}
